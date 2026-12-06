import type { Jobs, Routes } from "../types";
import { getJson, setJson, isAdmin, resetToTeam, LAYERED_KEYS, PERSONAL_KEYS } from "../store.server";
import { jobId } from "../jobs";
import {
  defaultRuleData, cleanRuleData, preview as noticesPreview,
  pickNoticeFlights, selectNoticeSectors, noticeDuplicateGroups, type RuleRow,
} from "../port/notices";

// Port of web.py "/api/notices/*" endpoints. Rules are stored at app_settings
// key "notice_rules"; readable both as a bare array (saved by src/lib/notices.ts /
// settings.functions.ts) and as {rules:[...]} (web.py shape) for backward compat.
async function loadRules(ctx: Parameters<Routes[string]>[0]): Promise<RuleRow[]> {
  const raw = await getJson<unknown>(ctx, "notice_rules", null);
  if (Array.isArray(raw)) return raw as RuleRow[];
  if (raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).rules)) {
    return (raw as Record<string, unknown>).rules as RuleRow[];
  }
  return defaultRuleData();
}

export const routes: Routes = {
  "GET /api/notices/rules": async (ctx) => ({ rules: await loadRules(ctx), path: "notice_rules", admin: await isAdmin(ctx) }),

  /** Non-admin: drop private copy of a team table and follow the admin version again. */
  "POST /api/settings/reset": async (ctx) => {
    const body = (await ctx.json()) as { key?: string };
    const key = String(body.key || "");
    if (!LAYERED_KEYS.has(key)) return { error: "Bảng không hợp lệ." };
    if (!PERSONAL_KEYS.has(key) && (await isAdmin(ctx))) return { ok: true, admin: true };
    await resetToTeam(ctx, key);
    return { ok: true };
  },
  "GET /api/extra/cfg": async (ctx) => {
    const { normalizeExtraWxCfg, DEFAULT_EXTRA_WX } = await import("../port/extra_wx");
    return { ok: true, cfg: normalizeExtraWxCfg(await getJson<unknown>(ctx, "extra_wx_cfg", null)), def: DEFAULT_EXTRA_WX, admin: await isAdmin(ctx) };
  },
  "POST /api/extra/cfg": async (ctx) => {
    const { normalizeExtraWxCfg } = await import("../port/extra_wx");
    const body = (await ctx.json()) as { cfg?: unknown; reset?: boolean };
    if (body.reset) {
      if (await isAdmin(ctx)) await setJson(ctx, "extra_wx_cfg", null); else await resetToTeam(ctx, "extra_wx_cfg");
    } else await setJson(ctx, "extra_wx_cfg", normalizeExtraWxCfg(body.cfg));
    return { ok: true, cfg: normalizeExtraWxCfg(await getJson<unknown>(ctx, "extra_wx_cfg", null)) };
  },
  "GET /api/settings/scope": async (ctx) => ({ ok: true, admin: await isAdmin(ctx), uid: ctx.userId }),

  /** AFTN Address book: each account keeps its own copy (PERSONAL_KEYS), shared across that user's PCs. */
  "GET /api/aftn/book": async (ctx) => {
    const v = await getJson<{ text?: unknown } | null>(ctx, "aftn.book", null);
    return { ok: true, text: v && typeof v.text === "string" ? v.text : null };
  },
  "POST /api/aftn/book": async (ctx) => {
    const body = (await ctx.json()) as { text?: unknown };
    if (typeof body.text !== "string") return { error: "Danh bạ không hợp lệ." };
    if (body.text.length > 400_000) return { error: "Danh bạ quá lớn." };
    await setJson(ctx, "aftn.book", { text: body.text });
    return { ok: true };
  },

  /** Interface colour: each account keeps its own pick, so it follows the user to any PC. */
  "GET /api/ui/theme": async (ctx) => {
    const v = await getJson<{ tint?: unknown } | null>(ctx, "ui.theme", null);
    return { ok: true, tint: v && typeof v.tint === "string" ? v.tint : null };
  },
  "POST /api/ui/theme": async (ctx) => {
    const body = (await ctx.json()) as { tint?: unknown };
    if (typeof body.tint !== "string" || !/^[a-z0-9_-]{1,40}$/i.test(body.tint)) return { error: "Màu không hợp lệ." };
    await setJson(ctx, "ui.theme", { tint: body.tint });
    return { ok: true };
  },

  /** Airport time-zone corrections: one team copy, admin-only saves, used by every local→UTC conversion. */
  "GET /api/airport/tz": async (ctx) => {
    const { cleanTzOverrides } = await import("../port/airport_tz");
    const doc = await getJson<{ rows?: unknown } | null>(ctx, "airport.tz", null);
    return { ok: true, rows: cleanTzOverrides(doc?.rows), admin: await isAdmin(ctx) };
  },
  "POST /api/airport/tz": async (ctx) => {
    const { normTzOffset, withTzOverride } = await import("../port/airport_tz");
    const body = (await ctx.json()) as { icao?: unknown; utc?: unknown };
    const icao = String(body.icao ?? "").trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(icao)) return { error: "Mã ICAO không hợp lệ." };
    const raw = String(body.utc ?? "").trim();
    const off = raw ? normTzOffset(raw) : null;
    if (raw && !off) return { error: "Múi giờ không hợp lệ — nhập dạng +07:00, +5:30 hoặc -03:00." };
    const doc = await getJson<{ rows?: unknown } | null>(ctx, "airport.tz", null);
    const rows = withTzOverride(doc?.rows, icao, off);
    await setJson(ctx, "airport.tz", { rows });
    (await import("../airport_tz.server")).airportTzSaved(rows);
    return { ok: true, rows };
  },

  "POST /api/notices/rules": async (ctx) => {
    try {
      const body = await ctx.json();
      const rows = (body as Record<string, unknown>)["rules"];
      if (!Array.isArray(rows)) throw new Error("rules phải là danh sách");
      const cleaned = cleanRuleData(rows);
      await setJson(ctx, "notice_rules", cleaned);
      return { rules: cleaned, path: "notice_rules", ok: true };
    } catch (exc) {
      return { error: String((exc as Error).message || exc) };
    }
  },

  "GET /api/notices/preview": async (ctx) => {
    const { loadFlights } = await import("../core/gantts.server");
    const days = Number(ctx.params.get("days") || "1") || 1;
    const cs = (ctx.params.get("callsigns") || "").split(",").filter(Boolean);
    let flights = pickNoticeFlights(await loadFlights(days), cs);
    // Chuyến mới chưa có trong cache 5 phút → đọc lại FliteBrief ngay.
    if (cs.length && noticeMissingCallsigns(flights, cs)) flights = pickNoticeFlights(await loadFlights(days, true), cs);
    const rules = await loadRules(ctx);
    const lib = await noticeLibrary(ctx);
    const plan = noticesPreview(flights, rules, (title) => lib.has(normTitle(title)));
    let tot = 0, miss = 0;
    const byRule = new Map<string, number>();
    const missingFiles = new Map<string, number>();
    const rows = plan.map((fn) => {
      tot += fn.needs.length;
      miss += fn.needs.filter((n) => !n.found).length;
      for (const n of fn.needs) byRule.set(n.rule, (byRule.get(n.rule) ?? 0) + 1);
      for (const n of fn.needs.filter((n) => !n.found)) missingFiles.set(n.title, (missingFiles.get(n.title) ?? 0) + 1);
      return {
        sector_id: fn.flight.id,
        callsign: fn.flight.callsign,
        route: fn.flight.route,
        reg: fn.flight.reg,
        ac_type: fn.flight.ac_type || fn.flight.acft_type,
        attachment_count: fn.flight.attachment_count,
        files: fn.needs.map((n) => ({ title: n.title, rule: n.rule, found: n.found })),
      };
    });
    return {
      flights: flights.length,
      total_files: tot,
      found: tot - miss,
      missing: miss,
      library: lib.size,
      by_rule: [...byRule.entries()].sort((a, b) => b[1] - a[1]).map(([rule, count]) => ({ rule, count })),
      missing_files: [...missingFiles.entries()].sort((a, b) => b[1] - a[1]).map(([title, count]) => ({ title, count })),
      rows,
      duplicate_groups: noticeDuplicateGroups(flights),
    };
  },

  "POST /api/notices/attach": async (ctx) => {
    const body = await ctx.json();
    const callsigns = ((body["callsigns"] as unknown[]) ?? []).map(String).filter(Boolean);
    if (!callsigns.length) return { error: "Bảng đang trống." };
    return {
      id: jobId("notice_attach", {
        days: Number(body["days"] ?? 1) || 1,
        callsigns,
        sector_ids: (body["sector_ids"] as unknown[]) ?? [],
        force_existing: !!body["force_existing"],
      }),
    };
  },
};

