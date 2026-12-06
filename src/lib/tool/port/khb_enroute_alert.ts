/** KHB ENROUTE ALT cell: the same weather and limit warnings as the single-airport cells, over every airport in the cell. */
type Pack = { status?: string; why?: string; when?: string } | null | undefined;
type LimHit = { sev: string; why: string };

// The three functions below are self-contained: they are injected into the tool page via toString().
/** Worst existing TAF verdict among the cell's airports; no new thresholds, airports without a pack are left out. */
export function enrouteWxPack(items: { code: string; pack: Pack }[]): { status: string; why: string } | null {
  const of = (s: string) => items.filter(i => i.pack && String(i.pack.status || "") === s);
  const bad = of("bad"), nil = of("nil");
  const list = bad.length ? bad : nil;
  if (!list.length) return null;
  const why = list.map(i => i.code + (i.pack && i.pack.why && bad.length ? " (" + i.pack.why + ")" : "")).join(", ");
  return { status: bad.length ? "bad" : "nil", why };
}

/** Limit hits that name this airport as a whole word, for the per-airport hover card. */
export function enrouteHitsFor(list: LimHit[], code: string): LimHit[] {
  const want = String(code || "").toUpperCase();
  if (!want) return [];
  return (list || []).filter(h => String(h.why || "").toUpperCase().split(/[^A-Z0-9]+/).includes(want));
}

/**
 * An en-route alternate has no arrival time, so a curfew is compared with the whole ETD→ETA span (minutes of day):
 * true = the span meets the curfew, false = it cannot, null = the span is unknown.
 */
export function spanMeets(from: number | null, to: number | null, inside: (hm: number) => boolean): boolean | null {
  if (from == null || to == null) return null;
  const span = (((to - from) % 1440) + 1440) % 1440;
  for (let m = 0; m <= span; m += 5) if (inside((from + m) % 1440)) return true;
  return inside(to);
}

const SCRIPT = `
var ftEnrouteWxPack = ${enrouteWxPack.toString()};
var ftEnrouteHitsFor = ${enrouteHitsFor.toString()};
var ftSpanMeets = ${spanMeets.toString()};
`;

export function patchKhbEnrouteAlertPage(html: string): string {
  return html
    .replace('function ftLimHits(st){', () => SCRIPT + 'function ftLimHits(st){')
    .replace('const hits = {dep: [], arr: [], talt: [], alt1: [], alt2: []};', 'const hits = {dep: [], arr: [], talt: [], alt1: [], alt2: [], route: []};')
    .replace('    ["alt2", st.alt2, "ALT2"]\n  ];', '    ["alt2", st.alt2, "ALT2"]\n  ];\n  const ftRalts = typeof ftEnrouteAirports === "function" ? ftEnrouteAirports(st.route) : [];\n  ftRalts.forEach(function(c){ places.push(["route", c, "ENR"]); });')
    .replace('      const clock = (p[0] === "dep") ? (st.utc || st.etd) : (st.etaUtc || st.utc);',
      '      if(p[0] === "route"){\n        const meets = ftSpanMeets(ftHm(st.utc), ftHm(st.etaUtc), function(hm){ return ftInCurfew(hm, row.start, row.end); });\n        if(meets === true) ftLimAdd(hits.route, "warning", "ENR " + ftAptNorm(p[1]) + " có curfew " + window + " — nằm trong khung bay ETD→ETA, cần đối chiếu giờ");\n        else if(meets == null) ftLimAdd(hits.route, "warning", "ENR " + ftAptNorm(p[1]) + " có curfew " + window + " — chưa đối chiếu giờ");\n        return;\n      }\n      const clock = (p[0] === "dep") ? (st.utc || st.etd) : (st.etaUtc || st.utc);')
    .replace('const mapR = {DEP:"dep", DEST:"arr", TALT:"talt", ALT1:"alt1", ALT2:"alt2"};', 'const mapR = {DEP:"dep", DEST:"arr", TALT:"talt", ALT1:"alt1", ALT2:"alt2", RALT:"route"};')
    .replace('talt: st.talt, etops: !!st.etops},', 'talt: st.talt, ralts: ftRalts, etops: !!st.etops},')
    .replace('|| key === "alt2" || key === "ac" || key === "utc" || key === "etaUtc" || key === "reg"))', '|| key === "alt2" || key === "ac" || key === "utc" || key === "etaUtc" || key === "reg" || key === "route"))')
    .replace('  td._ftTipPack = current;', '  td._ftTipPack = current;\n  td._ftWxSrc = () => ftEnrouteWxPack(ftEnrouteAirports(inp.value).map(c => ({code: c, pack: ftTafPlace(st, c, "RALT")})));\n  td._ftAirportLimits = () => ftEnrouteHitsFor(ftLimHits(st).route, active);')
    .replace('document.querySelectorAll("#wrapFplText [data-ft-airport-hover]")', 'document.querySelectorAll("#wrapFplText [data-ft-airport-hover],#wrapFplText [data-ft-enroute-hover]")')
    .replace('if(inp.closest("[data-ft-airport-hover]")){ inp.removeAttribute("title");', 'if(inp.closest("[data-ft-airport-hover],[data-ft-enroute-hover]")){ inp.removeAttribute("title");');
}
