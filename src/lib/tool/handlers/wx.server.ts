import type { Jobs, Routes } from "../types";
import { getJson, setJson, putFile, listFiles } from "../store.server";
import { fetchLatest, type TafSnapshot } from "../port/taf";
import { fetchAwcTafs, fetchAwcMetars, mergeAwc } from "../port/taf_awc";
import { tafReusable } from "../port/taf_auto";
import { jobId } from "../jobs";
import {
  download as metwxDownload,
  SITES,
  DEFAULT_ORDER,
  type WxResult,
  type MetTransport,
  parseMetCredentials,
} from "../port/metwx";
import * as pc from "../pcagent.server";
import type { Ctx } from "../types";

/** Dự phòng cho đài chỉ có IP: trợ lý PC trên máy công ty gửi request hộ. */
function pcTransport(ctx: Ctx): MetTransport {
  return async (req) => {
    const agent = await pc.agentInfo(ctx);
    if (!pc.agentOnline(agent)) throw new Error("trợ lý PC chưa kết nối");
    const id = await pc.enqueue("http_fetch", { ...req, timeout_s: Math.ceil(req.timeoutMs / 1000) });
    let r: Record<string, unknown>;
    try {
      r = await pc.waitResult(id, req.timeoutMs + 60_000);
    } catch (e) {
      const msg = (e as Error).message;
      if (/không biết lệnh/.test(msg)) throw new Error("trợ lý PC cần cập nhật bản v4.0 trở lên");
      throw e;
    }
    const body = Buffer.from(String(r["body_b64"] || ""), "base64");
    return new Response(body.length ? body : null, {
      status: Number(r["status"]) || 502,
      headers: { "content-type": String(r["content_type"] || "application/octet-stream") },
    });
  };
}
import { safeFilename } from "../core/models";

// Port of the web.py "/api/taf/*" endpoints (taf.py). Keep JSON shapes identical to web.py.
// taf.fetch_latest() logs into the TSN MET station (113.161.121.25, fallback 118.69.213.84)
// and parses the TAF En-Route / ALL Routes dump. Results are cached under "wx.taf" the same
// way web.py caches to data/taf/latest.json + in-memory _CACHE.
const CACHE_KEY = "wx.taf";

type TafCache = {
  fetched_at: string | null;
  datetime: string;
  slots?: string[];
  tafs: Record<string, unknown>;
  count: number;
  active?: number;
  awc?: { at: string; filled: number; added: number; metar: number; error?: string };
};

const emptyCache = (): TafCache => ({ fetched_at: null, datetime: "", tafs: {}, count: 0 });

/** Bù TAF từ NOAA AWC cho sân TSN báo NIL / chưa có; gắn METAR cho sân không có TAF.
 * Lỗi NOAA không chặn bộ TAF đài TSN. */
async function fillFromAwc(info: TafSnapshot) {
  const now = new Date();
  const [tafs, metars] = await Promise.allSettled([fetchAwcTafs(now), fetchAwcMetars(now)]);
  const errors: string[] = [];
  if (tafs.status === "rejected") errors.push(`TAF: ${(tafs.reason as Error)?.message ?? tafs.reason}`);
  if (metars.status === "rejected") errors.push(`METAR: ${(metars.reason as Error)?.message ?? metars.reason}`);
  const stats = mergeAwc(
    info.tafs,
    tafs.status === "fulfilled" ? tafs.value : {},
    metars.status === "fulfilled" ? metars.value : {},
  );
  info.count = Object.keys(info.tafs).length;
  info.active = Object.values(info.tafs).filter((t) => !t.nil).length;
  const summary = {
    at: now.toISOString(),
    filled: stats.filled.length,
    added: stats.added.length,
    metar: stats.metar.length,
    ...(errors.length ? { error: errors.join(" | ") } : {}),
  };
  (info as TafSnapshot & { awc?: typeof summary }).awc = summary;
  return summary;
}

type TafSummary = Pick<TafCache, "count" | "active" | "datetime" | "slots" | "fetched_at" | "awc">;

