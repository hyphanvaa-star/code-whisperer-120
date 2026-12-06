/**
 * Which runway a SID/STAR serves. Neither the OFP nor the chart index states it reliably, so the book
 * is filled only from text that names procedure and runway together (a NOTAM line, a chart title) or
 * by hand. A pairing is never guessed from a name suffix; an unknown procedure simply has no entry.
 */
export type ProcKind = 'SID' | 'STAR' | '';
export type ProcSrc = 'manual' | 'notam' | 'chart';
export type ProcRwyEntry = { rwys: string[]; kind: ProcKind; src: ProcSrc; ref?: string };
export type ProcRwyBook = Record<string, Record<string, ProcRwyEntry>>;
export type ProcRwyPair = { proc: string; rwys: string[]; kind: ProcKind };

export const PROC_RWY_KEY = 'notam.proc_rwy';
const MAX_PER_AIRPORT = 600;
const DES_ITEM = '\\d{1,2}\\s?[LCR]?(?![A-Z0-9])';
const RWY_GROUP = new RegExp(`\\b(?:RWYS?|RUNWAYS?)\\s*(${DES_ITEM}(?:\\s*(?:[/,&+-]|\\bAND\\b|\\bOR\\b)\\s*(?:${DES_ITEM}|[LCR](?![A-Z0-9])))*)`, 'g');
const SID_WORD = /\b(?:SIDS?|DEPS?|DEPARTURES?)\b/;
const STAR_WORD = /\b(?:STARS?|ARRS?|ARRIVALS?)\b/;
/** Lines about another kind of procedure or facility never teach a SID/STAR runway. */
const OTHER = /\b(?:APCH|APPROACH|IAC|ILS|LOC|VOR|NDB|RNP\s+[A-Z]\s+RWY|TWY|TAXI\w*|STAND\w*|APRON|PAPI|LGT|HLDG|HOLDING)\b/;
const NOT_NAME = new Set(['RWY', 'RWYS', 'RNAV', 'RNP', 'SID', 'SIDS', 'STAR', 'STARS', 'DEP', 'DEPS', 'ARR', 'ARRS', 'AND', 'FOR', 'VIA', 'THE', 'CONTD', 'CAT', 'FL', 'TO', 'FROM', 'NOT', 'AVBL', 'CLSD', 'TEMPO', 'DUE', 'SEGMENT', 'PROC', 'PROCS', 'FLW', 'AMDT', 'AIP', 'SUP', 'REF', 'PAGE', 'CHART', 'AD', 'GNSS', 'GPS', 'DME', 'TRANSITION', 'TRANS']);
const VARIANT = /^\d{1,2}[A-Z]$/;

