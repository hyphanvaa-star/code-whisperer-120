// Flight Supervisor (Compare) column filters: every header gets a funnel that
// opens a search box plus the list of values currently shown in that column.
// Filtering only hides rows in the browser; the comparison data, the DSP scope
// and every other tab stay untouched, and "Tất cả" batch buttons already skip
// hidden rows.

/** Collapse whitespace so a cell split over several lines compares as one value. */
export function cmpColNorm(raw: unknown): string {
  return String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
}

/** A row passes when its value contains the typed text and, if values were ticked, is one of them. */
export function cmpColPass(value: string, text: string, picked: string[] | null): boolean {
  const v = String(value || '');
  const t = String(text || '').trim().toUpperCase();
  if (t && !v.toUpperCase().includes(t)) return false;
  if (picked && !picked.includes(v)) return false;
  return true;
}

/** Distinct values of a column with how many rows carry each, sorted naturally. */
export function cmpColDistinct(values: string[]): { value: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value, 'en', { numeric: true }));
}

const FUNNEL = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M2 3h12l-4.6 5.4v4.2l-2.8 1.4V8.4z' fill='none' stroke='%23fff' stroke-width='1.6' stroke-linejoin='round'/%3E%3C/svg%3E\")";
const FUNNEL_ON = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M2 3h12l-4.6 5.4v4.2l-2.8 1.4V8.4z' fill='%237f1d1d' stroke='%237f1d1d' stroke-width='1.6' stroke-linejoin='round'/%3E%3C/svg%3E\")";