type Ctx = Parameters<Routes[string]>[0];
const normTitle = (t: string) => String(t || "").replace(/\.pdf$/i, "").replace(/\s+/g, " ").trim().toLowerCase();

/** Thư mục file tạm của phiên đăng nhập hiện tại. */
function tmpDir(ctx: Ctx): string {
  return `notices-tmp/${ctx.userId}/${(ctx.sessionId || "nosession").replace(/[^a-zA-Z0-9-]/g, "")}`;
}

/** Tên chuẩn hoá → đường dẫn file trong kho (kho chung + file tạm của phiên này). */
async function noticeLibrary(ctx: Ctx): Promise<Map<string, string>> {
  const { listFiles } = await import("../store.server");
  const out = new Map<string, string>();
  // MEL/RegNotice vừa tách (riêng tài khoản) trước, kho chung/tạm ghi đè sau.
  for (const dir of [`regnotice/${ctx.userId}`, tmpDir(ctx), "notices"]) {
    const files = await listFiles(ctx, dir).catch(() => [] as Array<{ name: string }>);
    for (const f of files) {
      if (!/\.pdf$/i.test(f.name)) continue;
      const k = normTitle(f.name);
      out.set(k, `${dir}/${f.name}`);
      // VNA649 ↔ VN-A649 để luật {REG} luôn khớp.
      const m = /^vn-?a(\d{3})$/.exec(k);
      if (m) { out.set(`vna${m[1]}`, `${dir}/${f.name}`); out.set(`vn-a${m[1]}`, `${dir}/${f.name}`); }
    }
  }
  return out;
}

