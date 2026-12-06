/** Airport document pages (Jeppesen/AIP chart packs): browser-safe page classification and rule checks. */
export type DocKind = "briefing" | "noise" | "works" | "airport" | "sid" | "star" | "approach" | "other";
export type DocPageInfo = { kind: DocKind; chart_id: string; eff: string; title: string };
export type DocCond = { roles?: string[]; lt_from?: string; lt_to?: string; types?: string[]; regs?: string[]; valid_from?: string; valid_to?: string };
export type DocRule = { id?: string; icao: string; title: string; severity: string; cond: DocCond | null; status: string; chart_id?: string; page?: number | null; page_hash?: string };
export type DocFlight = { role: string; hmUtc: number | null; spanUtc?: [number | null, number | null] | null; tzMin: number | null; ac: string; reg: string; today: string };
export type DocHit = { sev: "critical" | "warning"; why: string };

export const DOC_KINDS: { kind: DocKind; label: string }[] = [
  { kind: "briefing", label: "Airport Briefing" },
  { kind: "noise", label: "Noise" },
  { kind: "works", label: "Hạn chế / thi công" },
  { kind: "airport", label: "Sơ đồ sân" },
  { kind: "star", label: "STAR" },
  { kind: "sid", label: "SID" },
  { kind: "approach", label: "Approach" },
  { kind: "other", label: "Khác" },
];
export const DOC_BODY_MAX = 12000;
/** Pages whose text may hold operating restrictions; charts are lookup-only. */
export const DOC_RULE_KINDS: DocKind[] = ["briefing", "noise", "works", "airport"];

/** "UHMP.pdf" → "UHMP"; anything that is not a bare 4-letter ICAO file name → "". */
export function docIcaoOfFile(name: string): string {
  const m = /(?:^|[\\/])([A-Za-z]{4})\.pdf$/i.exec(String(name || "").trim());
  return m && m[1] ? m[1].toUpperCase() : "";
}

/**
 * Stable short hash of a page's letters and digits, independent of their order and spacing: the server-side
 * and in-browser PDF readers return the same characters in different reading order, and only a real text change may differ.
 */
