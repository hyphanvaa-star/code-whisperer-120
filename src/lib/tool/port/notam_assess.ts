// Five-level NOTAM assessment for "Lọc notam tracking chuyến".
// Port of flight_notam_checker (analysis._assess_one, operational_windows,
// schedule.schedule_active_at, geometry.spatial_match branch order). Every NOTAM
// gets exactly one level; nothing is removed from the payload. Every gate is
// tri-state (true = overlap, false = no overlap, null = not enough data): only
// `false` yields NO IMPACT, `null` yields NEED MANUAL CHECK, and a concluded gate
// is never reversed by a later one.
import { rwyClosedText } from "./rwy_closed";
import { alternateUnavailable, aerodromeClosed } from "./ad_availability";
import { altitudeAgl } from "./notam_altitude";
import { notamGeoms as notamGeomsRaw, notamAltBand, geomTrackNear, qCoordsOf, type Notam, type TrackPoint } from "./notam_track";
import { parseNotamWhen, normIcao } from "./notam_check";
import { atsSegmentList, coordOnTrack, segCoord } from "./ats_segment_coord";
import { isVipMovement, vipLabel, vipOverlaps, VIP_ARR_BEFORE_MIN, VIP_ARR_AFTER_MIN } from "./notam_vip";

export type Level = "CRITICAL" | "DELAY-ONLY" | "NEED MANUAL CHECK" | "BRIEFING INFO" | "NO IMPACT";
export const LEVELS: Level[] = ["CRITICAL", "DELAY-ONLY", "NEED MANUAL CHECK", "BRIEFING INFO", "NO IMPACT"];
type Tri = true | false | null;

export interface AssessCfg {
  corridor_nm: number;
  max_delay_minutes: number;
  dep_before: number; dep_after: number;
  arr_before: number; arr_after: number;
  talt_before: number; talt_after: number;
  enrt_alt_before: number; enrt_alt_after: number;
  dest_alt_before: number; dest_alt_after: number;
  fir_before: number; fir_after: number;
  /** Altitude buffer (ft) widening the NOTAM F/G band on both sides. */
  alt_buffer_ft: number;
  /** Delays up to this many minutes are within the operational buffer and still CRITICAL. */
  delay_buffer_minutes: number;
  /** En-route FIR NOTAMs below FL100 are kept when their area is within this many NM of DEP/ARR. */
  enroute_low_port_nm: number;
}
export const DEFAULT_ASSESS_CFG: AssessCfg = {
  corridor_nm: 15, max_delay_minutes: 180,
  dep_before: 60, dep_after: 60, arr_before: 60, arr_after: 60,
  talt_before: 15, talt_after: 60, enrt_alt_before: 60, enrt_alt_after: 60,
  dest_alt_before: 60, dest_alt_after: 60, fir_before: 60, fir_after: 60,
  alt_buffer_ft: 10000, delay_buffer_minutes: 60, enroute_low_port_nm: 50,
};
export function normAssessCfg(raw: unknown): AssessCfg {
  const src = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_ASSESS_CFG };
  for (const k of Object.keys(out) as (keyof AssessCfg)[]) {
    const v = Number(src[k]);
    if (src[k] !== undefined && src[k] !== "" && Number.isFinite(v) && v >= 0) {
      out[k] = Math.min(k === "corridor_nm" ? 200 : k === "enroute_low_port_nm" ? 500 : k === "alt_buffer_ft" ? 20000 : 1440, v);
    }
  }
  if (out.corridor_nm === 5) out.corridor_nm = 15; // legacy default
  out.max_delay_minutes = Math.round(out.max_delay_minutes);
  return out;
}

export type Role = "DEP" | "ARR" | "TALT" | "RALT" | "ALT";
export interface AssessFlight {
  etd: Date | null;
  eta: Date | null;
  roles: Record<string, Role>;
  /** En-route alternate arrival range from the OFP ETP table (ETD + TIME TO ETP + TIME TO ALT). */
  ralt_arr?: Record<string, [Date, Date]>;
  firs: Record<string, [Date, Date]>;
  points: TrackPoint[];
  tokens: Set<string>;
  sid: string | null;
  star: string | null;
  acType: string;
}
export interface Assessment {
  level: Level;
  earliest_impact_delay_minutes: number | null;
  match_type: string;
  reasons: string[];
  /** Airspace/activity NOTAM whose boundary could not be resolved (no coords, or refers elsewhere). */
  unidentified_area?: boolean;
  /** VIP movement at destination overlapping the arrival: extra holding fuel needed. */
  vip_hold?: boolean;
  /** Flight's operating window at this airport/FIR, e.g. "ENRT_ALT VVDN 13/11 1110Z–1310Z". */
  window?: string;
}

// Geometry depends only on the NOTAM; the fleet check grades one NOTAM against many flights.
const geomCache = new WeakMap<object, { key: string; g: ReturnType<typeof notamGeomsRaw> }>();
function notamGeoms(n: Notam): ReturnType<typeof notamGeomsRaw> {
  const key = `${String(n.e_field ?? "")}|${String(n.text ?? "")}|${String(n.q_line ?? "")}|${Array.isArray(n.sup_geoms) ? n.sup_geoms.length : 0}`;
  const hit = geomCache.get(n);
  if (hit && hit.key === key) return hit.g;
  const g = notamGeomsRaw(n);
  geomCache.set(n, { key, g });
  return g;
}
const MIN = 60_000;
const add = (d: Date, m: number) => new Date(d.getTime() + m * MIN);
const hhmm = (d: Date) => d.toISOString().slice(11, 16).replace(":", "") + "Z";
const blobOf = (n: Notam) => `${String(n.e_field ?? "")}\n${String(n.text ?? "")}`.toUpperCase();
const eOf = (n: Notam) => String(n.e_field || n.text || "").toUpperCase();

const PROHIBIT = /\b(PROHIBITED|NOT AVBL|NOT AVAILABLE|U\/S|UNSERVICEABLE|CLSD|CLOSED|SUSPENDED|WITHDRAWN|NOT AUTH(?:ORI[SZ]ED)?|DO NOT USE|NOT USABLE|NOT TO BE USED|SHALL NOT|RESTRICTED TO)\b/;
/** Runway closure in any common wording (see `rwy_closed.ts`); kept as a `.test` so every rule shares it. */
const RWY_CLSD = { test: rwyClosedText };
const AD_CLSD = /\b(AD|AERODROME|AIRPORT)\s+(?:CLSD|CLOSED)\b/;
/** Safety-critical content: soft rules (comms, navaid, lights, admin…) never decide these alone. */
const HARD_AIRSPACE = /\b(?:RESTRICTED|PROHIBITED|DANGER)\s+(?:AREA|ZONE|AIRSPACE)S?\b|\b(?:TRA|TSA|TIBA|MOA)\b|\bMIL(?:ITARY)?\s+(?:EXER\w*|ACT\w*|OPS|TRG|FLYING)\b|\b(?:FIRING|GUNFIRE|ROCKET|MISSILE|LAUNCH|SPACE\s+DEBRIS|LIVE\s+FIRE)\b|\bAIRSPACE\s+(?:CLSD|CLOSED|RESTRICTED|ACT\w*)\b|\b(?:[A-Z]{2})?[DRP]\s?\d{2,4}[A-Z]?\s+(?:ACT\w*|ACTIVE)\b/;
const HARD_ROUTE = /\b(?:ATS\s+)?(?:RTE|ROUTE|AWY|AIRWAY)S?\b[^]*\b(?:CLSD|CLOSED|NOT\s+AVBL|SUSPENDED|UNAVBL)\b|\b(?:CLSD|CLOSED)\b[^]*\b(?:ATS\s+)?(?:RTE|ROUTE|AWY|AIRWAY)S?\b/;
const REFERS_ELSEWHERE = /\b(?:REF(?:ER)?\s+(?:TO\s+)?(?:AIP|SUP|MAP|CHART|DAH|AIC|HTTP)|SEE\s+(?:AIP|SUP|MAP|CHART|AIC|DAH)|AIP\s+SUP|HTTPS?:\/\/|WWW\.|SERVICE\s+VARIATION\s+MAP)/;
const NAMED_AREA = (E: string) => /\b(DANGER|RESTRICTED|PROHIBITED|TRA|TSA)\b|\b(?:[A-Z]{2})?[DRP]\s?\d{1,4}[A-Z]?\b/.test(E) && /\b(AREA|ZONE|ACT|ACTIVE)\b/.test(E);
/**
 * NOTAM that concerns an airspace area (restricted/danger/prohibited, warnings, CTR/TMA…) — only these
 * can be an "unidentified area". ATS route (QAR/QAN/QAU), reporting point, flow/procedure (QP…) and
 * navaid/comms NOTAMs are not areas even when they cite an AIP SUP or have no coordinates.
 */