export function normRwy(raw: string): string {
  const m = /^(\d{1,2})([LCR]?)$/.exec(String(raw ?? '').toUpperCase().replace(/\s+/g, ''));
  if (!m) return '';
  const n = parseInt(m[1] ?? '', 10);
  return n >= 1 && n <= 36 ? String(n).padStart(2, '0') + (m[2] ?? '') : '';
}
export function rwyReciprocal(des: string): string {
  const m = /^(\d{2})([LCR]?)$/.exec(des);
  if (!m) return '';
  const side = m[2] === 'L' ? 'R' : m[2] === 'R' ? 'L' : (m[2] ?? '');
  return String(((parseInt(m[1] ?? '', 10) + 17) % 36) + 1).padStart(2, '0') + side;
}
/** "25L/R", "07L AND 07R", "13" → normalised designators; a bare side letter reuses the last number. */
export function rwyList(raw: string): string[] {
  const out: string[] = [];
  let last = '';
  for (const m of String(raw ?? '').toUpperCase().matchAll(/(\d{1,2})\s?([LCR]?)(?![A-Z0-9])|(?<![A-Z0-9])([LCR])(?![A-Z0-9])/g)) {
    if (m[1]) last = m[1];
    const des = normRwy((m[1] ?? last) + (m[1] ? (m[2] ?? '') : (m[3] ?? '')));
    if (des && !out.includes(des)) out.push(des);
  }
  return out;
}
export function normProcName(raw: string): string {
  return String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function namesIn(part: string): string[] {
  const text = part
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b([A-Z]{2,10})-(\d{1,2}[A-Z])\b/g, '$1 $2')
    .replace(/\b([A-Z]{3,6})(\d{1,2}[A-Z])\b/g, '$1 $2')
    .replace(/\b(\d{1,2}[A-Z])\s*\/\s*(?=\d{1,2}[A-Z]\b)/g, '$1, ');
  const out: string[] = [];
  let pending: string[] = [], lastBases: string[] = [];
  const emit = (bases: string[], variant: string) => {
    if (/^\d{2}[LCR]$/.test(variant)) return;
    for (const b of bases) { const key = b + variant; if (!out.includes(key)) out.push(key); }
  };
  for (const item of text.split(/,|&|\bAND\b/)) {
    const bit = item.replace(/[:.]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!bit) continue;
    const pairs = [...bit.matchAll(/(?<![A-Z0-9])([A-Z]{2,10}) (\d{1,2}[A-Z])(?![A-Z0-9])/g)].filter(m => !NOT_NAME.has(m[1] ?? ''));
    if (pairs.length) {
      pairs.forEach((m, i) => {
        const bases = i === 0 ? [...pending, m[1] ?? ''] : [m[1] ?? ''];
        emit(bases, m[2] ?? '');
        lastBases = bases;
      });
      pending = [];
    } else if (VARIANT.test(bit.split(' ')[0] ?? '')) emit(lastBases, bit.split(' ')[0] ?? '');
    else {
      const word = /(?:^|\s)([A-Z]{2,10})$/.exec(bit)?.[1] ?? '';
      // A bare name joins the next "NAME 1A" only inside a list ("ANKIN, BANKE & SOTEN 1B").
      if (word && !NOT_NAME.has(word) && (bit === word || pending.length || /^\d{2}-\d\w* /.test(bit))) pending.push(word);
      else pending = [];
    }
  }
  return out;
}

/** Procedure ↔ runway pairs stated in free text. One runway group per sentence, otherwise nothing is learned. */
export function procRwyPairs(text: string, icao = ''): ProcRwyPair[] {
  // "ZSNB-7A SID RWY13 …" opens with the AIP chart number of the airport, not a procedure.
  const chartRef = new RegExp(`^${String(icao).toUpperCase().replace(/[^A-Z]/g, '') || '[A-Z]{4}'}\\d{1,2}[A-Z]$`);
  const own = String(icao).length === 4;
  const out: ProcRwyPair[] = [];
  for (const raw of String(text ?? '').toUpperCase().split(/[\n;]|\.(?=\s|$)/)) {
    const seg = raw.replace(/^\s*[A-Z]\)\s*/, '').trim();
    if (!seg || OTHER.test(seg)) continue;
    const sid = SID_WORD.test(seg), star = STAR_WORD.test(seg);
    if (sid === star) continue;
    const groups = [...seg.matchAll(RWY_GROUP)];
    if (groups.length !== 1) continue;
    const rwys = rwyList(groups[0]?.[1] ?? '');
    if (!rwys.length) continue;
    const rest = seg.replace(groups[0]?.[0] ?? '', ' , ').replace(/^\s*\d{2}-\d\w*\s+/, '');
    for (const proc of namesIn(rest)) if (!(own && chartRef.test(proc))) out.push({ proc, rwys, kind: sid ? 'SID' : 'STAR' });
  }
  return out;
}