export function docPageHash(text: string): string {
  const s = (String(text || "").toUpperCase().match(/[A-Z0-9]/g) || []).sort().join("");
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

/** Chart index number, page type, revision date and a short title read from one page's text. */
export function classifyDocPage(text: string): DocPageInfo {
  const full = String(text || "");
  const head = full.slice(0, 900), edge = head + "\n" + full.slice(-300);
  let chart = "";
  const ids: string[] = [];
  for (const m of edge.matchAll(/(?<![\d-])([1-9]\d)-(\d{1,2}[A-Z]?\d{0,2}[A-Z]?\d?)(?![\w-])/g)) {
    const a = m[1] ?? "", b = m[2] ?? "";
    if (b.startsWith("0") || Number(a) > 49) continue;
    ids.push(a + "-" + b);
  }
  // A chart index with a letter or a one-digit suffix is never a latitude/longitude tick.
  chart = ids.find(id => /-\d[A-Z]|-\d$|[A-Z]/.test(id)) || ids[0] || "";
  let kind: DocKind = "other";
  if (chart) {
    const [a = "", b = ""] = chart.split("-");
    if (a.endsWith("0")) {
      const c = b.charAt(0);
      kind = c === "1" ? (b.startsWith("1P") ? "briefing" : "other") : c === "2" ? "star" : c === "3" ? "sid" : c === "4" ? "noise" : c === "8" ? "works" : c === "9" ? "airport" : "other";
    } else kind = "approach";
  }
  if (/AIRPORT\s*\.?\s*BRIEFING/.test(head)) kind = "briefing";
  else if (/\.NOISE\.|NOISE ABATEMENT/.test(head)) kind = "noise";
  else if (/\.SID\./.test(head)) kind = "sid";
  else if (/\.STAR\./.test(head)) kind = "star";
  else if (/ADDITIONAL RUNWAY INFORMATION/.test(full) && kind === "other") kind = "airport";
  else if (/RESTRICTIONS TO AIRCRAFT OPERATIONS/.test(head)) kind = "works";
  const date = /\b(\d{1,2} (?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC) \d{2})\b/.exec(edge);
  const effm = /\.Eff\.(\d{1,2})\.([A-Za-z]{3})\./.exec(edge);
  const eff = [date && date[1], effm ? "Eff " + effm[1] + " " + effm[2] : ""].filter(Boolean).join(" · ");
  let title = "";
  const lines = full.split(/\r?\n/).map(l => l.trim()).filter(Boolean).slice(0, 60);
  const want = kind === "approach" ? /\b(ILS|LOC|RNAV|RNP|GLS|VOR|NDB|VISUAL|LDA|GNSS|RNV)\b/
    : kind === "sid" ? /\b(DEPARTURE|DEPARTURES|SID)\b/
    : kind === "star" ? /\b(ARRIVAL|ARRIVALS|STAR)\b/
    : kind === "briefing" ? /^\d\.\s+[A-Z]{4,}/
    : kind === "works" ? /\b(RECONSTRUCTION|WORKS?|CLOSURE|RESTRICTIONS)\b/ : null;
  if (want) title = lines.find(l => l.length <= 70 && want.test(l) && !/JEPPESEN|^\.\w+\.$/.test(l)) || "";
  return { kind, chart_id: chart, eff, title: title.slice(0, 80) };
}

/** Approved rules whose source page text is no longer in the new document: they need a fresh look. */
export function rulesNeedingReview(rules: { id: string; status: string; page_hash: string }[], newHashes: string[]): string[] {
  const have = new Set(newHashes);
  return rules.filter(r => r.status === "approved" && r.page_hash && !have.has(r.page_hash)).map(r => r.id);
}

/** Admin input → stored condition: only known keys, upper-case lists, HHMM times and ISO dates survive. */
export function cleanDocCond(raw: unknown): DocCond {
  const src = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const out: DocCond = {};
  const list = (v: unknown, ok: RegExp) => (Array.isArray(v) ? v : String(v ?? "").split(/[\s,;]+/)).map(x => String(x).trim().toUpperCase()).filter(x => ok.test(x)).slice(0, 30);
  const roles = list(src["roles"], /^(DEP|ARR|ALT|ERA)$/); if (roles.length) out.roles = roles;
  const types = list(src["types"], /^[A-Z0-9]{2,8}$/); if (types.length) out.types = types;
  const regs = list(src["regs"], /^[A-Z0-9-]{3,8}$/); if (regs.length) out.regs = regs;
  const hm = (v: unknown) => { const d = String(v ?? "").replace(/\D/g, ""); return /^([01]\d|2[0-3])[0-5]\d$/.test(d) ? d : ""; };
  const a = hm(src["lt_from"]), b = hm(src["lt_to"]);
  if (a && b) { out.lt_from = a; out.lt_to = b; }
  const day = (v: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(v ?? "")) ? String(v) : "";
  const f = day(src["valid_from"]), t = day(src["valid_to"]);
  if (f) out.valid_from = f;
  if (t) out.valid_to = t;
  return out;
}

// Self-contained: injected into the tool page via toString().
/**
 * One approved rule against one airport role of one flight.
 * null = does not apply; "critical" only when every stated condition is known and met on a red rule;
 * missing flight data or a rule waiting for re-approval never goes above "warning" and never reads as clear.
 */
export function docRuleHit(rule: DocRule, f: DocFlight): DocHit | null {
  if (!rule || (rule.status !== "approved" && rule.status !== "review")) return null;
  const c = rule.cond || {};
  if (f.today) {
    if (c.valid_from && f.today < c.valid_from) return null;
    if (c.valid_to && f.today > c.valid_to) return null;
  }
  if (c.roles && c.roles.length && c.roles.indexOf(f.role) < 0) return null;
  let unsure = false;
  const key = (s: string) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (c.types && c.types.length) {
    const ac = key(f.ac);
    if (!ac) unsure = true;
    else if (!c.types.some(t => ac.indexOf(key(t)) >= 0)) return null;
  }
  if (c.regs && c.regs.length) {
    const reg = key(f.reg);
    if (!reg) unsure = true;
    else if (!c.regs.some(r => { const k = key(r); return !!k && (reg === k || reg.slice(-k.length) === k || k.slice(-reg.length) === reg); })) return null;
  }
  let when = "";
  if (c.lt_from && c.lt_to) {
    const hm = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(2, 4));
    const a = hm(c.lt_from), b = hm(c.lt_to);
    const inside = (m: number) => a === b ? true : a < b ? m >= a && m <= b : m >= a || m <= b;
    const local = (utc: number) => (((utc + (f.tzMin || 0)) % 1440) + 1440) % 1440;
    when = " " + c.lt_from + "–" + c.lt_to + " LT";
    if (f.tzMin == null) unsure = true;
    else if (f.role === "ERA") {
      const span = f.spanUtc || [null, null], from = span[0], to = span[1];
      if (from == null || to == null) unsure = true;
      else {
        const len = (((to - from) % 1440) + 1440) % 1440;
        let meet = false;
        for (let m = 0; m <= len && !meet; m += 5) meet = inside(local(from + m));
        if (!meet && !inside(local(to))) return null;
      }
    } else if (f.hmUtc == null) unsure = true;
    else if (!inside(local(f.hmUtc))) return null;
  }
  const review = rule.status === "review";
  const ref = rule.chart_id || (rule.page ? "p." + rule.page : "");
  const why = f.role + " " + rule.icao + ": " + rule.title + when + (ref ? " [" + ref + "]" : "")
    + (unsure ? " — thiếu dữ liệu để đối chiếu" : "") + (review ? " — tài liệu đã đổi, cần duyệt lại" : "");
  return { sev: !review && !unsure && rule.severity === "red" ? "critical" : "warning", why };
}