export function isAirspaceAreaNotam(n: Notam, E: string = eOf(n)): boolean {
  if (HARD_AIRSPACE.test(E) || NAMED_AREA(E)) return true;
  const q = qCodeOf(n);
  if (/^Q[RW]/.test(q)) return true;
  if (/^QA/.test(q)) return !/^QA[RNUPL]/.test(q);
  if (q && !/^QXX/.test(q)) return false;
  return REFERS_ELSEWHERE.test(E);
}
const AWY_DESIG = "(?!FL\\d)[A-Z]{1,2}\\d{1,4}[A-Z]?";
const RTE_KW = "(?:(?:ATS|RNAV|CONDITIONAL|UPPER|LOWER|DOMESTIC|INTERNATIONAL|DIRECT|PDR|CDR)\\s+)*(?:ROUTES?|RTES?|AWYS?|AIRWAYS?|CDRS?|PDRS?)";
const RTE_SEP = "(?:\\s*(?:,|\\/|&|;|\\+|\\bAND\\b|\\bOR\\b)\\s*|\\s+)";
const RTE_LIST = `${AWY_DESIG}(?:${RTE_SEP}${AWY_DESIG})*`;
const ROUTE_LIST_RE = new RegExp(`\\b${RTE_KW}\\s*(?:\\(\\s*)?(?:(?:ON|NR\\.?|DESIGNATORS?|SEGMENTS?)\\s+|[:=\\-]\\s*)?(${RTE_LIST})\\b`, "g");
/** "ON/VIA/ALONG A1, B2" — only inside a route NOTAM. */
const ROUTE_ON_RE = new RegExp(`\\b(?:ON|VIA|ALONG)\\s+(${RTE_LIST})\\b`, "g");
/** "A1, B2 AND R3 CLSD / ACTIVATED / NOT AVBL" — only inside a route NOTAM. */
const ROUTE_STATUS_RE = new RegExp(`\\b(${RTE_LIST})\\s+(?:(?:IS|ARE|WILL\\s+BE|TO\\s+BE|SHALL\\s+BE)\\s+)?(?:CLSD|CLOSED|NOT\\s+AVBL|NOT\\s+AVAILABLE|UNAVBL|UNAVAILABLE|SUSPENDED|ACTIVATED|ACTIVE|AVBL|AVAILABLE|ESTABLISHED|DEACTIVATED|WITHDRAWN|UNUSABLE|U\\/S|OPEN|OPENED)\\b`, "g");
/** Numbered/bulleted list items "1) Z16 …", "(2) Z17:", "- L642 FL320", "a. W215" at line start. */
const ROUTE_LINE_RE = new RegExp(`(?:^|\\n)[ \\t]*(?:\\(?\\d{1,3}[.)]|[-•*·]|\\(?[A-Z]\\))?[ \\t]*(${AWY_DESIG})\\b(?=[ \\t]*(?:$|\\n|[:,;(]|-|\\d|\\b(?:FL\\d*|MEA|MNM|MOCA|BTN|BETWEEN|FM|FROM|TO|SEGMENT|ENTIRE|WHOLE|CLSD|CLOSED|ACT\\w*|AVBL|NOT|SUSPENDED|ESTABLISHED|DEACTIVATED|UNAVBL|BLW|ABV|BELOW|ABOVE|EXC|ONLY|DIRECTION|DIR|ONE|UNI\\w*|BI\\w*)\\b))`, "g");
/** Inline numbered items when item E is flattened: "1) Z16 … 2) Z17 …". */
const ROUTE_NUM_RE = new RegExp(`(?:^|\\s)\\(?\\d{1,2}[.)]\\s*(${AWY_DESIG})\\b(?=\\s|[:,;]|$)`, "g");
/** CDR/period table rows "Z17 2611131300/2611132100 MEA". */
const ROUTE_PERIOD_RE = new RegExp(`\\b(${AWY_DESIG})\\s+\\d{10}\\s*[\\/-]\\s*\\d{10}\\b`, "g");
/** Route context: ATS route Q-code (QAR/QAN/QAU/QAP) or route wording in item E. */
const ROUTE_CTX = /\b(?:ROUTES?|RTES?|AWYS?|AIRWAYS?|CDRS?|PDRS?|SEGMENTS?)\b/;
const NOT_ROUTE_AFTER = /^\s*(?:ACFT|AIRCRAFT|TYPE|SERIES|FAMILY|\d{2}\s+\d{2})/;
/** Taxiway/stand/gate names ("TWY A1, B2", "STAND C3", "TAXI ROUTE A1") look like airways but are not. */
const GROUND_BEFORE = /\b(?:TWY|TWYS|TAXIWAYS?|TXL|TAXILANES?|TAXI\s+(?:ROUTES?|RTES?)|STANDS?|STD|APRONS?|APN|BAYS?|GATES?|SPOTS?|PSN|POSITIONS?|HOLDING\s+POINTS?|RWY|RUNWAY)\s*(?:[:\-]\s*)?(?:[A-Z]{1,2}\d{1,4}[A-Z]?\s*(?:,|\/|&|\bAND\b|\bOR\b)?\s*)*$/;
/** "PIKAS-G330-UNTAN", "NDB'ZJ'-G345-PIMUS": an FPL-style FIX-AWY-FIX chain is route content by itself. */
const CHAIN_RE = new RegExp(`(?:\\b[A-Z]{2,5}|'[A-Z]{2,5}')\\s*-\\s*${AWY_DESIG}\\s*-\\s*(?:[A-Z]{2,5}\\b|'[A-Z]{2,5}')`);
const AWY_TOKEN_RE = new RegExp(`\\b${AWY_DESIG}\\b`, "g");
/** ICAO aircraft type designators shaped like airways (A321, B738…) — never routes unless written inside a chain. */
const ACFT_TYPES = new Set(["A318", "A319", "A320", "A321", "A330", "A332", "A333", "A337", "A338", "A339", "A340", "A342", "A343", "A345", "A346", "A350", "A359", "A380", "A388", "B712", "B717", "B727", "B737", "B738", "B739", "B744", "B747", "B748", "B752", "B753", "B757", "B762", "B763", "B764", "B767", "B772", "B773", "B777", "B778", "B779", "B787", "B788", "B789", "E170", "E175", "E190", "E195", "C172", "C208", "Q400", "H24"]);
/** Route-context NOTAM: ATS route Q-code, route wording or an FPL-style chain — never aerodrome ground Q-codes. */
function routeContext(E: string, qcode: string): boolean {
  if (/^Q[MLFIOC]/.test(qcode)) return false;
  const ctxE = E.replace(/\bTAXI\s+(?:ROUTES?|RTES?)\b/g, "TAXI");
  return /^QA[RNUP]/.test(qcode) || ROUTE_CTX.test(ctxE) || CHAIN_RE.test(E);
}
/** A designator-shaped token that is a coordinate part, NOTAM/SUP reference, aircraft type or ground name. */
function notRouteToken(t: string, src: string, i: number): boolean {
  const after = src.slice(i + t.length, i + t.length + 14);
  const before = src.slice(Math.max(0, i - 60), i);
  if (NOT_ROUTE_AFTER.test(after) || GROUND_BEFORE.test(before)) return true;
  if (/^\/\d{2}\b/.test(after)) return true; // NOTAM/SUP references A3194/26, H12/26
  // Restricted/danger/prohibited area designators "VT D30W", "VV R16", "WS(D)-44" are areas, not airways.
  if (/^[DRPW]\d/.test(t) && /(?:^|[^A-Z])(?!(?:TO|ON|OF|IN|AT|BY|OR|FM|BE|IS|IF|NO|UP|SO|AS)\b)[A-Z]{2}\s*[-/]?\(?\s*$/.test(before)) return true;
  if (/^[NSEW]\d/.test(t) && (/^\s*[.,]?\d/.test(after) || /[NS]\d{2,6}(?:\.\d+)?\s*$/.test(before) || (/^[NS]/.test(t) && /^\s*[EW]\d/.test(after)))) return true;
  if (ACFT_TYPES.has(t) && !/^\s*-/.test(after) && !/-\s*$/.test(before)) return true;
  return false;
}
/**
 * Every ATS route designator an item E concerns. Keyword lists ("APPLIED ON ROUTES L642, N892 AND L625")
 * always count; in a route NOTAM (route Q-code, route wording or FIX-AWY-FIX chain) the whole text is
 * scanned token by token — lists, chains, tables, line breaks — so no listed route is ever missed.
 * Coordinates, NOTAM references, aircraft types and taxiway/stand names are excluded.
 */
export function atsRouteList(E: string, qcode = ""): string[] {
  const out = new Set<string>();
  const take = (list: string, at: number, src: string) => {
    for (const t of list.match(new RegExp(`\\b${AWY_DESIG}\\b`, "g")) ?? []) {
      const i = src.indexOf(t, at);
      if (notRouteToken(t, src, i)) continue;
      out.add(t);
    }
  };
  for (const m of E.matchAll(ROUTE_LIST_RE)) take(m[1]!, m.index ?? 0, E);
  if (routeContext(E, qcode)) {
    for (const m of E.matchAll(AWY_TOKEN_RE)) if (!notRouteToken(m[0], E, m.index ?? 0)) out.add(m[0]);
  }
  return [...out];
}
/** Fix/navaid names in item E (5-letter fixes, quoted navaid idents, "HFE VOR") that the flight overflies. */
function flownFixes(E: string, f: AssessFlight): string[] {
  const names = new Set<string>();
  for (const m of E.matchAll(/\b([A-Z]{5})\b/g)) names.add(m[1]!);
  for (const m of E.matchAll(/'([A-Z]{2,5})'/g)) names.add(m[1]!);
  for (const m of E.matchAll(/\b([A-Z]{2,3})\s*(?:VOR|NDB|DME|VORDME|VOR\/DME|TACAN|VORTAC)\b/g)) names.add(m[1]!);
  return [...names].filter((x) => onRoute(f, x));
}
/** Routes and fixes of a route NOTAM that are on the flight's FPL — any hit means it must be read by hand. */
export function routeMentionHits(n: Notam, f: AssessFlight): { routes: string[]; fixes: string[] } | null {
  const E = eOf(n);
  if (!routeContext(E, qCodeOf(n)) || isAerodromeGround(n, E)) return null;
  const routes = atsRouteList(E, qCodeOf(n)).filter((r) => onRoute(f, r));
  const fixes = flownFixes(E, f);
  return routes.length || fixes.length ? { routes, fixes } : null;
}
export function hasHardContent(E: string): boolean {
  return HARD_AIRSPACE.test(E) || HARD_ROUTE.test(E) || RWY_CLSD.test(E) || AD_CLSD.test(E) || ALL_MOVE.test(E);
}
const ALL_MOVE = /\b(ALL\s+(TWY|TAXIWAYS|STANDS|APRONS?)|NO\s+TAXI\s+ROUTE|APRON\s+CLSD|APRON\s+CLOSED)\b/;
const AD_SURFACE = /\b(TWY|TAXIWAYS?|TAXILANES?|TXL|STANDS?|ACFT\s+STANDS|APRONS?|APN|PARKING\s+(?:POSITIONS?|STANDS?|BAYS?))\b/;
/** Highest obstacle height in feet from item E/G (FT or M, AMSL/AGL); null when none is written. */
export function obstacleHeightFt(n: Notam, E: string): number | null {
  const blob = `${E}\n${String(n.g_field ?? "")}\n${/G\)\s*([^\n]*)/.exec(String(n.text ?? ""))?.[1] ?? ""}`.toUpperCase();
  let best: number | null = null;
  const clean = blob.replace(/DEG\s*\/\s*\d+(?:\.\d+)?\s*(?:M|NM|KM)\b/g, " ").replace(/\b(?:DIST|RADIUS|RADIUS\s+OF\s+[A-Z ]*?)\s*\d+(?:\.\d+)?\s*M\b/g, " ");
  for (const m of clean.matchAll(/(\d+(?:\.\d+)?)\s*(FT|M)\b(?!\s*(?:FM|FROM|RADIUS|EAST|WEST|NORTH|SOUTH))/g)) {
    const v = m[2] === "M" ? Math.round(+m[1]! * 3.281) : Math.round(+m[1]!);
    if (best === null || v > best) best = v;
  }
  return best;
}
/** Q-code (e.g. QMPLC) from the parsed fields or the Q) line in the text. */
export function qCodeOf(n: Notam): string {
  const sc = `${String(n.qsubj ?? "")}${String(n.qcond ?? "")}`.toUpperCase().replace(/^Q/, "");
  if (/^[A-Z]{4}$/.test(sc)) return "Q" + sc;
  const m = /Q\)\s*[A-Z]{4}\s*\/\s*(Q[A-Z]{4})\b/.exec(blobOf(n));
  return m ? m[1]! : "";
}
/**
 * Aerodrome ground NOTAM (stand/apron/taxiway/runway/lighting/facility): it has no airspace
 * boundary by nature, so an AIP SUP reference or missing polygon never makes it an
 * "unidentified area". Airspace/route content anywhere in item E keeps it an airspace NOTAM.
 */
export function isAerodromeGround(n: Notam, E: string = eOf(n)): boolean {
  const air = E.replace(/\bTAXI\s*(?:ROUTES?|RTES?)\b/g, "TAXI");
  if (HARD_AIRSPACE.test(air) || HARD_ROUTE.test(air)) return false;
  const q = qCodeOf(n);
  if (/^Q[MFL]/.test(q)) return true;
  if (q) return false;
  const scope = String(n.scope ?? "").toUpperCase();
  return scope.includes("A") && !scope.includes("E") && !scope.includes("W") && (AD_SURFACE.test(E) || RWY_CLSD.test(E) || AD_CLSD.test(E));
}

// --------------------------------------------------------------------------- //
// Schedule (item D / E) — schedule_active_at
// --------------------------------------------------------------------------- //
const WD: Record<string, number> = { SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6 };
const MON: Record<string, number> = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
type TPt = number | "SR" | "SS";
interface Clause { wd: Set<number> | null; days: Set<string> | null; times: Array<[TPt, TPt]> }
export interface Schedule { clauses: Clause[]; exc: Clause | null; unsupported: string[]; always: boolean }

