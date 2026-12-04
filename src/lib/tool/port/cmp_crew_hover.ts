import styles from '@/styles.css?raw';

/** Presentation only: never normalize the names used by crew matching. */
export function cmpCrewDisplayRows(raw: unknown): {name:string;role:string;id:string}[] {
  return String(raw || '').split(/[;\n]+/).map(s=>s.trim()).filter(Boolean).map(text=>{
    const role = /\(([^)]+)\)/.exec(text);
    const id = role ? /\)\s*(\d{3,6})\s*$/.exec(text) : null;
    const name = text.replace(/^[-–]\s*/, '').replace(/\([^)]+\)\s*\d*\s*$/, '').trim();
    return {name:name || text,role:role?.[1] || '',id:id?.[1] || ''};
  });
}

/** Excel presentation: DHD is never an operating pilot, including CP/CP+ marked DHD. */
export function cmpCrewExcelDisplay(raw: unknown): {
  working: ReturnType<typeof cmpCrewDisplayRows>;
  dhd: ReturnType<typeof cmpCrewDisplayRows>;
  missingCaptain: boolean;
  lockReason: string;
} {
  const all = cmpCrewDisplayRows(raw);
  const isDhd = (role:string) => /(^|[^A-Z])DHD([^A-Z]|$)/i.test(role);
  const isCaptain = (role:string) => /(^|[^A-Z])(CP\+?|CAPT|CAPTAIN)(?=$|[^A-Z])/i.test(role);
  const dhd = all.filter(person => isDhd(person.role));
  const working = all.filter(person => !isDhd(person.role));
  const missingCaptain = all.length > 0 && !working.some(person => isCaptain(person.role));
  return {
    working, dhd, missingCaptain,
    lockReason: missingCaptain ? 'Excel thiếu Cơ trưởng làm việc — nút Crew bị khóa, không thể gửi FliteBrief.' : '',
  };
}

/**
 * Pilots printed on the OFP that are not in the operating crew (Crewlist, else FliteBrief).
 * null = cannot tell (no OFP crew line, no reference, or a reference pilot without an ID) — never a warning.
 */
export function cmpOfpCrewStale(ofp: unknown, refRaw: unknown): {role:string;id:string;name:string}[] | null {
  if (!Array.isArray(ofp) || !ofp.length) return null;
  const ref = String(refRaw || '').split(/[;\n]+/).map(s => s.trim()).filter(Boolean)
    .filter(s => !/\([^)]*DHD[^)]*\)/i.test(s));
  if (!ref.length) return null;
  const ids = new Set<string>();
  for (const s of ref) {
    const m = /\)\s*-?\s*(\d{3,6})\s*$/.exec(s);
    if (!m) return null;
    ids.add(String(m[1]).replace(/^0+/, ''));
  }
  return ofp.filter(p => p && p.id && !ids.has(String(p.id).replace(/^0+/, '')));
}