const CSS = `
#cmpBody tr.cmp-cf-hide{display:none!important}
html body table.cmptbl thead tr th button.cmp-cf-btn.cmp-cf-btn{display:inline-block;vertical-align:middle;width:18px!important;min-width:0!important;height:18px!important;min-height:0!important;margin:0 0 2px 5px;padding:0!important;border:0!important;border-radius:5px;background:transparent ${FUNNEL} center/12px 12px no-repeat!important;opacity:.55;cursor:pointer;box-shadow:none!important}
html body table.cmptbl thead tr th button.cmp-cf-btn.cmp-cf-btn:hover,html body table.cmptbl thead tr th button.cmp-cf-btn.cmp-cf-btn:focus-visible{opacity:1;background-color:rgba(255,255,255,.22)!important;outline:none}
html body table.cmptbl thead tr th button.cmp-cf-btn.cmp-cf-btn.on{opacity:1;background:#fde047 ${FUNNEL_ON} center/12px 12px no-repeat!important;box-shadow:0 0 0 2px rgba(253,224,71,.45)!important}
#cmpCfClear{height:32px;padding:0 12px;border-radius:9px;border:1.5px solid #dc2626;background:#fef2f2;color:#b91c1c;font:800 12px/1 system-ui,sans-serif;white-space:nowrap;cursor:pointer}
#cmpCfClear[hidden]{display:none!important}
#cmpCfClear:hover{background:#fee2e2}
#cmpCfPop{position:fixed;z-index:10060;width:270px;max-width:calc(100vw - 16px);border-radius:12px;background:#fff;color:#0f172a;border:1px solid #e2e8f0;box-shadow:0 18px 48px -12px rgba(15,23,42,.45);font:13px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;overflow:hidden;text-transform:none;letter-spacing:0}
#cmpCfPop .cf-h{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px 8px 12px;background:#a92163;color:#fff;font-weight:800;font-size:12px;letter-spacing:.06em}
#cmpCfPop .cf-x{width:24px;height:24px;border:0;border-radius:6px;background:rgba(255,255,255,.18);color:#fff;font-size:14px;line-height:1;cursor:pointer}
#cmpCfPop .cf-x:hover{background:rgba(255,255,255,.34)}
#cmpCfPop .cf-b{padding:10px 12px;display:grid;gap:8px}
#cmpCfPop input.cf-q{width:100%;box-sizing:border-box;height:32px;padding:0 10px;border:1.5px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font:600 13px/1 inherit}
#cmpCfPop input.cf-q:focus{outline:none;border-color:#a92163;box-shadow:0 0 0 3px rgba(169,33,99,.15)}
#cmpCfPop .cf-t{display:flex;gap:6px}
#cmpCfPop .cf-t button{flex:1;height:26px;border:1px solid #cbd5e1;border-radius:7px;background:#f8fafc;color:#334155;font:700 11px/1 inherit;cursor:pointer}
#cmpCfPop .cf-t button:hover{background:#eef2f7}
#cmpCfPop .cf-l{max-height:250px;overflow:auto;border:1px solid #e2e8f0;border-radius:8px}
#cmpCfPop .cf-l label{display:flex;align-items:center;gap:8px;padding:5px 9px;cursor:pointer;font-weight:600}
#cmpCfPop .cf-l label:nth-child(even){background:#f8fafc}
#cmpCfPop .cf-l label:hover{background:#fce7f3}
#cmpCfPop .cf-l input{accent-color:#a92163;width:15px;height:15px;margin:0;flex-shrink:0}
#cmpCfPop .cf-l span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cmpCfPop .cf-l em{font-style:normal;font-size:11px;color:#64748b;flex-shrink:0}
#cmpCfPop .cf-none{padding:10px;color:#64748b;text-align:center}
#cmpCfPop .cf-f{display:flex;justify-content:space-between;align-items:center;gap:8px}
#cmpCfPop .cf-f small{color:#64748b;font-weight:600}
#cmpCfPop .cf-f button{height:28px;padding:0 12px;border:0;border-radius:7px;background:#dc2626;color:#fff;font:800 11px/1 inherit;cursor:pointer}
#cmpCfPop .cf-f button:disabled{opacity:.4;cursor:default}
html.night #cmpCfPop{background:#1c1c21;color:#eeeae4;border-color:#34343c}
html.night #cmpCfPop input.cf-q{background:#111114;color:#eeeae4;border-color:#44444e}
html.night #cmpCfPop .cf-l{border-color:#34343c}
html.night #cmpCfPop .cf-l label:nth-child(even){background:#222228}
html.night #cmpCfPop .cf-l label:hover{background:#3a2233}
html.night #cmpCfPop .cf-t button{background:#26262c;color:#eeeae4;border-color:#44444e}
html.night #cmpCfPop .cf-l em,html.night #cmpCfPop .cf-f small,html.night #cmpCfPop .cf-none{color:#a1a1aa}
html.night #cmpCfClear{background:#3b1518;color:#fecaca}
`;