const DAY3 = "MON|TUE|WED|THU|FRI|SAT|SUN";
const MON3 = "JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC";
const TIME_PT = "\\d{4}|SR|SS";
// Keep both dated endpoints in one token before the clause reader splits on spaces.
const MONTH_RANGE = new RegExp(`\\b(${MON3})\\s*(\\d{1,2})\\s*(?:-|/|TO)\\s*(${MON3})\\s*(\\d{1,2})\\b`, "g");
const MONTH_RANGE_TOKEN = new RegExp(`^(${MON3})(\\d{1,2})-(${MON3})(\\d{1,2})$`);
// Yearless day selectors include Feb 29; B/C validity and the actual UTC date gate the year.
const MONTH_DAYS = [0, 31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/**
 * Item D is free text: rewrite the common spellings into the compact form the clause reader knows
 * (MON, NOV, 1830-2230) and drop linking words that carry no meaning. Words that could change the
 * meaning (every 2 days, odd days, sunrise offsets…) are left in so the schedule stays "not understood".
 */
export function normaliseSchedule(text: string): string {
  return ` ${text} `
    .replace(/\bEXCEPT(?:ING)?\b|\bEXCL(?:UDING)?\b/g, " EXC ")
    .replace(/\b(MON|TUE)S?DAYS?\b|\b(WED)NESDAYS?\b|\b(THU)RSDAYS?\b|\b(FRI|SUN)DAYS?\b|\b(SAT)URDAYS?\b/g, (_m, ...g: unknown[]) => ` ${String(g.slice(0, 5).find(Boolean))} `)
    .replace(/\bTUES\b/g, "TUE").replace(/\bTHURS?\b/g, "THU").replace(/\bWEDS\b/g, "WED")
    .replace(/\b(JAN)UARY\b|\b(FEB)RUARY\b|\b(MAR)CH\b|\b(APR)IL\b|\b(JUN)E\b|\b(JUL)Y\b|\b(AUG)UST\b|\b(SEP)T(?:EMBER)?\b|\b(OCT)OBER\b|\b(NOV)EMBER\b|\b(DEC)EMBER\b/g, (_m, ...g: unknown[]) => ` ${String(g.slice(0, 11).find(Boolean))} `)
    .replace(/\b(\d{1,2})(?:ST|ND|RD|TH)\b/g, "$1")
    .replace(new RegExp(`\\b(\\d{1,2})(${MON3})\\b`, "g"), "$1 $2")
    .replace(/\b([01]\d|2[0-4])[:.]([0-5]\d)(?!\d)/g, "$1$2")
    .replace(/\b(\d{4})\s?(?:Z|UTC|HRS?|H)\b/g, "$1")
    .replace(/\bUTC\b|\bHRS?\b/g, " ")
    .replace(new RegExp(`\\b(?:BTN|BETWEEN|FM|FROM)\\s+(${TIME_PT})\\s+(?:AND|&|TO|TIL|TILL|UNTIL)\\s+(${TIME_PT})\\b`, "g"), " $1-$2 ")
    .replace(/\b(?:TIL|TILL|UNTIL|THRU|THROUGH)\b/g, " TO ")
    .replace(new RegExp(`\\b(?:EACH|EVERY)\\s+(?=(?:${DAY3})\\b)`, "g"), " ")
    .replace(/\b(?:EACH|EVERY)\s+DAY\b/g, " ")
    .replace(/\b(?:ON|AND|FM|FROM|BTN|BETWEEN|OF|THE|AT)\b|[&;+]|\.(?!\d)/g, " ")
    .replace(/\s+/g, " ").trim();
}

export function parseSchedule(raw: unknown): Schedule {
  let t = String(raw ?? "").toUpperCase().replace(/\s+/g, " ").trim();
  if (!t) return { clauses: [], exc: null, unsupported: [], always: true };
  t = normaliseSchedule(t);
  t = t.replace(/\bDLY\b|\bDAILY\b/g, " ").replace(/\bH24\b/g, " 0000-2359 ").replace(/\bHJ\b/g, " SR-SS ").replace(/\bHN\b/g, " SS-SR ");
  let exc = "";
  const ei = t.search(/\bEXC\b/);
  if (ei >= 0) { exc = t.slice(ei + 3); t = t.slice(0, ei); }
  const unsupported: string[] = [];
  const parseClauses = (txt: string, needTimes: boolean): Clause[] => {
    const toks = txt.replace(MONTH_RANGE, "$1$2-$3$4").replace(/,/g, " ").replace(/\s*-\s*/g, "-").replace(/\s*\/\s*/g, "-").replace(/\bTO\b/g, "-").replace(/\s*-\s*/g, "-").split(" ").filter(Boolean);
    const out: Clause[] = [];
    let cur: Clause = { wd: null, days: null, times: [] };
    let month = 0;
    const flush = () => { if (cur.times.length || cur.wd || cur.days) out.push(cur); cur = { wd: null, days: null, times: [] }; };
    for (const tok of toks) {
      let m: RegExpExecArray | null;
      if ((m = /^(\d{4}|SR|SS)-(\d{4}|SR|SS)$/.exec(tok))) {
        const p = (s: string): TPt | null => s === "SR" || s === "SS" ? s : (+s.slice(0, 2) <= 24 && +s.slice(2) < 60 ? +s.slice(0, 2) * 60 + +s.slice(2) : null);
        const a = p(m[1]!), b = p(m[2]!);
        if (a === null || b === null) { unsupported.push(tok); continue; }
        cur.times.push([a, b]);
        continue;
      }
      if (cur.times.length) flush();
      if ((m = MONTH_RANGE_TOKEN.exec(tok))) {
        const startMonth = MON[m[1] ?? ""], endMonth = MON[m[3] ?? ""];
        const startDay = Number(m[2]), endDay = Number(m[4]);
        if (!startMonth || !endMonth || startDay < 1 || endDay < 1 ||
            startDay > (MONTH_DAYS[startMonth] ?? 0) || endDay > (MONTH_DAYS[endMonth] ?? 0) ||
            (startMonth === endMonth && endDay < startDay)) {
          unsupported.push(tok); continue;
        }
        cur.days ??= new Set();
        for (let mo = startMonth; ; mo = mo % 12 + 1) {
          const first = mo === startMonth ? startDay : 1;
          const last = mo === endMonth ? endDay : (MONTH_DAYS[mo] ?? 0);
          for (let d = first; d <= last; d++) cur.days.add(`${mo}:${d}`);
          if (mo === endMonth) break;
        }
        month = endMonth;
        continue;
      }
      if ((m = /^(MON|TUE|WED|THU|FRI|SAT|SUN)(?:-(MON|TUE|WED|THU|FRI|SAT|SUN))?$/.exec(tok))) {
        cur.wd ??= new Set();
        const a = WD[m[1]!]!, b = m[2] ? WD[m[2]]! : a;
        for (let i = a; ; i = (i + 1) % 7) { cur.wd.add(i); if (i === b) break; }
        continue;
      }
      if ((m = /^(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)$/.exec(tok))) { month = MON[m[1]!]!; continue; }
      if ((m = /^(\d{1,2})(?:-(\d{1,2}))?$/.exec(tok))) {
        const a = +m[1]!, b = m[2] ? +m[2] : a;
        if (a < 1 || a > 31 || b < 1 || b > 31) { unsupported.push(tok); continue; }
        cur.days ??= new Set();
        for (let d = a; d <= (b >= a ? b : 31); d++) cur.days.add(`${month}:${d}`);
        if (b < a) for (let d = 1; d <= b; d++) cur.days.add(`${month ? (month % 12) + 1 : 0}:${d}`);
        continue;
      }
      if ((m = /^(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)(\d{1,2})$/.exec(tok))) {
        cur.days ??= new Set(); cur.days.add(`${MON[m[1]!]}:${+m[2]!}`); month = MON[m[1]!]!; continue;
      }
      unsupported.push(tok);
    }
    flush();
    if (needTimes) {
      // "1830-2230 NOV 24 28": hours written before the days they belong to
      for (let i = 0; i < out.length - 1; i++) {
        const c = out[i]!, nx = out[i + 1]!;
        if (c.times.length && !c.wd && !c.days && !nx.times.length && (nx.wd || nx.days)) { nx.times = c.times; out.splice(i, 1); }
      }
      // selectors with no time range of their own share the following clause's times
      for (let i = out.length - 2; i >= 0; i--) if (!out[i]!.times.length) out[i]!.times = out[i + 1]!.times;
      if (out.length && !out[out.length - 1]!.times.length) out[out.length - 1]!.times = [[0, 1440]];
    }
    return out;
  };
  const clauses = parseClauses(t, true);
  const excC = exc ? parseClauses(exc, false) : [];
  const excMerged: Clause | null = excC.length ? {
    wd: excC.reduce<Set<number> | null>((s, c) => c.wd ? new Set([...(s ?? []), ...c.wd]) : s, null),
    days: excC.reduce<Set<string> | null>((s, c) => c.days ? new Set([...(s ?? []), ...c.days]) : s, null),
    times: excC.flatMap((c) => c.times),
  } : null;
  return { clauses, exc: excMerged, unsupported, always: !clauses.length && !unsupported.length };
}

// NOAA approximation, minutes UTC of sunrise/sunset for the date at lat/lon.
function sunMinute(date: Date, lat: number, lon: number, rise: boolean): number | null {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const n = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - start) / 86400000);
  const g = (2 * Math.PI / 365) * (n - 1);
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const la = lat * Math.PI / 180;
  const cosH = (Math.cos(90.833 * Math.PI / 180) / (Math.cos(la) * Math.cos(decl))) - Math.tan(la) * Math.tan(decl);
  if (cosH < -1 || cosH > 1) return null;
  const ha = Math.acos(cosH) * 180 / Math.PI;
  const m = 720 - 4 * (lon + (rise ? ha : -ha)) - eqt;
  return ((Math.round(m) % 1440) + 1440) % 1440;
}

function dayMatch(c: Clause, d: Date): boolean {
  if (c.wd && !c.wd.has(d.getUTCDay())) return false;
  if (c.days) {
    const day = d.getUTCDate(), mo = d.getUTCMonth() + 1;
    if (!c.days.has(`${mo}:${day}`) && !c.days.has(`0:${day}`)) return false;
  }
  return true;
}

/** true = active at t, false = inactive, null = cannot be computed. */
export function scheduleActiveAt(s: Schedule, t: Date, pos: [number, number] | null): Tri {
  if (s.always) return true;
  if (s.unsupported.length) return null;
  const minute = t.getUTCHours() * 60 + t.getUTCMinutes();
  const resolve = (p: TPt, day: Date): number | null => typeof p === "number" ? p : (pos ? sunMinute(day, pos[0], pos[1], p === "SR") : null);
  const inRange = (c: Clause): Tri => {
    let unknown = false;
    for (const [a0, b0] of c.times) {
      // check range starting today and range started yesterday (overnight)
      for (const back of [0, 1]) {
        const day = new Date(t.getTime() - back * 86400000);
        if (!dayMatch(c, day)) continue;
        const a = resolve(a0, day), b = resolve(b0, day);
        if (a === null || b === null) { unknown = true; continue; }
        const span = b > a ? b - a : b + 1440 - a;
        const off = back * 1440 + minute - a;
        if (off >= 0 && off <= span && (back === 0 || b <= a)) return true;
      }
    }
    return unknown ? null : false;
  };
  let res: Tri = false;
  for (const c of s.clauses) {
    const r = inRange(c);
    if (r === true) { res = true; break; }
    if (r === null) res = null;
  }
  if (res === true && s.exc) {
    const e = s.exc;
    const dayHit = (e.wd || e.days) ? dayMatch(e, t) : true;
    if (dayHit && !e.times.length && (e.wd || e.days)) return false;
    if (dayHit && e.times.length) { const r = inRange({ ...e, wd: e.wd, days: e.days }); if (r === true) return false; if (r === null) return null; }
  }
  return res;
}

// --------------------------------------------------------------------------- //
// Operational windows (operational_windows.build_operational_windows)
// --------------------------------------------------------------------------- //
interface Win { kind: string; ref: string; start: Date | null; end: Date | null }

function roleWindow(role: Role, code: string, f: AssessFlight, c: AssessCfg): Win {
  const { etd, eta } = f;
  switch (role) {
    case "DEP": return { kind: "DEP", ref: code, start: etd && add(etd, -c.dep_before), end: etd && add(etd, c.dep_after) };
    case "ARR": return { kind: "ARR", ref: code, start: eta && add(eta, -c.arr_before), end: eta && add(eta, c.arr_after) };
    case "TALT": return { kind: "TALT", ref: code, start: etd && add(etd, -c.talt_before), end: etd && add(etd, c.talt_after) };
    // En-route alternate: diversion ETA unknown → earliest = ETD, latest = ETA.
    case "RALT": {
      // ETP table known: arrival at this alternate ± configured minutes.
      const r = f.ralt_arr?.[code];
      if (r) return { kind: "ENRT_ALT", ref: code, start: add(r[0], -c.enrt_alt_before), end: add(r[1], c.enrt_alt_after) };
      return { kind: "ENRT_ALT", ref: code, start: etd, end: eta && add(eta, c.enrt_alt_after) };
    }
    case "ALT": return { kind: "DEST_ALT", ref: code, start: eta && add(eta, -c.dest_alt_before), end: eta && add(eta, c.dest_alt_after) };
  }
}

