/** Compose existing KHB limits and weather renderers without changing verdicts. */
type TafSeg = { text?: string; hit?: boolean };
type HoverBrief = { icao?: string; iata?: string; name?: string; country?: string; elevation?: string; ta?: string; arff?: string; timezone?: string; runways?: { pair: string; size: string; surface: string }[] };
type HoverPack = { role?: string; when?: string } | null | undefined;
type HoverMark = { level: string; why: string } | null | undefined;

/** Read only the airport token under the pointer, never a fragment or route flag. */
export function enrouteAirportAt(text: string, index: number): string {
  for (const match of text.matchAll(/[^/\s,;]+/g)) {
    const start = match.index;
    if (index >= start && index < start + match[0].length) {
      return /^[A-Z]{3,4}$/i.test(match[0]) ? match[0].toUpperCase() : "";
    }
  }
  return "";
}

/** Every whole airport code in the cell, once each; separators and route flags are skipped. */
export function enrouteAirports(text: string): string[] {
  const out: string[] = [];
  for (const match of String(text || "").matchAll(/[^/\s,;]+/g)) {
    const code = match[0].toUpperCase();
    if (/^[A-Z]{3,4}$/.test(code) && !out.includes(code)) out.push(code);
  }
  return out.slice(0, 12);
}

const ENROUTE = `
var ftEnrouteAirportAt = ${enrouteAirportAt.toString()};
var ftEnrouteAirports = ${enrouteAirports.toString()};
function ftEnrouteBox(st){
  const td = ftBox(st, "route", true), inp = td.querySelector("input");
  if(!inp) return td;
  td.dataset.ftEnrouteHover = "1";
  let active = "", lastEvent = null;
  const current = () => ftTafPlace(st, active, "RALT");
  td._ftTipPack = current;
  const clear = () => { active = ""; delete td.dataset.ftHoverCode; hideTafTip(); };
  const paint = () => {
    if(active && td.isConnected && td.matches(":hover")) ftShowAirportTip(lastEvent, td, current(), "Chưa có TAF cho sân này; bấm TAF để cập nhật.");
  };
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
  inp.addEventListener("mousemove", ev => {
    if(ev.buttons || !ctx) { clear(); return; }
    const css = getComputedStyle(inp), rect = inp.getBoundingClientRect();
    ctx.font = css.font || [css.fontWeight, css.fontSize, css.fontFamily].join(" ");
    const left = parseFloat(css.paddingLeft) + parseFloat(css.borderLeftWidth);
    const right = parseFloat(css.paddingRight) + parseFloat(css.borderRightWidth);
    const width = rect.width - left - right, full = ctx.measureText(inp.value).width;
    const align = css.textAlign;
    const offset = full < width ? (align === "center" ? (width-full)/2 : align === "right" || align === "end" ? width-full : 0) : 0;
    const x = ev.clientX - rect.left - left - offset + inp.scrollLeft;
    let index = -1;
    if(x >= 0 && x < full) {
      for(let i = 0; i < inp.value.length; i++) if(ctx.measureText(inp.value.slice(0,i+1)).width > x) { index=i; break; }
    }
    const code = ftEnrouteAirportAt(inp.value, index);
    lastEvent = ev;
    if(!code) { clear(); return; }
    if(code === active) { moveTafTip(ev); return; }
    active = code; td.dataset.ftHoverCode = code;
    inp.removeAttribute("title"); inp.removeAttribute("data-tip");
    paint();
    if(!current()) {
      if(!window.__ftTafPending) window.__ftTafPending = ftBindTaf(false, true).finally(() => { window.__ftTafPending = null; });
      window.__ftTafPending.then(() => { if(active === code) paint(); }).catch(() => {});
    }
  });
  td.addEventListener("mouseleave", clear);
  ["pointerdown","input","keydown"].forEach(name => inp.addEventListener(name, clear));
  inp.addEventListener("change", () => { ftBindTaf(false, true).catch(() => {}); });
  return td;
}
`;