const SCRIPT = `(function(){
  const cmpColNorm = __NORM__;
  const cmpColPass = __PASS__;
  const cmpColDistinct = __DIST__;
  const EMPTY = "(trống)";
  const state = new Map();
  let pop = null, popKey = "", timer = 0;
  const style = document.createElement("style"); style.id = "cmpColFilterCss"; style.textContent = __CSS__; document.head.appendChild(style);
  function head(){ return document.getElementById("cmpHead"); }
  function body(){ return document.getElementById("cmpBody"); }
  function labelNode(th){ return [...th.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()) || null; }
  function keyOf(th){ const n = labelNode(th); return cmpColNorm(n ? n.textContent : "").toUpperCase(); }
  function colIndex(key){ const h = head(); if(!h) return -1; return [...h.children].findIndex(th => keyOf(th) === key); }
  function dataRows(){ const b = body(); if(!b) return []; return [...b.children].filter(tr => tr.tagName === "TR" && !tr.classList.contains("cmp-sep") && !tr.querySelector("td.empty")); }
  function cellText(td){
    if(!td) return "";
    const out = [], skip = "select,option,textarea,script,style,[hidden]";
    const w = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
    let n;
    while((n = w.nextNode())){
      const p = n.parentElement, c = p && p.closest(skip);
      if(c && td.contains(c)) continue;
      out.push(n.textContent);
    }
    td.querySelectorAll("textarea").forEach(e => out.push(e.value));
    let t = cmpColNorm(out.join(" "));
    if(!t){
      const e = td.querySelector("[aria-label],img[alt],[title]");
      if(e) t = cmpColNorm(String(e.getAttribute("aria-label") || e.getAttribute("alt") || e.getAttribute("title") || "").split(String.fromCharCode(10))[0]).slice(0, 40);
    }
    return t;
  }
  function isOn(f){ return !!f && (!!String(f.text || "").trim() || !!f.picked); }
  function activeCols(){
    const out = [];
    for(const [key, f] of state){ if(!isOn(f)) continue; const i = colIndex(key); if(i >= 0) out.push({key, i, f}); }
    return out;
  }
  function ensureButtons(){
    const h = head(); if(!h) return;
    for(const th of h.children){
      const key = keyOf(th); if(!key) continue;
      let b = th.querySelector(".cmp-cf-btn");
      if(!b){
        b = document.createElement("button"); b.type = "button"; b.className = "cmp-cf-btn";
        b.setAttribute("aria-label", "Lọc cột " + key);
        b.title = "Lọc theo cột " + key;
        b.onclick = ev => { ev.stopPropagation(); ev.preventDefault(); if(pop && popKey === key) closePop(); else openPop(key, b); };
        const n = labelNode(th); if(n) n.after(b); else th.appendChild(b);
      }
      b.classList.toggle("on", isOn(state.get(key)));
    }
  }
  function chip(shown, total, cols){
    const bar = document.getElementById("estBar"); if(!bar) return;
    let c = document.getElementById("cmpCfClear");
    if(!c){
      c = document.createElement("button"); c.type = "button"; c.id = "cmpCfClear";
      c.title = "Bỏ mọi bộ lọc cột, hiện lại toàn bộ chuyến";
      c.onclick = () => { state.clear(); closePop(); apply(); };
      bar.insertBefore(c, bar.firstChild);
    }
    c.hidden = !cols;
    const t = "✕ Bỏ lọc · " + shown + "/" + total + " chuyến";
    if(c.textContent !== t) c.textContent = t;
  }
  function apply(){
    ensureButtons();
    const cols = activeCols(), rows = dataRows();
    let shown = 0;
    for(const tr of rows){
      const ok = cols.every(c => cmpColPass(cellText(tr.children[c.i]), c.f.text, c.f.picked ? [...c.f.picked] : null));
      if(ok) shown++;
      tr.classList.toggle("cmp-cf-hide", !ok);
    }
    const b = body();
    if(b) for(const tr of b.querySelectorAll("tr.cmp-sep")) tr.classList.toggle("cmp-cf-hide", cols.length > 0);
    chip(shown, rows.length, cols.length);
    if(pop){ const s = pop.querySelector(".cf-f small"); if(s) s.textContent = shown + "/" + rows.length + " chuyến"; const r = pop.querySelector(".cf-f button"); if(r) r.disabled = !isOn(state.get(popKey)); }
  }
  function schedule(){ clearTimeout(timer); timer = setTimeout(apply, 120); }
  function closePop(){ if(pop){ pop.remove(); pop = null; popKey = ""; } }
  function paintList(){
    if(!pop) return;
    const i = colIndex(popKey), f = state.get(popKey) || {text:"", picked:null};
    const list = pop.querySelector(".cf-l"); list.textContent = "";
    const q = String(f.text || "").trim().toUpperCase();
    const items = cmpColDistinct(dataRows().map(tr => cellText(tr.children[i]))).filter(x => !q || x.value.toUpperCase().includes(q));
    if(!items.length){ const d = document.createElement("div"); d.className = "cf-none"; d.textContent = "Không có giá trị nào khớp"; list.appendChild(d); return; }
    for(const it of items){
      const l = document.createElement("label"), c = document.createElement("input"), s = document.createElement("span"), e = document.createElement("em");
      c.type = "checkbox"; c.checked = !f.picked || f.picked.has(it.value);
      c.onchange = () => {
        const cur = state.get(popKey) || {text:"", picked:null};
        const all = cmpColDistinct(dataRows().map(tr => cellText(tr.children[i]))).map(x => x.value);
        const set = cur.picked ? new Set(cur.picked) : new Set(all);
        if(c.checked) set.add(it.value); else set.delete(it.value);
        cur.picked = all.every(v => set.has(v)) ? null : set;
        state.set(popKey, cur); apply();
      };
      s.textContent = it.value || EMPTY; s.title = it.value || EMPTY; e.textContent = String(it.count);
      l.append(c, s, e); list.appendChild(l);
    }
  }
  function openPop(key, anchor){
    closePop();
    popKey = key;
    pop = document.createElement("div"); pop.id = "cmpCfPop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Lọc cột " + key);
    const h = document.createElement("div"); h.className = "cf-h";
    const ttl = document.createElement("span"); ttl.textContent = "LỌC · " + key;
    const x = document.createElement("button"); x.type = "button"; x.className = "cf-x"; x.textContent = "✕"; x.setAttribute("aria-label", "Đóng"); x.onclick = closePop;
    h.append(ttl, x);
    const b = document.createElement("div"); b.className = "cf-b";
    const q = document.createElement("input"); q.type = "text"; q.className = "cf-q"; q.placeholder = "Gõ để lọc…"; q.autocomplete = "off"; q.spellcheck = false;
    q.value = (state.get(key) || {}).text || "";
    q.oninput = () => { const cur = state.get(popKey) || {text:"", picked:null}; cur.text = q.value; state.set(popKey, cur); paintList(); apply(); };
    const t = document.createElement("div"); t.className = "cf-t";
    const all = document.createElement("button"); all.type = "button"; all.textContent = "Chọn tất cả";
    all.onclick = () => { const cur = state.get(popKey) || {text:"", picked:null}; cur.picked = null; state.set(popKey, cur); paintList(); apply(); };
    const none = document.createElement("button"); none.type = "button"; none.textContent = "Bỏ chọn hết";
    none.onclick = () => { const cur = state.get(popKey) || {text:"", picked:null}; cur.picked = new Set(); state.set(popKey, cur); paintList(); apply(); };
    t.append(all, none);
    const l = document.createElement("div"); l.className = "cf-l";
    const f = document.createElement("div"); f.className = "cf-f";
    const sm = document.createElement("small");
    const r = document.createElement("button"); r.type = "button"; r.textContent = "Xoá lọc cột này";
    r.onclick = () => { state.delete(popKey); q.value = ""; paintList(); apply(); };
    f.append(sm, r);
    b.append(q, t, l, f); pop.append(h, b);
    document.body.appendChild(pop);
    const a = anchor.closest("th").getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(a.left, window.innerWidth - pop.offsetWidth - 8)) + "px";
    pop.style.top = Math.max(8, Math.min(a.bottom + 4, window.innerHeight - 120)) + "px";
    paintList(); apply();
    q.focus();
  }
  document.addEventListener("keydown", ev => { if(ev.key === "Escape" && pop){ ev.stopPropagation(); closePop(); } }, true);
  function start(){
    const h = head(), b = body(); if(!h || !b) return;
    new MutationObserver(schedule).observe(h, {childList:true});
    new MutationObserver(schedule).observe(b, {childList:true, subtree:true, characterData:true});
    apply();
  }
  window.cmpColFilterApply = apply;
  window.cmpColFilterState = state;
  start();
})();`;

export function patchCmpColFilterPage(html: string): string {
  if (html.includes('id="cmpColFilterScript"')) return html;
  const idx = html.lastIndexOf('</body>');
  if (idx < 0) return html;
  const js = SCRIPT
    .replace('__NORM__', () => cmpColNorm.toString())
    .replace('__PASS__', () => cmpColPass.toString())
    .replace('__DIST__', () => cmpColDistinct.toString())
    .replace('__CSS__', () => JSON.stringify(CSS));
  return html.slice(0, idx) + '<script id="cmpColFilterScript">' + js + '</script>' + html.slice(idx);
}
