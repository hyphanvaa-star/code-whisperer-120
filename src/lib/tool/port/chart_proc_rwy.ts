/**
 * SID/STAR ↔ runway pairs printed in the title block of a Jeppesen SID/STAR chart page:
 *
 *   BIXEX 5B [BIXE5B]
 *   ANYANG 2A (SEL 2A)
 *   RNAV DEPARTURES
 *   (RWYS 25L/R)
 *
 * pdftotext prints the Jeppesen slashed zero as "~" ("BOPTU ~1D" is BOPTU 01D).
 * Only that block teaches a pairing. Runways mentioned in notes, tables or climb-gradient lines are
 * ignored, unreadable blocks teach nothing, and nothing is guessed from a name suffix. "(ALL RWYS)" stands for
 * the airport's own runway inventory (Airport Info) and teaches nothing where that inventory is missing.
 */
import { learnProcRwy, normProcName, normRwy, rwyList, type ProcKind, type ProcRwyBook, type ProcRwyPair } from './proc_rwy';

export const PROC_RWY_CHART_KEY = 'notam.proc_rwy_chart';

const RWY_LINE = /^\(\s*(?:RWYS?|RUNWAYS?)\s*(\d[0-9LCR ,/&]*?)(?:\s+ONLY)?\s*\)$/;
const ALL_LINE = /^\(\s*ALL\s+(?:RWYS?|RUNWAYS?)\s*\)$/;
const HEAD_LINE = /^(?:(?:RNAV|RNP|GNSS|GPS|RADAR|CONVENTIONAL|NON-RNAV|\(?RNAV\)?|\(?GNSS\)?|1|AR)\s+)*(DEPARTURES?|ARRIVALS?)$/;
const VAR = '(\\d{1,2}[A-Z]?|[A-Z]\\d?)';
const NAME = `([A-Z]{2,10})\\s${VAR}`;
const ALIAS = `(?:\\s*\\(\\s*([A-Z]{2,5})\\s?${VAR}\\s*\\))?`;
const CODE = '(?:\\s*\\[\\s*([A-Z0-9]{3,7})\\s*\\])?';
const NAME_LINE = new RegExp(`^${NAME}${ALIAS}${CODE}$`);
const NAME_HEAD_LINE = new RegExp(`^${NAME}${ALIAS}${CODE}\\s+(?:\\(?(?:RNAV|RNP|GNSS|GPS)\\)?\\s+)*(DEPARTURE|ARRIVAL)${CODE}$`);
const CODE_LINE = /^\[\s*([A-Z0-9]{3,7})\s*\]$/;
/** A bracket-only line after a multi-word name ("BIG SUR 3 [BSR3]") still gives the database code. */
const ANY_CODE_LINE = /^[A-Z][A-Z .'-]{1,24}\s\d{1,2}[A-Z]?(?:\s*\([^)]*\))?\s*\[\s*([A-Z0-9]{3,7})\s*\]$/;
const NOT_PROC = new Set(['CLASS', 'TYPE', 'ACFT', 'GROUP', 'ZONE', 'AREA', 'SECTOR', 'TWY', 'APRON', 'GATE', 'STAND', 'TERMINAL', 'PLAN', 'ROUTE', 'RWY', 'RWYS', 'RNAV', 'RNP', 'CAT', 'FL', 'MAX', 'MIN', 'MSA', 'DME', 'ILS', 'VOR', 'NDB', 'AT', 'BY', 'TO', 'RADAR', 'GNSS', 'GPS', 'PAGE', 'NOTE', 'EFF']);
/** A database code keeps a digit and is not a runway designator ("RW25L"). */
const okCode = (c: string) => (/\d/.test(c) || c.length >= 5) && /^[A-Z]/.test(c) && !/^RW?\d{2}[LCR]?$/.test(c);
/** "TOWNSVILLE NORTH 4 DEPARTURE": a heading that carries a name the OFP never spells out; the bracket code below it is what counts. */
const WORDY_HEAD = /^[A-Z][A-Z .'-]{1,30}?(?:\s\d{1,2}[A-Z]?)?\s+(?:\(?(?:RNAV|RNP|GNSS)\)?\s+)?(DEPARTURES?|ARRIVALS?)$/;
const JUNK = /^(?:\(?BY ATC\)?|\d{1,5})$/;

/** Runway ends of an Airport Info field set ("runway.07L.length" …); grass, water and helipad designators are left out. */
export function airportRwyEnds(fields: Record<string, unknown> | null | undefined): string[] {
  const out = new Set<string>();
  for (const k of Object.keys(fields ?? {})) { const d = k.startsWith('runway.') ? normRwy(k.split('.')[1] ?? '') : ''; if (d) out.add(d); }
  return [...out].sort();
}

export function chartProcRwyPairs(body: string, pageKind = '', allRwys: string[] = []): ProcRwyPair[] {
  const lines = String(body ?? '').toUpperCase().split('\n').map(l => l.replace(/~/g, '0').replace(/\s+/g, ' ').trim());
  const out: ProcRwyPair[] = [];
  for (let i = 0; i < lines.length; i++) {
    const rm = RWY_LINE.exec(lines[i] ?? '');
    if (!rm && !ALL_LINE.test(lines[i] ?? '')) continue;
    const rwys = rm ? rwyList(rm[1] ?? '') : allRwys.map(normRwy).filter(Boolean);
    if (!rwys.length) continue;
    let kind: ProcKind = pageKind === 'sid' ? 'SID' : pageKind === 'star' ? 'STAR' : '';
    const names: string[] = [];
    const add = (...raw: Array<string | undefined>) => { for (const r of raw) { const k = normProcName(r ?? ''); if (k.length >= 3 && !NOT_PROC.has(k) && (/\d/.test(k) || k.length >= 5) && !names.includes(k)) names.push(k); } };
    let j = i - 1, sawHead = false, gap = false;
    for (; j >= 0 && i - j <= 60; j--) {
      const line = lines[j] ?? '';
      // Map text drifts between heading and names; a blank is crossed only towards another name line.
      if (!line || JUNK.test(line)) {
        if (!sawHead && !names.length) break;
        let k = j - 1;
        while (k >= 0 && j - k <= 6 && (!(lines[k] ?? '') || (!names.length && JUNK.test(lines[k] ?? '')))) k--;
        const next = (lines[k] ?? '').replace(/^\d\s+(?=[A-Z]{2})/, '');
        if (k < 0 || j - k > 6 || !next.split(/\s*,\s*/).every(part => { const m = NAME_LINE.exec(part); return !!m && !NOT_PROC.has(m[1] ?? ''); })) break;
        gap = true; j = k + 1;
        continue;
      }
      const head = HEAD_LINE.exec(line);
      if (head) {
        if (sawHead || names.length) break;
        sawHead = true; kind = (head[1] ?? '').startsWith('DEP') ? 'SID' : 'STAR';
        continue;
      }
      const code = CODE_LINE.exec(line);
      if (code) { if (okCode(code[1] ?? '')) add(code[1]); continue; }
      const nh = NAME_HEAD_LINE.exec(line);
      if (nh && !sawHead) {
        sawHead = true; kind = nh[6] === 'DEPARTURE' ? 'SID' : 'STAR';
        if (!NOT_PROC.has(nh[1] ?? '')) add((nh[1] ?? '') + (nh[2] ?? ''));
        if (nh[3]) add(nh[3] + (nh[4] ?? ''));
        for (const c of [nh[5], nh[7]]) if (c && okCode(c)) add(c);
        break;
      }
      // "KUDOS 1A [KUDO1A], KUDOS 1C [KUDO1C]" lists several on one line; a leading footnote digit is dropped.
      const parts = line.replace(/^\d\s+(?=[A-Z]{2})/, '').split(/\s*,\s*/).filter(Boolean).map(part => NAME_LINE.exec(part));
      if (parts.length && parts.every(nm => nm && !NOT_PROC.has(nm[1] ?? ''))) {
        for (const nm of parts) {
          if (!nm) continue;
          add((nm[1] ?? '') + (nm[2] ?? ''));
          if (nm[3]) add(nm[3] + (nm[4] ?? ''));
          if (nm[5] && okCode(nm[5])) add(nm[5]);
        }
        continue;
      }
      const any = ANY_CODE_LINE.exec(line);
      if (any && okCode(any[1] ?? '')) { add(any[1]); continue; }
      const wordy = sawHead ? null : WORDY_HEAD.exec(line);
      if (wordy) { sawHead = true; kind = (wordy[1] ?? '').startsWith('DEP') ? 'SID' : 'STAR'; }
      break;
    }
    // Without the DEPARTURE/ARRIVAL heading only names printed directly above the runway line count, typed by the page.
    if ((!sawHead && gap) || !kind) continue;
    for (const proc of names) out.push({ proc, rwys, kind });
  }
  return out;
}

/** Chart pairs sit under the hand/NOTAM book: a hand entry wins outright, any learned list is only widened. */
export function mergeChartProcRwy(own: ProcRwyBook, chart: ProcRwyBook, icaos?: Iterable<string>): ProcRwyBook {
  const out: ProcRwyBook = {};
  const want = icaos ? new Set(icaos) : null;
  for (const [icao, apt] of Object.entries(own)) if (!want || want.has(icao)) out[icao] = { ...apt };
  for (const [icao, apt] of Object.entries(chart)) {
    if (want && !want.has(icao)) continue;
    const dst = (out[icao] ??= {});
    for (const [proc, e] of Object.entries(apt)) {
      const cur = dst[proc];
      if (!cur) dst[proc] = e;
      else if (cur.src !== 'manual' && (!cur.kind || !e.kind || cur.kind === e.kind)) dst[proc] = { ...cur, rwys: [...new Set([...cur.rwys, ...e.rwys])].sort() };
    }
  }
  return out;
}

export type ChartPage = { icao: string; page: number; kind: string; body: string };
const TITLE_RWY = /^\(\s*(?:ALL\s+)?(?:RWYS?|RUNWAYS?)\b/m;
const TOKEN = /(?<![A-Z0-9])([A-Z]{2,10})\s?(\d{1,2}[A-Z]?)(?![A-Z0-9])|\[\s*([A-Z0-9]{3,7})\s*\]/g;

/**
 * The whole chart book from the stored SID/STAR pages. A procedure that is also printed on a title page the
 * reader could not take apart (or an "ALL RWYS" page of an airport without a runway inventory) is left out
 * altogether: a list missing one runway would raise a false "runway closed" alarm, an absent entry raises none.
 */
export function buildChartProcRwyBook(pages: Iterable<ChartPage>, runways: Record<string, string[]> = {}): { book: ProcRwyBook; read: number; unread: number; dropped: number } {
  const book: ProcRwyBook = {}, doubt = new Map<string, Set<string>>();
  let read = 0, unread = 0, dropped = 0;
  for (const p of pages) {
    if (p.kind !== 'sid' && p.kind !== 'star') continue;
    const body = String(p.body ?? '').toUpperCase().replace(/~/g, '0');
    const all = runways[p.icao] ?? [];
    const pairs = chartProcRwyPairs(body, p.kind, all);
    if (pairs.length) { read++; learnProcRwy(book, p.icao, pairs, 'chart', 'p' + p.page); }
    if (pairs.length && (all.length || !/^\(\s*ALL\s+(?:RWYS?|RUNWAYS?)/m.test(body))) continue;
    if (!TITLE_RWY.test(body)) continue;
    if (!pairs.length) unread++;
    const known = new Set(pairs.map(x => x.proc));
    const set = doubt.get(p.icao) ?? new Set<string>();
    for (const m of body.matchAll(TOKEN)) { const k = normProcName(m[3] ?? (m[1] ?? '') + (m[2] ?? '')); if (!known.has(k)) set.add(k); }
    doubt.set(p.icao, set);
  }
  for (const [icao, set] of doubt) {
    const apt = book[icao];
    if (!apt) continue;
    for (const proc of Object.keys(apt)) if (set.has(proc)) { delete apt[proc]; dropped++; }
    if (!Object.keys(apt).length) delete book[icao];
  }
  return { book, read, unread, dropped };
}
