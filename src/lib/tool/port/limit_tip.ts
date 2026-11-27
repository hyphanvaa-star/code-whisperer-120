/**
 * LIMIT hover presentation: one card per warning on the shared dark hover surface.
 * Reads the existing warning fields only; severities and verdicts are never changed here.
 */
const SCRIPT = `
function limPopParts(w){
  const sev = w && w.severity === "critical" ? "crit" : w && w.severity === "success" ? "pass" : "warn";
  const split = limitSplitText(w);
  const notes = String((w && w.evidence) || "").split(String.fromCharCode(10))
    .map(s => s.replace(/\\s+/g, " ").trim()).filter(Boolean);
  return {sev:sev, head:split.head || String((w && w.defect) || "").trim(), rule:limitRuleText(w), notes:notes};
}
function limPopFlight(ev){
  try{
    const tr = ev && ev.target && ev.target.closest && ev.target.closest("tr");
    const m = tr && tr.cells[0] && /[A-Z]{2,3}\\d{1,4}[A-Z]?/.exec(tr.cells[0].textContent || "");
    return m ? m[0] : "";
  }catch(_){ return ""; }
}
function limPopShow(ev, meta, warns){
  const el = tafTipEl();
  el.classList.remove("pcr-wide");
  el.textContent = "";
  const mk = (cls, text, parent) => {
    const n = document.createElement("div");
    n.className = cls;
    if(text) n.textContent = text;
    (parent || el).appendChild(n);
    return n;
  };
  const rank = {crit:0, warn:1, pass:2};
  const items = (warns || []).map(limPopParts).sort((a, b) => rank[a.sev] - rank[b.sev]);
  const root = mk("lim-pop");
  const top = mk("lim-pop-top", "", root);
  mk("lim-pop-title", meta || "LIMIT", top);
  const flt = limPopFlight(ev);
  if(flt) mk("lim-pop-flt", flt, top);
  const counts = mk("lim-pop-counts", "", top);
  const label = {crit:"VI PHẠM", warn:"LƯU Ý", pass:"ĐẠT"};
  for(const sev of ["crit", "warn", "pass"]){
    const n = items.filter(x => x.sev === sev).length;
    if(n) mk("lim-pop-pill " + sev, n + " " + label[sev], counts);
  }
  for(const it of items){
    const card = mk("lim-pop-card " + it.sev, "", root);
    const head = mk("lim-pop-row", "", card);
    mk("lim-pop-pill " + it.sev, label[it.sev], head);
    mk("lim-pop-head", it.head, head);
    if(it.rule){
      mk("lim-pop-label", "Giới hạn", card);
      mk("lim-pop-rule", it.rule, card);
    }
    if(it.notes.length){
      mk("lim-pop-label", "Đối chiếu", card);
      for(const note of it.notes) mk("lim-pop-note", note, card);
    }
  }
  el.classList.add("show");
  moveTafTip(ev);
}
`;

const STYLE = `
.taf-tip .lim-pop{display:flex;flex-direction:column;gap:.6em;min-width:min(26em,78vw);white-space:normal;font-family:var(--x-sans,system-ui,sans-serif)}
.taf-tip .lim-pop-top{display:flex;align-items:center;gap:.6em;flex-wrap:wrap;padding-bottom:.55em;border-bottom:1px solid rgba(255,255,255,.16)}
.taf-tip .lim-pop-title{font-size:.72em;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--hover-muted)}
.taf-tip .lim-pop-flt{font-size:.95em;font-weight:800;color:#fff;padding:.05em .55em;border-radius:6px;background:rgba(255,255,255,.1)}
.taf-tip .lim-pop-counts{display:flex;gap:.35em;margin-left:auto}
.taf-tip .lim-pop-pill{flex:none;font-size:.62em;font-weight:800;letter-spacing:.06em;line-height:1.7;padding:0 .7em;border-radius:999px;white-space:nowrap}
.taf-tip .lim-pop-pill.crit{background:#e31937;color:#fff}
.taf-tip .lim-pop-pill.warn{background:#f5b428;color:#231a00}
.taf-tip .lim-pop-pill.pass{background:#16a34a;color:#fff}
.taf-tip .lim-pop-card{display:flex;flex-direction:column;gap:.35em;padding:.65em .8em;border-radius:10px;border:1px solid;border-left-width:4px}
.taf-tip .lim-pop-card.crit{background:rgba(227,25,55,.17);border-color:#ff6b7d}
.taf-tip .lim-pop-card.warn{background:rgba(245,180,40,.13);border-color:#f5b428}
.taf-tip .lim-pop-card.pass{background:rgba(22,163,74,.17);border-color:#22c55e}
.taf-tip .lim-pop-row{display:flex;align-items:flex-start;gap:.55em}
.taf-tip .lim-pop-row .lim-pop-pill{margin-top:.5em}
.taf-tip .lim-pop-head{font-size:.92em;font-weight:700;line-height:1.4;color:#fff;overflow-wrap:anywhere}
.taf-tip .lim-pop-label{margin-top:.2em;font-size:.6em;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--hover-muted)}
.taf-tip .lim-pop-rule{font-size:.8em;line-height:1.5;color:var(--hover-text);overflow-wrap:anywhere}
.taf-tip .lim-pop-note{font-size:.8em;line-height:1.45;padding:.35em .6em;border-radius:7px;background:rgba(255,255,255,.08);color:var(--hover-text);overflow-wrap:anywhere}
`;

export function patchLimitTipPage(html: string): string {
  return html
    .replace(
      'function showLimitTip(ev, meta, warns){\n  const el = tafTipEl();',
      'function showLimitTip(ev, meta, warns){\n  if(typeof limPopShow === "function") return limPopShow(ev, meta, warns);\n  const el = tafTipEl();',
    )
    .replace('function showLimitTip(ev, meta, warns){', () => SCRIPT + 'function showLimitTip(ev, meta, warns){')
    .replace('</head>', () => '<style>' + STYLE + '</style></head>');
}