export const jobs: Jobs = {
  // Port of web.py notice attach: mỗi chuyến, mỗi file notice theo luật có sẵn
  // trong kho → upload lên FliteBrief rồi gắn vào sector (bỏ qua file đã gắn).
  notice_attach: async (params, emit, ctx) => {
    const t0 = Date.now();
    const end = (code: number, extra: Record<string, unknown>) =>
      emit({ type: "end", code, elapsed: (Date.now() - t0) / 1000, ...extra });
    const { fbRequest } = await import("@/lib/flitebrief.server");
    try {
      const r = await fbRequest("GET", "/webapi/sector/attachments/privileges");
      const d = r.ok ? ((await r.json()) as Record<string, unknown>) : {};
      if (!d["create"]) {
        emit({ type: "line", text: "✗ tài khoản FliteBrief không có quyền đính kèm", cls: "bad" });
        return end(1, { ok: 0, skipped: 0, failed: 0 });
      }
    } catch {
      emit({ type: "line", text: "✗ không đọc được quyền đính kèm FliteBrief", cls: "bad" });
      return end(1, { ok: 0, skipped: 0, failed: 0 });
    }
    const { loadFlights } = await import("../core/gantts.server");
    const { getFile } = await import("../store.server");
    const { uploadAndAttach } = await import("./briefing.server");
    let flights;
    try {
      flights = selectNoticeSectors(
        await (async () => {
          const d = Number(params["days"] ?? 1) || 1;
          const want = (params["callsigns"] as string[]) ?? [];
          const got = pickNoticeFlights(await loadFlights(d), want);
          return want.length && noticeMissingCallsigns(got, want) ? pickNoticeFlights(await loadFlights(d, true), want) : got;
        })(),
        params["sector_ids"] as unknown[],
      );
    } catch (e) {
      emit({ type: "line", text: `✗ ${e instanceof Error ? e.message : String(e)}`, cls: "bad" });
      return end(1, { ok: 0, skipped: 0, failed: 0 });
    }
    const rules = await loadRules(ctx);
    const lib = await noticeLibrary(ctx);
    const plan = noticesPreview(flights, rules, (title) => lib.has(normTitle(title)));
    const work: Array<{ f: (typeof flights)[number]; title: string; path: string }> = [];
    let skipped = 0;
    for (const fn of plan) {
      const have = new Set(fn.flight.attachments.flatMap((a) => [normTitle(a.title), normTitle(a.original_filename)]));
      for (const n of fn.needs) {
        const cand = [n.title, ...n.alt].find((t) => lib.has(normTitle(t)));
        if (!cand) continue;
        // FliteBrief tự ghi đè file cùng tên → đẩy lại bản mới cho đúng sector này.
        if (have.has(normTitle(cand))) skipped++;
        work.push({ f: fn.flight, title: cand, path: lib.get(normTitle(cand))! });
      }
    }
    emit({ type: "line", text: `▶ ${flights.length} chuyến · ${work.length} file cần add · ${skipped} ghi đè bản cũ` });
    let ok = 0, failed = 0;
    const cache = new Map<string, Uint8Array>();
    for (let i = 0; i < work.length; i++) {
      const w = work[i]!;
      const progress = (i + 1) / work.length;
      const label = `${w.f.callsign} ${w.f.route}`;
      try {
        let bytes = cache.get(w.path);
        if (!bytes) {
          const buf = await getFile(ctx, w.path);
          if (!buf?.byteLength) throw new Error("file rỗng trong kho");
          bytes = new Uint8Array(buf);
          cache.set(w.path, bytes);
        }
        const fname = w.path.split("/").pop()!;
        const res = await uploadAndAttach(w.f.id, bytes, fname, fname.replace(/\.pdf$/i, ""));
        if (!res.ok) throw new Error(res.error || "lỗi");
        ok++;
        emit({ type: "line", text: `✓ ${label} ← ${fname}`, progress });
      } catch (e) {
        failed++;
        emit({ type: "line", text: `✗ ${label} · ${w.title}: ${e instanceof Error ? e.message : String(e)}`, cls: "bad", progress });
      }
    }
    end(failed ? 2 : 0, { ok, skipped, failed });
  },

  // Port of web.py attach_auto: ghép file PIB/WX trong kho pibwx/ vào đúng
  // chuyến (theo callsign trong tên file) rồi upload + gắn lên FliteBrief.
  attach_auto: async (params, emit, ctx) => {
    const t0 = Date.now();
    const end = (code: number, extra: Record<string, unknown>) =>
      emit({ type: "end", code, elapsed: (Date.now() - t0) / 1000, ...extra });
    const digits = (s: string) => String(s || "").replace(/\D/g, "");
    const csOf = (name: string) => {
      const m = /VJC\s?(\d{2,4})/i.exec(name);
      if (m) return m[1]!;
      const d = /(\d{3,4})/.exec(name);
      return d ? d[1]! : "";
    };
    const { fbRequest } = await import("@/lib/flitebrief.server");
    try {
      const r = await fbRequest("GET", "/webapi/sector/attachments/privileges");
      const d = r.ok ? ((await r.json()) as Record<string, unknown>) : {};
      if (!d["create"]) {
        emit({ type: "line", text: "✗ tài khoản FliteBrief không có quyền đính kèm", cls: "bad" });
        return end(1, { ok: 0, skipped: 0, failed: 0 });
      }
    } catch {
      emit({ type: "line", text: "✗ không đọc được quyền đính kèm FliteBrief", cls: "bad" });
      return end(1, { ok: 0, skipped: 0, failed: 0 });
    }
    const { loadFlights, filterByWindow } = await import("../core/gantts.server");
    const { getFile, listFiles, removeFiles } = await import("../store.server");
    const { checkAgainstStd } = await import("../port/pibwx_time");
    const { uploadAndAttach } = await import("./briefing.server");
    const { attachSkipEvent } = await import("../port/pibwx_attach_state");
    const callsigns = (params["callsigns"] as string[]) ?? [];
    const wantDigits = new Set(callsigns.map(digits).filter(Boolean));
    const sectorIds = new Set(((params["sector_ids"] as unknown[]) ?? []).map(Number));
    let flights;
    try {
      // Khung chuẩn -6h/+24h quanh hiện tại: cùng callsign ở ngày khác bị loại.
      const all = filterByWindow(await loadFlights(Number(params["days"] ?? 1) || 1), 6, 24);
      flights = all.filter((f) => (sectorIds.size ? sectorIds.has(f.id) : wantDigits.has(digits(f.callsign))));
    } catch (e) {
      emit({ type: "line", text: `✗ ${e instanceof Error ? e.message : String(e)}`, cls: "bad" });
      return end(1, { ok: 0, skipped: 0, failed: 0 });
    }
    const byCs = new Map<string, typeof flights>();
    for (const f of flights) {
      const k = digits(f.callsign);
      if (k) byCs.set(k, [...(byCs.get(k) ?? []), f]);
    }
    // Chỉ dùng đúng các file vừa tải trong lần này — không bao giờ quét file cũ.
    const names = ((params["filenames"] as string[]) ?? []).filter(Boolean);
    // Dọn file tạm cũ (quá 2 giờ) còn sót lại.
    try {
      const stale = (await listFiles(ctx, "pibwx"))
        .filter((f) => Date.now() - new Date(String((f as { updated_at?: string }).updated_at || 0)).getTime() > 2 * 3600e3)
        .map((f) => `pibwx/${f.name}`);
      if (stale.length) await removeFiles(ctx, stale);
    } catch { /* ignore */ }
    if (!names.length) {
      emit({ type: "line", text: "· không có file PIB/WX mới nào vừa tải — không đính kèm file cũ" });
      return end(0, { ok: 0, skipped: 0, failed: 0 });
    }
    const done: string[] = [];
    const needRoute: Array<{ callsign: string; filename: string; kind: string }> = [];
    type Work = { f: (typeof flights)[number]; name: string; kind: string };
    const work: Work[] = [];
    let skipped = 0;
    for (const name of names) {
      if (!/\.pdf$/i.test(name)) continue;
      const kind = /^pib/i.test(name) ? "pib" : "wx";
      let cands = byCs.get(csOf(name)) ?? [];
      if (!cands.length) continue;
      if (cands.length > 1 && !sectorIds.size) {
        // Còn trùng trong khung -6/+24: chọn chuyến có STD gần hiện tại nhất.
        const now = Date.now();
        const sorted = [...cands].sort(
          (a, b) => Math.abs((a.std?.getTime() ?? now) - now) - Math.abs((b.std?.getTime() ?? now) - now),
        );
        const best = sorted[0]!;
        const second = sorted[1]!;
        // Nếu 2 chuyến cách nhau dưới 3h thì vẫn coi là mơ hồ, chờ chọn route.
        const gap = Math.abs((best.std?.getTime() ?? 0) - (second.std?.getTime() ?? 0));
        if (gap >= 3 * 3600e3) {
          emit({ type: "line", text: `· ${name}: trùng callsign — chọn ${best.callsign} ${best.route} (STD gần nhất)` });
          cands = [best];
        }
      }
      if (cands.length > 1 && !sectorIds.size) {
        needRoute.push({ callsign: cands[0]!.callsign, filename: name, kind });
        emit({
          type: "line", text: `⊘ ${name}: trùng callsign nhiều sector — chờ chọn route`,
          cls: "bad", need_route: true, filename: name, found: cands[0]!.callsign, doc_kind: kind,
        });
        continue;
      }
      const f = cands[0]!;
      const have = new Set(f.attachments.flatMap((a) => [normTitle(a.title), normTitle(a.original_filename)]));
      // PIB/WX: không ghi đè — chuyến đã có file cùng tên thì bỏ qua như cũ.
      if (have.has(normTitle(name))) {
        skipped++;
        // Đã có trên FliteBrief = ô đã xong: gửi cờ attached để bảng chuyển xanh, vòng lặp không tải lại.
        emit(attachSkipEvent(name, f.callsign, kind));
        continue;
      }
      work.push({ f, name, kind });
    }
    emit({ type: "line", text: `▶ ${work.length} file cần add · ${skipped} đã có sẵn · ${needRoute.length} chờ chọn route` });
    let ok = 0, failed = 0;
    const { extractText, getDocumentProxy } = await import("unpdf");
    for (let i = 0; i < work.length; i++) {
      const w = work[i]!;
      const progress = (i + 1) / work.length;
      const label = `${w.f.callsign} ${w.f.route}`;
      try {
        const buf = await getFile(ctx, `pibwx/${w.name}`);
        if (!buf?.byteLength) throw new Error("không thấy file vừa tải — hãy tải lại PIB/WX");
        done.push(w.name);
        // Đọc ngày giờ trong file: PIB lệch quá 8 tiếng, WX quá 6 tiếng so với STD thì bỏ qua.
        if (!w.f.std) throw new Error("chuyến chưa có STD — không kiểm được ngày giờ file, bỏ qua");
        let text = "";
        try {
          const pdf = await getDocumentProxy(new Uint8Array(buf.slice(0)));
          const r = await extractText(pdf, { mergePages: false });
          text = String(r.text[0] || "");
        } catch { /* đọc lỗi → text rỗng */ }
        const maxH = w.kind === "pib" ? 8 : 6;
        const chk = checkAgainstStd(text, w.f.std, maxH, w.kind === "pib" ? "pib" : "wx");
        if (!chk.ok) {
          const why = chk.nearest
            ? `${chk.field} ${chk.nearest.toISOString().slice(0, 16).replace("T", " ")}Z lệch ${chk.nearestH}h so với STD`
            : chk.reason || "không đọc được ngày giờ đầu trang";
          throw new Error(`BỎ QUA — ${why} (cho phép tối đa ${maxH}h)`);
        }
        emit({ type: "line", text: `· ${label}: ${chk.fields.map((f) => `${f.field}=${f.time.toISOString().slice(0, 16).replace("T", " ")}Z (lệch ${Math.round(f.deltaH * 100) / 100}h)`).join(" · ")} so với STD ${w.f.std.toISOString().slice(0, 16).replace("T", " ")}Z` });
        const res = await uploadAndAttach(w.f.id, new Uint8Array(buf), w.name, w.name.replace(/\.pdf$/i, ""));
        if (!res.ok) throw new Error(res.error || "lỗi");
        ok++;
        emit({ type: "line", text: `✓ ${label} ← ${w.name}`, progress, found: w.f.callsign, doc_kind: w.kind, attached: true, new: true });
      } catch (e) {
        failed++;
        emit({
          type: "line", text: `✗ ${label} · ${w.name}: ${e instanceof Error ? e.message : String(e)}`,
          cls: "bad", progress, found: w.f.callsign, doc_kind: w.kind, attached: false,
        });
      }
    }
    // Xong là xoá file tạm — không giữ lại để dùng lần sau.
    try { if (done.length) await removeFiles(ctx, done.map((n) => `pibwx/${n}`)); } catch { /* ignore */ }
    end(failed ? 2 : 0, { ok, skipped, failed, need_route: needRoute, refresh: ok > 0 });
  },
};

