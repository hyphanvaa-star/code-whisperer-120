// Obstacle NOTAMs (cranes, masts…) list independent points, not an airspace boundary.
// Browser-safe and pure: callers pass the parsed coordinates and the runway rows.
export type ObstPt = [number, number];
/** [low end ident, lat, lon, high end ident, lat, lon] — OurAirports runway ends. */
export type RwyRow = [string, number, number, string, number, number];
export interface ObstSite { n: number; lat: number; lon: number }
export interface ObstSuspect extends ObstSite { dist_nm: number }
export interface ObstSplit { good: ObstSite[]; suspect: ObstSuspect[] }
export interface RwyPosition {
  rwy: string;
  /** Distance from the runway centreline, metres. */
  offset_m: number;
  /** Compass side of the centreline the point lies on (N, NE, E…). */
  side: string;
  /** "abeam" = beside the runway itself, "beyond" = past one of its ends. */
  zone: "abeam" | "beyond";
  /** Nearest threshold and the along-axis distance to it, metres. */
  thr: string;
  thr_m: number;
  /** Straight-line distance to that threshold, metres. */
  direct_m: number;
}

/** A listed coordinate further than this from the NOTAM's own position is a typing error, not an obstacle. */
export const OBST_OUTLIER_NM = 30;
/** Runway-relative wording is only meaningful close to the airport. */
export const OBST_RWY_MAX_M = 20000;
/** Q-line radius above which the Q centre no longer pins one aerodrome. */
const Q_LOCAL_NM = 25;

const OBST_WORDS = /\b(?:CRANES?|OBST(?:ACLE)?S?|MASTS?|CHIMNEYS?|WIND\s+TURBINES?|PILING\s+RIGS?)\b/i;
const AREA_WORDS = /BOUNDED|JOINING|STRAIGHT\s+LINES|\bWI\s+(?:THE\s+)?AREA\b|\bALONG\b|\bPOLYGON\b|\bRAD(?:IUS)?\b|\bARC\b/i;
const LL_CHAIN = /\d{4,7}(?:\.\d+)?\s*[NS]\s*\d{5,8}(?:\.\d+)?\s*[EW]\s*-\s*\d{4,7}(?:\.\d+)?\s*[NS]/i;
const AIRSPACE_WORDS = /\b(?:FIRING|ROCKET|MISSILE|UNMANNED|UAS|UAV|RPAS|DRONES?|BALLOONS?|PJE|PARACHUT\w*|DANGER\s+AREA|RESTRICTED\s+AREA|PROHIBITED\s+AREA|FIREWORKS?|LASER)\b/i;

/** True when item E lists obstacle positions one by one (never a boundary to join). */
export function isObstaclePointList(qsubj: string, body: string): boolean {
  const e = String(body || "").replace(/^\s*Q\).*$/gim, "");
  if (AREA_WORDS.test(e) || LL_CHAIN.test(e)) return false;
  if (String(qsubj || "").toUpperCase() === "OB") return true;
  return OBST_WORDS.test(e) && !AIRSPACE_WORDS.test(e);
}

function distNm(a: ObstPt, b: ObstPt): number {
  const r = Math.PI / 180;
  const h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2
    + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
  return 2 * 3440.065 * Math.asin(Math.min(1, Math.sqrt(h)));
}
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** Separates plausible obstacle points from mistyped ones; never "corrects" a coordinate. */
export function splitObstacleSites(pts: ObstPt[], origin: [number, number, number] | null): ObstSplit {
  const all = pts.map((p, i) => ({ n: i + 1, lat: p[0], lon: p[1] }));
  const judge = (ref: ObstPt): ObstSplit => {
    const good: ObstSite[] = [], suspect: ObstSuspect[] = [];
    for (const s of all) {
      const d = distNm(ref, [s.lat, s.lon]);
      if (d > OBST_OUTLIER_NM) suspect.push({ ...s, dist_nm: d }); else good.push(s);
    }
    return { good, suspect };
  };
  if (origin && (origin[2] || 0) <= Q_LOCAL_NM) {
    const byQ = judge([origin[0], origin[1]]);
    // A Q-line that agrees with no listed point cannot tell which side is wrong.
    if (byQ.good.length) return byQ;
  }
  if (all.length >= 3) {
    const byCluster = judge([median(all.map((s) => s.lat)), median(all.map((s) => s.lon))]);
    if (byCluster.good.length > byCluster.suspect.length) return byCluster;
  }
  return { good: all, suspect: [] };
}

const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