const ddmm = (d: Date) => d.toISOString().slice(8, 10) + "/" + d.toISOString().slice(5, 7);
export function windowLabel(w: Win): string {
  const a = w.start, b = w.end;
  const left = a ? `${ddmm(a)} ${hhmm(a)}` : "?";
  const right = b ? (a && ddmm(a) === ddmm(b) ? hhmm(b) : `${ddmm(b)} ${hhmm(b)}`) : "?";
  return `${w.kind} ${w.ref} ${left}–${right}`;
}

function selectWindow(code: string, qfir: string, f: AssessFlight, c: AssessCfg): Win | null {
  const role = f.roles[code];
  if (role) return roleWindow(role, code, f, c);
  const refs = [...new Set([code, qfir].filter((x) => x && f.firs[x]))];
  if (refs.length !== 1) return null;
  const [a, b] = f.firs[refs[0]!]!;
  return { kind: "FIR", ref: refs[0]!, start: add(a, -c.fir_before), end: add(b, c.fir_after) };
}

type Overlap = "ON_TIME" | "DELAY_ONLY" | "NO" | "UNRESOLVED";
function classifyOverlap(b: Date | null, cEnd: Date | null, w: Win, maxDelay: number): Overlap {
  if (!w.start || !w.end || !b) return "UNRESOLVED";
  const delayedEnd = add(w.end, maxDelay);
  const ce = cEnd ?? delayedEnd;
  if (b <= w.end && ce >= w.start) return "ON_TIME";
  if (b <= delayedEnd && ce > w.end) return "DELAY_ONLY";
  return "NO";
}

// --------------------------------------------------------------------------- //
// spatial_match — ordered branches, first match wins
// --------------------------------------------------------------------------- //
export interface Spatial {
  matched: Tri;
  type: string;
  reason: string;
  fl?: number | null;
  flRange?: [number, number] | null;
  at?: Date | null;
  expStart?: Date | null;
  expEnd?: Date | null;
  briefing?: boolean;
}

const AC_RFFS: Record<string, number> = { A21N: 7, A321: 7, A333: 9 };

function pointTime(f: AssessFlight, p: TrackPoint | undefined): Date | null {
  if (!p || !f.etd || !Number.isFinite(Number(p.ete_min))) return null;
  return add(f.etd, Number(p.ete_min));
}
const pointNames = (f: AssessFlight) => new Set(f.points.map((p) => String(p.name ?? "").toUpperCase()).filter(Boolean));
const onRoute = (f: AssessFlight, tok: string) => f.tokens.has(tok) || pointNames(f).has(tok);
export { atsSegmentList };
function evalSeg(f: AssessFlight, awy: string, a: string, b: string): Spatial {
  const names = f.points.map((p) => String(p.name ?? "").toUpperCase());
  // Coordinate endpoints ("N401609E1024104") resolve by position on the track only.
  const at = (x: string) => (segCoord(x) ? coordOnTrack(x, f.points as unknown as Record<string, unknown>[]) : null);
  const ca = at(a), cb = at(b);
  const ia = ca ? ca.index : names.indexOf(a), ib = cb ? cb.index : names.indexOf(b);
  const la = ca?.label ? `${a} (${ca.label})` : a, lb = cb?.label ? `${b} (${cb.label})` : b;
  if ((f.tokens.has(awy) || (ia >= 0 && ib >= 0)) && (ia >= 0 || ib >= 0)) {
    const i0 = ia >= 0 && ib >= 0 ? Math.min(ia, ib) : Math.max(ia, ib);
    const i1 = ia >= 0 && ib >= 0 ? Math.max(ia, ib) : i0;
    const fls = f.points.slice(i0, i1 + 1).map((p) => Math.round(Number(p.fl_ft || 0) / 100));
    return { matched: true, type: "ROUTE-SEGMENT", reason: `Đoạn ${awy} ${la}-${lb} trùng route FPL.`, flRange: [Math.min(...fls), Math.max(...fls)], expStart: pointTime(f, f.points[i0]), expEnd: pointTime(f, f.points[i1]) };
  }
  if (!f.tokens.has(awy) && (ia >= 0 || ib >= 0)) return { matched: null, type: "ROUTE-SEGMENT", reason: `Có điểm ${ia >= 0 ? la : lb} trên route nhưng chưa xác nhận đường ${awy}.` };
  return { matched: false, type: "ROUTE-SEGMENT", reason: `Đoạn ${awy} ${a}-${b} không nằm trên route FPL.` };
}

function airportHit(code: string, f: AssessFlight, type: string, reason: string, briefing = false, cfg: AssessCfg = DEFAULT_ASSESS_CFG): Spatial {
  const role = f.roles[code];
  if (role === "DEP") return { matched: true, type, reason, fl: 0, at: f.etd, briefing };
  if (role === "ARR") return { matched: true, type, reason, fl: 0, at: f.eta, briefing };
  if (role === "TALT") return { matched: true, type, reason, fl: 0, expStart: f.etd, expEnd: f.etd && add(f.etd, 60), briefing };
  const r = role === "RALT" ? f.ralt_arr?.[code] : undefined;
  if (r) return { matched: true, type, reason, fl: 0, expStart: add(r[0], -cfg.enrt_alt_before), expEnd: add(r[1], cfg.enrt_alt_after), briefing };
  return { matched: true, type, reason, fl: 0, expStart: role === "ALT" ? f.eta : f.etd, expEnd: f.eta, briefing };
}

/** Route-matching verdicts that a flown route/fix named elsewhere in the same NOTAM must override. */
const ROUTE_DROP_TYPES = new Set(["ROUTE-SEGMENT", "ATS-ROUTE-LIST", "ADVISORY-ROUTE", "NAVAID", "ADMIN", "GEOMETRY", "NO-GEOMETRY", "PROCEDURE-OTHER", "CHART-ROUTE-RESTRICTION"]);
/**
 * Fail-safe: a route NOTAM is never dropped while any route or fix it names is on the flight's FPL —
 * a single segment/navaid/far-area check cannot clear the rest of the text.
 */
