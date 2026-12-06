import type { Ctx, Jobs, Routes } from "../types";
import { getJson, isAdmin, setJson } from "../store.server";
import { cleanProcRwyBook, learnProcRwy, normProcName, PROC_RWY_KEY, rwyList, type ProcKind, type ProcRwyBook } from "../port/proc_rwy";
import { mergeChartProcRwy, PROC_RWY_CHART_KEY } from "../port/chart_proc_rwy";

/** The hand-entered and NOTAM-learned book: the only part the app ever writes. */
async function loadOwnProcRwy(ctx: Ctx): Promise<ProcRwyBook> {
  return cleanProcRwyBook(await getJson<unknown>(ctx, PROC_RWY_KEY, {}).catch(() => ({})));
}

/** Chart pairs are one row per airport (`scripts/proc_rwy_from_charts.ts`), so a check reads only its own airports. */
async function loadChartProcRwy(ctx: Ctx, icaos: string[]): Promise<ProcRwyBook> {
  const codes = [...new Set(icaos.map(c => String(c ?? "").toUpperCase()).filter(c => /^[A-Z]{4}$/.test(c)))].slice(0, 200);
  if (!codes.length) return {};
  const { data, error } = await ctx.supabase.from("app_settings").select("key,value").in("key", codes.map(c => `${PROC_RWY_CHART_KEY}:${c}`));
  if (error) return {};
  const raw: Record<string, unknown> = {};
  for (const row of data ?? []) raw[String(row.key).slice(PROC_RWY_CHART_KEY.length + 1)] = row.value;
  const book = cleanProcRwyBook(raw);
  for (const apt of Object.values(book)) for (const e of Object.values(apt)) e.src = "chart";
  return book;
}

/** The book a check or the Procedures tab sees for these airports: hand entries, NOTAM-learned pairs and the chart pairs underneath. */
export async function loadProcRwy(ctx: Ctx, icaos: Array<string | null | undefined>): Promise<ProcRwyBook> {
  const codes = icaos.map(c => String(c ?? "").toUpperCase());
  const [own, chart] = await Promise.all([loadOwnProcRwy(ctx), loadChartProcRwy(ctx, codes).catch(() => ({}))]);
  return mergeChartProcRwy(own, chart);
}

/** Stores what a NOTAM check learned. Re-reads the book first so a concurrent hand edit is never overwritten. */
export async function saveLearnedProcRwy(ctx: Ctx, learned: ProcRwyBook, before: string): Promise<void> {
  if (JSON.stringify(learned) === before) return;
  const fresh = await loadOwnProcRwy(ctx);
  let changed = false;
  for (const [icao, apt] of Object.entries(learned)) {
    for (const [proc, e] of Object.entries(apt)) {
      if (e.src === "notam" && learnProcRwy(fresh, icao, [{ proc, rwys: e.rwys, kind: e.kind }], "notam", e.ref ?? "")) changed = true;
    }
  }
  if (changed) await setJson(ctx, PROC_RWY_KEY, fresh);
}

const icaoOf = (raw: unknown) => { const c = String(raw ?? "").toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) throw new Error("ICAO không hợp lệ"); return c; };

export const routes: Routes = {
  "GET /api/proc-rwy": async (ctx) => {
    const icao = icaoOf(ctx.params.get("icao"));
    const [book, admin] = await Promise.all([loadProcRwy(ctx, [icao]), isAdmin(ctx)]);
    const rows = Object.entries(book[icao] ?? {}).map(([proc, e]) => ({ proc, ...e })).sort((a, b) => a.kind.localeCompare(b.kind) || a.proc.localeCompare(b.proc));
    return { icao, rows, admin };
  },
  "POST /api/proc-rwy": async (ctx) => {
    if (!(await isAdmin(ctx))) throw new Error("Chỉ Admin được sửa bảng SID/STAR ↔ RWY.");
    const body = await ctx.json(), icao = icaoOf(body["icao"]);
    const proc = normProcName(String(body["proc"] ?? "")), rwys = rwyList(String(body["rwys"] ?? ""));
    const kind: ProcKind = body["kind"] === "STAR" ? "STAR" : body["kind"] === "SID" ? "SID" : "";
    if (!/^[A-Z]{2,10}\d{0,2}[A-Z]?$/.test(proc) || proc.length < 3) throw new Error("Tên SID/STAR không hợp lệ (ví dụ DALAP1A).");
    if (!kind) throw new Error("Chọn SID hoặc STAR.");
    if (!rwys.length) throw new Error("Nhập RWY, ví dụ 25L/R hoặc 07L 07R.");
    const book = await loadOwnProcRwy(ctx);
    learnProcRwy(book, icao, [{ proc, rwys, kind }], "manual");
    await setJson(ctx, PROC_RWY_KEY, book);
    return { ok: true };
  },
  "POST /api/proc-rwy/delete": async (ctx) => {
    if (!(await isAdmin(ctx))) throw new Error("Chỉ Admin được sửa bảng SID/STAR ↔ RWY.");
    const body = await ctx.json(), icao = icaoOf(body["icao"]), proc = normProcName(String(body["proc"] ?? ""));
    const book = await loadOwnProcRwy(ctx);
    if (!book[icao]?.[proc]) throw new Error("Dòng này lấy từ chart Jeppesen nên không xóa được; nhập tay cùng tên để thay RWY.");
    {
      delete book[icao][proc];
      if (!Object.keys(book[icao]).length) delete book[icao];
      await setJson(ctx, PROC_RWY_KEY, book);
    }
    return { ok: true };
  },
};
export const jobs: Jobs = {};
