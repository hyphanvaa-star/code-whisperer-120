import type { Ctx, Jobs, Routes } from "../types";
import { isAdmin } from "../store.server";
import { airportTz } from "../port/airport_tz";
import { IATA_ICAO } from "../port/limits_check";
import iataIcao from "../data/iata-icao.json";
import { classifyDocPage, cleanDocCond, DOC_BODY_MAX, DOC_RULE_KINDS, docPageHash, rulesNeedingReview } from "../port/airport_docs";

// Airport document library (Jeppesen/AIP chart packs) and the admin-approved rules that drive warnings.
// Reads run as the signed-in dispatcher under RLS; every write re-checks admin here as well.
const BUCKET = "airport-docs", SOURCE = "jeppesen", PAGE = 60;
const icaoOf = (v: unknown) => { const s = String(v ?? "").trim().toUpperCase(); return /^[A-Z]{4}$/.test(s) ? s : ""; };
const fail = (e: { message: string } | null) => { if (e) throw new Error(e.message); };
async function needAdmin(ctx: Ctx) { if (!await isAdmin(ctx)) throw new Error("Chỉ Admin được sửa Airport Docs."); }
function tzMin(icao: string): number | null {
  const m = /^(-?)(\d{2}):(\d{2})$/.exec(airportTz(icao));
  return m ? (m[1] ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : null;
}
const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]+/g, "");

export const SUGGEST_SCHEMA = {
  type: "object", additionalProperties: false, required: ["items"],
  properties: { items: { type: "array", items: {
    type: "object", additionalProperties: false,
    required: ["page", "title", "quote", "severity", "roles", "lt_from", "lt_to", "types", "valid_to"],
    properties: {
      page: { type: "integer" }, title: { type: "string" }, quote: { type: "string" },
      severity: { type: "string", enum: ["red", "amber"] },
      roles: { type: "array", items: { type: "string", enum: ["DEP", "ARR", "ALT", "ERA"] } },
      lt_from: { type: "string" }, lt_to: { type: "string" },
      types: { type: "array", items: { type: "string" } }, valid_to: { type: "string" },
    },
  } } },
} as const;
export const SUGGEST_PROMPT = `You read airport chart-pack text pages (Jeppesen airport briefing, noise abatement, works/restrictions, airport diagram notes) for an airline flight dispatcher (Airbus A320/A321/A330 fleet).
List only items a dispatcher must know when PLANNING a flight to/from this airport: operating hours and curfews, night restrictions, aircraft type/size/weight/wingspan limits, runway or taxiway closures and works with dates, no ATC tower / CTAF only, pilot-activated lighting, special crew/operator authorisation, language limits, towing requirements, slot/PPR requirements.
Skip routine cockpit procedures (radio phraseology, taxi speeds, comm-failure routes, squawk, RNAV details).
For each item: "page" = the page number given in the input; "title" = one short Vietnamese sentence (max 90 characters, keep aviation terms in English); "quote" = an exact, contiguous sentence copied verbatim from that page (max 300 characters) that supports it; "severity" = "red" only for a hard prohibition/closure, otherwise "amber"; "roles" = the airport roles it concerns (empty = all); "lt_from"/"lt_to" = local-time window as HHMM when the text states one, else ""; "types" = aircraft types named (e.g. "A330"), else []; "valid_to" = last valid day YYYY-MM-DD when the text states an end date, else "".
Never invent content. If nothing qualifies, return an empty list. At most 12 items.`;