export function spatialMatch(n: Notam, code: string, kind: string, f: AssessFlight, cfg: AssessCfg, hardOnly = false): Spatial {
  const sp = spatialMatchOne(n, code, kind, f, cfg, hardOnly);
  if (sp.matched !== false || !ROUTE_DROP_TYPES.has(sp.type)) return sp;
  const qfir = normIcao(String(n.qfir ?? ""));
  if (!f.roles[code] && !f.firs[qfir] && !f.firs[code]) return sp;
  const hit = routeMentionHits(n, f);
  if (!hit) return sp;
  const what = [hit.routes.length ? `ATS route ${hit.routes.join(", ")}` : "", hit.fixes.length ? `điểm ${hit.fixes.join(", ")}` : ""].filter(Boolean).join(" và ");
  return { matched: null, type: "ATS-ROUTE-MENTION", reason: `${sp.reason} Nhưng NOTAM còn nhắc ${what} trên route FPL — kiểm tra tay toàn bộ nội dung.` };
}
function spatialMatchOne(n: Notam, code: string, kind: string, f: AssessFlight, cfg: AssessCfg, hardOnly = false): Spatial {
  const E = eOf(n), B = blobOf(n);
  const role = f.roles[code];
  const isAirport = kind !== "FIR" && !!role;
  const qfir = normIcao(String(n.qfir ?? ""));
  const scope = String(n.scope ?? "").toUpperCase();
  const prohibit = PROHIBIT.test(E);
  const no = (type: string, reason: string): Spatial => ({ matched: false, type, reason });
  const unk = (type: string, reason: string): Spatial => ({ matched: null, type, reason });
  const airportHitC = (c: string, ff: AssessFlight, type: string, reason: string, briefing = false) => airportHit(c, ff, type, reason, briefing, cfg);
  const brief = (type: string, reason: string): Spatial => isAirport ? airportHitC(code, f, type, reason, true) : { matched: true, type, reason, briefing: true };

  // 1 helicopter
  if (kind !== "FIR" && alternateUnavailable(E) && !aerodromeClosed(E) && !/^QFA(?:LC|CA|AJ)$/.test(qCodeOf(n)) && !RWY_CLSD.test(E) && !ALL_MOVE.test(E)) {
    if (role === "DEP" || role === "ARR")
      return no("ALTERNATE-ONLY", `${code} chỉ không được chọn làm sân dự bị — không hạn chế chuyến đi/đến.`);
    if (role === "ALT" || role === "RALT" || role === "TALT")
      return airportHitC(code, f, "ALTERNATE-UNAVAILABLE", `${code} không được chọn làm sân dự bị — cần chọn sân khác.`);
    return no("AIRPORT-OTHER", `Hạn chế sân dự bị ${code} không thuộc chuyến.`);
  }
  if (/\bHEL(?:I|ICOPTER)?\b|\bHELICOPTER/.test(E) && /\b(ROUTE|TRAINING|TRG|CORRIDOR)\b/.test(E) && /\b(SUSPENDED|CLSD|CLOSED)\b/.test(E))
    return no("HELICOPTER", "Chỉ áp dụng trực thăng — chuyến là tàu cánh bằng.");
  // 2 VFR only
  if (/\bVFR\b/.test(E) && !/\bIFR\b/.test(E) && /\bVFR\s+(ACFT|AIRCRAFT|FLT|FLIGHTS?|TRAFFIC|ROUTE)/.test(E))
    return no("VFR-ONLY", "Chỉ áp dụng tàu VFR — chuyến bay IFR.");
  // 2b alternates (ALT/RALT): low obstacles, partial taxiway/stand and Code F-only ground limits
  // never change a diversion plan, even when an AIP SUP is cited. Hard content keeps grading.
  if ((role === "ALT" || role === "RALT") && isAirport && !hasHardContent(E) && !/\bRWY\b|\bRUNWAY/.test(E)) {
    const isObstAlt = /\b(OBST|OBSTACLE|CRANE|MAST|TOWER|POLE|CHIMNEY|ANTENNA)\b/.test(E);
    if (isObstAlt && !/\b(MINIMA|MNM|OCA|OCH|MDA|DA\/H)\b/.test(E))
      return no("ALT-OBST", `Chướng ngại vật/cẩu tại sân dự bị ${code} — không đổi minima, không liên quan RWY.`);
    if (AD_SURFACE.test(E) || /\bGROUND\s+MAN(?:OE|E)UV/.test(E) || /^QM[XPAN]/.test(qCodeOf(n)))
      return no("AD-SURFACE-" + role, `Đường lăn/bãi đỗ tại sân dự bị ${code} — không liên quan RWY.`);
  }
  // 2c a closed runway at any airport of the flight (DEP/ARR/alternates) decides by itself, before the
  // AIP SUP, minima and procedure rules: it is never left to manual check, whatever else the text cites.
  if (isAirport && (RWY_CLSD.test(E) || qCodeOf(n) === "QMRLC"))
    return airportHitC(code, f, "RWY-CLOSED", `Đóng đường băng tại sân ${role} ${code}.`);
  // 3 AIP SUP / AMDT trigger
  // An aerodrome ground NOTAM that cites an AIP SUP is still graded by what it closes (stand/apron/TWY/RWY/AD).
  const groundAd = isAerodromeGround(n, E);
  // A runway closed at one of the flight's own airports decides by itself, whatever the Q-code or scope says.
  const groundDecides = (groundAd && (AD_SURFACE.test(E) || RWY_CLSD.test(E) || AD_CLSD.test(E))) || (isAirport && !!role && RWY_CLSD.test(E));
  // An AIP SUP whose boundary is already resolved (sup_geoms/ENR catalogue) is measured by geometry below.
  const supResolved = notamGeoms(n).some((g) => g.shape !== "dot");
  if (!groundDecides && !supResolved && (/TRIGGER\s+NOTAM/.test(E) || (/\bAIP\s+(SUP|AMDT|SUPPLEMENT)/.test(E) && /\b(VALIDITY|VALID|EXTENDED|REPLACED|REF)\b/.test(E))))
    return unk("AIP-SUP", groundAd ? "NOTAM mặt đất sân bay trỏ AIP SUP/AMDT — cần đọc AIP SUP gốc." : "NOTAM trỏ AIP SUP/AMDT — cần đọc AIP SUP gốc.");
  // 4 minima change
  if (isAirport && /\b(MINIMA|MNM|OCA|OCH|MDA|DA\/H|RVR)\b/.test(E) && /\b(TKOF|TAKE-?OFF|LDG|LANDING|APCH|APPROACH)\b/.test(E))
    return unk("MINIMA", "Đổi minima cất/hạ cánh tại sân của chuyến — cần đối chiếu thời tiết/minima.");
  // 5-6 procedures
  const procs = procNames(E);
  const mentionsProc = procs.length > 0 || /\b(SID|STAR|IAP|INSTRUMENT APPROACH|RNP APCH|ILS APCH)\b/.test(E);
  if (mentionsProc && role) {
    if (role !== "DEP" && role !== "ARR") return unk("PROCEDURE-ALT", "Procedure tại sân dự bị — cần kiểm tra tay.");
    const planned = role === "DEP" ? f.sid : f.star;
    if (!planned) {
      if (procs.length && procs.some((p) => onRoute(f, p) || pointNames(f).has(stem(p))))
        return procWindow(n, procs.find((p) => onRoute(f, p) || pointNames(f).has(stem(p)))!, role, f, prohibit);
      if (/\b(SID|STAR)\b/.test(E) || procs.length) return unk("PROCEDURE-UNPARSED", "OFP chưa tách được SID/STAR mà NOTAM nói procedure của phase này.");
    } else {
      const hit = procs.filter((p) => p === planned || stem(p) === stem(planned));
      if (hit.length > 1) return unk("PROCEDURE-MULTI", `Trúng nhiều procedure (${hit.join(", ")}).`);
      if (hit.length === 1) return procWindow(n, planned, role, f, prohibit);
      if (role === "ARR" && /\b(IAP|APCH|APPROACH|ILS|RNP)\b/.test(E) && prohibit)
        return unk("APPROACH", "Cấm approach tại sân đến — không trúng STAR nhưng cần xem approach dự kiến.");
      if (procs.length) return no("PROCEDURE-OTHER", `Áp dụng ${procs.join(", ")} — khác ${role === "DEP" ? "SID" : "STAR"} kế hoạch ${planned}.`);
    }
  }
  // 7 ATS route segment
  // 7a listed segments: "1. W215 : YINCHUAN VOR'YHD' - DOMVA."
  const listSegs = atsSegmentList(E);
  if (listSegs.length) {
    if (!f.tokens.size && !f.points.length) return unk("ROUTE-SEGMENT", "Không có route của chuyến để so danh sách ATS route.");
    const res = listSegs.map(([awy, a, b]) => evalSeg(f, awy, a, b));
    const hit = res.find((r) => r.matched === true);
    if (hit) return hit;
    const u = res.find((r) => r.matched === null);
    if (u) return u;
    return no("ROUTE-SEGMENT", `Áp dụng đoạn ${listSegs.map((s) => s[0]).join(", ")} — không có trên FPL.`);
  }
  const seg = /(?:ATS\s+RTE\s+SEGMENT|SEGMENT|RTE)\s+([A-Z]{1,2}\d{1,4}[A-Z]?)\s*\(?\s*([A-Z]{5})\s*-\s*([A-Z]{5})/.exec(E)
    || /\b([A-Z]{1,2}\d{1,4}[A-Z]?)\s+(?:BTN|BETWEEN)\s+([A-Z]{3,5})\s+(?:AND|-)\s+([A-Z]{3,5})\b/.exec(E);
  if (seg) {
    const [, awy, a, b] = seg as unknown as [string, string, string, string];
    if (!f.tokens.size && !f.points.length) return unk("ROUTE-SEGMENT", `Không có route của chuyến để so đoạn ${awy} ${a}-${b}.`);
    return evalSeg(f, awy, a, b);
  }
  // 7b listed ATS routes without segments: "APPLIED ON ROUTES L642, N892, M771 AND L625".
  // Only decides when the NOTAM has no airspace area of its own (an area is measured by geometry).
  const rteList = atsRouteList(E, qCodeOf(n));
  if (rteList.length && !HARD_AIRSPACE.test(E) && !notamGeoms(n).some((g) => g.shape !== "dot")) {
    if (!f.tokens.size && !f.points.length) return unk("ATS-ROUTE-LIST", `Không có route của chuyến để so ATS route ${rteList.join(", ")}.`);
    const flown = rteList.filter((r) => onRoute(f, r));
    if (flown.length) return unk("ATS-ROUTE-LIST", `Chuyến bay trên ATS route ${flown.join(", ")} nêu trong NOTAM — kiểm tra đoạn/FL áp dụng.`);
    const fixes = flownFixes(E, f);
    if (fixes.length) return unk("ATS-ROUTE-LIST", `NOTAM nhắc điểm ${fixes.join(", ")} trên route FPL (route NOTAM: ${rteList.join(", ")}) — kiểm tra tay.`);
    return no("ATS-ROUTE-LIST", `Áp dụng ATS route ${rteList.join(", ")} — không có trên FPL.`);
  }
  // 8 advisory route
  const adr = /ADVISORY\s+ROUTE\s+([A-Z]{1,2}\d{1,4})/.exec(E);
  if (adr && (f.tokens.size || f.points.length) && !onRoute(f, adr[1]!))
    return no("ADVISORY-ROUTE", `Áp dụng advisory route ${adr[1]} — không có trên FPL.`);
  // 9 navaid in quotes
  const nav = [...E.matchAll(/'([A-Z]{2,3})'/g)].map((m) => m[1]!);
  if (!hardOnly && nav.length && /\b(VOR|DME|NDB|TACAN|VORTAC|LOC|GP)\b/.test(E) && !/\b(ATS\s+)?(RTE|ROUTE)S?\b[^]*\b(CLSD|CLOSED)\b|\b(CLSD|CLOSED)\b[^]*\bATS\s+(RTE|ROUTE)/.test(E)) {
    const hitNav = nav.find((x) => onRoute(f, x));
    if (!hitNav) return no("NAVAID", `Navaid ${nav.join(", ")} không có trên FPL.`);
    const ix = f.points.findIndex((p) => String(p.name ?? "").toUpperCase() === hitNav);
    const p = f.points[ix];
    return { matched: true, type: "NAVAID", reason: `Navaid ${hitNav} có trên route.`, fl: p ? Math.round(Number(p.fl_ft || 0) / 100) : null, at: pointTime(f, p) };
  }
  // 10 Jeppesen chart notice
  if (!hardOnly && /\bJEPPESEN\b|\bCHART\s+(CHANGE|NOTICE)/.test(E)) {
    const tok = [...E.matchAll(/\b([A-Z]{1,2}\d{1,4}|[A-Z]{5})\b/g)].map((m) => m[1]!).find((t) => onRoute(f, t));
    if (tok && prohibit) return unk("CHART-ROUTE-RESTRICTION", `Chart notice có hạn chế trên ${tok} của route.`);
    return { matched: true, type: "CHART-ROUTE-RESTRICTION", reason: "Jeppesen chart notice — thông tin briefing.", briefing: true };
  }
  // 11 RFFS
  const rffs = !hardOnly && /\b(RFFS|FIRE\s*FIGHTING|RESCUE AND FIRE)\b/.test(E) ? /\bCAT(?:EGORY)?\s*(\d{1,2})\b/.exec(E) : null;
  if (rffs) {
    if (!role) return no("RFFS", "RFFS tại sân không thuộc chuyến.");
    const need = AC_RFFS[f.acType.toUpperCase()];
    if (!need) return unk("RFFS", `Chưa có hạng RFFS cho loại tàu ${f.acType || "?"}.`);
    const cat = +rffs[1]!;
    if (cat >= need) return brief("BRIEFING-INFO", `RFFS còn CAT ${cat} ≥ CAT ${need} của ${f.acType}.`);
    return airportHitC(code, f, "RFFS", `RFFS còn CAT ${cat} < CAT ${need} của ${f.acType}.`);
  }
  // 12 ILS / GNSS at airport
  if (kind !== "FIR" && (/\bILS\b.*\b(U\/S|DOWNGRADED|NOT AVBL|UNSERVICEABLE)\b/.test(E) || /\b(GNSS|GPS)\b.*\b(UNRELIABLE|U\/S|NOT AVBL|OUTAGE|INTERFERENCE|JAMMING)\b/.test(E))) {
    return role ? unk("NAV-AID-AD", "ILS/GNSS xuống cấp tại sân của chuyến — cần kiểm tra approach.") : no("NAV-AID-AD", "ILS/GNSS tại sân không thuộc chuyến.");
  }
  // 12b operational keyword catalogue (dispatcher list): feasibility items need a dispatcher, secondary items are briefing.
  if (isAirport) {
    if (/\b(TORA|TODA|ASDA|LDA|DECLARED\s+DIST\w*)\b/.test(E) && /\b(REDUCED|RESTRICTED|AVBL|AVAILABLE|CHANGED|DISPLACED)\b/.test(E))
      return unk("PERFORMANCE", "Cự ly công bố (TORA/TODA/ASDA/LDA) thay đổi tại sân của chuyến — cần tính lại tải cất/hạ cánh.");
    if (/\b(ETOPS|EDTO)\b/.test(E))
      return unk("EDTO", "NOTAM nhắc ETOPS/EDTO tại sân của chuyến — kiểm tra sân dự bị đường dài.");
    if (/\b(FUEL|JET\s*A-?1|REFUEL\w*)\b/.test(E)) {
      if (/\b(NOT\s+AVBL|NOT\s+AVAILABLE|NIL|UNAVBL|SHORTAGE|U\/S|SUSPENDED)\b/.test(E) && !/\b(LIMITED|RESTRICTED|DELAY\w*|REDUCED)\b/.test(E))
        return unk("FUEL", "Sân của chuyến không có nhiên liệu — cân nhắc tankering.");
      if (!hardOnly) return brief("BRIEFING-INFO", "Giới hạn dịch vụ nhiên liệu tại sân của chuyến — briefing.");
    }
    if (/\b(CURFEW|OPR\s+HR|OPS\s+HR|OPERATING\s+HOURS?|HOURS\s+OF\s+OPERATION|AD\s+HR|AD\s+OPR)\b/.test(E))
      return unk("AD-HOURS", "Giới hạn giờ hoạt động/curfew tại sân của chuyến — kiểm tra ETA/ETD khi delay.");
    if (/\b(CAT\s*[DE]\b|CODE\s*[EF]\b|WINGSPAN|ACFT\s+TYPE|PBN|RNP\s*\d|CPDLC|ADS-?B|RVSM|NOISE)\b/.test(E) && /\b(NOT\s+AUTH\w*|PROHIBITED|NOT\s+PERMITTED|ONLY|REQUIRED|MANDATORY)\b/.test(E))
      return unk("ACFT-CAPABILITY", "Yêu cầu/giới hạn năng lực tàu bay tại sân của chuyến — đối chiếu trang bị tàu.");
    if (!hardOnly) {
      // Only the explicitly named ground weather-radar outage is briefing.
      // QFMAU alone can cover other meteorological services: never downgrade it wholesale.
      const wxRadarOutage = /\b(?:(?:DOPPLER\s+)?(?:WX|WEATHER|METEOROLOGICAL)\s+RADAR|RADAR\s+(?:WX|WEATHER))\b[^.\n;]*?\b(?:UNSERVICEABLE|U\/S|NOT\s+(?:AVBL|AVAILABLE)|UNAVBL|UNAVAILABLE|OUT\s+OF\s+SERVICE|INOPERATIVE)\b(?:\s+FOR\s+(?:REPAIR|MAINTENANCE))?/g;
      const wxRemainder = E.replace(wxRadarOutage, "");
      if (wxRemainder !== E && !hasHardContent(E) && !PROHIBIT.test(wxRemainder)
          && !/\b(?:OUTAGE|UNAVBL|UNAVAILABLE|OUT\s+OF\s+SERVICE|RESTRICTIONS?|RESTRICTED|LIMITED|REDUCED|INOPERATIVE|MINIMA|MNM|OCA|OCH|MDA|TORA|TODA|ASDA|LDA|RVR|SID|STAR|IAP|APPROACH)\b/.test(wxRemainder))
        return brief("BRIEFING-INFO", "Radar thời tiết mặt đất không hoạt động — thông tin briefing; NOTAM không nêu hạn chế khai thác khác.");
      // Standalone withdrawal of a primary radar is equipment information;
      // it does not establish that approach/ATS services or other sensors remain available.
      const psrWithdrawal = /\b(?:PSR|PRIMARY\s+(?:SURVEILLANCE\s+)?RADAR)\s+(?:(?:IS|HAS\s+BEEN)\s+)?(?:COMPLETELY\s+|PERMANENTLY\s+)?WITHDRAWN\b/;
      const remainder = E.replace(psrWithdrawal, "");
      if (psrWithdrawal.test(E) && !hasHardContent(E) && !PROHIBIT.test(remainder)
          && !/\b(?:OUTAGE|UNAVBL|UNAVAILABLE|OUT\s+OF\s+SERVICE|RESTRICTIONS?|RESTRICTED|LIMITED|REDUCED|INOPERATIVE|MINIMA|MNM|OCA|OCH|MDA|TORA|TODA|ASDA|LDA)\b/.test(remainder))
        return brief("BRIEFING-INFO", "Thông báo thu hồi radar sơ cấp (PSR), không nêu đóng sân/RWY hoặc hạn chế khai thác khác — briefing.");
      if (/\b(NDB|LOCATOR|MARKER|OM|MM|IM|L\s+[A-Z]{2})\b/.test(E) && /\b(U\/S|NOT\s+AVBL|UNSERVICEABLE|OUT\s+OF\s+SERVICE)\b/.test(E))
        return brief("BRIEFING-INFO", "Đài dẫn đường phụ (NDB/marker) hỏng — briefing.");
      if (/\b(FREQ|FREQUENCY|TWR|APP|GND|ATIS|DEL)\b/.test(E) && /\b(CHANGED|CHG|REPLACED|NEW|TEMPO\w*)\b/.test(E) && !/\bU\/S\b/.test(E))
        return brief("BRIEFING-INFO", "Đổi tần số ATC — briefing.");
      if (/\b(ALS|APCH\s+LGT\w*|APPROACH\s+LIGHT\w*|VASIS?|PAPI|APAPI|SALS|REDL|RCLL|TDZ)\b/.test(E))
        return brief("BRIEFING-INFO", "Đèn tiếp cận/PAPI/VASI không hoạt động một phần — briefing.");
      if (/\b(CUSTOMS|IMMIGRATION|HANDLING|GND\s+SVC|SERVICES?|DE-?ICING|PAX\s+BRIDGE|AEROBRIDGE|BRIDGE)\b/.test(E) && /\b(REDUCED|LIMITED|NOT\s+AVBL|UNAVBL|U\/S|SUSPENDED|PPR)\b/.test(E))
        return brief("BRIEFING-INFO", "Dịch vụ sân bay giảm — briefing.");
      if (/\b(CONST\w*|CONSTRUCTION)\b/.test(E) && !RWY_CLSD.test(E) && !/\b(TORA|TODA|ASDA|LDA)\b/.test(E) && !/\b(OBST|OBSTACLE|CRANE)\b/.test(E))
        return brief("BRIEFING-INFO", "Thi công gần đường băng, không đóng RWY — briefing.");
    }
  }
  // 13 admin content
  // Contact details (TEL/PHONE/E-MAIL) never prove a NOTAM is administrative:
  // UAV, firing and airspace NOTAMs always carry a coordination number.
  if (!hardOnly && /\b(CHARGES?|FEES?|NIL AIRAC)\b/.test(E) && !prohibit)
    return no("ADMIN", "Thông tin phí/AIRAC — không ảnh hưởng khai thác.");
  // 14 ADS-B / GNSS / FIR frequency
  if (!hardOnly && kind === "FIR" && /\b(ADS-B|ADSB|GNSS|GPS|FREQ|FREQUENCY|VHF|HF|CPDLC)\b/.test(E) && /\b(U\/S|OUTAGE|NOT AVBL|UNRELIABLE|INTERFERENCE)\b/.test(E)) {
    const fir = qfir || code;
    return f.firs[fir] ? { matched: true, type: "BRIEFING-INFO", reason: `${fir} nằm trên route — thông tin liên lạc/dẫn đường.`, briefing: true } : no("FIR-COM", `FIR ${fir} không thuộc chuyến.`);
  }
  // 15 radio check
  if (!hardOnly && /\bRADIO\s+CHECK\b/.test(E) && !/\b(U\/S|OUTAGE|CLSD|CLOSED)\b/.test(E))
    return role ? brief("BRIEFING-INFO", "Radio check tại sân của chuyến.") : no("RADIO-CHECK", "Radio check tại sân không thuộc chuyến.");
  // 15b stand/taxiway at airports where the flight only departs or might divert: parking
  // stands never matter at DEP/alternates, partial taxiways never at alternates (RWY content keeps grading).
  if (!hardOnly && isAirport && role && role !== "ARR" && AD_SURFACE.test(E) && !/\bRWY\b|\bRUNWAY/.test(E)
      && !ALL_MOVE.test(E) && !AD_CLSD.test(E) && !RWY_CLSD.test(E)) {
    const twy = /\b(TWY|TAXIWAYS?|TAXILANES?)\b/.test(E);
    if (role !== "DEP" || !twy)
      return no("AD-SURFACE-" + role, `Bãi đỗ/đường lăn một phần tại sân ${role} ${code} — không liên quan RWY.`);
  }
  // 15c information-only airport NOTAMs at our airports: wildlife, AD beacon, chart/ERSA amendments,
  // and obstacles/cranes at DEP/ARR that close nothing and change no declared distance or minima.
  if (!hardOnly && isAirport && role && !prohibit && !RWY_CLSD.test(E) && !AD_CLSD.test(E) && !ALL_MOVE.test(E)
      && !/\b(TORA|TODA|ASDA|LDA|MINIMA|MNM|OCA|OCH|MDA|DA\/H|NOT\s+AVBL|U\/S|CLSD|CLOSED)\b/.test(E)) {
    const qc = qCodeOf(n);
    // A GA-only pothole caution is surface information, not a movement-area closure.
    // Require the explicit area + defect + caution; QMA alone never proves a soft notice.
    if (/\b(?:GA|GENERAL\s+AVIATION)\s+(?:MOV|MOVEMENT)\s+AREA\b/.test(E)
        && /\bPOTHOLES?\b/.test(E) && /\b(?:CTN|CAUTION)\b/.test(E)
        && qc !== "QMRLC" && !hasHardContent(E)
        && !/\b(?:RESTRICTIONS?|RESTRICTED|LIMITED|REDUCED|UNAVBL|UNAVAILABLE|OUTAGE|INOPERATIVE)\b/.test(E))
      return brief("BRIEFING-INFO", "Lưu ý ổ gà tại khu vực GA (General Aviation), không nêu đóng sân/RWY hoặc hạn chế khai thác khác — briefing.");
    // A ground/ramp control announcement is contact information, not a closure.
    // QFG alone is insufficient: require establishment/frequency/callsign details
    // and keep unavailable/restricted services on the normal operational path.
    if ((/^QFG/.test(qc) || /\b(?:GND|GROUND)\s+(?:MOV|MOVEMENT)\s+(?:CTL|CONTROL)\b|\bRAMP\s+(?:CTL|CONTROL)\b/.test(E))
        && /\b(?:ESTABLISHED|FREQ|FREQUENCY|CALL\s*SIGN)\b/.test(E)
        && !hasHardContent(E)
        && !/\b(?:OUTAGE|UNAVBL|UNAVAILABLE|OUT\s+OF\s+SERVICE|RESTRICTIONS?|RESTRICTED|LIMITED|REDUCED|INOPERATIVE)\b/.test(E))
      return brief("BRIEFING-INFO", "Thông báo thiết lập/tần số kiểm soát mặt đất, sân đỗ — thông tin liên lạc briefing.");
    if (/\b(WILDLIFE|FLYING\s+FOX|ANIMALS?|BATS)\b/.test(E) || /^Q..HX/.test(qc))
      return brief("BRIEFING-INFO", "Chim/động vật hoang dã quanh sân — briefing.");
    if (/\b(AD\s+BEACON|AERODROME\s+BEACON|ABN|BEACON)\b/.test(E) || /^QLB/.test(qc))
      return brief("BRIEFING-INFO", "Đèn hiệu sân bay — briefing.");
    if (/\bCHARTS?\b[^]*\b(AMD|AMENDED|AMENDMENT)\b|\b(AMD|AMENDED)\b[^]*\bCHARTS?\b|\bERSA\b/.test(E))
      return brief("BRIEFING-INFO", "Tu chỉnh sơ đồ/ấn phẩm sân bay — briefing.");
    if ((role === "DEP" || role === "ARR" || role === "TALT") && /\b(OBST|OBSTACLES?|CRANES?|MAST|TOWER|POLE|CHIMNEY|ANTENNA)\b/.test(E))
      return brief("OBSTACLE-BRIEFING", "Chướng ngại/cẩu tại sân, không đóng RWY, không đổi cự ly công bố/minima — briefing.");
  }
  // 16 airport briefing patterns
  if (!hardOnly && isAirport && /\b(BIRD|BIRDS|WIP|WORK IN PROGRESS|WORKS|ATIS|FRICTION|LGT|LIGHTS?|LIGHTING|PAPI|APAPI|CRANE OPS|GRASS CUTTING)\b/.test(E)
      && !RWY_CLSD.test(E) && !AD_CLSD.test(E) && !ALL_MOVE.test(E) && !(role === "ALT" || role === "RALT" ? prohibit && /WIP|WORK/.test(E) : false)
      && !/\b(OBST|OBSTACLE|CRANE)\b/.test(E))
    return brief("BRIEFING-INFO", "Chim/WIP/đèn/ATIS/friction không đóng đường băng — briefing.");
  // 17 stand / apron / taxiway
  if (isAirport && AD_SURFACE.test(E)) {
    if (ALL_MOVE.test(E) || AD_CLSD.test(E))
      return airportHitC(code, f, "AIRPORT-MOVEMENT", "Đóng toàn bộ taxiway/apron/đường lăn — ảnh hưởng di chuyển trên sân.");
    if (!hardOnly && !RWY_CLSD.test(E)) return brief("BRIEFING-INFO", "Đóng một phần stand/apron/taxiway, sân còn đường khác — briefing.");
  }
  // 18-22 geometry
  const isObst = /\b(OBST|OBSTACLE|CRANE|MAST|TOWER|POLE|CHIMNEY|ANTENNA|WIND TURBINE)\b/.test(E);
  const isUa = /\b(UA|UAS|UAV|RPAS|DRONE|DRONES|PJE|PARACHUT\w*|BALLOON|KITE)\b/.test(E);
  const q = qCoordsOf(n);
  const qRadius = q && q[2] > 0 && q[2] < 500 ? q[2] : 0;
  const geoms = notamGeoms(n).filter((g) => !(g.shape === "circle" && (g.radius_nm || 0) >= 500));
  const areaGeoms = geoms.filter((g) => g.shape !== "dot");
  // Point coordinates written in item E (release point, launch site…) locate the activity; measured
  // only off our own airports so airport NOTAMs keep their airport grading.
  const ptGeoms = !role ? geoms.filter(isEPoint) : [];
  if (areaGeoms.length || ptGeoms.length || (q && qRadius && !(scope === "A" && !role))) {
    if (!f.points.length) return unk("GEOMETRY", "Chưa có điểm route (track) để đo khoảng cách tới vùng NOTAM.");
    const list = areaGeoms.length ? areaGeoms : ptGeoms.length ? ptGeoms : [{ name: "Q", shape: "circle" as const, lat: q![0], lon: q![1], radius_nm: qRadius, ring: [] }];
    let best: { d: number; idx: number } | null = null;
    for (const g of list) {
      const near = geomTrackNear(g, f.points);
      if (near.dist_nm === null) continue;
      if (!best || near.dist_nm < best.d) best = { d: near.dist_nm, idx: near.idx };
    }
    if (!best) return unk("GEOMETRY", "Không đo được khoảng cách tới vùng NOTAM.");
    const p = f.points[best.idx];
    const src = areaGeoms.length ? "hình trong NOTAM" : ptGeoms.length ? "toạ độ điểm trong item E" : `Q-line bán kính ${qRadius} NM`;
    if (best.d <= cfg.corridor_nm) {
      const base = { fl: p ? Math.round(Number(p.fl_ft || 0) / 100) : null, at: pointTime(f, p) };
      if ((isUa || isObst) && !prohibit)
        return { matched: true, type: isObst ? "OBSTACLE-BRIEFING" : "BRIEFING-INFO", reason: `${isObst ? "Chướng ngại" : "UA/UAV"} trong hành lang ${cfg.corridor_nm} NM, không có chữ cấm.`, briefing: true, ...base };
      return { matched: true, type: "GEOMETRY", reason: `Route cách ${src} ${best.d.toFixed(1)} NM ≤ ${cfg.corridor_nm} NM (gần ${p?.name || "điểm"}).`, ...base };
    }
    const routeTok = [...E.matchAll(/\b([A-Z]{1,2}\d{1,4}|[A-Z]{5})\b/g)].map((m) => m[1]!).find((t) => onRoute(f, t));
    if (prohibit && routeTok) return unk("GEOMETRY", `Hình cách route ${best.d.toFixed(1)} NM nhưng item E cấm và nhắc ${routeTok} trên FPL.`);
    return no("GEOMETRY", `Cách đường bay ${best.d.toFixed(0)} NM — ngoài hành lang ${cfg.corridor_nm} NM.`);
  }
  // 20 obstacle/firework at our airport without position
  if (isAirport && (isObst || /\bFIREWORKS?\b/.test(E)) && !/\d+\s*FT/.test(E))
    return unk("OBSTACLE", "Chướng ngại/pháo hoa tại sân của chuyến nhưng thiếu toạ độ/chiều cao.");
  // 21 scope A at alternates
  if ((role === "RALT" || role === "ALT") && !AD_CLSD.test(E))
    return unk("ALTERNATE", "NOTAM tại sân dự bị, không đóng cả sân — cần kiểm tra tay.");
  // 23 scope A, centre, not our airport
  if (scope === "A" && q && !role) return no("AIRPORT-OTHER", "NOTAM sân không thuộc chuyến.");
  // 24 DEP/ARR/alternate match
  if (role === "DEP" || role === "ARR" || role === "TALT") return airportHitC(code, f, "AIRPORT", `NOTAM tại sân ${role} ${code}.`);
  if (role) return airportHitC(code, f, "AIRPORT", `Đóng sân dự bị ${code}.`);
  // 25 named area without boundary
  if (HARD_AIRSPACE.test(E) || REFERS_ELSEWHERE.test(E) || (/\b(DANGER|RESTRICTED|PROHIBITED|TRA|TSA)\b|\b(?:[A-Z]{2})?[DRP]\s?\d{1,4}[A-Z]?\b/.test(E) && /\b(AREA|ZONE|ACT|ACTIVE)\b/.test(E)))
    return unk("NAMED-AIRSPACE", "Vùng có tên chưa có ranh giới trong catalog — không lấy tâm Q-line làm cả vùng.");
  // 26-27 centre only
  if (q) {
    if (!f.points.length) return unk("CENTRE-ONLY", "Chỉ có tâm Q-line, chưa có route để đo.");
    const near = geomTrackNear({ name: "Q", shape: "dot", lat: q[0], lon: q[1], radius_nm: 0, ring: [] }, f.points);
    if (isUa && near.dist_nm !== null && near.dist_nm <= cfg.corridor_nm) {
      const p = f.points[near.idx];
      return { matched: true, type: prohibit ? "UA-CENTRE" : "BRIEFING-INFO", reason: `Tâm UA/PJE cách route ${near.dist_nm.toFixed(1)} NM.`, fl: p ? Math.round(Number(p.fl_ft || 0) / 100) : null, at: pointTime(f, p), briefing: !prohibit };
    }
    return unk("CENTRE-ONLY", "Q-line chỉ có tâm, không có bán kính/vùng — cần kiểm tra tay.");
  }
  // 27b flow control / CTOT / FPL filing procedure: coordination info, never an area to check by hand
  if (!hardOnly && !prohibit && (/^QP[FO]/.test(qCodeOf(n)) || /\b(FLOW\s+(?:CONTROL|CTL)|CTOT|SLOT|ATFM|MINIMUM\s+INTERVAL|MIT|SUBMISSION\s+OF\s+FPL)\b/.test(E)) && !HARD_AIRSPACE.test(E))
    return (qfir && f.firs[qfir]) || f.firs[code] || role
      ? { matched: true, type: "FLOW-CONTROL", reason: "Thủ tục flow control/CTOT/nộp FPL của FIR — thông tin briefing, không phải vùng hạn chế.", briefing: true, flRange: [0, 999] }
      : no("FLOW-CONTROL", "Flow control tại FIR không thuộc chuyến.");
  // 28
  if ((qfir && f.firs[qfir]) || f.firs[code]) return unk("FIR-ONLY", `NOTAM thuộc FIR ${qfir || code} của chuyến, không có toạ độ/đoạn route.`);
  return no("NO-GEOMETRY", "Không thuộc sân/FIR của chuyến.");
}

/** A single coordinate written in item E (not the Q-line centre pin). */
function isEPoint(g: { shape: string; source?: string }): boolean { return g.shape === "dot" && g.source === "e-field"; }

/** Default distance (NM, Filter setting `enroute_low_port_nm`) within which a low en-route FIR NOTAM is kept. */
export const ENROUTE_LOW_PORT_NM = 50;
/** Shortest distance (NM) from the NOTAM area to the DEP/ARR airports; null when it cannot be measured. */
export function lowEnroutePortDistNm(n: Notam, f: AssessFlight): number | null {
  const pts = f.points;
  if (!pts.length) return null;
  const ports: TrackPoint[] = [];
  for (const [code, role] of Object.entries(f.roles)) {
    if (role !== "DEP" && role !== "ARR") continue;
    const p = pts.find((x) => String(x.name ?? "").toUpperCase() === code.toUpperCase()) ?? (role === "DEP" ? pts[0] : pts[pts.length - 1]);
    if (p) ports.push(p);
  }
  if (!ports.length) ports.push(pts[0]!, pts[pts.length - 1]!);
  // The Q-line centre pin says nothing about the area; fall back to the Q-line circle instead.
  let geoms = notamGeoms(n).filter((g) => !(g.shape === "dot" && g.source === "pin"));
  if (!geoms.length) {
    const q = qCoordsOf(n);
    if (q) geoms = [{ name: "Q", shape: "circle", lat: q[0], lon: q[1], radius_nm: q[2] || 0, ring: [] }];
  }
  let best: number | null = null;
  for (const g of geoms) {
    // One airport at a time: a multi-point "track" would measure the segment between DEP and ARR.
    for (const p of ports) {
      const d = geomTrackNear(g, [p]).dist_nm;
      if (d !== null && Number.isFinite(d) && (best === null || d < best)) best = d;
    }
  }
  return best;
}

function stem(p: string): string { return (/^([A-Z]{2,5})/.exec(p) || [, p])[1]!; }
function procNames(E: string): string[] {
  const out = new Set<string>();
  for (const m of E.matchAll(/\b([A-Z]{3,5}\d[A-Z])\b/g)) if (!/^(RWY|TWY|FL|ACFT)/.test(m[1]!)) out.add(m[1]!);
  return [...out];
}
function procWindow(_n: Notam, proc: string, role: Role, f: AssessFlight, prohibit: boolean): Spatial {
  const fix = f.points.findIndex((p) => String(p.name ?? "").toUpperCase() === stem(proc));
  const p = fix >= 0 ? f.points[fix] : undefined;
  if (!p) return { matched: null, type: "SID-STAR", reason: `${proc} đúng FPL nhưng thiếu fix ${role === "DEP" ? "thoát SID" : "vào STAR"}.` };
  const t = pointTime(f, p);
  const fl = Math.round(Number(p.fl_ft || 0) / 100);
  const exp = role === "DEP" ? { expStart: f.etd, expEnd: t } : { expStart: t, expEnd: f.eta };
  if (!prohibit) return { matched: true, type: "BRIEFING-INFO", reason: `Nhắc ${proc} đúng FPL, không có chữ cấm.`, briefing: true, flRange: role === "DEP" ? [0, fl] : [0, fl], ...exp };
  return { matched: true, type: role === "DEP" ? "SID" : "STAR", reason: `Hạn chế ${proc} đúng ${role === "DEP" ? "SID" : "STAR"} trên FPL.`, flRange: [0, fl], ...exp };
}

// --------------------------------------------------------------------------- //
// Altitude
// --------------------------------------------------------------------------- //
function notamBand(n: Notam): [number, number] | null {
  const E = eOf(n);
  if (/\b(OBST|OBSTACLE|CRANE|MAST|TOWER|POLE)\b/.test(E)) {
    const ft = [...E.matchAll(/(\d{2,5})\s*FT\s*(?:AMSL|MSL)/g)].map((m) => +m[1]!);
    if (ft.length) return [0, Math.ceil(Math.max(...ft) / 100)];
  }
  const has = [n.f_field, n.g_field, n.lower, n.upper].some((v) => v !== undefined && v !== null && String(v).trim() !== "") || /\b[FG]\)/i.test(String(n.text ?? ""));
  if (!has) return null;
  const [lo, hi] = notamAltBand(n);
  return [Math.floor(lo / 100), Math.ceil(hi / 100)];
}