const RANK: Record<ProcSrc, number> = { chart: 1, notam: 2, manual: 3 };
/** Adds pairs to the book; a hand-entered pairing is never replaced by a learned one, and a hand entry replaces the list outright. Returns whether anything changed. */
export function learnProcRwy(book: ProcRwyBook, icao: string, pairs: ProcRwyPair[], src: ProcSrc, ref = ''): boolean {
  const code = String(icao ?? '').toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) return false;
  let changed = false;
  for (const p of pairs) {
    const proc = normProcName(p.proc);
    let rwys = p.rwys.map(normRwy).filter(Boolean);
    if (proc.length < 3 || !rwys.length) continue;
    const apt = (book[code] ??= {});
    const cur = apt[proc];
    if (cur && RANK[cur.src] > RANK[src]) continue;
    // Learned sources only ever widen: one text may name a single runway of a procedure that serves several,
    // and a narrowed list would raise a false "runway closed" alarm.
    if (cur && cur.src === src && src !== 'manual' && cur.kind === p.kind) rwys = [...cur.rwys, ...rwys];
    // A NOTAM naming one runway of a procedure the chart book knows keeps the chart's runways as well.
    else if (cur && cur.src === 'chart' && src === 'notam' && (!cur.kind || cur.kind === p.kind)) rwys = [...cur.rwys, ...rwys];
    rwys = [...new Set(rwys)].sort();
    if (!cur && Object.keys(apt).length >= MAX_PER_AIRPORT) continue;
    if (cur && cur.src === src && cur.kind === p.kind && cur.rwys.join() === rwys.join()) continue;
    apt[proc] = { rwys, kind: p.kind, src, ...(ref ? { ref } : {}) };
    changed = true;
  }
  return changed;
}

/** Flight procedures whose every known runway is closed (the reciprocal end counts as closed too). */
export function procRwyConflicts(book: ProcRwyBook | null | undefined, icao: string, role: string, flightProcs: Iterable<string>, closed: string[]): ProcRwyPair[] {
  const apt = book?.[String(icao ?? '').toUpperCase()];
  if (!apt) return [];
  const shut = new Set<string>();
  for (const c of closed) { const d = normRwy(c); if (d) { shut.add(d); const r = rwyReciprocal(d); if (r) shut.add(r); } }
  if (!shut.size) return [];
  const want = role === 'DEP' ? 'SID' : role === 'ARR' ? 'STAR' : '';
  if (!want) return [];
  const out: ProcRwyPair[] = [];
  for (const raw of flightProcs) {
    const proc = normProcName(raw), e = apt[proc];
    if (!e || !e.rwys.length || (e.kind && e.kind !== want)) continue;
    if (e.rwys.every(r => shut.has(r)) && !out.some(o => o.proc === proc)) out.push({ proc, rwys: e.rwys, kind: want });
  }
  return out;
}

/** NOTAM places → pairs learned per airport. */
export function learnFromPlaces(book: ProcRwyBook, places: Array<Record<string, unknown>>): boolean {
  let changed = false;
  for (const place of places || []) {
    if (String(place['kind'] ?? '') !== 'A') continue;
    const code = String(place['code'] ?? '').toUpperCase();
    for (const n of (Array.isArray(place['notams']) ? place['notams'] : []) as Array<Record<string, unknown>>) {
      if (!n || typeof n !== 'object') continue;
      const pairs = procRwyPairs(String(n['e_field'] ?? n['text'] ?? ''), code);
      if (pairs.length && learnProcRwy(book, code, pairs, 'notam', String(n['ident'] ?? ''))) changed = true;
    }
  }
  return changed;
}

/** Keeps the stored book well-formed whatever was saved before. */
export function cleanProcRwyBook(raw: unknown): ProcRwyBook {
  const out: ProcRwyBook = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [icao, apt] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^[A-Z]{4}$/.test(icao) || !apt || typeof apt !== 'object') continue;
    for (const [proc, v] of Object.entries(apt as Record<string, unknown>)) {
      const e = v as Partial<ProcRwyEntry>;
      const rwys = (Array.isArray(e?.rwys) ? e.rwys : []).map(r => normRwy(String(r))).filter(Boolean);
      const src: ProcSrc = e?.src === 'manual' || e?.src === 'chart' ? e.src : 'notam';
      const kind: ProcKind = e?.kind === 'SID' || e?.kind === 'STAR' ? e.kind : '';
      if (normProcName(proc) === proc && proc.length >= 3 && rwys.length) (out[icao] ??= {})[proc] = { rwys, kind, src, ...(e?.ref ? { ref: String(e.ref).slice(0, 40) } : {}) };
    }
  }
  return out;
}