export const routes: Routes = {
  "GET /api/airport-docs": async ctx => {
    const page = Math.max(0, Math.min(1000, Number(ctx.params.get("page")) || 0));
    const q = (ctx.params.get("q") || "").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 4);
    let query = ctx.supabase.from("airport_docs").select("icao,source,pages,bytes,uploaded_at,sha256", { count: "exact" }).order("icao");
    if (q) query = query.ilike("icao", q + "%");
    const { data, error, count } = await query.range(page * PAGE, page * PAGE + PAGE - 1);
    fail(error);
    const ids = (data || []).map(r => r.icao);
    const rules = ids.length ? await ctx.supabase.from("airport_doc_rules").select("icao,status").in("icao", ids).limit(5000) : { data: [], error: null };
    fail(rules.error);
    const tally: Record<string, Record<string, number>> = {};
    for (const r of rules.data || []) { const t = tally[r.icao] || (tally[r.icao] = {}); t[r.status] = (t[r.status] || 0) + 1; }
    return { rows: (data || []).map(r => ({ icao: r.icao, source: r.source, pages: r.pages, bytes: r.bytes, uploaded_at: r.uploaded_at, ready: !!r.sha256, rules: tally[r.icao] || {} })),
      total: count || 0, page, page_size: PAGE, admin: await isAdmin(ctx) };
  },
  "GET /api/airport-docs/pages": async ctx => {
    const icao = icaoOf(ctx.params.get("icao"));
    if (!icao) throw new Error("Mã sân không hợp lệ.");
    const { data: doc, error } = await ctx.supabase.from("airport_docs").select("id,icao,source,path,pages,bytes,uploaded_at").eq("icao", icao).order("uploaded_at", { ascending: false }).limit(1).maybeSingle();
    fail(error);
    const admin = await isAdmin(ctx);
    const rules = await ctx.supabase.from("airport_doc_rules").select("*").eq("icao", icao).order("page").limit(500);
    fail(rules.error);
    if (!doc) return { found: false, icao, admin, rules: rules.data || [], pages: [] };
    const pages = await ctx.supabase.from("airport_doc_pages").select("page,kind,chart_id,title,eff").eq("doc_id", doc.id).order("page").limit(2000);
    fail(pages.error);
    const signed = await ctx.supabase.storage.from(BUCKET).createSignedUrl(doc.path, 3600);
    return { found: true, icao, admin, doc: { source: doc.source, pages: doc.pages, bytes: doc.bytes, uploaded_at: doc.uploaded_at },
      url: signed.data?.signedUrl || "", pages: pages.data || [], rules: admin ? rules.data || [] : (rules.data || []).filter(r => r.status === "approved" || r.status === "review") };
  },
  "GET /api/airport-docs/search": async ctx => {
    const icao = icaoOf(ctx.params.get("icao")), q = (ctx.params.get("q") || "").trim().slice(0, 60);
    if (!icao || q.length < 2) return { hits: [] };
    const like = "%" + q.replace(/[\\%_]/g, m => "\\" + m) + "%";
    const { data, error } = await ctx.supabase.from("airport_doc_pages").select("page,kind,chart_id,title,body").eq("icao", icao).ilike("body", like).order("page").limit(40);
    fail(error);
    const low = q.toLowerCase();
    return { hits: (data || []).map(r => {
      const at = r.body.toLowerCase().indexOf(low), from = Math.max(0, at - 70);
      return { page: r.page, kind: r.kind, chart_id: r.chart_id, title: r.title, snippet: r.body.slice(from, at + q.length + 90).replace(/\s+/g, " ") };
    }) };
  },
  "GET /api/airport-docs/page": async ctx => {
    const icao = icaoOf(ctx.params.get("icao")), page = Number(ctx.params.get("page"));
    if (!icao || !Number.isInteger(page)) throw new Error("Trang không hợp lệ.");
    const { data, error } = await ctx.supabase.from("airport_doc_pages").select("page,kind,chart_id,title,eff,body").eq("icao", icao).eq("page", page).limit(1).maybeSingle();
    fail(error);
    return { page: data };
  },
  // Rules that can raise a warning, for the whole catalogue: small by design (admin-approved only).
  "GET /api/airport-docs/active": async ctx => {
    const { data, error } = await ctx.supabase.from("airport_doc_rules").select("id,icao,title,severity,cond,status,chart_id,page").in("status", ["approved", "review"]).order("icao").limit(5000);
    fail(error);
    const tz: Record<string, number | null> = {};
    for (const r of data || []) if (!(r.icao in tz)) tz[r.icao] = tzMin(r.icao);
    // Flight Planning cells often hold IATA codes: send the IATA spellings of the airports that have rules.
    const iata: Record<string, string> = {};
    for (const table of [iataIcao as Record<string, string>, IATA_ICAO]) for (const [k, v] of Object.entries(table)) if (v in tz) iata[k] = v;
    return { rules: data || [], tz, iata };
  },
  "POST /api/airport-docs/rule": async ctx => {
    await needAdmin(ctx);
    const b = await ctx.json(), icao = icaoOf(b["icao"]), title = String(b["title"] ?? "").trim().slice(0, 200);
    const status = String(b["status"] ?? "approved"), severity = b["severity"] === "red" ? "red" : "amber";
    if (!icao || !title) throw new Error("Thiếu mã sân hoặc nội dung.");
    if (!["suggested", "approved", "ignored"].includes(status)) throw new Error("Trạng thái không hợp lệ.");
    const page = Number.isInteger(b["page"]) && Number(b["page"]) > 0 ? Number(b["page"]) : null;
    let chart_id = "", page_hash = "";
    if (page) {
      const src = await ctx.supabase.from("airport_doc_pages").select("chart_id,hash").eq("icao", icao).eq("page", page).limit(1).maybeSingle();
      fail(src.error);
      if (!src.data) throw new Error("Trang " + page + " không có trong tài liệu của " + icao + ".");
      chart_id = src.data.chart_id; page_hash = src.data.hash;
    }
    const row = { icao, title, quote: String(b["quote"] ?? "").trim().slice(0, 1000), page, chart_id, page_hash, severity, status,
      cond: cleanDocCond(b["cond"]) as never, updated_by: ctx.userId, updated_at: new Date().toISOString() };
    const id = typeof b["id"] === "string" && /^[0-9a-f-]{36}$/.test(b["id"]) ? b["id"] : "";
    const res = id ? await ctx.supabase.from("airport_doc_rules").update(row).eq("id", id).select("*").maybeSingle()
      : await ctx.supabase.from("airport_doc_rules").insert(row).select("*").maybeSingle();
    fail(res.error);
    if (!res.data) throw new Error("Không lưu được quy tắc.");
    return { rule: res.data };
  },
  "POST /api/airport-docs/rule/delete": async ctx => {
    await needAdmin(ctx);
    const id = String((await ctx.json())["id"] ?? "");
    if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error("Quy tắc không hợp lệ.");
    fail((await ctx.supabase.from("airport_doc_rules").delete().eq("id", id)).error);
    return { ok: true };
  },
  // Admin asks for candidates from one airport's text pages; results are stored as "suggested" and never alert.
  "POST /api/airport-docs/suggest": async ctx => {
    await needAdmin(ctx);
    const icao = icaoOf((await ctx.json())["icao"]);
    if (!icao) throw new Error("Mã sân không hợp lệ.");
    const { data: pages, error } = await ctx.supabase.from("airport_doc_pages").select("page,kind,chart_id,body,hash").eq("icao", icao).in("kind", DOC_RULE_KINDS).order("page").limit(60);
    fail(error);
    let budget = 60000;
    const use = (pages || []).filter(p => p.body.length > 200 && (p.kind !== "airport" || /INFORMATION|NOTE|RESTRICT|CLOSED|PROHIBIT|NOT AVAILABLE/i.test(p.body)))
      .filter(p => { const take = Math.min(p.body.length, 7000); if (budget < take) return false; budget -= take; return true; });
    if (!use.length) return { added: 0, note: "Sân này không có trang chữ nào để gợi ý." };
    const input = use.map(p => `=== PAGE ${p.page} (${p.kind} ${p.chart_id}) ===\n${p.body.slice(0, 7000)}`).join("\n\n");
    const { streamResponse, GatewayError, RateLimitError, PaymentRequiredError } = await import("@lovable.dev/ai-gateway");
    let text = "";
    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra", instructions: SUGGEST_PROMPT,
        input: [{ role: "user", content: `Airport ${icao}. Return JSON.\n\n${input}` }],
        text: { format: { type: "json_schema", name: "airport_doc_suggestions", schema: SUGGEST_SCHEMA, strict: true } },
      });
      for await (const ev of stream) if (ev.type === "response.output_text.delta") text += ev.delta;
    } catch (exc) {
      if (exc instanceof RateLimitError) return { error: "Hết hạn mức AI, thử lại sau." };
      if (exc instanceof PaymentRequiredError) return { error: "Hết credit AI — cần nạp thêm." };
      if (exc instanceof GatewayError) { console.error("airport docs suggest", exc.code, exc.httpStatus, exc.ids); return { error: "AI lỗi: " + String(exc.message).slice(0, 200) }; }
      throw exc;
    }
    let items: Record<string, unknown>[] = [];
    try { const parsed = JSON.parse(text) as { items?: unknown }; if (Array.isArray(parsed.items)) items = parsed.items as Record<string, unknown>[]; } catch { return { error: "AI trả về kết quả không đọc được, thử lại." }; }
    const byPage = new Map(use.map(p => [p.page, p]));
    const have = await ctx.supabase.from("airport_doc_rules").select("page,title").eq("icao", icao).limit(1000);
    fail(have.error);
    const seen = new Set((have.data || []).map(r => r.page + "|" + norm(r.title)));
    const rows = [];
    let dropped = 0;
    for (const it of items.slice(0, 12)) {
      const src = byPage.get(Number(it["page"])), title = String(it["title"] ?? "").trim().slice(0, 200), quote = String(it["quote"] ?? "").trim().slice(0, 600);
      // A candidate without a verbatim quote from its page is not shown: the admin must be able to check it against the source.
      if (!src || !title || norm(quote).length < 12 || !norm(src.body).includes(norm(quote))) { dropped++; continue; }
      if (seen.has(src.page + "|" + norm(title))) continue;
      seen.add(src.page + "|" + norm(title));
      rows.push({ icao, title, quote, page: src.page, chart_id: src.chart_id, page_hash: src.hash, severity: it["severity"] === "red" ? "red" : "amber",
        cond: cleanDocCond({ roles: it["roles"], lt_from: it["lt_from"], lt_to: it["lt_to"], types: it["types"], valid_to: it["valid_to"] }) as never, status: "suggested", updated_by: ctx.userId });
    }
    if (rows.length) fail((await ctx.supabase.from("airport_doc_rules").insert(rows)).error);
    return { added: rows.length, dropped, pages: use.length };
  },
  // Manual replace of one airport: signed upload straight to storage, then the page texts read in the browser.
  "POST /api/airport-docs/upload-url": async ctx => {
    await needAdmin(ctx);
    const icao = icaoOf((await ctx.json())["icao"]);
    if (!icao) throw new Error("Tên file phải là mã ICAO của sân, ví dụ UHMP.pdf.");
    // A fresh object name per upload keeps the current file readable until the new one is committed.
    const path = `${SOURCE}/${icao}-${Date.now().toString(36)}.pdf`;
    const signed = await ctx.supabase.storage.from(BUCKET).createSignedUploadUrl(path);
    if (signed.error || !signed.data) throw new Error(signed.error?.message || "Không tạo được đường tải lên.");
    return { path, url: signed.data.signedUrl, token: signed.data.token };
  },
  "POST /api/airport-docs/commit": async ctx => {
    await needAdmin(ctx);
    const b = await ctx.json(), icao = icaoOf(b["icao"]), path = String(b["path"] ?? "");
    const texts = Array.isArray(b["pages"]) ? b["pages"] as unknown[] : [];
    if (!icao || !path.startsWith(`${SOURCE}/${icao}-`) || !/\.pdf$/.test(path)) throw new Error("File tải lên không hợp lệ.");
    const start = Number(b["start"]) || 0, total = Number(b["total"]) || 0, last = b["last"] === true;
    if (texts.length > 60 || start < 0 || total < 1 || total > 3000 || start + texts.length > total) throw new Error("Lô trang không hợp lệ.");
    const old = await ctx.supabase.from("airport_docs").select("id,path").eq("icao", icao).eq("source", SOURCE).maybeSingle();
    fail(old.error);
    let docId = old.data?.id || "";
    if (start === 0) {
      const up = await ctx.supabase.from("airport_docs").upsert({ icao, source: SOURCE, path: old.data?.path || path, pages: old.data ? undefined : total, sha256: "", uploaded_by: ctx.userId } as never, { onConflict: "icao,source" }).select("id").single();
      fail(up.error); docId = up.data?.id || "";
    }
    if (!docId) throw new Error("Chưa bắt đầu tải tài liệu này.");
    const rows = texts.map((raw, i) => {
      const body = String(raw ?? "").replace(/\u0000/g, "").trim(), info = classifyDocPage(body);
      return { doc_id: docId, page: start + i + 1, icao, kind: info.kind, chart_id: info.chart_id, title: info.title, eff: info.eff, body: body.slice(0, DOC_BODY_MAX), hash: body ? docPageHash(body) : "" };
    });
    if (rows.length) fail((await ctx.supabase.from("airport_doc_pages").upsert(rows, { onConflict: "doc_id,page" })).error);
    if (!last) return { ok: true };
    fail((await ctx.supabase.from("airport_doc_pages").delete().eq("doc_id", docId).gt("page", total)).error);
    const hashes = await ctx.supabase.from("airport_doc_pages").select("hash").eq("doc_id", docId).limit(3000);
    fail(hashes.error);
    const rules = await ctx.supabase.from("airport_doc_rules").select("id,status,page_hash").eq("icao", icao).limit(1000);
    fail(rules.error);
    const stale = rulesNeedingReview(rules.data || [], (hashes.data || []).map(h => h.hash));
    if (stale.length) fail((await ctx.supabase.from("airport_doc_rules").update({ status: "review", updated_at: new Date().toISOString() }).in("id", stale)).error);
    fail((await ctx.supabase.from("airport_docs").update({ path, pages: total, bytes: Number(b["bytes"]) || 0, sha256: "manual", uploaded_by: ctx.userId, uploaded_at: new Date().toISOString() }).eq("id", docId)).error);
    if (old.data?.path && old.data.path !== path) await ctx.supabase.storage.from(BUCKET).remove([old.data.path]);
    return { ok: true, review: stale.length };
  },
  "POST /api/airport-docs/delete": async ctx => {
    await needAdmin(ctx);
    const icao = icaoOf((await ctx.json())["icao"]);
    const doc = await ctx.supabase.from("airport_docs").select("id,path").eq("icao", icao).eq("source", SOURCE).maybeSingle();
    fail(doc.error);
    if (!doc.data) return { ok: true };
    fail((await ctx.supabase.from("airport_docs").delete().eq("id", doc.data.id)).error);
    await ctx.supabase.storage.from(BUCKET).remove([doc.data.path]);
    return { ok: true };
  },
};
export const jobs: Jobs = {};