// --------------------------------------------------------------------------- //
// _assess_one
// --------------------------------------------------------------------------- //
export function assessNotam(n: Notam, code: string, kind: string, f: AssessFlight, cfg: AssessCfg): Assessment {
  const reasons: string[] = [];
  const out = (level: Level, match_type: string, delay: number | null = null): Assessment => ({ level, earliest_impact_delay_minutes: delay, match_type, reasons });

  // 0 parse errors
  const missing: string[] = [];
  if (!String(n.e_field || n.text || "").trim()) missing.push("E");
  if (!String(n.start ?? "").trim()) missing.push("B");
  if (!String(n.end ?? "").trim()) missing.push("C");
  const b = parseNotamWhen(n.start);
  const perm = /PERM/i.test(String(n.end ?? ""));
  const c = perm ? null : parseNotamWhen(n.end, true);
  if (String(n.start ?? "").trim() && !b) missing.push("B");
  if (String(n.end ?? "").trim() && !perm && !c) missing.push("C");
  if (missing.length) { reasons.push(`Thiếu/không đọc được mục ${[...new Set(missing)].join("/")} — cần kiểm tra tay.`); return out("NEED MANUAL CHECK", "PARSE-ERROR"); }

  const E = eOf(n);
  const evalWith = (hardOnly: boolean): Assessment => assessSpatial(n, code, kind, f, cfg, b, c, spatialMatch(n, code, kind, f, cfg, hardOnly));
  const soft = evalWith(false);
  let res = soft;
  if (hasHardContent(E)) {
    // Read the whole NOTAM: a comms/navaid/lights sentence never hides a closure or restricted area.
    const hard = evalWith(true);
    if (LEVELS.indexOf(hard.level) < LEVELS.indexOf(soft.level)) {
      res = { ...hard, reasons: [...hard.reasons, `Đã xét đủ nội dung: phần phụ (${soft.match_type}) chỉ là ${soft.level}, lấy mức cao nhất.`] };
    }
  }
  const UNID = new Set(["NAMED-AIRSPACE", "CENTRE-ONLY", "AIP-SUP", "FIR-ONLY", "GEOMETRY"]);
  // Only a NOTAM whose area has no resolved boundary (text, AIP SUP/DAH or ENR catalogue) is unidentified.
  const hasBoundary = notamGeoms(n).some((g) => g.shape !== "dot" || isEPoint(g));
  if (res.level === "NEED MANUAL CHECK" && UNID.has(res.match_type) && !hasBoundary && !isAerodromeGround(n, E) && isAirspaceAreaNotam(n, E)) {
    res.unidentified_area = true;
    if (!res.reasons.some((x) => x.includes("UNIDENTIFIED AREA"))) res.reasons.push("UNIDENTIFIED AREA: không xác định được ranh giới vùng ảnh hưởng — cần mở NOTAM/tài liệu tham chiếu để kiểm tra tay.");
  }
  // VIP MOV at the destination while this flight lands (ETA ± margin): holding → extra fuel.
  if (f.roles[code] === "ARR" && isVipMovement(E) && vipOverlaps(b, c, f.eta)) {
    const note = `${vipLabel(b, c)} tại sân đến ${code} trùng giờ hạ cánh (ETA ±${VIP_ARR_BEFORE_MIN === VIP_ARR_AFTER_MIN ? VIP_ARR_BEFORE_MIN : `${VIP_ARR_BEFORE_MIN}/${VIP_ARR_AFTER_MIN}`}′) — có thể phải holding, cần nạp EXTRA FUEL.`;
    res = { ...res, level: "CRITICAL", match_type: "VIP-HOLDING", vip_hold: true, reasons: [note, ...res.reasons.filter((x) => x !== note)] };
  }
  const win = selectWindow(code, normIcao(String(n.qfir ?? "")), f, cfg);
  if (win && (win.start || win.end)) res.window = windowLabel(win);
  return res;
}

