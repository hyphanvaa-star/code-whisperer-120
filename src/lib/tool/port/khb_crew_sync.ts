import { staffDigits, type CrewRow } from './crewswap';
import { cmpCrewPair } from './revision_baseline';
import globalStyles from '@/styles.css?raw';

/** Same identity as crew swaps: staff ID, active operating role, old pilot absent. */
export function crewChangeMatches(rows: CrewRow[], role: string, from: unknown, to: unknown): boolean {
  const firstId = (v: unknown) => staffDigits(/^\s*(\d+)\b/.exec(String(v ?? ''))?.[1] ?? '');
  const oldId = firstId(from), newId = firstId(to);
  if (!newId) return false;
  const active = rows.filter(r => !r.deleted_on && !r.deadheading);
  const job = (r: CrewRow) => typeof r.job === 'object' ? r.job?.name : r.job;
  // FliteBrief also labels operating first officers as Pilot (job id 10).
  // Keep Captain distinct: a matching staff ID alone cannot confirm a role.
  const normaliseRole = (value: unknown) => {
    const name = String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
    return ['first officer', 'pilot', 'co-pilot', 'fo'].includes(name) ? 'first officer' : name;
  };
  const expectedRole = normaliseRole(role);
  return !!expectedRole && active.some(r => staffDigits(r.username) === newId && normaliseRole(job(r)) === expectedRole)
    && (!oldId || oldId === newId || !active.some(r => staffDigits(r.username) === oldId));
}

type KhbChange = { fbOk?: boolean; done?: boolean; acked?: boolean };

/** Acknowledgement consumes only confirmed green markers, never operational actions. */
export function khbAckGreenChanges(changes: Record<string, KhbChange>, keys: string[]): number {
  let count = 0;
  for (const key of new Set(keys)) {
    const change = changes[key];
    if (!change || change.acked || !(change.fbOk === true || (change.fbOk !== false && change.done === true))) continue;
    change.acked = true;
    count++;
  }
  return count;
}

