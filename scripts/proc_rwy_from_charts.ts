// Rebuilds the SID/STAR ↔ RWY chart book from the stored Jeppesen pages: `bun scripts/proc_rwy_from_charts.ts [ICAO...]`
// Run after every chart load (`airport_docs_ingest.ts`). Reads SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY from the environment.
// Writes one app_settings row per airport (`notam.proc_rwy_chart:<ICAO>`); hand-entered and NOTAM-learned pairs are never touched.
import { createClient } from "@supabase/supabase-js";
import { airportRwyEnds, buildChartProcRwyBook, PROC_RWY_CHART_KEY, type ChartPage } from "../src/lib/tool/port/chart_proc_rwy";

const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing");
const db = createClient(url, key, { auth: { persistSession: false } });
const only = process.argv.slice(2).map(a => a.toUpperCase()).filter(a => /^[A-Z]{4}$/.test(a));

const pages: ChartPage[] = [];
for (let from = 0; ; from += 500) {
  let q = db.from("airport_doc_pages").select("icao,page,kind,body").in("kind", ["sid", "star"]).order("icao").order("page").range(from, from + 499);
  if (only.length) q = q.in("icao", only);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  pages.push(...((data ?? []) as ChartPage[]));
  if (!data || data.length < 500) break;
}
// "(ALL RWYS)" title blocks take the airport's runway ends from Airport Info (source fields plus hand edits).
const runways: Record<string, string[]> = {};
const allIcaos = [...new Set(pages.filter(p => /\(\s*ALL\s+(?:RWYS?|RUNWAYS?)/i.test(p.body ?? "")).map(p => p.icao))];
for (let i = 0; i < allIcaos.length; i += 40) {
  const { data, error } = await db.from("airport_profiles").select("icao,profile,overrides").in("icao", allIcaos.slice(i, i + 40));
  if (error) throw new Error(error.message);
  for (const r of (data ?? []) as Array<{ icao: string; profile: { fields?: Record<string, unknown> } | null; overrides: Record<string, unknown> | null }>) {
    const ends = airportRwyEnds({ ...(r.profile?.fields ?? {}), ...(r.overrides ?? {}) });
    if (ends.length) runways[r.icao] = ends;
  }
}
const { book, read, unread, dropped } = buildChartProcRwyBook(pages, runways);
const now = new Date().toISOString();
const rows = Object.entries(book).map(([icao, value]) => ({ key: `${PROC_RWY_CHART_KEY}:${icao}`, value, updated_at: now }));
for (let i = 0; i < rows.length; i += 50) {
  const { error } = await db.from("app_settings").upsert(rows.slice(i, i + 50) as never);
  if (error) throw new Error(error.message);
}
// Airports whose charts no longer give any pair lose their old row, so a withdrawn chart cannot keep warning.
const keep = new Set(rows.map(r => r.key));
const scope = only.length ? only.map(c => `${PROC_RWY_CHART_KEY}:${c}`) : null;
const { data: old, error: oldErr } = await db.from("app_settings").select("key").like("key", `${PROC_RWY_CHART_KEY}:%`).limit(5000);
if (oldErr) throw new Error(oldErr.message);
const stale = (old ?? []).map(r => String(r.key)).filter(k => !keep.has(k) && (!scope || scope.includes(k)));
if (stale.length) { const { error } = await db.from("app_settings").delete().in("key", stale); if (error) throw new Error(error.message); }
console.log(JSON.stringify({ allRwyAirports: allIcaos.length, withInventory: Object.keys(runways).length, pages: pages.length, read, unread, dropped, airports: rows.length, procs: rows.reduce((n, r) => n + Object.keys(r.value).length, 0), removed: stale.length }));
