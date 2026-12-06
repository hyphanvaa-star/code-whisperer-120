/** Approved airport-document rules as Flight Planning limit hits and one Flight Supervisor Validation item. */
import { docRuleHit } from "./airport_docs";

const SCRIPT = `
var ftDocRuleHit = ${docRuleHit.toString()};
window.__ftDocRules = window.__ftDocRules || {rules: [], tz: {}, iata: {}, at: 0};
/* Approved rules for the whole catalogue: read at start, every 10 minutes and after an admin edit; a failed read keeps the last copy. */
window.ftDocRulesLoad = function(force){
  const R = window.__ftDocRules;
  if(!force && Date.now() - R.at < 600000) return Promise.resolve(R);
  R.at = Date.now();
  return fetch("/api/airport-docs/active").then(r => r.json()).then(d => {
    if(!d || d.error || !Array.isArray(d.rules)) return R;
    R.rules = d.rules; R.tz = d.tz || {}; R.iata = d.iata || {};
    if(typeof ftPaintAllLim === "function") ftPaintAllLim();
    if(typeof cmpValPaint === "function") document.querySelectorAll('#cmpBody td[data-w="val"][data-sid]').forEach(td => cmpValPaint(td.dataset.sid));
    return R;
  }).catch(() => R);
};
setTimeout(() => window.ftDocRulesLoad(true), 2500);
setInterval(() => window.ftDocRulesLoad(false), 120000);
function ftDocIcao(code){
  const c = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if(c.length === 4) return c;
  const R = window.__ftDocRules, brief = (window.__ftApBrief || {})[c];
  return (R.iata && R.iata[c]) || (typeof FT_IATA_ICAO !== "undefined" && FT_IATA_ICAO[c]) || (brief && !brief.then && brief.icao) || "";
}
/* places: [key, typed code, role]; add(key, sev, why). Airports without an approved rule add nothing — never a "clear". */
function ftDocEval(places, f, add){
  const R = window.__ftDocRules;
  if(!R.rules.length) return;
  places.forEach(function(p){
    const icao = ftDocIcao(p[1]);
    if(!icao) return;
    const shown = String(p[1] || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    R.rules.forEach(function(rule){
      if(rule.icao !== icao) return;
      const hit = ftDocRuleHit(Object.assign({}, rule, {icao: shown}), {role: p[2], hmUtc: p[3], spanUtc: f.span, tzMin: icao in R.tz ? R.tz[icao] : null, ac: f.ac, reg: f.reg, today: f.today});
      if(hit) add(p[0], hit.sev, "DOC · " + hit.why);
    });
  });
}
function ftDocHits(st, hits, places){
  const roleOf = {dep: "DEP", arr: "ARR", talt: "ALT", alt1: "ALT", alt2: "ALT", route: "ERA"};
  const etd = ftHm(st.utc), eta = ftHm(st.etaUtc);
  ftDocEval(places.filter(p => hits[p[0]] && roleOf[p[0]]).map(p => [p[0], p[1], roleOf[p[0]], p[0] === "dep" ? etd : p[0] === "route" ? null : eta]),
    {span: [etd, eta], ac: st.ac || "", reg: st.reg || "", today: new Date().toISOString().slice(0, 10)},
    function(key, sev, why){ ftLimAdd(hits[key], sev, why); });
}
/* Flight Supervisor: one Validation item for the unique in-window sector, only when a rule applies. */
function cmpDocItem(sid){
  if(!window.__ftDocRules.rules.length || typeof cmpActionFlight !== "function") return null;
  const row = ((typeof lastCmp !== "undefined" && lastCmp && lastCmp.table) || []).find(r => String(r.sector_id) === String(sid));
  const f = row ? cmpActionFlight(row) : null;
  if(!f) return null;
  const hm = function(v){ const t = Date.parse(v); if(!isFinite(t)) return null; const d = new Date(t); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  const etd = hm(f.std), eta = hm(f.sta), day = isFinite(Date.parse(f.std)) ? new Date(f.std).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
  const places = [["dep", f.dep_icao || f.dep, "DEP", etd], ["arr", f.dest_icao || f.dest, "ARR", eta]];
  [row.alt1, row.alt2, row.alt3].forEach(function(a){ if(a) places.push(["alt", a, "ALT", eta]); });
  const lines = []; let bad = false;
  ftDocEval(places, {span: [etd, eta], ac: f.ac_type || f.acft_type || "", reg: f.reg || "", today: day}, function(key, sev, why){
    if(lines.indexOf(why) < 0) lines.push(why);
    if(sev === "critical") bad = true;
  });
  return lines.length ? {label: "AIRPORT DOC", level: bad ? "bad" : "warn", text: lines.join("\\n")} : null;
}
/* Alt+click on an airport cell opens that airport's documents. */
document.addEventListener("click", function(ev){
  if(!ev.altKey || !ev.target || !ev.target.closest || typeof window.adOpen !== "function") return;
  const cell = ev.target.closest("[data-ft-airport-hover],[data-ft-enroute-hover]");
  const icao = cell && typeof ftAirportCode === "function" ? ftDocIcao(ftAirportCode(cell)) : "";
  if(!icao) return;
  ev.preventDefault(); ev.stopPropagation();
  window.adOpen(icao);
}, true);
`;

const STYLE = `<style>
.taf-tip .ft-ap-pop>.ft-ap-doc-hint{padding:.4em 1em;font-size:.68em;letter-spacing:.02em;color:var(--ap-muted)}
.cmp-vs.metric-7{--validation-doc:oklch(0.52 0.11 200);--metric:var(--validation-doc)}
</style>`;

export function patchKhbAirportDocsPage(html: string): string {
  return html
    .replace('function ftPaintLimInp(inp, list){', () => SCRIPT + '\nfunction ftPaintLimInp(inp, list){')
    .replace('  return hits;\n}\n' + SCRIPT, () => '  ftDocHits(st, hits, places);\n  return hits;\n}\n' + SCRIPT)
    .replace('  const items = cmpValidationVerified(raw, item => cmpValVfHas(td, item));', '  { const docItem = typeof cmpDocItem === "function" ? cmpDocItem(sid) : null; if(docItem) raw.push(docItem); }\n  const items = cmpValidationVerified(raw, item => cmpValVfHas(td, item));')
    .replace('"CI/TAXI":"⚙"};', '"CI/TAXI":"⚙","AIRPORT DOC":"📄"};')
    .replace('  tip.appendChild(pop);\n  tip.classList.add("show");', '  { const hint = document.createElement("div"); hint.className = "ft-ap-doc-hint"; hint.textContent = "Alt + bấm vào ô sân: mở tài liệu AIP / Jeppesen của sân"; pop.appendChild(hint); }\n  tip.appendChild(pop);\n  tip.classList.add("show");')
    .replace('</head>', () => STYLE + '</head>');
}