// The three builders below are self-contained: they are injected into the tool page via toString().
/** Colours a TAF for reading only: change groups start a new line; the hit segments keep their own highlight. */
export function tafHtml(segs: TafSeg[], raw: string): string {
  const esc = (s: string) => s.replace(/[&<>"]/g, c => c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&quot;");
  const list: TafSeg[] = segs && segs.length ? segs : [{ text: raw }];
  let prev = "", first = true;
  return list.map(p => {
    const body = String(p.text || "").split(/(\s+)/).map(tok => {
      if (!tok) return "";
      if (/^\s+$/.test(tok)) return " ";
      const t = tok.replace(/=$/, "");
      let cls = "", br = false;
      if (/^(TEMPO|BECMG|INTER|FM\d{6}|PROB\d{2})$/.test(t)) { cls = "kw"; br = !first && !/^PROB\d{2}$/.test(prev); }
      else if (/^(TAF|AMD|COR)$/.test(t) || (/^[A-Z]{4}$/.test(t) && (first || /^(TAF|AMD|COR)$/.test(prev)))) cls = "hd";
      else if (/^\d{6}Z$/.test(t) || /^\d{4}\/\d{4}$/.test(t)) cls = "tm";
      else if (/^(VRB|\d{3})\d{2,3}(G\d{2,3})?(KT|MPS)$/.test(t)) cls = "wd";
      else if (/^(CAVOK|NSW|NSC|SKC)$/.test(t)) cls = "ok";
      else if (/^[A-Z]{3}\d{3}(CB|TCU)$/.test(t) || /^VV(\d{3}|\/\/\/)$/.test(t)) cls = "bad";
      else if (/^(\+|-|VC)?(MI|BC|PR|DR|BL|SH|TS|FZ)?(DZ|RA|SN|SG|IC|PL|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PO|SQ|FC|SS|DS)*$/.test(t) && /[A-Z]/.test(t)) cls = /^\+|TS|FG|SQ|FC|GR|SS|DS|VA|FZ/.test(t) ? "bad" : "wx";
      prev = t; first = false;
      return (br ? "\n" : "") + (cls ? '<span class="tf-' + cls + '">' + esc(tok) + "</span>" : esc(tok));
    }).join("");
    return p.hit ? '<span class="hit">' + body + "</span>" : body;
  }).join("");
}
/** Airport Info card: code badges, name, fact chips and one strip per runway (bar length relative to the longest). */
export function airportInfoNode(b: HoverBrief): HTMLElement {
  const mk = (cls: string, text?: string) => { const d = document.createElement("div"); d.className = cls; if (text) d.textContent = text; return d; };
  const box = mk("ft-airport-info"), head = mk("ft-ap-head"), title = mk("ft-ap-title");
  if (b.icao) head.appendChild(mk("ft-ap-code", b.icao));
  if (b.iata) head.appendChild(mk("ft-ap-code alt", b.iata));
  title.appendChild(mk("ft-ap-name", b.name || b.icao || ""));
  if (b.country) title.appendChild(mk("ft-ap-country", b.country));
  head.appendChild(title); box.appendChild(head);
  const facts = [["ELEV", b.elevation, ""], ["TA", b.ta, ""], ["RFFS", b.arff, " rffs"], ["TZ", b.timezone, ""]].filter(f => f[1]);
  if (facts.length) {
    const row = mk("ft-ap-chips");
    facts.forEach(f => { const chip = mk("ft-ap-chip" + f[2]); chip.appendChild(mk("ft-ap-k", f[0])); chip.appendChild(mk("ft-ap-v", f[1])); row.appendChild(chip); });
    box.appendChild(row);
  }
  const rwys = b.runways || [];
  if (rwys.length) {
    const len = (s: string) => Number((/^[\d,]+/.exec(String(s || "")) || [""])[0].replace(/,/g, "")) || 0;
    const max = Math.max(1, ...rwys.map(r => len(r.size)));
    const list = mk("ft-ap-rwys");
    rwys.forEach(r => {
      const row = mk("ft-ap-rwy"), bar = mk("ft-ap-rwy-bar"), fill = mk("ft-ap-rwy-fill");
      fill.style.width = Math.round(len(r.size) / max * 100) + "%";
      bar.appendChild(fill);
      row.appendChild(mk("ft-ap-rwy-id", r.pair)); row.appendChild(bar);
      row.appendChild(mk("ft-ap-rwy-size", r.size || "—")); row.appendChild(mk("ft-ap-rwy-sfc", r.surface || ""));
      list.appendChild(row);
    });
    box.appendChild(list);
  }
  return box;
}
/** Weather section: TAF label, the role/time pill, the existing weather verdict line, then the coloured TAF. */
export function airportWxNode(pack: HoverPack, html: string, mark: HoverMark): HTMLElement {
  const mk = (cls: string, text?: string) => { const d = document.createElement("div"); d.className = cls; if (text) d.textContent = text; return d; };
  const box = mk("ft-airport-weather"), head = mk("ft-ap-wx-head"), body = mk("ft-ap-taf");
  head.appendChild(mk("ft-ap-sec-title", "TAF"));
  const when = pack ? [pack.role, pack.when].filter(Boolean).join(" ") : "";
  if (when) head.appendChild(mk("ft-ap-pill", when));
  box.appendChild(head);
  if (mark && mark.level) box.appendChild(mk("ft-wx-sum " + mark.level, mark.why));
  body.innerHTML = html;
  box.appendChild(body);
  return box;
}

const STYLE = `<style>
.taf-tip:has(.ft-ap-pop){padding:0 !important;white-space:normal;border-radius:14px !important;border:1px solid oklch(1 0 0 / .14) !important;background:linear-gradient(180deg,oklch(.27 .035 262),oklch(.19 .03 262)) !important;box-shadow:0 24px 60px oklch(0 0 0 / .5) !important}
.taf-tip .ft-ap-pop{--ap-ink:oklch(.97 .005 250);--ap-muted:oklch(.76 .025 255);--ap-line:oklch(1 0 0 / .1);--ap-chip:oklch(1 0 0 / .06);--ap-brand:oklch(.6 .22 22);--ap-sky:oklch(.82 .11 215);--ap-amber:oklch(.82 .15 75);--ap-green:oklch(.84 .16 155);--ap-red:oklch(.76 .16 22);--ap-well:oklch(.15 .025 262);display:flex;flex-direction:column;min-width:min(25em,82vw);font-family:var(--x-sans,system-ui,sans-serif);color:var(--ap-ink);line-height:1.4}
.taf-tip .ft-ap-pop>*{padding:.75em 1em}
.taf-tip .ft-ap-pop>*+*{border-top:1px solid var(--ap-line)}
.taf-tip .ft-airport-info{display:flex;flex-direction:column;gap:.65em;background:linear-gradient(120deg,color-mix(in oklch,var(--ap-brand) 26%,transparent),transparent 62%)}
.taf-tip .ft-ap-head{display:flex;align-items:center;gap:.45em}
.taf-tip .ft-ap-code{flex:none;padding:.12em .5em;border-radius:.4em;background:var(--ap-brand);color:oklch(1 0 0);font:800 .9em/1.5 var(--x-mono,ui-monospace,monospace);letter-spacing:.04em}
.taf-tip .ft-ap-code.alt{background:transparent;box-shadow:inset 0 0 0 1.5px oklch(1 0 0 / .45)}
.taf-tip .ft-ap-title{min-width:0;margin-left:.3em}
.taf-tip .ft-ap-name{font-size:.9em;font-weight:700;overflow-wrap:anywhere}
.taf-tip .ft-ap-country{font-size:.62em;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--ap-muted)}
.taf-tip .ft-ap-chips{display:grid;grid-template-columns:repeat(auto-fit,minmax(5.4em,1fr));gap:.4em}
.taf-tip .ft-ap-chip{padding:.3em .6em;border-radius:.55em;background:var(--ap-chip);box-shadow:inset 0 0 0 1px var(--ap-line)}
.taf-tip .ft-ap-k{font-size:.56em;font-weight:800;letter-spacing:.14em;color:var(--ap-muted)}
.taf-tip .ft-ap-v{font-size:.84em;font-weight:700;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.taf-tip .ft-ap-chip.rffs{background:color-mix(in oklch,var(--ap-amber) 16%,transparent);box-shadow:inset 0 0 0 1px color-mix(in oklch,var(--ap-amber) 55%,transparent)}
.taf-tip .ft-ap-chip.rffs .ft-ap-k,.taf-tip .ft-ap-chip.rffs .ft-ap-v{color:var(--ap-amber)}
.taf-tip .ft-ap-rwys{display:flex;flex-direction:column;gap:.3em}
.taf-tip .ft-ap-rwy{display:grid;grid-template-columns:5.6em minmax(2.5em,1fr) auto minmax(5.2em,auto);align-items:center;gap:.7em;font-size:.78em}
.taf-tip .ft-ap-rwy-id{padding:.08em .3em;border-radius:.35em;background:var(--ap-well);box-shadow:inset 0 0 0 1px oklch(1 0 0 / .2);font:700 1em/1.6 var(--x-mono,ui-monospace,monospace);text-align:center}
.taf-tip .ft-ap-rwy-bar{height:.4em;border-radius:99px;background:var(--ap-chip);overflow:hidden}
.taf-tip .ft-ap-rwy-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,var(--ap-sky),oklch(.68 .15 255))}
.taf-tip .ft-ap-rwy-size{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.taf-tip .ft-ap-rwy-sfc{color:var(--ap-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.taf-tip .ft-ap-limits{font-size:.9em}
.taf-tip .ft-ap-wx-head{display:flex;align-items:center;gap:.6em;margin-bottom:.5em}
.taf-tip .ft-ap-sec-title{font-size:.62em;font-weight:800;letter-spacing:.16em;color:var(--ap-muted)}
.taf-tip .ft-ap-pill{padding:.05em .7em;border-radius:99px;background:color-mix(in oklch,var(--ap-sky) 18%,transparent);box-shadow:inset 0 0 0 1px color-mix(in oklch,var(--ap-sky) 50%,transparent);color:var(--ap-sky);font:700 .66em/1.8 var(--x-mono,ui-monospace,monospace)}
.taf-tip .ft-airport-weather .ft-wx-sum{margin-bottom:.55em;padding:.35em .7em;border-radius:.5em;background:var(--ap-chip);font-size:.78em;line-height:1.45}
.taf-tip .ft-ap-taf{padding:.65em .85em;border-radius:.6em;background:var(--ap-well);box-shadow:inset 0 0 0 1px var(--ap-line),inset 3px 0 0 var(--ap-sky);font:500 .82em/1.75 var(--x-mono,ui-monospace,monospace);white-space:pre-wrap;overflow-wrap:anywhere}
.taf-tip .ft-ap-taf .tf-hd{color:var(--ap-ink);font-weight:700}
.taf-tip .ft-ap-taf .tf-tm{color:var(--ap-muted)}
.taf-tip .ft-ap-taf .tf-wd{color:var(--ap-sky)}
.taf-tip .ft-ap-taf .tf-kw{color:var(--ap-amber);font-weight:700}
.taf-tip .ft-ap-taf .tf-bad{color:var(--ap-red);font-weight:700}
.taf-tip .ft-ap-taf .tf-wx{color:var(--ap-amber)}
.taf-tip .ft-ap-taf .tf-ok{color:var(--ap-green);font-weight:700}
.taf-tip .ft-ap-taf .hit{padding:.1em .15em;border-radius:.3em;background:color-mix(in oklch,var(--ap-amber) 32%,transparent);box-shadow:0 0 0 1px color-mix(in oklch,var(--ap-amber) 60%,transparent);font-weight:700}
</style>`;

export function patchKhbAirportHoverPage(html: string): string {
  return html
    .replace('function ftWatchTaf(el, source){', `function ftAirportCode(el){
  if(el && el.dataset && el.dataset.ftEnrouteHover) return el.dataset.ftHoverCode || "";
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
var ftTafHtml = ${tafHtml.toString()};
var ftAirportInfoNode = ${airportInfoNode.toString()};
var ftAirportWxNode = ${airportWxNode.toString()};
function ftShowAirportTip(ev, el, pack, fallback){
  const apCode = ftAirportCode(el);
  const brief = ftAirportBrief(apCode, () => { if(el.isConnected && el.matches(":hover") && ftAirportCode(el) === apCode) ftShowAirportTip(ev, el, typeof el._ftTipPack === "function" ? el._ftTipPack() : pack, fallback); });
  const limits = typeof el._ftAirportLimits === "function" ? el._ftAirportLimits() : [];
  const tip = tafTipEl();
  let limNode = null;
  if(limits.length){
    showLimitTip(ev, "Giới hạn sân bay", limits.map(h => ({severity:h.sev, text:h.why})));
    limNode = document.createElement("div");
    limNode.className = "ft-ap-limits";
    while(tip.firstChild) limNode.appendChild(tip.firstChild);
  }
  tip.classList.remove("pcr-wide");
  tip.textContent = "";
  const pop = document.createElement("div");
  pop.className = "ft-ap-pop";
  if(brief && !brief.none) pop.appendChild(ftAirportInfoNode(brief));
  if(limNode) pop.appendChild(limNode);
  pop.appendChild(ftAirportWxNode(pack, ftTafHtml((pack && pack.segments) || [], (pack && (pack.raw || pack.why)) || fallback), typeof wxMark === "function" ? wxMark(pack) : null));
  tip.appendChild(pop);
  tip.classList.add("show");
  moveTafTip(ev);
}
function ftWatchTaf(el, source, limits){
  if(el){ el.dataset.ftAirportHover = "1"; el._ftAirportLimits = limits; el._ftTipPack = () => typeof source === "function" ? source() : source; el._ftWxSrc = el._ftTipPack; }`)
    .replace('const paint = p => showTafTip(ev, p ? [p.code, p.role, p.when].filter(Boolean).join(" ") : "TAF", (p && p.segments) || [], (p && (p.raw || p.why)) || "Chưa có TAF cho sân này; bấm TAF để cập nhật.");', 'const paint = p => ftShowAirportTip(ev, el, p, "Chưa có TAF cho sân này; bấm TAF để cập nhật.");')
    .replace('showTafTip(ev, "TAF", [], "Đang lấy TAF…");', 'ftShowAirportTip(ev, el, null, "Đang lấy TAF…");')
    .replace('showTafTip(ev, "TAF", [], err.message || "Không tải được TAF; bấm TAF để thử lại.");', 'ftShowAirportTip(ev, el, null, err.message || "Không tải được TAF; bấm TAF để thử lại.");')
    .replace('ftWatchTaf(td, () => ftTafPlace(st, st[key], "ETA"));', 'ftWatchTaf(td, () => ftTafPlace(st, st[key], "ETA"), () => ftLimHits(st)[key] || []);')
    .replace('ftWatchTaf(depCell, () => ftTafPlace(st, st.dep, "ETD"));', 'ftWatchTaf(depCell, () => ftTafPlace(st, st.dep, "ETD"), () => ftLimHits(st).dep);')
    .replace('ftWatchTaf(arrCell, () => ftTafPlace(st, st.arr, "ETA"));', 'ftWatchTaf(arrCell, () => ftTafPlace(st, st.arr, "ETA"), () => ftLimHits(st).arr);')
    .replace('  if(why.length) inp.title = why.join("\\n");', '  if(inp.closest("[data-ft-airport-hover]")){ inp.removeAttribute("title"); inp.removeAttribute("data-tip"); return; }\n  if(why.length) inp.title = why.join("\\n");')
    .replace('  if(!t || !t.closest) return;\n  if(t.closest("#wrapGeneral', '  if(!t || !t.closest) return;\n  if(t.closest("[data-ft-airport-hover]")) return;\n  if(t.closest("#wrapGeneral')
    .replace('alt2: st.alt2 || ""});', 'alt2: st.alt2 || "", ralts: ftEnrouteAirports(st.route)});')
    // A newer TAF download must reach the saved per-row packs even when no row changed.
    .replace('const tafSig = JSON.stringify(specs);', 'const tafSig = JSON.stringify(specs) + "|" + (window.__ftTafStamp || "");')
    .replace('function paintTafAge(iso){', 'function paintTafAge(iso){\n  if(iso && window.__ftTafStamp !== iso){ window.__ftTafStamp = iso; setTimeout(function(){ if(typeof ftBindTaf === "function") ftBindTaf(false).catch(function(){}); }, 1500); }')
    .replaceAll('tr.appendChild(ftBox(st, "route", true));', 'tr.appendChild(ftEnrouteBox(st));')
    .replaceAll('blank.appendChild(ftBox(pending, "route", true));', 'blank.appendChild(ftEnrouteBox(pending));')
    .replace('function ftWatchTaf(el, source, limits){', () => ENROUTE + '\nfunction ftWatchTaf(el, source, limits){')
    .replace('if(t.closest("[data-ft-airport-hover]")) return;', 'if(t.closest("[data-ft-airport-hover],[data-ft-enroute-hover]")) return;')
    .replace('</head>', () => STYLE + '</head>');
}