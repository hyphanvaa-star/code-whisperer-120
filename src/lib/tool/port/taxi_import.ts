// Reads the quarterly "Planned Taxi-out Fuel" workbook into Taxi fuel table rows.
// Pure and browser-safe: takes raw sheet grids, never touches storage.

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const KEYS = ["oct", "nov", "dec"] as const;
const HEAD_SCAN_ROWS = 30;

export type TaxiImportRow = { airport: string; type: string; oct: string; nov: string; dec: string };
export type TaxiImport = {
  sheet: string;
  /** Every sheet that holds a readable taxi table, in workbook order. */
  sheets: string[];
  months: string[];
  rows: TaxiImportRow[];
  /** False when none of the three months is the current UTC month. */
  has_current: boolean;
};

type Grid = unknown[][];
type Table = { name: string; headRow: number; aptCol: number; typeCol: number; cols: Array<{ col: number; month: string }> };

const text = (v: unknown) => (v == null ? "" : String(v)).trim().toUpperCase();

function findTable(name: string, grid: Grid): Table | null {
  for (let r = 0; r < Math.min(HEAD_SCAN_ROWS, grid.length); r++) {
    const row = grid[r] || [];
    const cols: Table["cols"] = [];
    for (let c = 0; c < row.length; c++) {
      const m = text(row[c]).slice(0, 3);
      if (text(row[c]).length <= 9 && MONTHS.includes(m) && !cols.some((x) => x.month === m)) cols.push({ col: c, month: m });
    }
    if (cols.length < 3) continue;
    let aptCol = 0, typeCol = 1;
    for (let hr = Math.max(0, r - 2); hr <= r; hr++) {
      (grid[hr] || []).forEach((cell, c) => {
        const t = text(cell);
        if (/^(AIRPORT|APT|DEP|STATION)S?$/.test(t)) aptCol = c;
        else if (/TYPE/.test(t)) typeCol = c;
      });
    }
    return { name, headRow: r, aptCol, typeCol, cols };
  }
  return null;
}

/** Three month columns: the window holding the current month, else the last three. */
function window3(cols: Table["cols"], now: string): Table["cols"] {
  if (cols.length === 3) return cols;
  const at = cols.findIndex((c) => c.month === now);
  const start = at < 0 ? cols.length - 3 : Math.min(at, cols.length - 3);
  return cols.slice(start, start + 3);
}

function fuel(v: unknown): string {
  if (v == null || v === "") return "";
  const n = typeof v === "number" ? v : Number(String(v).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? String(Math.round(n)) : "";
}

export function taxiFromSheets(
  sheets: Array<[string, Grid]>,
  opts: { sheet?: string; now?: Date } = {},
): TaxiImport {
  const now = MONTHS[(opts.now ?? new Date()).getUTCMonth()]!;
  const tables = sheets.map(([name, grid]) => ({ table: findTable(name, grid), grid })).filter((t) => t.table) as Array<{ table: Table; grid: Grid }>;
  if (!tables.length) throw new Error("Không tìm thấy bảng có 3 cột tháng (ví dụ OCT / NOV / DEC) trong file Excel.");
  // Asked sheet wins; otherwise the sheet covering the current month, a plain 3-month sheet first, the later sheet on ties.
  const score = (t: Table) => (t.cols.some((c) => c.month === now) ? 2 : 0) + (t.cols.length === 3 ? 1 : 0);
  let pick = tables.find((t) => t.table.name === opts.sheet);
  if (!pick) for (const t of tables) if (!pick || score(t.table) >= score(pick.table)) pick = t;
  const { table, grid } = pick!;
  const cols = window3(table.cols, now);
  const rows: TaxiImportRow[] = [];
  const seen = new Set<string>();
  let apt = "";
  for (let r = table.headRow + 1; r < grid.length; r++) {
    const row = grid[r] || [];
    const gotApt = text(row[table.aptCol]);
    const kind = text(row[table.typeCol]);
    if (gotApt) apt = /^[A-Z]{3,4}$/.test(gotApt) ? gotApt : "";
    if (!apt || !/^[A-Z]\d{2}[A-Z0-9]$/.test(kind)) continue;
    const vals = cols.map((c) => fuel(row[c.col]));
    if (!vals.some(Boolean) || seen.has(apt + "|" + kind)) continue;
    seen.add(apt + "|" + kind);
    rows.push({ airport: apt, type: kind, [KEYS[0]]: vals[0], [KEYS[1]]: vals[1], [KEYS[2]]: vals[2] } as TaxiImportRow);
  }
  if (!rows.length) throw new Error(`Sheet "${table.name}" không có dòng sân bay / loại tàu nào đọc được.`);
  const months = cols.map((c) => c.month);
  return { sheet: table.name, sheets: tables.map((t) => t.table.name), months, rows, has_current: months.includes(now) };
}
