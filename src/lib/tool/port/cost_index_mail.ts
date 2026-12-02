// FOE announces Cost Index by mail with the table in the message body. This reads that HTML table
// and lays it over the saved table for review; nothing here stores anything.

export const CI_KEYS = ["a320", "a321ceo", "a321neo", "a330"] as const;
export type CiKey = (typeof CI_KEYS)[number];
export type CiValues = Record<CiKey, string>;
export type CiMailRow = CiValues & { region: string };
export type CiTableRow = CiValues & { id: string; region: string };
export type CiMail = { subject: string; received: string; html: string; from?: string };
export type CiMailRead = { rows: CiMailRow[]; effective: string; ignored: string[] };
export type CiChange = { id: string; region: string; key: CiKey; from: string; to: string };

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const FIXED_IDS = ["domestic", "vietnam", "sea", "twhk", "japan", "korea", "china", "kz", "india", "aus", "russia"];

function plain(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toUpperCase();
}
function squash(value: string): string { return plain(value).replace(/[^A-Z0-9]+/g, ""); }

function decode(text: string): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, "&");
}
function tidy(text: string): string { return decode(text).replace(/[\s\u00a0]+/g, " ").trim(); }
function strip(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(style|script|head)\b[\s\S]*?<\/\1>/gi, " ");
}

/** Every table row of the message as its cell texts; nested tables keep their own rows. */
export function htmlRows(html: string): string[][] {
  const out: string[][] = [];
  const stack: Array<{ cells: string[]; open: boolean }> = [];
  const close = () => { const row = stack.pop(); if (row) out.push(row.cells.map(tidy)); };
  const token = /<(\/?)(tr|td|th)\b[^>]*>|<br\s*\/?>|<[^>]*>|([^<]+)/gi;
  const src = strip(html);
  for (let m = token.exec(src); m; m = token.exec(src)) {
    const tag = (m[2] || "").toLowerCase();
    const top = stack[stack.length - 1];
    if (tag === "tr") {
      if (m[1]) close();
      else { if (top && !top.open) close(); stack.push({ cells: [], open: false }); }
    } else if (tag) {
      if (!top) continue;
      if (m[1]) top.open = false;
      else { top.cells.push(""); top.open = true; }
    } else if (top && top.open) {
      top.cells[top.cells.length - 1] += m[3] ?? " ";
    }
  }
  while (stack.length) close();
  return out;
}

function keyOf(label: string): CiKey | "" {
  const n = squash(label);
  return (CI_KEYS as readonly string[]).includes(n.toLowerCase()) ? (n.toLowerCase() as CiKey) : "";
}

/** Subjects FOE has used or may use: "UPDATE COST INDEX OCT2026", "Cost Index", "RE: New CI value", ... */
export function isCostIndexSubject(subject: string): boolean {
  const s = plain(subject).replace(/[^A-Z0-9]+/g, " ").trim();
  if (/\bCOST ?(INDEX|INDICES|IDX)\b/.test(s) || /\bCHI SO CHI PHI\b/.test(s)) return true;
  return /\bCI\b/.test(s) && /\b(UPDATE|UPDATED|REVISED?|REVISION|NEW|CHANGED?|EFFECTIVE|VALUES?|CAP NHAT|THAY DOI)\b/.test(s);
}

/** "effective from 29OCT2026" / "effective date: 29-Oct-26" / "effective from 29/10/2026" as yyyy-mm-dd. */
export function effectiveDate(text: string): string {
  const s = plain(text).replace(/\s+/g, " ");
  const lead = "EFFECTIVE(?: DATE)?(?: (?:FROM|ON|SINCE|AS OF))? ?:? ?";
  const iso = (y: number, m: number, d: number) => {
    const year = y < 100 ? 2000 + y : y;
    const date = new Date(Date.UTC(year, m - 1, d));
    return date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date.toISOString().slice(0, 10) : "";
  };
  const named = new RegExp(lead + "(\\d{1,2}) ?[-/. ]? ?(" + MONTHS.join("|") + ")[A-Z]* ?[-/., ]* ?(\\d{4}|\\d{2})\\b").exec(s);
  if (named) return iso(Number(named[3]), MONTHS.indexOf(named[2] ?? "") + 1, Number(named[1]));
  const numeric = new RegExp(lead + "(\\d{1,2})[-/.](\\d{1,2})[-/.](\\d{4})\\b").exec(s);
  return numeric ? iso(Number(numeric[3]), Number(numeric[2]), Number(numeric[1])) : "";
}