export function patchCmpCrewHoverPage(html:string):string {
  const tokens = (styles.match(/^  --crew-hover-[^\n]+/gm) || []).join('\n');
  return html
    .replace('function tipHover(ev){', `
const cmpCrewDisplayRows = ${cmpCrewDisplayRows.toString()};
const cmpCrewExcelDisplay = ${cmpCrewExcelDisplay.toString()};
const cmpOfpCrewCache = new Map();
const cmpOfpCrewStale = ${cmpOfpCrewStale.toString()};
/* OFP still printing pilots who left the crew: Crewlist is the reference, FliteBrief when no Crewlist row. */
function cmpOfpCrewCheck(sid){
  const w = W_CACHE[sid];
  if(!w || !Array.isArray(w.ofp_crew)) return null;
  const bound = cmpBind[String(sid)];
  const cmpRow = typeof cmpSyncRow === "function" ? cmpSyncRow(sid) : null;
  const c = (bound && bound.crew && bound.crew.verdict) ? bound.crew : (C_CACHE[sid] || (cmpRow && cmpRow.crew && cmpRow.crew.verdict ? cmpRow.crew : null));
  if(c && c.verdict && !c.fb_empty && !c.same) return null; // Crewlist≠FliteBrief: the Crew button owns that case
  const ref = (c && c.verdict && c.excel) || (c && c.flite) || CREW_NAMES[String(sid)] || "";
  const stale = cmpOfpCrewStale(w.ofp_crew, ref);
  return stale && stale.length ? {stale, ref, ofp:w.ofp_crew.map(p=>p.role+" "+p.id+" "+p.name).join("; ")} : null;
}
/* REQ evidence for the CFP button: same shape as a Crewlist crew change so vReqCell/chgreq are reused. */
function cmpOfpCrewEvidence(r){
  const f = typeof cmpActionFlight === "function" ? cmpActionFlight(r) : null;
  if(!f) return null;
  const hit = cmpOfpCrewCheck(f.id);
  return hit ? {sector_id:f.id, fb_std:f.std, ops_ok:true, reg:{changed:false},
    crew:{changed:true, ofp:true, raw_old:"OFP: " + hit.ofp, raw_new:hit.ref}} : null;
}
function cmpOfpCrewPaint(sid){
  const td = document.querySelector('#cmpBody td[data-crew-sid="' + sid + '"]');
  if(td){
    const bad = !!cmpOfpCrewCheck(sid);
    td.classList.toggle("cmp-crew-ofp-bad", bad);
    const ic = td.querySelector(".cmp-crew"); if(ic) ic.classList.toggle("ofp-bad", bad);
  }
  const r = typeof cmpSyncRow === "function" ? cmpSyncRow(sid) : null;
  if(r && typeof cmpReqPaint === "function") cmpReqPaint(r);
}
const cmpOfpCrewPaintWeight = paintWeight;
paintWeight = function(sid, w, why){
  const out = cmpOfpCrewPaintWeight.apply(this, arguments);
  try{ cmpOfpCrewPaint(sid); }catch(_){}
  return out;
};
function cmpCrewHoverShow(ev, td){
  const data = td._cmpCrewDisplay || {};
  const el = tafTipEl();
  el.classList.remove("pcr-wide"); el.classList.add("cmp-crew-tip"); el.textContent = "";
  const node = (tag, cls, text) => {const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n;};
  const head=node("div","crew-hover-head");
  head.append(node("span","crew-hover-heading","Tổ bay"));
  const sidOfp=String(td.dataset.crewSid || "");
  const ofpBad=sidOfp ? cmpOfpCrewCheck(sidOfp) : null;
  if(ofpBad) head.append(node("span","crew-hover-status mismatch","≠ Lệch OFP"));
  else if(data.same !== null && data.same !== undefined) head.append(node("span","crew-hover-status" + (data.same ? "" : " mismatch"),data.same ? "✓ Khớp" : "≠ Có khác biệt"));
  el.append(head,node("div","crew-hover-file",cmpSourceTip("crew")));
  const grid=node("div","crew-hover-grid three");
  const sid=String(td.dataset.crewSid || "");
  let ofp=cmpOfpCrewCache.get(sid);
  if(sid && (!ofp || (!ofp.loading && Date.now()-ofp.t>180000))){ ofp=null;
    cmpOfpCrewCache.set(sid,{loading:true,t:Date.now()});
    fetch("/api/fpltext/ofpcrew?sector_id="+encodeURIComponent(sid)).then(r=>r.json()).then(d=>{
      cmpOfpCrewCache.set(sid,{t:Date.now(),found:!!(d && d.found),text:((d && d.crew)||[]).map(p=>"-"+p.name+"("+p.role+") "+p.id).join("; ")});
      if(_tipHost===td && document.getElementById("tafTip")?.classList.contains("show")) cmpCrewHoverShow(ev,td);
    }).catch(()=>cmpOfpCrewCache.set(sid,{t:Date.now(),found:false,error:true,text:""}));
  }
  data.ofp=(ofp && ofp.text) || "";
  const ofpStaleIds=new Set(((ofpBad && ofpBad.stale) || []).map(p=>String(p.id)));
  for(const [key,label,icon] of [["excel","Excel","▦"],["flite","FliteBrief","✈"],["ofp","OFP","📄"]]){
    const section=node("section","crew-hover-source " + key);
    const title=node("div","crew-hover-source-head");
    title.append(node("span","crew-hover-source-icon",icon),node("strong","",label));
    const excelView=key === "excel" ? cmpCrewExcelDisplay(data[key]) : null;
    const people=excelView ? excelView.working : cmpCrewDisplayRows(data[key]);
    const countText=excelView ? people.length + " làm việc" + (excelView.dhd.length ? " · " + excelView.dhd.length + " DHD" : "") : people.length ? String(people.length) + " \u006e\u0067\u01b0\u1eddi" : "—";
    title.append(node("span","crew-hover-count",countText));
    section.append(title);
    const list=node("div","crew-hover-list");
    if(excelView?.missingCaptain){
      const vacant=node("div","crew-hover-person crew-hover-vacant");
      vacant.append(node("span","crew-hover-name","CAPT: — (Trống)"),node("span","crew-hover-vacant-label","Thiếu cơ trưởng làm việc"));
      list.append(vacant);
    }
    for(const person of people){
      const row=node("div","crew-hover-person" + (key === "ofp" && ofpStaleIds.has(String(person.id).replace(/^0+/,"")) ? " crew-hover-stale" : ""));
      row.append(node("span","crew-hover-name",person.name));
      if(person.role || person.id){const meta=node("div","crew-hover-person-meta");if(person.role)meta.append(node("span","crew-hover-role",person.role));if(person.id)meta.append(node("span","crew-hover-id","ID " + person.id));row.append(meta);}
      list.append(row);
    }
    if(!people.length && !excelView?.missingCaptain)list.append(node("div","crew-hover-empty",key === "excel" ? "Chưa có tổ bay từ Crewlist" : key === "ofp" ? (!ofp || ofp.loading ? "Đang đọc OFP…" : ofp.found ? "OFP không ghi tổ bay" : "Chưa có OFP") : "Chưa đọc được tổ bay FliteBrief"));
    section.append(list);
    if(excelView?.dhd.length){
      const dhdBox=node("div","crew-hover-dhd");
      dhdBox.append(node("div","crew-hover-dhd-title","DHD — không tính vào tổ bay làm việc"));
      for(const person of excelView.dhd){
        const row=node("div","crew-hover-dhd-person");
        row.append(node("span","crew-hover-name",person.name));
        if(person.id)row.append(node("span","crew-hover-id","ID " + person.id));
        dhdBox.append(row);
      }
      section.append(dhdBox);
    }
    if(excelView?.lockReason)section.append(node("div","crew-hover-lock","⚠ " + excelView.lockReason));
    grid.append(section);
  }
  el.append(grid);
  if(ofpBad)el.append(node("div","crew-hover-lock","⚠ OFP còn in tổ bay cũ (" + ofpBad.stale.map(p=>p.role+" "+p.id+" "+p.name).join(", ") + ") — bấm số CFP đang nháy đỏ để xuất REQ và tính lại kế hoạch bay."));
  if(data.detail)el.append(node("div","crew-hover-detail",data.detail));
  el.classList.add("show"); moveTafTip(ev);
}
function cmpRegHoverShow(ev, td){
  const data = td._cmpRegDisplay || {};
  const el = tafTipEl();
  el.classList.remove("pcr-wide"); el.classList.add("cmp-crew-tip"); el.textContent = "";
  const node = (tag, cls, text) => {const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n;};
  const head=node("div","crew-hover-head");
  head.append(node("span","crew-hover-heading",data.kind === "fpl" ? "REG FPL" : "REG AIMS"));
  if(data.same !== null && data.same !== undefined)head.append(node("span","crew-hover-status" + (data.same ? "" : " mismatch"),data.same ? "✓ Khớp" : "≠ Lệch tàu"));
  el.append(head,node("div","crew-hover-file",cmpSourceTip(data.kind === "fpl" ? "fpl" : "crew")));
  const grid=node("div","crew-hover-grid three");
  const sid=String(td.dataset.fplRegSid || td.dataset.regSid || "");
  let pool=[];try{pool=typeof cmpFlightPool==="function"?cmpFlightPool():(typeof flights!=="undefined"?flights:[]);}catch(_){}
  const fl=pool.find(x=>String(x.id)===sid);
  const attCode=fl && fl.reg_atch ? "VN-A" + fl.reg_atch : "";
  const fplTd=data.kind==="fpl"?null:document.querySelector('#cmpBody td[data-fpl-reg-sid="'+sid+'"]');
  const fplD=(fplTd&&fplTd._cmpRegDisplay)||null;
  const fplReg=fplD?(fplD.excel||fplD.fallback||""):"";
  const vals={excel:data.excel,flite:data.flite,attach:attCode,fpl:fplReg};
  const cols=[["excel","Excel","▦"],["flite","FliteBrief","✈"],["attach","Attach","📎"]];
  if(data.kind!=="fpl"){cols.splice(1,0,["fpl","REG FPL","▤"]);grid.className="crew-hover-grid four";}
  for(const [key,label,icon] of cols){
    const section=node("section","crew-hover-source " + key);
    const title=node("div","crew-hover-source-head");title.append(node("span","crew-hover-source-icon",icon),node("strong","",label));section.append(title);
    section.append(node("div","crew-hover-reg",vals[key] || "—"));
    section.append(node("div","crew-hover-reg-caption",key === "fpl" ? (fplD && fplD.excel ? "FPL VER mới nhất" : fplReg ? "Dự phòng OFP FliteBrief" : "Chưa đọc được FPL") + (fplTd && fplTd.classList.contains("cmp-fpl-mismatch") ? " · ≠ lệch" : "") : key === "excel" ? data.kind === "fpl" ? "FPL VER" : "Crewlist AIMS" : key === "flite" ? "Tàu trên FliteBrief" : (fl && fl.reg_atch_file) ? "File: " + fl.reg_atch_file : "Chưa attach file tàu"));grid.append(section);
  }
  el.append(grid);
  if(data.fallback)el.append(node("div","crew-hover-detail","Chưa đọc được tàu từ Excel FPL; ô đang hiển thị từ OFP FliteBrief: " + data.fallback));
  if(data.detail)el.append(node("div","crew-hover-detail",data.detail));
  el.classList.add("show"); moveTafTip(ev);
}
function tipHover(ev){`)
    .replace('  const text = el && el.getAttribute("title");', `  const text = el && el.getAttribute("title");
  const crewCell = t.closest("#cmpBody td[data-crew-sid]");
  if(crewCell && crewCell._cmpCrewDisplay){
    tipRelease(); _tipHost = crewCell;
    if(crewCell.hasAttribute("title")){crewCell.setAttribute("data-tip",crewCell.title);crewCell.removeAttribute("title");}
    cmpCrewHoverShow(ev,crewCell); return;
  }
  const regCell = t.closest("#cmpBody td[data-fpl-reg-sid],#cmpBody td[data-reg-sid]");
  if(regCell && regCell._cmpRegDisplay){
    tipRelease(); _tipHost = regCell;
    if(regCell.hasAttribute("title")){regCell.setAttribute("data-tip",regCell.title);regCell.removeAttribute("title");}
    cmpRegHoverShow(ev,regCell); return;
  }`)
    .replace('  el.classList.remove("show", "pcr-wide");', '  el.classList.remove("show", "pcr-wide", "cmp-crew-tip");')
    .replace('  if(!inExcel || !cell || !cell.verdict){\n    const sidK', `  td._cmpCrewDisplay = {excel:inExcel && cell ? cell.excel || "" : "",flite:(cell && cell.flite) || CREW_NAMES[String(td.dataset.crewSid || "")] || "",same:cell && cell.verdict && !cell.fb_empty ? !!cell.same : null,detail:(cell && cell.detail) || ""};
  if(!inExcel || !cell || !cell.verdict){
    const sidK`)
    .replace('  ic.className = "cmp-crew " + (cell.same ? "ok" : "bad");', '  ic.className = "cmp-crew " + (cell.fb_empty ? "wait" : cell.same ? "ok" : "bad");\n  if(td.dataset.crewSid && cmpOfpCrewCheck(td.dataset.crewSid)){ic.classList.add("ofp-bad");td.classList.add("cmp-crew-ofp-bad");}else td.classList.remove("cmp-crew-ofp-bad");')
    .replace('  const pickReg = v => {', `  td._cmpRegDisplay = {kind:"aims",excel:inExcel && cell ? cell.excel || "" : "",flite:(cell && cell.flite) || fallback || "",same:cell && cell.verdict ? !!cell.same : null,detail:(cell && cell.detail) || ""};
  const pickReg = v => {`)
    .replace('  td.classList.toggle("cmp-fpl-match", state.same);', `  td._cmpRegDisplay = {kind:"fpl",excel:excelReg || "",flite:(f && f.reg) || "",same:excelReg && f && f.reg ? state.same : null,fallback:!excelReg ? reg || "" : ""};
  td.classList.toggle("cmp-fpl-match", state.same);`)
    .replace('</head>', `<style>
:root{${tokens}}
#tafTip.cmp-crew-tip{background:var(--crew-hover-paper)!important;color:var(--crew-hover-ink)!important;border:1px solid var(--crew-hover-line)!important;box-shadow:var(--crew-hover-shadow)!important;font-family:var(--x-sans,system-ui)!important;font-size:calc(16px * var(--taf-read-scale,1))!important;line-height:1.45!important;width:min(calc(920px * var(--taf-read-scale,1)),calc((100vw - 28px) * var(--taf-read-scale,1)));padding:calc(18px * var(--taf-read-scale,1))!important;white-space:normal;letter-spacing:0}
.crew-hover-head{display:flex;justify-content:space-between;align-items:center;gap:12px}
.crew-hover-heading{font-size:1.2em;font-weight:800}
.crew-hover-status{color:var(--crew-hover-excel);background:var(--crew-hover-excel-soft);border-radius:6px;padding:.25em .6em;font-weight:700;font-size:.85em;flex-shrink:0}
.cmp-crew.wait{color:var(--crew-hover-muted)}
.cmp-crew.ofp-bad{color:var(--crew-hover-danger)!important}
.crew-hover-stale{border-left:3px solid var(--crew-hover-danger);padding-left:.65em;background:var(--crew-hover-danger-soft);border-radius:4px}
.crew-hover-status.mismatch{color:var(--crew-hover-danger);background:var(--crew-hover-danger-soft)}
.crew-hover-file{font-size:.85em;color:var(--crew-hover-muted);margin:.5em 0 1em;overflow-wrap:anywhere}
.crew-hover-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1em}
.crew-hover-grid.three{grid-template-columns:repeat(3,minmax(0,1fr))}.crew-hover-grid.four{grid-template-columns:repeat(4,minmax(0,1fr))}
.crew-hover-source.ofp{--crew-source:var(--crew-hover-muted);--crew-source-soft:var(--crew-hover-line)}
.crew-hover-source.attach{--crew-source:var(--crew-hover-muted);--crew-source-soft:var(--crew-hover-line)}
.crew-hover-source{min-width:0;--crew-source:var(--crew-hover-excel);--crew-source-soft:var(--crew-hover-excel-soft)}
.crew-hover-source.flite{--crew-source:var(--crew-hover-flite);--crew-source-soft:var(--crew-hover-flite-soft)}
.crew-hover-source-head{display:flex;align-items:center;gap:.45em;background:var(--crew-source-soft);color:var(--crew-source);padding:.6em .7em;border-radius:6px;border-top:3px solid var(--crew-source)}
.crew-hover-source-icon{font-size:1.1em}.crew-hover-count{margin-left:auto;font-size:.75em;white-space:nowrap}
.crew-hover-person{padding:.75em .15em;border-bottom:1px solid var(--crew-hover-line)}
.crew-hover-name{display:block;font-weight:650;overflow-wrap:anywhere}
.crew-hover-person-meta{display:flex;align-items:center;gap:.55em;margin-top:.35em;font-size:.8em}
.crew-hover-role{color:var(--crew-source);background:var(--crew-source-soft);border-radius:4px;padding:.1em .4em;font-weight:700}
.crew-hover-id{color:var(--crew-hover-muted);font-family:var(--x-mono,monospace)}
.crew-hover-detail{margin-top:1em;padding-top:.8em;border-top:1px solid var(--crew-hover-line);font-size:.85em;color:var(--crew-hover-muted);white-space:pre-wrap;overflow-wrap:anywhere}
.crew-hover-empty{padding:1em 0;color:var(--crew-hover-muted);font-size:.9em}
.crew-hover-vacant{border-left:3px solid var(--crew-hover-danger);padding-left:.65em;background:var(--crew-hover-danger-soft);border-radius:4px}
.crew-hover-vacant-label{display:block;color:var(--crew-hover-danger);font-size:.78em;font-weight:700;margin-top:.2em}
.crew-hover-dhd{margin-top:.75em;padding:.65em .7em;border:1px dashed var(--crew-hover-line);border-radius:6px;background:var(--crew-source-soft)}
.crew-hover-dhd-title{font-size:.76em;font-weight:750;color:var(--crew-hover-muted);margin-bottom:.35em}
.crew-hover-dhd-person{display:flex;align-items:baseline;justify-content:space-between;gap:.6em;padding:.3em 0}
.crew-hover-dhd-person .crew-hover-name{font-size:.88em;font-weight:600}
.crew-hover-dhd-person .crew-hover-id{font-size:.78em;white-space:nowrap}
.crew-hover-lock{margin-top:.7em;padding:.65em .7em;border-radius:6px;background:var(--crew-hover-danger-soft);color:var(--crew-hover-danger);font-size:.8em;font-weight:700;line-height:1.4}
.crew-hover-reg{font-size:1.65em;font-weight:800;font-family:var(--x-mono,monospace);padding:.6em 0 .15em;overflow-wrap:anywhere}
.crew-hover-reg-caption{font-size:.8em;color:var(--crew-hover-muted);padding-bottom:.6em}
@media(max-width:580px){.crew-hover-grid{grid-template-columns:minmax(0,1fr)}.crew-hover-head{flex-wrap:wrap}}
</style></head>`);
}
