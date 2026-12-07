// "Tổng hợp" view of the CHG/DLA message dialog: one read-only box holding the
// messages of every flight in the dialog, so a batch is copied or saved once
// instead of flight by flight. It only reads the per-flight text already in the
// dialog (after pending edits are flushed); editing stays on each flight's tab.

/** Every non-empty message in order, separated by one blank line. */
export function atcSummaryText(parts: unknown[], eol = '\n'): string {
  const bits = (parts || [])
    .map((s) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/\s+$/g, ''))
    .filter(Boolean);
  if (!bits.length) return '';
  return (bits.join('\n\n') + '\n').replace(/\n/g, eol);
}

const CSS = `
#ftAtcSum{display:none}
#ftAtcSum h4{margin:0 0 6px;font-size:13px}
#ftAtcSumText{display:block;width:100%;box-sizing:border-box}
#ftAtcModal.sum-on .ftatc-split{display:none!important}
#ftAtcModal.sum-on #ftAtcSum{display:block}
#ftAtcModal.sum-on #ftAtcUseOrig,#ftAtcModal.sum-on #ftAtcCopy,#ftAtcModal.sum-on #ftAtcSel{display:none!important}
#ftAtcModal:not(.sum-on) #ftAtcSumCopy{display:none!important}
#ftAtcTabs button.sum{order:-1;align-self:stretch;padding:3px 14px;background:#e8112d!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border:1px solid #e8112d!important;font-weight:800}
#ftAtcTabs button.sum small{display:block;font-size:10px;font-weight:600;opacity:.9}
#ftAtcTabs button.sum.sum-on{box-shadow:0 0 0 3px rgba(232,17,45,.35)}
#ftAtcModal.sum-on #ftAtcTabs button.on{box-shadow:none}
`;

const SCRIPT = `(function(){
  const atcSummaryText = __JOIN__;
  const modal = document.getElementById("ftAtcModal");
  if(!modal || typeof ftOpenAtcReview !== "function" || typeof ftAtcShow !== "function") return;
  const split = modal.querySelector(".ftatc-split"), foot = modal.querySelector(".crew-foot");
  const tabs = document.getElementById("ftAtcTabs"), exp = document.getElementById("ftAtcExport");
  if(!split || !foot || !tabs || !exp) return;
  const st = document.createElement("style"); st.textContent = __CSS__; document.head.appendChild(st);
  const box = document.createElement("div"); box.id = "ftAtcSum";
  const head = document.createElement("h4");
  const ta = document.createElement("textarea");
  ta.id = "ftAtcSumText"; ta.className = "ftatc-pre ftatc-edit"; ta.readOnly = true; ta.spellcheck = false; ta.wrap = "off";
  box.appendChild(head); box.appendChild(ta);
  split.parentNode.insertBefore(box, split.nextSibling);
  const copy = document.createElement("button");
  copy.type = "button"; copy.id = "ftAtcSumCopy"; copy.className = "btn small"; copy.textContent = "Copy tất cả";
  foot.insertBefore(copy, exp);
  let on = false, tab = null;
  function all(eol){ return atcSummaryText(ftAtcRows.map(r => r && r.converted), eol); }
  function say(msg){ const n = document.getElementById("ftAtcNote"); if(n) n.textContent = msg; const s = document.getElementById("ftStat"); if(s) s.textContent = msg; }
  function set(v){
    on = v;
    modal.classList.toggle("sum-on", v);
    if(tab) tab.classList.toggle("sum-on", v);
    if(v) tabs.querySelectorAll("button.on").forEach(b => b.classList.remove("on"));
  }
  function open(){
    ftAtcFlush();
    const src = document.getElementById("ftAtcEdit");
    if(src){
      const cs = getComputedStyle(src);
      ta.style.background = cs.backgroundColor; ta.style.color = cs.color; ta.style.borderColor = cs.borderTopColor;
    }
    ta.value = all("\\n");
    head.textContent = "Tổng hợp " + ftAtcRows.length + " điện văn — chỉ xem; muốn sửa thì bấm vào từng chuyến";
    set(true);
    ta.scrollTop = 0;
    say("");
  }
  const show0 = window.ftAtcShow;
  window.ftAtcShow = function(i){ set(false); return show0.apply(this, arguments); };
  if(typeof ftAtcStep === "function"){
    const step0 = window.ftAtcStep;
    window.ftAtcStep = function(){ if(on) return false; return step0.apply(this, arguments); };
  }
  const open0 = window.ftOpenAtcReview;
  window.ftOpenAtcReview = function(d){
    tab = null;
    const out = open0.apply(this, arguments);
    set(false);
    if(!ftAtcMsg) return out;
    exp.textContent = "Xuất file Notepad";
    if(String((d && d.kind) || "").indexOf("/") >= 0) ftAtcFileName = "CHG-DLA.txt";
    if(ftAtcRows.length > 1){
      tab = document.createElement("button");
      tab.type = "button"; tab.className = "btn small sum";
      tab.appendChild(document.createTextNode("Tổng hợp"));
      const sm = document.createElement("small"); sm.textContent = ftAtcRows.length + " chuyến"; tab.appendChild(sm);
      tab.onclick = open;
      tabs.appendChild(tab);
    }
    return out;
  };
  copy.onclick = function(){
    if(on) ta.value = all("\\n");
    const text = ta.value;
    if(!text.trim()){ alert("Chưa có điện văn để copy."); return; }
    function ok(){ say("Đã copy " + ftAtcRows.length + " điện văn"); }
    function old(){ ta.focus(); ta.select(); document.execCommand("copy"); ok(); }
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok).catch(old);
    else old();
  };
  const exp0 = exp.onclick;
  exp.onclick = function(ev){
    if(!ftAtcMsg) return exp0 ? exp0.call(this, ev) : undefined;
    ftAtcFlush();
    if(on) set(true);
    const text = all("\\r\\n");
    if(!text.trim()){ alert("Chưa có điện văn để xuất."); return; }
    const name = ftAtcFileName || "CHG-DLA.txt";
    ftSaveText(text, name);
    say("Đã xuất " + name + " · " + ftAtcRows.length + " chuyến");
  };
})();
`;

export function patchAtcMsgSummaryPage(html: string): string {
  if (html.includes('id="atcMsgSummaryScript"')) return html;
  const idx = html.lastIndexOf('</body>');
  if (idx < 0) return html;
  const js = SCRIPT
    .replace('__JOIN__', () => atcSummaryText.toString())
    .replace('__CSS__', () => JSON.stringify(CSS));
  return html.slice(0, idx) + '<script id="atcMsgSummaryScript">' + js + '</script>' + html.slice(idx);
}