function assessSpatial(n: Notam, code: string, kind: string, f: AssessFlight, cfg: AssessCfg, b: Date | null, c: Date | null, sp: Spatial): Assessment {
  const reasons: string[] = [];
  // A dropped NOTAM states only the one gate that dropped it (always the last reason pushed):
  // gates it passed on the way are noise in the dropped list.
  const out = (level: Level, match_type: string, delay: number | null = null): Assessment => ({ level, earliest_impact_delay_minutes: delay, match_type, reasons: level === "NO IMPACT" ? reasons.slice(-1) : reasons });
  const maxD = cfg.max_delay_minutes;
  const qfir = normIcao(String(n.qfir ?? ""));
  const pos: [number, number] | null = (() => { const q = qCoordsOf(n); return q ? [q[0], q[1]] : null; })();

  // 1 role window
  const w = selectWindow(code, qfir, f, cfg);
  if (w) {
    const ov = classifyOverlap(b, c, w, maxD);
    if (ov === "NO") { reasons.push(`Ngoài khung giờ ${w.kind} ${w.ref} ${w.start ? hhmm(w.start) : "?"}–${w.end ? hhmm(w.end) : "?"} (kể cả trễ ${maxD}′).`); return out("NO IMPACT", sp.type); }
    if (ov === "UNRESOLVED" && sp.matched !== false && sp.type !== "BRIEFING-INFO" && sp.type !== "CHART-ROUTE-RESTRICTION") {
      reasons.push(`Thiếu giờ cửa sổ ${w.kind} ${w.ref}.`); return out("NEED MANUAL CHECK", sp.type);
    }
  }

  // 2 schedule (item D) — checked inside the role/FIR window when it is known, else the whole flight
  const sched = parseSchedule(n.d_field);
  const winKnown = !!(w && w.start && w.end);
  const wLabel = w ? `${w.kind} ${w.ref} ${w.start ? hhmm(w.start) : "?"}–${w.end ? hhmm(w.end) : "?"} (kể cả trễ ${maxD}′)` : "";
  const ws = winKnown ? w!.start! : f.etd;
  const we = winKnown ? add(w!.end!, maxD) : f.eta && add(f.eta, maxD + Math.max(cfg.dest_alt_after, cfg.enrt_alt_after));
  let schedHit: Date | null = null;
  if (ws && we) {
    const s0 = b && b > ws ? b : ws, e0 = c && c < we ? c : we;
    if (s0 > e0) { reasons.push(winKnown ? `Ngoài khung giờ ${wLabel}.` : `Ngoài khung giờ chuyến bay (kể cả trễ ${maxD}′).`); return out("NO IMPACT", sp.type); }
    if (!sched.always) {
      let alive = false, unknown = false;
      for (let t = s0.getTime(); t <= e0.getTime(); t += MIN) {
        const r = scheduleActiveAt(sched, new Date(t), pos);
        if (r === true) { alive = true; schedHit = new Date(t); break; }
        if (r === null) unknown = true;
      }
      if (!alive && !unknown) {
        reasons.push(winKnown ? `Lịch D) "${String(n.d_field)}" không hoạt động trong khung giờ ${wLabel}.` : `Lịch D) "${String(n.d_field)}" không hoạt động trong giờ chuyến bay.`);
        return out("NO IMPACT", sp.type);
      }
    }
  }
  if (w && winKnown) {
    const ov = classifyOverlap(b, c, w, maxD);
    const onTime = sched.always || !schedHit || schedHit <= w.end!;
    if (ov === "ON_TIME" && onTime) reasons.push(`Giờ hiệu lực${sched.always ? "" : " (kể cả lịch D)"} giao cửa sổ ${w.kind} ${w.ref} đúng giờ.`);
    else if (ov === "ON_TIME" || ov === "DELAY_ONLY") reasons.push(`Giờ hiệu lực${sched.always ? "" : " (kể cả lịch D)"} chỉ giao cửa sổ ${w.kind} ${w.ref} khi trễ.`);
  }

  // 3 spatial
  reasons.push(sp.reason);
  if (sp.matched === false) return out("NO IMPACT", sp.type);
  if (sp.matched === null) return out("NEED MANUAL CHECK", sp.type);
  // A closed runway is graded by item D when it can be read, else by B)–C): never parked in manual check.
  const rwyShut = sp.type === "RWY-CLOSED";
  const dUnread = rwyShut && sched.unsupported.length > 0;
  if (dUnread) reasons.push(`Lịch D) có phần chưa đọc được (${sched.unsupported.join(" ")}) — đóng RWY tính theo giờ B)–C).`);
  else if (sched.unsupported.length) { reasons.push(`Lịch D) có phần chưa hiểu: ${sched.unsupported.join(" ")}.`); return out("NEED MANUAL CHECK", sp.type); }
  const schedUse: Schedule = dUnread ? { clauses: [], exc: null, unsupported: [], always: true } : sched;

  // 4 altitude
  if (sp.type !== "BRIEFING-INFO" && sp.type !== "CHART-ROUTE-RESTRICTION" && !rwyShut) {
    const band = notamBand(n);
    const fr = sp.flRange ?? (sp.fl !== undefined && sp.fl !== null ? [sp.fl, sp.fl] as [number, number] : null);
    const firKeys = Object.keys(f.firs);
    const firCode = qfir || normIcao(code);
    const agl = altitudeAgl(n);
    if (kind === "FIR" && !agl && band && band[1] < 100 && firKeys.length > 2 && firKeys.indexOf(firCode) > 0 && firKeys.indexOf(firCode) < firKeys.length - 1) {
      // Climb/descent can cross a neighbouring FIR below FL100: only areas far from DEP/ARR are dropped.
      const dPort = lowEnroutePortDistNm(n, f);
      const keepNm = Number.isFinite(Number(cfg.enroute_low_port_nm)) ? Number(cfg.enroute_low_port_nm) : ENROUTE_LOW_PORT_NM;
      if (dPort !== null && dPort > keepNm) {
        reasons.push(`Trần FL${String(band[1]).padStart(3, "0")} dưới FL100 tại FIR giữa đường ${firCode} — cách sân đi/đến ${dPort.toFixed(0)} NM (> ${keepNm} NM).`);
        return out("NO IMPACT", sp.type);
      }
      reasons.push(dPort === null
        ? `FIR ${firCode} là FIR enroute nhưng không đo được cự ly vùng NOTAM tới DEP/ARR — vẫn xét tiếp NOTAM trần FL${band[1]}.`
        : `FIR ${firCode} là FIR enroute nhưng vùng NOTAM cách DEP/ARR ${dPort.toFixed(0)} NM (≤ ${keepNm} NM, đang leo/hạ) — vẫn xét tiếp NOTAM trần FL${band[1]}.`);
    }
    if (!band || !fr) { reasons.push("Thiếu cao độ NOTAM hoặc FL của chuyến tại điểm giao."); return out("NEED MANUAL CHECK", sp.type); }
    const pad = Math.round((cfg.alt_buffer_ft ?? 0) / 100);
    const lo = band[1] >= 900 ? band[0] : Math.max(0, band[0] - pad);
    const hi = band[1] >= 900 ? band[1] : band[1] + pad;
    const padTxt = pad && band[1] < 900 ? ` (buffer ±${pad * 100}ft → FL${lo}–FL${hi})` : "";
    if (agl) reasons.push(`Trần ${String(n.g_field || "AGL")} tính từ mặt đất; số ft quy đổi không phải FL/AMSL, cần chú ý khi leo/hạ hoặc tiếp cận.`);
    if (!(lo <= fr[1] && fr[0] <= hi)) {
      // AGL and FL have different datums: without terrain height, being above the
      // numeric conversion is not evidence that the aircraft clears the area.
      if (agl) {
        reasons.push("Chưa có cao độ địa hình để đổi trần AGL sang AMSL — cần kiểm tra tay, không kết luận NO IMPACT theo cao độ.");
        return out("NEED MANUAL CHECK", sp.type);
      }
      const bufTxt = pad && band[1] < 900 ? ` (đã tính buffer ${pad * 100} ft)` : "";
      reasons.push(fr[0] > hi
        ? `Trần NOTAM FL${String(band[1]).padStart(3, "0")} thấp hơn mực bay FL${fr[0]}${bufTxt}.`
        : `Sàn NOTAM FL${String(band[0]).padStart(3, "0")} cao hơn mực bay FL${fr[1]}${bufTxt}.`);
      if (sp.type === "ROUTE-SEGMENT") return out("BRIEFING INFO", sp.type);
      return out("NO IMPACT", sp.type);
    }
    reasons.push(`FL ${fr[0]}${fr[1] !== fr[0] ? "–" + fr[1] : ""} nằm trong dải FL${band[0]}–FL${band[1]}${padTxt}.`);
  }

  // 5 earliest delay
  const active = (t: Date): Tri => {
    if (b && t < b) return false;
    if (c && t > c) return false;
    return scheduleActiveAt(schedUse, t, pos);
  };
  let es = sp.expStart ?? null, ee = sp.expEnd ?? null;
  const at = sp.at ?? null;
  if (!at && !(es && ee)) { es = f.etd; ee = f.eta; }
  if (!at && !(es && ee)) {
    if (sp.briefing) return out("BRIEFING INFO", sp.type);
    reasons.push("Thiếu giờ phơi nhiễm (ETD/ETA/giờ qua điểm)."); return out("NEED MANUAL CHECK", sp.type);
  }
  let unknown = false;
  for (let d = 0; d <= maxD; d++) {
    let r: Tri = false;
    if (at) r = active(add(at, d));
    else {
      const s = add(es!, d).getTime(), e = add(ee!, d).getTime();
      for (let t = s; t <= Math.max(s, e); t += MIN) {
        const x = active(new Date(t));
        if (x === true) { r = true; break; }
        if (x === null) r = null;
      }
    }
    if (r === true) {
      if (sp.briefing) return out("BRIEFING INFO", sp.type, d);
      if (d === 0) { reasons.push("Có hiệu lực đúng giờ kế hoạch."); return out("CRITICAL", sp.type, 0); }
      const buf = Math.round(cfg.delay_buffer_minutes ?? DEFAULT_ASSESS_CFG.delay_buffer_minutes);
      if (d <= buf) { reasons.push(`Ảnh hưởng nếu trễ ${d}′ — nằm trong buffer ${buf}′ nên tính CRITICAL.`); return out("CRITICAL", sp.type, d); }
      reasons.push(`Chỉ ảnh hưởng nếu trễ từ ${d} phút (ngoài buffer ${buf}′).`); return out("DELAY-ONLY", sp.type, d);
    }
    if (r === null) unknown = true;
  }
  if (unknown && rwyShut) { reasons.push("Không tính được lịch D) tại giờ khai thác — đóng RWY tính theo giờ B)–C)."); return out("CRITICAL", sp.type, 0); }
  if (unknown) { reasons.push("Có phút không tính được lịch hoạt động."); return out("NEED MANUAL CHECK", sp.type); }
  reasons.push(`Không hoạt động trong giờ bay qua (kể cả trễ ${maxD}′).`);
  return out("NO IMPACT", sp.type);
}