/** The Cost Index table of one message, or null when the body has none. */
export function parseCostIndexMail(html: string): CiMailRead | null {
  const rows = htmlRows(html);
  for (let h = 0; h < rows.length; h++) {
    const head = rows[h] ?? [];
    const first = head.findIndex(cell => keyOf(cell) !== "");
    if (first < 0) continue;
    const labels = head.slice(first);
    const keys = labels.map(keyOf);
    if (keys.filter(Boolean).length < 2) continue;
    const got: CiMailRow[] = [];
    for (let i = h + 1; i < rows.length; i++) {
      const cells = rows[i] ?? [];
      if (cells.length <= keys.length) {
        if (cells.every(cell => !cell) || !got.length) continue;
        break;
      }
      const values = cells.slice(cells.length - keys.length);
      const region = cells[cells.length - keys.length - 1] ?? "";
      if (values.some(v => v && !/^\d{1,3}$/.test(v)) || !/[A-Za-z]/.test(region)) {
        if (got.length) break;
        continue;
      }
      if (values.every(v => !v)) continue;
      const row: CiMailRow = { region, a320: "", a321ceo: "", a321neo: "", a330: "" };
      keys.forEach((key, k) => { if (key) row[key] = values[k] ?? ""; });
      got.push(row);
    }
    if (got.length >= 3) {
      const text = tidy(strip(html).replace(/<[^>]*>/g, " "));
      return { rows: got, effective: effectiveDate(text), ignored: labels.filter((_, k) => !keys[k]).filter(Boolean) };
    }
  }
  return null;
}

/** Latest effective date wins, so a reply quoting an older table never beats the current announcement. */
export function pickCostIndexMail(mails: CiMail[]): (CiMailRead & { mail: CiMail }) | null {
  const read = mails.flatMap(mail => {
    const got = parseCostIndexMail(mail.html);
    return got ? [{ ...got, mail }] : [];
  });
  read.sort((a, b) =>
    b.effective.localeCompare(a.effective)
    || Number(isCostIndexSubject(b.mail.subject)) - Number(isCostIndexSubject(a.mail.subject))
    || b.mail.received.localeCompare(a.mail.received));
  return read[0] ?? null;
}

/** Table row a mail region belongs to; unknown regions return "" and are matched by name instead. */
export function regionId(name: string): string {
  const n = squash(name);
  if (n.includes("DOMESTIC")) return "domestic";
  if (/TAIWAN|HONGKONG|MACAU|MACAO/.test(n)) return "twhk";
  if (n === "VIETNAM") return "vietnam";
  if (/SOUTHEASTASIA|^SEA$|^SEASIA$/.test(n)) return "sea";
  if (n.includes("JAPAN")) return "japan";
  if (n.includes("KOREA")) return "korea";
  if (n.includes("CHINA")) return "china";
  if (n.includes("KAZAKHSTAN")) return "kz";
  if (n.includes("INDIA")) return "india";
  if (n.includes("AUSTRALIA")) return "aus";
  if (n.includes("RUSSIA")) return "russia";
  return "";
}

/** Mail values laid over the saved table: rows the mail does not mention stay, new regions take a spare row. */
export function applyCostIndexMail(current: Array<Partial<CiTableRow>>, mail: CiMailRow[]): {
  rows: CiTableRow[]; changes: CiChange[]; added: string[]; kept: string[];
} {
  const text = (v: unknown) => String(v ?? "").trim();
  const rows: CiTableRow[] = current.map(r => ({
    id: text(r.id), region: text(r.region), a320: text(r.a320), a321ceo: text(r.a321ceo), a321neo: text(r.a321neo), a330: text(r.a330),
  }));
  const used = new Set<CiTableRow>();
  const changes: CiChange[] = [];
  const added: string[] = [];
  const empty = (r: CiTableRow) => !r.region && CI_KEYS.every(k => !r[k]);
  for (const src of mail) {
    const id = regionId(src.region);
    let row = id ? rows.find(r => r.id === id) : rows.find(r => !FIXED_IDS.includes(r.id) && r.region && squash(r.region) === squash(src.region));
    if (!row) {
      row = id ? undefined : rows.find(r => !FIXED_IDS.includes(r.id) && empty(r) && !used.has(r));
      if (!row) {
        let n = 1;
        while (rows.some(r => r.id === "extra" + n)) n++;
        row = { id: id || "extra" + n, region: "", a320: "", a321ceo: "", a321neo: "", a330: "" };
        rows.push(row);
      }
      added.push(src.region);
    }
    if (used.has(row)) continue;
    used.add(row);
    if (!row.region) row.region = src.region;
    for (const key of CI_KEYS) {
      if (row[key] === src[key]) continue;
      changes.push({ id: row.id, region: row.region, key, from: row[key], to: src[key] });
      row[key] = src[key];
    }
  }
  const kept = rows.filter(r => !used.has(r) && !empty(r)).map(r => r.region || r.id);
  return { rows, changes, added, kept };
}