/** Only the header fields of the saved snapshot — the TAF bodies stay in the database. */
async function tafSummary(ctx: Ctx): Promise<TafSummary | null> {
  const { data, error } = await ctx.supabase
    .from("app_settings")
    .select("n:value->count,act:value->active,dt:value->>datetime,slots:value->slots,at:value->>fetched_at,awc:value->awc")
    .eq("key", CACHE_KEY)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const row = data as Record<string, unknown> | null;
  if (!row || !row["at"]) return null;
  const summary: TafSummary = {
    count: Number(row["n"]) || 0,
    datetime: String(row["dt"] ?? ""),
    fetched_at: String(row["at"]),
    slots: Array.isArray(row["slots"]) ? (row["slots"] as string[]) : [],
  };
  if (row["act"] != null) summary.active = Number(row["act"]) || 0;
  if (row["awc"]) summary.awc = row["awc"] as NonNullable<TafCache["awc"]>;
  return summary;
}

type RefreshOut = Record<string, unknown>;
/** One station download per server instance at a time; later callers share its result. */
let refreshing: Promise<RefreshOut> | null = null;

async function downloadTaf(ctx: Ctx): Promise<RefreshOut> {
  const info: TafSnapshot = await fetchLatest();
  if (!info.count) return { error: `Đài TAF (${info.source}) không trả bản TAF nào — thử lại sau ít phút.` };
  const awc = await fillFromAwc(info);
  await setJson(ctx, CACHE_KEY, info);
  return {
    ok: true,
    count: info.count ?? 0,
    active: info.active ?? 0,
    datetime: info.datetime ?? "",
    slots: info.slots ?? [],
    fetched_at: info.fetched_at ?? null,
    awc,
  };
}

export const routes: Routes = {
  "GET /api/taf/status": async (ctx) => {
    const s = await tafSummary(ctx).catch(() => null);
    if (s && s.active != null) {
      return { count: s.count, active: s.active, datetime: s.datetime, fetched_at: s.fetched_at, awc: s.awc ?? null };
    }
    const data = await getJson<TafCache>(ctx, CACHE_KEY, emptyCache());
    const tafs = data.tafs || {};
    return {
      count: data.count ?? 0,
      active:
        data.active ??
        Object.values(tafs).filter((t) => !(t as { nil?: boolean })?.nil).length,
      datetime: data.datetime ?? "",
      fetched_at: data.fetched_at ?? null,
      awc: data.awc ?? null,
    };
  },

  // ?auto=1: lượt tự nạp định kỳ. Bộ TAF vừa được tải (bởi tab/người khác) thì trả lại luôn.
  "GET /api/taf/refresh": async (ctx) => {
    try {
      const auto = ctx.params.get("auto") === "1";
      const saved = await tafSummary(ctx).catch(() => null);
      if (saved && saved.active != null && tafReusable(saved.fetched_at, Date.now(), auto)) {
        return { ok: true, reused: true, count: saved.count, active: saved.active, datetime: saved.datetime, slots: saved.slots ?? [], fetched_at: saved.fetched_at, awc: saved.awc ?? null };
      }
      if (!refreshing) refreshing = downloadTaf(ctx).finally(() => { refreshing = null; });
      return await refreshing;
    } catch (exc) {
      return { error: (exc as Error)?.message ?? String(exc) };
    }
  },
};

export const jobs: Jobs = {};

// ---- /api/wx/radar, /api/wx/storms, /api/wx/download (wx_overlay.py port) ----
import {
  RAINVIEWER_JSON, UA_HEADERS, JTWC_RSS, JMA_UA_HEADERS, JMA_TARGET, jmaFcstUrl,
  parseKmzUrls, kmlFeatures, todayFeatures,
} from "../port/wx_overlay";
import { unzipSync, strFromU8 } from "fflate";
import { jmaCode, jmaStorm, jtwcStorms, mergeStorms, type Storm } from '../port/storms';

import { sigmetItems } from "../port/sigmet";
import { svAiracCycle, svParseInit, SV_DEFAULT_BASE, type SvConfig } from "../port/skyvector";
const SV_TTL_MS = 3_600_000;
let svCacheAt = 0;
let svCache: SvConfig | null = null;
const AWC_ISIGMET = "https://aviationweather.gov/api/data/isigmet?format=json";
const SIGMET_TTL_MS = 180_000;
let sigmetCacheAt = 0;
let sigmetCache: unknown = null;
let stormsCacheAt = 0;
let stormsCache: unknown = null;
const STORM_TTL_MS = 300_000;