export function patchKhbCrewSyncPage(html: string): string {
  return html
    .replace(/function ftApplyCrewDiff\(src\)\{[\s\S]*?(?=\/\* Nguồn thay đổi:)/, `let ftCrewChanges = null, ftCrewChangesSeq = 0;
async function ftReadCrewChanges(source){
  const seq = ++ftCrewChangesSeq;
  const response = await fetch("/api/version/files");
  const data = await response.json();
  if(!response.ok || data.error) throw new Error(data.error || "Chưa đọc được Crewlist.");
  const files = data.files || [];
  const current = files.find(f => f.name === source);
  if(!current) throw new Error("Chưa xác định được Crewlist đang dùng.");
  const older = (${cmpCrewPair.toString()})(files, source)[0];
  let rows = [];
  if(older){
    const params = new URLSearchParams({old: older.name, new: current.name});
    const result = await fetch("/api/version/diff?" + params);
    const diff = await result.json();
    if(!result.ok || diff.error) throw new Error(diff.error || "Chưa đối chiếu được hai Crewlist.");
    rows = diff.rows || [];
  }
  // Catch up rows whose last processed Crewlist is older than the predecessor
  // (KHB closed or another tab loaded intermediate files), so a change in a
  // skipped pair still shows until Ack instead of turning white.
  const since = {};
  const at = files.indexOf(current);
  const lagging = [...new Set((typeof ftRows !== "undefined" ? ftRows : []).filter(Boolean).map(f => ftSt(f).src).filter(Boolean))]
    .filter(name => name !== source && (!older || name !== older.name) && !/\bVER\s*\d+|FLIGHT\s*PLAN|\bFPL\b/i.test(name))
    .map(name => files.find(f => f.name === name))
    .filter(f => f && files.indexOf(f) > at && (f.operating_days || []).some(d => (current.operating_days || []).includes(d)))
    .slice(0, 3);
  for(const base of lagging){
    try{
      const params = new URLSearchParams({old: base.name, new: current.name});
      const result = await fetch("/api/version/diff?" + params);
      const diff = await result.json();
      if(result.ok && !diff.error) since[base.name] = diff.rows || [];
    }catch(e){}
  }
  if(seq !== ftCrewChangesSeq) return false;
  ftCrewChanges = {source, pair: JSON.stringify([older || null, current]), rows, since};
  return true;
}
function ftApplyCrewDiff(src, identityOnly){
  if(!src || (!identityOnly && (!ftCrewChanges || ftCrewChanges.source !== src))) return 0;
  const norm = v => String(v == null ? "" : v).trim().toUpperCase();
  const digits = v => String(v || "").replace(/\\D/g, "").replace(/^0+/, "");
  let total = 0;
  for(let i = 0; i < ftRows.length; i++){
    const f = ftRows[i]; if(!f) continue;
    const st = ftSt(f);
    const sector = [digits(f.flt), f.date, f.dep, f.arr].map(norm).join("|");
    const previous = !st.chgSector || st.chgSector === sector ? st.chg || {} : {};
    const same = ftCatalog.filter(c => digits(c.flt) === digits(f.flt) && norm(c.date) === norm(f.date));
    const exact = same.filter(c => norm(c.dep) === norm(f.dep) && norm(c.arr) === norm(f.arr));
    const nf = exact.find(c => norm(c.etd) === norm(f.etd)) || (exact.length === 1 ? exact[0] : null);
    const route = norm((nf || f).dep) + "-" + norm((nf || f).arr);
    const day = String((nf || f).date || "").slice(0, 5);
    const pool = !identityOnly && ftCrewChanges ? ((st.src && ftCrewChanges.since && ftCrewChanges.since[st.src]) || ftCrewChanges.rows) : [];
    const matches = !identityOnly && ftCrewChanges ? pool.filter(r => digits(r.flt) === digits(f.flt) && norm(r.route) === route && r.day_new === day) : [];
    const hit = matches.length === 1 ? matches[0] : null;
    if(nf){
      const before = {}; for(const [key] of FT_CHG_KEYS) before[key] = st[key];
      const sourceChanged = {};
      for(const [key, field] of FT_CHG_KEYS) sourceChanged[key] = norm(f[field]) !== norm(nf[field]);
      // Repair a saved pre-refresh value only with exact Crewlist-change evidence.
      if(hit && hit.reg && hit.reg.changed && norm(st.reg) === norm(hit.reg.old) && norm(nf.reg) === norm(hit.reg.new)) sourceChanged.reg = true;
      if(String(nf.id) !== String(f.id)){ ftEdit[String(nf.id)] = st; delete ftEdit[String(f.id)]; }
      if(sourceChanged.cptText) st.cptId = "";
      if(sourceChanged.foText) st.foId = "";
      ftFillIdent(st, nf);
      for(const [key] of FT_CHG_KEYS) if(!sourceChanged[key]) st[key] = before[key];
      ftRows[i] = nf;
    }
    if(identityOnly) continue;
    const chg = {};
    // Keep green until explicit Ack; retain its receipt so the same diff cannot revive it.
    for(const key of Object.keys(previous)){
      const c = previous[key]; if(!c) continue;
      chg[key] = c;
    }
    const add = (key, from, to) => {
      if(norm(from) === norm(to)) return;
      const old = previous[key];
      chg[key] = old && norm(old.from) === norm(from) && norm(old.to) === norm(to)
        ? old : {from, to, a: "Crewlist trước", b: src, src: "crew", fbOk: false};
    };
    if(hit){
      if(hit.reg && hit.reg.changed) add("reg", hit.reg.old, hit.reg.new);
      if(hit.delay && hit.delay.changed) add("etd", hit.delay.from, hit.delay.to);
      if(hit.crew && hit.crew.changed && typeof cmpPilotChanges === "function"){
        for(const change of cmpPilotChanges(hit.crew.raw_old, hit.crew.raw_new)){
          add(change.key, change.from, change.to);
        }
      }
    }
    if(Object.keys(chg).some(key => chg[key] !== previous[key])){
      st.chgFb = false; st.regFb = false;
    }
    total += Object.keys(chg).filter(key => !chg[key].acked).length;
    st.chg = chg; st.src = src; st.chgPair = ftCrewChanges.pair; st.chgSector = sector;
  }
  return total;
}
`)
    .replace('    const nChg = ftApplyCrewDiff(d.source || "");', `    ftApplyCrewDiff(d.source || "", true);
    ftRender();
    try{ ftKeepLater(); }catch(e){}
    let historyError = "";
    try{
      if(!await ftReadCrewChanges(d.source || "")) return;
    }catch(e){ historyError = e.message || "Chưa đọc được lịch sử Crewlist."; }
    const nChg = historyError ? 0 : ftApplyCrewDiff(d.source || "");`)
    .replace('    $("#ftStat").textContent = nChg ?', '    $("#ftStat").textContent = historyError ? ("Đã cập nhật Crewlist; chưa đối chiếu được bản trước: " + historyError) : nChg ?')
    .replace('    if(nChg) try{ ftKeepLater(); }catch(e){}', '    try{ ftKeepLater(); }catch(e){}')
    .replace(/function ftApplyVerDiff\(\)\{[\s\S]*?(?=\/\/ Sau khi đối chiếu FliteBrief:)/, 'function ftApplyVerDiff(){ /* KHB markers come only from the current Crewlist pair. */ }\n')
    .replace('V 2.98</span>', 'V 2.99</span>')
    .replace('      return force || !r || !r.found || !r.ok;', '      return force || !r || !r.found || !r.ok || !!(ftSt(f).chg && Object.keys(ftSt(f).chg).length);')
    .replace('return {flt: f.flt, dep: st.dep || f.dep || "", arr: st.arr || f.arr || "", date: st.date || f.date || ""};', `return {flt: f.flt, dep: st.dep || f.dep || "", arr: st.arr || f.arr || "", date: st.date || f.date || "",
        crew_changes: ["cptText", "foText"].filter(key => st.chg && st.chg[key]).map(key => ({key, from: st.chg[key].from, to: st.chg[key].to}))};`)
    // The read-back is scoped to the exact requested values; a late response
    // must never turn a newer change green or acknowledge missing time/crew.
    .replace(/function ftFbSync\(force\)\{[\s\S]*?(?=setInterval\()/, sync => sync.replace('    try{\n      const d = await (await fetch("/api/version/fbreg",', `    const snapshots = rows.map(f => { const st = ftSt(f); return JSON.stringify([ftFbKey(st, f), st.etd, st.utc, st.etaUtc, st.chg]); });
    try{
      const d = await (await fetch("/api/version/fbreg",`))
    .replace('        const st = ftSt(f);\n        ftFbState[ftFbKey(st, f)]', `        const st = ftSt(f);
        if(!ftRows.includes(f) || snapshots[i] !== JSON.stringify([ftFbKey(st, f), st.etd, st.utc, st.etaUtc, st.chg])) return;
        ftFbState[ftFbKey(st, f)]`)
    .replace('        const timeOk = !hasTimeChg || !it.std_utc || !st.utc || t4(it.std_utc) === t4(st.utc);', '        const timeOk = !hasTimeChg || (!!it.found && !!it.std_utc && !!st.utc && t4(it.std_utc) === t4(st.utc));')
    .replace('        st.chgFb = regOk && timeOk;', `        st.chgFb = regOk && timeOk;
        st.regFb = regOk;
        if(st.chg) for(const key of Object.keys(st.chg)){
          const c = st.chg[key]; if(!c) continue;
          if(key === "reg"){
            c.fbOk = regOk && n3(it.reg) === n3(c.to); c.done = c.fbOk;
          }else if(key === "etd" || key === "utc"){
            c.fbOk = !!it.found && timeOk && t4(st[key]) === t4(c.to); c.done = c.fbOk;
          }else if(key === "cptText" || key === "foText"){
            const result = it.crew_checked && (it.crew_changes || []).find(r => r.key === key && r.from === c.from && r.to === c.to);
            c.fbOk = !!(result && result.ok); c.done = c.fbOk;
          }
          if(c.fbOk === false) c.acked = false;
        }`)
    .replace('      ftRepaintChg();\n    }catch(e){}', '      ftRepaintChg();\n      try{ ftKeepLater(); }catch(e){}\n    }catch(e){}')
    .replace('function ftChgOk(st, c){ return c.done === true || (st.chgFb === true && !(c.key === "cptText" || c.key === "foText")); }', `function ftChgOk(st, c){
  if(typeof c.fbOk === "boolean") return c.fbOk;
  return c.done === true || (c.key === "reg" && st.regFb === true);
}`)
    .replace('  const sid = f.id, flt =', '  let sid = 0; const flt =')
    .replace('  c.busy = true; c.bolt.textContent = "…";\n  try{', `  c.busy = true; c.bolt.textContent = "…";
  try{
    const identity = {flt: f.flt, date: st.date || f.date, dep: st.dep || f.dep, arr: st.arr || f.arr,
      crew_changes: key === "reg" ? [] : [{key, from: c.from, to: c.to}]};
    const check = await (await fetch("/api/version/fbreg", {method: "POST", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({items: [identity]})})).json();
    const current = (check.items || [])[0];
    if(!current || !current.found || !current.sector_id){ alert((current && current.error) || "Không tìm thấy đúng chuyến/ngày/chặng trên FliteBrief."); return; }
    sid = current.sector_id;
    if(key !== "reg"){
      if(!current.crew_checked){ alert(current.crew_error || "Chưa đọc được crew hiện tại — không gửi thay đổi."); return; }
      const result = (current.crew_changes || [])[0];
      if(result && result.ok){ c.done = true; c.fbOk = true; return; }
    }`)
    .replace('      if(!(d.remove || []).length && !(d.add || []).length){ c.done = true; return; }\n      L.push("", "Cập nhật lên FliteBrief ngay?");\n      if(!confirm(L.join("\\n"))) return;\n      const r = await (await fetch("/api/crewswap/run"', `      if((d.not_found || []).length){ alert(L.join("\\n")); return; }
      if(!(d.remove || []).length && !(d.add || []).length){ ftFbSync(true); return; }
      L.push("", "Cập nhật lên FliteBrief ngay?");
      if(!confirm(L.join("\\n"))) return;
      const r = await (await fetch("/api/crewswap/run"`)
    .replace('      c.done = await ftStream(r.id);\n      if(!c.done) alert("Đổi crew chưa xong — xem lại trên FliteBrief.");', `      const completed = await ftStream(r.id);
      c.done = false; c.fbOk = false;
      ftFbSync(true);
      if(!completed) alert("Đổi crew chưa xong — xem lại trên FliteBrief.");`)
    .replace('function ftStream(id){', KHB_ACK_SCRIPT + '\nfunction ftStream(id){')
    .replace('  c.el = el;\n  // Nút ⚡', '  c.el = el;\n  ftPaintChangeAck(st, c, f);\n  // Nút ⚡')
    .replace('      ftBoltPaint(c, st);\n    }\n  }\n}\nfunction ftItems()', '      ftBoltPaint(c, st);\n      ftPaintChangeAck(st, c, f);\n    }\n  }\n}\nfunction ftItems()')
    .replace('</head>', `<style id="khb-ack-style">
:root{${(globalStyles.match(/^  --khb-ack-[^\n]+/gm) || []).join('\n')}}
#wrapFplText .ft-ack-cell{position:relative}
#wrapFplText .ft-ack-cell input[type=text]{padding-right:24px!important}
#wrapFplText .ft-ack-cell .ft-ack{position:absolute;right:3px;top:5px;width:19px!important;height:22px!important;padding:0!important;display:grid;place-items:center;border-radius:4px!important;box-shadow:none!important;line-height:1!important}
#wrapFplText .ft-ack{background:var(--khb-ack-surface)!important;color:var(--khb-ack-ink)!important;-webkit-text-fill-color:var(--khb-ack-ink)!important;border-color:var(--khb-ack-line)!important}
#wrapFplText .ft-ack:hover{outline:1px solid var(--khb-ack-line);outline-offset:1px}
html.night #wrapFplText .ft-ack{background:var(--khb-ack-night-surface)!important;color:var(--khb-ack-night-ink)!important;-webkit-text-fill-color:var(--khb-ack-night-ink)!important}
</style></head>`);
}

export const KHB_ACK_SCRIPT = `
const ftAckGreenChanges = ${khbAckGreenChanges.toString()};
function ftGreenKeys(st){
  return Object.keys(st.chg || {}).filter(key => {
    const c = st.chg[key];
    return c && !c.acked && (c.fbOk === true || (c.fbOk !== false && c.done === true));
  });
}
function ftPaintChangeAck(st, c, f){
  if(!f) f = ftRows.find(row => row && ftSt(row) === st);
  const td = c.el && c.el.closest("td"); if(!td) return;
  const green = ftChgOk(st, c);
  const acknowledged = c.acked && green;
  let button = td.querySelector(".ft-ack");
  if(acknowledged){
    c.el.classList.remove("ft-chg", "ft-chg-fpl", "ft-chg-both", "ft-chg-ok");
    c.el.title = ""; td.title = "";
  }
  const canAck = green && !c.acked && ftGreenKeys(st).includes(c.key);
  td.classList.toggle("ft-ack-cell", canAck);
  if(!canAck){ if(button) button.remove(); return; }
  if(!button){
    button = document.createElement("button"); button.type = "button";
    button.className = "btn small ft-ack";
    button.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
    td.appendChild(button);
  }
  const names = {reg:"Tàu",etd:"ETD",utc:"ETD UTC",etaUtc:"ETA UTC",cptText:"CPT",foText:"FO"};
  const label = "Ack VJ" + String(f && f.flt || "").replace(/^VJ[C]?/i, "") + " · " + (names[c.key] || c.key);
  button.title = label; button.setAttribute("aria-label", label);
  button.onclick = function(event){
    event.preventDefault(); event.stopPropagation();
    if(!f || !ftRows.includes(f) || ftSt(f) !== st || !st.chg || st.chg[c.key] !== c) return;
    if(!ftAckGreenChanges(st.chg, [c.key])) return;
    ftRepaintChg();
    try{ ftKeepLater(); }catch(e){}
  };
}
`;