/** Position of a point relative to the nearest runway of the airport. */
export function runwayPosition(lat: number, lon: number, rwys: RwyRow[]): RwyPosition | null {
  let best: (RwyPosition & { seg: number }) | null = null;
  for (const [le, lat1, lon1, he, lat2, lon2] of rwys || []) {
    const k = 111320, c = Math.cos((lat1 * Math.PI) / 180);
    const bx = (lon2 - lon1) * k * c, by = (lat2 - lat1) * k; // high end, metres east/north of low end
    const px = (lon - lon1) * k * c, py = (lat - lat1) * k;
    const len = Math.hypot(bx, by);
    if (!(len > 100)) continue;
    const t = (px * bx + py * by) / len; // along the axis from the low end
    const ox = px - (bx / len) * t, oy = py - (by / len) * t; // centreline → point
    const off = Math.hypot(ox, oy);
    const tc = Math.max(0, Math.min(len, t));
    const seg = Math.hypot(px - (bx / len) * tc, py - (by / len) * tc);
    if (best && best.seg <= seg) continue;
    const nearLow = t <= len / 2;
    const brg = ((Math.atan2(ox, oy) * 180) / Math.PI + 360) % 360;
    best = {
      seg, rwy: `${le}/${he}`, offset_m: off,
      side: off < 5 ? "" : COMPASS[Math.round(brg / 45) % 8]!,
      zone: t < 0 || t > len ? "beyond" : "abeam",
      thr: nearLow ? le : he,
      thr_m: nearLow ? Math.abs(t) : Math.abs(t - len),
      direct_m: nearLow ? Math.hypot(px, py) : Math.hypot(px - bx, py - by),
    };
  }
  if (!best || best.seg > OBST_RWY_MAX_M) return null;
  const { seg: _seg, ...pos } = best;
  return pos;
}

const SIDE_VI: Record<string, string> = { N: "Bắc", NE: "Đông Bắc", E: "Đông", SE: "Đông Nam", S: "Nam", SW: "Tây Nam", W: "Tây", NW: "Tây Bắc" };
const metres = (m: number) => (m >= 1000 ? `${(Math.round(m / 10) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })} km` : `${Math.round(m / 10) * 10} m`);

export function runwayPositionText(pos: RwyPosition): string {
  const off = pos.side ? `lệch ~${metres(pos.offset_m)} về phía ${SIDE_VI[pos.side] ?? pos.side} tim RWY ${pos.rwy}` : `nằm trên trục tim RWY ${pos.rwy}`;
  const along = pos.zone === "abeam"
    ? `ngang thân đường băng, cách thềm ${pos.thr} ~${metres(pos.thr_m)} dọc trục`
    : `ngoài đầu RWY ${pos.thr}, cách thềm ~${metres(pos.thr_m)} dọc trục`;
  return `${off} · ${along}`;
}

/** Height wording exactly as written in the NOTAM (never converted or guessed). */
export function obstacleHeightText(body: string): string {
  const m = /\b(?:MAX(?:IMUM)?\s+)?(?:HGT|HEIGHT|ELEV(?:ATION)?)\s*(?:OF\s+)?:?\s*(\d+(?:\.\d+)?)\s*(FT|M)\b(?:\s*(AGL|AMSL|AAL))?/i.exec(String(body || ""));
  return m ? `${m[1]} ${m[2]!.toUpperCase()}${m[3] ? ` ${m[3].toUpperCase()}` : ""}` : "";
}

export interface ObstReport { sites: [number, number, number][]; lines: string[]; height: string }

/** Lines shown under the NOTAM: one per listed point, suspect coordinates named instead of drawn. */
export function obstacleReport(split: ObstSplit, rwys: RwyRow[] | undefined, body: string): ObstReport | null {
  if (!split.good.length && !split.suspect.length) return null;
  const many = split.good.length + split.suspect.length > 1;
  const lines: string[] = [];
  const rows = [...split.good.map((s) => ({ s, bad: null as ObstSuspect | null })), ...split.suspect.map((s) => ({ s, bad: s }))]
    .sort((a, b) => a.s.n - b.s.n);
  let located = false;
  for (const { s, bad } of rows) {
    const tag = many ? `Điểm ${s.n}: ` : "";
    if (bad) { lines.push(`${tag}toạ độ ghi trong NOTAM cách vị trí NOTAM ${Math.round(bad.dist_nm)} NM — nghi gõ nhầm, không vẽ; cần kiểm tra tay`); continue; }
    const pos = rwys?.length ? runwayPosition(s.lat, s.lon, rwys) : null;
    if (!pos) continue;
    located = true;
    lines.push(tag + runwayPositionText(pos));
  }
  if (!located && !split.suspect.length) return null;
  return { sites: split.good.map((s) => [s.n, s.lat, s.lon]), lines, height: obstacleHeightText(body) };
}