// POST /api/attach/auto (web.py _api_attach_auto): tự đính kèm PIB/WX vừa tải
// lên FliteBrief. File PDF nằm trong kho pibwx/ (server tải trực tiếp hoặc
// trợ lý PC gửi kèm sau khi tải về máy).
Object.assign(routes, {
  "POST /api/attach/auto": async (ctx: Parameters<Routes[string]>[0]) => {
    const body = await ctx.json();
    const callsigns = ((body["callsigns"] as unknown[]) ?? []).map(String).filter(Boolean);
    const filenames = ((body["filenames"] as unknown[]) ?? []).map(String).filter(Boolean);
    if (!callsigns.length && !filenames.length) return { error: "Bảng đang trống." };
    return {
      id: jobId("attach_auto", {
        days: Number(body["days"] ?? 1) || 1,
        callsigns,
        filenames,
        sector_ids: (body["sector_ids"] as unknown[]) ?? [],
      }),
    };
  },
});

// Port of web.py _api_notice_rule_file(): upload một PDF notice từ Rule Studio
// into store (web.py saves to the Notice folder on disk; here we keep it in
// the private bucket under notices/<safe-name>.pdf so Rule Studio can refer to
// it by title the same way).
Object.assign(routes, {
  "POST /api/notices/rule-file": async (ctx: Parameters<Routes[string]>[0]) => {
    const { putFile, listFiles, removeFiles } = await import("../store.server");
    const buf = await ctx.request.arrayBuffer();
    if (!buf.byteLength) return { error: "Không nhận được nội dung file" };
    if (buf.byteLength > 50 * 1024 * 1024) return { error: "File PDF quá lớn (> 50 MB)" };
    const header = ctx.request.headers.get("X-Filename") || "";
    const raw = header ? decodeURIComponent(header) : "notice.pdf";
    const safe = raw.replace(/[\\/:*?"<>|]/g, "_").trim() || "notice.pdf";
    const name = safe.toLowerCase().endsWith(".pdf") ? safe : `${safe}.pdf`;
    const title = name.replace(/\.pdf$/i, "");
    // Chỉ quản trị mới lưu vào kho chung của máy chủ (dùng cho cả đội).
    // Người khác: file tạm, chỉ dùng trong phiên đăng nhập hiện tại; đăng nhập lại là mất.
    const { data: isAdmin } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
    if (isAdmin) {
      await putFile(ctx, `notices/${name}`, buf, "application/pdf");
      return { ok: true, title, name, size: buf.byteLength, shared: true };
    }
    const dir = tmpDir(ctx);
    // Xoá file của các phiên đăng nhập cũ.
    try {
      const all = await listFiles(ctx, `notices-tmp/${ctx.userId}`);
      const stale: string[] = [];
      for (const e of all) {
        if (`notices-tmp/${ctx.userId}/${e.name}` === dir) continue;
        if (/\.pdf$/i.test(e.name)) { stale.push(`notices-tmp/${ctx.userId}/${e.name}`); continue; }
        const sub = await listFiles(ctx, `notices-tmp/${ctx.userId}/${e.name}`).catch(() => []);
        for (const f of sub) stale.push(`notices-tmp/${ctx.userId}/${e.name}/${f.name}`);
      }
      if (stale.length) await removeFiles(ctx, stale);
    } catch { /* ignore */ }
    await putFile(ctx, `${dir}/${name}`, buf, "application/pdf");
    return { ok: true, title, name, size: buf.byteLength, shared: false, temp: true,
      note: "File tạm — chỉ dùng trong phiên đăng nhập này, đăng xuất/đăng nhập lại sẽ mất (chỉ quản trị lưu lâu dài được)." };
  },
});

function noticeMissingCallsigns(flights: { callsign?: string }[], cs: string[]): boolean {
  const norm = (v: unknown) => String(v ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const have = new Set<string>();
  for (const f of flights) { const n = norm(f.callsign); have.add(n); have.add(n.replace(/^[A-Z]+/, "")); }
  return cs.some((c) => { const n = norm(c); return n && !have.has(n) && !have.has(n.replace(/^[A-Z]+/, "")); });
}