type StormResult = { features: unknown[]; storms: Storm[]; source: string; warning?: string | undefined };
type Getter = (url: string) => Promise<Response>;
const directGet: Getter = (url) => fetch(url, { headers: UA_HEADERS, signal: AbortSignal.timeout(12000) });
/** Trợ lý PC trên mạng văn phòng tải hộ khi navy.mil chặn máy chủ. */
function pcGetter(ctx: Ctx): Getter {
  const t = pcTransport(ctx);
  return (url) => t({ session: "jtwc", method: "GET", url, headers: { ...(UA_HEADERS as Record<string, string>) }, timeoutMs: 25000 });
}
async function fetchJtwcStorms(get: Getter = directGet, source = "JTWC"): Promise<StormResult> {
  const rssRes = await get(JTWC_RSS);
  if (!rssRes.ok) throw new Error(`JTWC RSS ${rssRes.status}`);
  const rss = await rssRes.text();
  const storms = jtwcStorms(rss);
  const kmzUrls = parseKmzUrls(rss);
  const features: unknown[] = [];
  await Promise.all(kmzUrls.slice(0, 16).map(async (url) => {
    try {
      const r = await get(url);
      if (!r.ok) return;
      const buf = new Uint8Array(await r.arrayBuffer());
      const files = unzipSync(buf);
      const kmlName = Object.keys(files).find((n) => n.toLowerCase().endsWith(".kml"));
      if (!kmlName) return;
      const kml = strFromU8(files[kmlName] as Uint8Array);
      const feats = todayFeatures(kmlFeatures(kml));
      features.push(...feats);
    } catch {
      // một storm lỗi không chặn các storm khác
    }
  }));
  return { features, storms, source, warning: kmzUrls.length && !features.length ? 'Không tải được bản đồ JTWC' : undefined };
}

