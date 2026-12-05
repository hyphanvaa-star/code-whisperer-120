/** Compose existing KHB limits and weather renderers without changing verdicts. */
export function patchKhbAirportHoverPage(html: string): string {
  return html
    .replace('function ftWatchTaf(el, source){', `function ftAirportCode(el){
  const inp = el && el.querySelector ? el.querySelector("input") : null;
  const code = String(inp ? inp.value : (el && el.textContent) || "").trim().toUpperCase();
  return /^[A-Z]{3,4}$/.test(code) ? code : "";
}
/* Airport Info card: fetched once per code, reference only; a failed read is retried on the next hover. */
function ftAirportBrief(code, done){
  if(!code) return null;
  const cache = window.__ftApBrief || (window.__ftApBrief = {});
  if(cache[code] && !cache[code].then) return cache[code];
  if(!cache[code]) cache[code] = fetch("/api/airport-info/brief?code=" + encodeURIComponent(code)).then(r => r.json()).then(d => { cache[code] = d && d.found ? d.brief : {none:true}; }).catch(() => { delete cache[code]; });
  cache[code].then(done);
  return null;
}
function ftAirportInfoNode(b){
  const box = document.createElement("div");
  box.className = "ft-airport-info";
  const line = (cls, text) => { if(!text) return; const d = document.createElement("div"); d.className = cls; d.textContent = text; box.appendChild(d); };
  line("ft-ap-name", [[b.icao, b.iata].filter(Boolean).join(" / "), b.name, b.country].filter(Boolean).join(" · "));
  line("ft-ap-facts", [b.elevation && "Elev " + b.elevation, b.ta && "TA " + b.ta, b.arff && "RFFS " + b.arff, b.timezone].filter(Boolean).join("  ·  "));
  (b.runways || []).forEach(r => line("ft-ap-rwy", "RWY " + r.pair + (r.size ? "  " + r.size : "") + (r.surface ? "  " + r.surface : "")));
  return box;
}
function ftShowAirportTip(ev, el, pack, fallback){
  const apCode = ftAirportCode(el);
  const brief = ftAirportBrief(apCode, () => { if(el.isConnected && el.matches(":hover") && ftAirportCode(el) === apCode) ftShowAirportTip(ev, el, typeof el._ftTipPack === "function" ? el._ftTipPack() : pack, fallback); });
  const limits = typeof el._ftAirportLimits === "function" ? el._ftAirportLimits() : [];
  showTafTip(ev, pack ? [pack.code, pack.role, pack.when].filter(Boolean).join(" ") : "TAF", (pack && pack.segments) || [], (pack && (pack.raw || pack.why)) || fallback);
  const tip = tafTipEl();
  const weather = document.createElement("div");
  weather.className = "ft-airport-weather";
  while(tip.firstChild) weather.appendChild(tip.firstChild);
  if(limits.length){
    showLimitTip(ev, "Giới hạn sân bay", limits.map(h => ({severity:h.sev, text:h.why})));
    tip.appendChild(weather);
  }else tip.appendChild(weather);
  if(brief && !brief.none) tip.insertBefore(ftAirportInfoNode(brief), tip.firstChild);
  moveTafTip(ev);
}
function ftWatchTaf(el, source, limits){
  if(el){ el.dataset.ftAirportHover = "1"; el._ftAirportLimits = limits; el._ftTipPack = () => typeof source === "function" ? source() : source; }`)
    .replace('const paint = p => showTafTip(ev, p ? [p.code, p.role, p.when].filter(Boolean).join(" ") : "TAF", (p && p.segments) || [], (p && (p.raw || p.why)) || "Chưa có TAF cho sân này; bấm TAF để cập nhật.");', 'const paint = p => ftShowAirportTip(ev, el, p, "Chưa có TAF cho sân này; bấm TAF để cập nhật.");')
    .replace('showTafTip(ev, "TAF", [], "Đang lấy TAF…");', 'ftShowAirportTip(ev, el, null, "Đang lấy TAF…");')
    .replace('showTafTip(ev, "TAF", [], err.message || "Không tải được TAF; bấm TAF để thử lại.");', 'ftShowAirportTip(ev, el, null, err.message || "Không tải được TAF; bấm TAF để thử lại.");')
    .replace('ftWatchTaf(td, () => ftTafPlace(st, st[key], "ETA"));', 'ftWatchTaf(td, () => ftTafPlace(st, st[key], "ETA"), () => ftLimHits(st)[key] || []);')
    .replace('ftWatchTaf(depCell, () => ftTafPlace(st, st.dep, "ETD"));', 'ftWatchTaf(depCell, () => ftTafPlace(st, st.dep, "ETD"), () => ftLimHits(st).dep);')
    .replace('ftWatchTaf(arrCell, () => ftTafPlace(st, st.arr, "ETA"));', 'ftWatchTaf(arrCell, () => ftTafPlace(st, st.arr, "ETA"), () => ftLimHits(st).arr);')
    .replace('  if(why.length) inp.title = why.join("\\n");', '  if(inp.closest("[data-ft-airport-hover]")){ inp.removeAttribute("title"); inp.removeAttribute("data-tip"); return; }\n  if(why.length) inp.title = why.join("\\n");')
    .replace('  if(!t || !t.closest) return;\n  if(t.closest("#wrapGeneral', '  if(!t || !t.closest) return;\n  if(t.closest("[data-ft-airport-hover]")) return;\n  if(t.closest("#wrapGeneral')
    .replace('</head>', '<style>.taf-tip .ft-airport-weather{border-top:1px solid var(--hover-muted);margin-top:12px;padding-top:12px}.taf-tip .ft-airport-weather:only-child,.taf-tip .ft-airport-info+.ft-airport-weather:last-child{border-top:0;margin-top:0;padding-top:0}.taf-tip .ft-airport-info{border-bottom:1px solid var(--hover-muted);margin-bottom:10px;padding-bottom:10px;white-space:normal}.taf-tip .ft-ap-name{font-weight:700;margin-bottom:4px}.taf-tip .ft-ap-facts{opacity:.85;margin-bottom:4px}.taf-tip .ft-ap-rwy{font-variant-numeric:tabular-nums;white-space:pre-wrap}</style></head>');
}