async function fetchJmaStorms(): Promise<StormResult> {
  const r = await fetch(JMA_TARGET, { headers: JMA_UA_HEADERS, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`JMA ${r.status}`);
  const targets = (await r.json()) as Array<Record<string, unknown>>;
  const features: unknown[] = [];
  const storms: Storm[] = [];
  let failed = 0;
  await Promise.all(targets.map(async (t) => {
    const code = jmaCode(t);
    if (!code) { failed++; return; }
    try {
      const fr = await fetch(jmaFcstUrl(code), { headers: JMA_UA_HEADERS, signal: AbortSignal.timeout(12000) });
      if (!fr.ok) { failed++; return; }
      const fcst = (await fr.json()) as Array<Record<string, unknown>>;
      const parsed = jmaStorm(fcst, t);
      features.push(...parsed.features);
      storms.push(parsed.storm);
      if (!parsed.features.length) failed++;
    } catch {
      failed++;
    }
  }));
  return { features, storms, source: "JMA", warning: failed ? 'Một số bản tin bão JMA chưa tải được' : undefined };
}

async function stormsPayload(force: boolean, ctx?: Ctx) {
  const now = Date.now();
  if (!force && stormsCache && now - stormsCacheAt < STORM_TTL_MS) return stormsCache;
  let out: StormResult;
  try {
    out = await fetchJtwcStorms();
  } catch (e) {
    out = { features: [], storms: [], source: 'JTWC', warning: String((e as Error).message) };
  }
  if (!out.features.length && ctx) {
    try {
      const viaPc = await fetchJtwcStorms(pcGetter(ctx), "JTWC (qua trợ lý PC)");
      if (viaPc.features.length || viaPc.storms.length >= out.storms.length) out = viaPc;
    } catch {
      // trợ lý PC offline/lỗi → rơi tiếp xuống JMA
    }
  }
  if (!out.features.length) {
    try {
      const jma = await fetchJmaStorms();
      out = { ...jma, storms: mergeStorms(out.storms, jma.storms), warning: jma.warning || (out.storms.length && !jma.features.length ? out.warning || 'Có cảnh báo bão, chưa tải được bản đồ' : undefined) };
    } catch (e) {
      out.warning = `Chưa tải được bản đồ bão: ${String((e as Error).message)}`;
    }
  }
  const payload = { type: "FeatureCollection", ...out, error: !out.features.length && !out.storms.length && out.warning ? out.warning : undefined, at: new Date().toISOString() };
  stormsCache = payload;
  stormsCacheAt = now;
  return payload;
}

Object.assign(routes, {
  "GET /api/wx/radar": async () => {
    try {
      const r = await fetch(RAINVIEWER_JSON, { headers: UA_HEADERS });
      if (!r.ok) throw new Error(`RainViewer ${r.status}`);
      return await r.json();
    } catch (exc) {
      return { error: String((exc as Error)?.message ?? exc) };
    }
  },

  "GET /api/wx/storms": async (ctx: Parameters<Routes[string]>[0]) => {
    const force = ctx.params.get("refresh") === "1";
    try {
      return await stormsPayload(force, ctx);
    } catch (exc) {
      return { features: [], storms: [], error: String((exc as Error)?.message ?? exc) };
    }
  },

  // SkyVector đổi edition theo chu kỳ AIRAC (28 ngày); edition cũ trả 404 làm
  // bản đồ NOTAM trắng. Lấy edition/tile server hiện hành từ SkyVector.
  "GET /api/map/skyvector": async (ctx: Parameters<Routes[string]>[0]) => {
    const force = ctx.params.get("refresh") === "1";
    if (!force && svCache && Date.now() - svCacheAt < SV_TTL_MS) return { ...svCache, source: "skyvector" };
    try {
      const r = await fetch("https://skyvector.com/api/init?c=302", { headers: UA_HEADERS, signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw new Error(`SkyVector ${r.status}`);
      const cfg = svParseInit(await r.json());
      if (!cfg) throw new Error("SkyVector: không đọc được edition");
      svCache = cfg;
      svCacheAt = Date.now();
      return { ...cfg, source: "skyvector" };
    } catch (exc) {
      const error = String((exc as Error)?.message ?? exc);
      if (svCache) return { ...svCache, source: "cache", warning: error };
      return { base: SV_DEFAULT_BASE, edition: svAiracCycle(Date.now()), source: "airac", warning: error };
    }
  },

  // SIGMET quốc tế (TS/TURB/ICE/MTW/TC/VA) từ NOAA AWC, đã có sẵn đa giác.
  "GET /api/wx/sigmet": async (ctx: Parameters<Routes[string]>[0]) => {
    const force = ctx.params.get("refresh") === "1";
    if (!force && sigmetCache && Date.now() - sigmetCacheAt < SIGMET_TTL_MS) return sigmetCache;
    try {
      const r = await fetch(AWC_ISIGMET, { headers: UA_HEADERS, signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(`AWC SIGMET ${r.status}`);
      const items = sigmetItems(await r.json(), Math.floor(Date.now() / 1000));
      sigmetCache = { items, source: "NOAA AWC", at: new Date().toISOString() };
      sigmetCacheAt = Date.now();
      return sigmetCache;
    } catch (exc) {
      const error = String((exc as Error)?.message ?? exc);
      if (sigmetCache) return { ...(sigmetCache as Record<string, unknown>), warning: "Chưa làm mới được SIGMET: " + error };
      return { items: [], error };
    }
  },

  // Trình duyệt tự tải RSS + KMZ JTWC (navy.mil cho phép) khi máy chủ bị chặn;
  // máy chủ chỉ giải nén/đọc KML giống hệt luồng JTWC gốc.
  "POST /api/wx/storms-kmz": async (ctx: Parameters<Routes[string]>[0]) => {
    const body = await ctx.json();
    const rss = String(body["rss"] ?? "");
    const list = ((body["kmz"] as unknown[]) ?? []).map(String).slice(0, 16);
    const features: unknown[] = [];
    for (const b64 of list) {
      try {
        const bin = atob(b64);
        const buf = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        const files = unzipSync(buf);
        const kmlName = Object.keys(files).find((n) => n.toLowerCase().endsWith(".kml"));
        if (!kmlName) continue;
        features.push(...todayFeatures(kmlFeatures(strFromU8(files[kmlName] as Uint8Array))));
      } catch { /* bỏ qua bão lỗi */ }
    }
    const payload = { type: "FeatureCollection", features, storms: jtwcStorms(rss), source: "JTWC", at: new Date().toISOString() };
    if (features.length) { stormsCache = payload; stormsCacheAt = Date.now(); }
    return payload;
  },

  // Port of web.py "/api/wx/download" → start_wx_download(): trả {id} rồi job
  // "wx_download" chạy trong /api/stream. Các đài MET mở được từ internet nên
  // server tự tải trực tiếp (metwx.download), lưu PDF vào store "pibwx/".
  "POST /api/wx/download": async (ctx: Parameters<Routes[string]>[0]) => {
    const payload = await ctx.json();
    const callsigns = ((payload["callsigns"] as unknown[]) ?? []).map((x) => String(x).trim().toUpperCase()).filter(Boolean);
    if (!callsigns.length) return { error: "Chưa có số hiệu chuyến bay nào trong cột PIB/WX." };
    const sites = ((payload["sites"] as unknown[]) ?? []).map(String).filter(Boolean);
    return {
      id: jobId("wx_download", {
        callsigns,
        sites,
        overwrite: Boolean(payload["overwrite"]),
        max_age_h: Number(payload["max_age_h"]) || 8.0,
      }),
    };
  },
});

export const wxJobs: Jobs = {
  // Port of web.py start_wx_download().work(): stream từng dòng tiến trình rồi
  // kết thúc bằng {type:"end", code, elapsed, ok, skipped, failed, missing,
  // files, folder} — đúng shape trang gốc đang đọc.
  wx_download: async (params, emit, ctx) => {
    const t0 = Date.now();
    const want = ((params["callsigns"] as string[]) ?? []).map((c) => c.trim().toUpperCase()).filter(Boolean);
    const sites = ((params["sites"] as string[]) ?? []).filter(Boolean);
    const overwrite = Boolean(params["overwrite"]);
    const maxAgeH = Number(params["max_age_h"]) || 8.0;
    const use = sites.length ? sites : [...DEFAULT_ORDER];
    const day = new Date();
    const dd = `${String(day.getUTCDate()).padStart(2, "0")}/${String(day.getUTCMonth() + 1).padStart(2, "0")}/${day.getUTCFullYear()}`;
    emit({
      type: "line",
      text: `▶ ${want.length} chuyến · ngày ${dd} · chỉ nhận file upload trong ${maxAgeH}h qua · đài: ${use.map((s) => SITES[s]?.name ?? s).join(", ")}`,
    });

    let res: WxResult;
    try {
      res = await metwxDownload(want, {
        sites: use,
        overwrite,
        maxAgeH,
        onProgress: (text, cs) => emit({ type: "line", text: `  ${text}`, found: cs || undefined }),
        transport: pcTransport(ctx),
        credentials: parseMetCredentials(process.env.MET_ACCOUNTS_JSON),
        // Không dùng lại file cũ — luôn tải bản mới.
        hasFile: async () => false,
      });
    } catch (exc) {
      emit({ type: "line", text: `✗ ${(exc as Error)?.message ?? exc}`, cls: "bad" });
      emit({ type: "end", code: 1, elapsed: (Date.now() - t0) / 1000, ok: 0, skipped: 0, failed: want.length, missing: want });
      return;
    }

    // Lưu PDF vào store "pibwx/" (thay ổ đĩa data/pibwx của bản PC).
    const savedMeta: Array<{ callsign: string; filename: string }> = [];
    const pcCopies: { name: string; bytes: Uint8Array }[] = [];
    for (const s of res.saved) {
      try {
        await putFile(ctx, `pibwx/${safeFilename(s.filename)}`, s.bytes, "application/pdf");
        savedMeta.push({ callsign: s.callsign, filename: s.filename });
        pcCopies.push({ name: safeFilename(s.filename), bytes: s.bytes });
      } catch (exc) {
        emit({ type: "line", text: `✗ ${s.callsign}: không lưu được ${s.filename} — ${(exc as Error)?.message ?? exc}`, cls: "bad" });
        res.missing.push(s.callsign);
      }
    }

    if (pcCopies.length) {
      const { queueFilesToPc } = await import("./pc.server");
      const dest = await queueFilesToPc(ctx, "pibwx", pcCopies).catch(() => null);
      emit({ type: "line", text: dest ? `💾 lưu ${pcCopies.length} file WX về máy: ${dest}` : "· trợ lý PC chưa bật — chưa lưu được file về ổ D/C", cls: dest ? undefined : "bad" });
    }
    for (const cs of res.missing) emit({ type: "line", text: `✗ ${cs}: chưa phát hành WX`, cls: "bad" });
    for (const e of res.errors.slice(0, 10)) emit({ type: "line", text: `! ${e}`, cls: "bad" });

    // Một file chỉ xuất hiện một lần dù nhiều site được thử.
    const seen = new Map<string, { callsign: string; filename: string; new: boolean; source: string }>();
    for (const s of savedMeta) seen.set(s.filename.toLowerCase(), { ...s, new: true, source: "wx" });
    for (const s of res.skipped) {
      const k = s.filename.toLowerCase();
      if (!seen.has(k)) seen.set(k, { ...s, new: false, source: "wx" });
    }
    emit({
      type: "end",
      code: res.missing.length ? 2 : 0,
      elapsed: (Date.now() - t0) / 1000,
      ok: savedMeta.length,
      skipped: res.skipped.length,
      failed: res.missing.length,
      missing: res.missing,
      files: [...seen.values()],
      folder: "pibwx",
    });
  },
};

Object.assign(jobs, wxJobs);
