// Browser-only persistence of completed NOTAM tracking results (IndexedDB), so a page reload keeps
// the sectors already checked. No assessment logic: packs are stored and restored as-is, and the
// existing `_sectorKey` check in nmTrackShow still rejects a pack whose sector identity changed.
export const NM_STORE_TTL_MS = 24 * 3600 * 1000;
export const NM_STORE_MAX = 60;

/** Which stored rows survive: not older than 24 h, newest 60 per user. Self-contained (serialized into the page). */
export function nmStoreKeep(rows: { key: string; uid: string; at: number }[], now: number): { keep: string[]; drop: string[] } {
  const ttl = 24 * 3600 * 1000, max = 60;
  const keep: string[] = [], drop: string[] = [], perUser: Record<string, number> = {};
  const sorted = rows.slice().sort((a, b) => b.at - a.at);
  for (const r of sorted) {
    const age = now - r.at;
    const n = perUser[r.uid] || 0;
    if (!(age >= 0 && age <= ttl) || n >= max) { drop.push(r.key); continue; }
    perUser[r.uid] = n + 1; keep.push(r.key);
  }
  return { keep, drop };
}

const STORE_JS = `
const NM_STORE_DB = "omc-notam-track", NM_STORE_OS = "packs";
function nmStoreUid(){
  try{
    for(const k of Object.keys(localStorage)){
      if(/^sb-.*-auth-token$/.test(k)){
        const s = JSON.parse(localStorage.getItem(k) || "{}");
        const u = (s.user || (s.currentSession || {}).user || {}).id;
        if(u) return String(u);
      }
    }
  }catch(_e){}
  return "";
}
function nmStoreOpen(){
  return new Promise((resolve, reject) => {
    try{
      const rq = indexedDB.open(NM_STORE_DB, 1);
      rq.onupgradeneeded = () => { if(!rq.result.objectStoreNames.contains(NM_STORE_OS)) rq.result.createObjectStore(NM_STORE_OS); };
      rq.onsuccess = () => resolve(rq.result);
      rq.onerror = () => reject(rq.error);
    }catch(e){ reject(e); }
  });
}
function nmStorePut(id, snapshot){
  const uid = nmStoreUid();
  if(!uid || !id || !snapshot) return Promise.resolve(false);
  return nmStoreOpen().then(db => new Promise(resolve => {
    const tx = db.transaction(NM_STORE_OS, "readwrite");
    tx.objectStore(NM_STORE_OS).put({uid: uid, id: String(id), at: Date.now(), pack: snapshot}, uid + ":" + String(id));
    tx.oncomplete = () => { db.close(); resolve(true); };
    tx.onerror = tx.onabort = () => { db.close(); resolve(false); };
  })).catch(() => false);
}
function nmStoreTryShow(){
  if(nmStoreTryShow._busy || nmBatch) return false;
  if(nmSectorState.message !== "Chưa có kết quả NOTAM của chuyến này.") return false;
  const id = (($("#nmFlt") || {}).value || "").trim();
  if(!id || !nmTrackCache[id]) return false;
  nmStoreTryShow._busy = true;
  try{ return !!nmTrackShow(id); }catch(_e){ return false; }
  finally{ nmStoreTryShow._busy = false; }
}
function nmStoreRestore(){
  const uid = nmStoreUid();
  return nmStoreOpen().then(db => new Promise(resolve => {
    const rows = [];
    const tx = db.transaction(NM_STORE_OS, "readwrite");
    const os = tx.objectStore(NM_STORE_OS);
    os.openCursor().onsuccess = ev => {
      const c = ev.target.result;
      if(c){ rows.push({key: String(c.key), uid: String((c.value || {}).uid || ""), at: Number((c.value || {}).at) || 0, value: c.value}); c.continue(); return; }
      const verdict = nmStoreKeep(rows, Date.now());
      verdict.drop.forEach(k => os.delete(k));
      let n = 0;
      rows.forEach(r => {
        if(verdict.keep.indexOf(r.key) < 0 || !uid || r.uid !== uid) return;
        const p = r.value.pack, id = String(r.value.id || "");
        if(!id || !p || !p.tuned || nmTrackCache[id]) return;
        nmTrackCache[id] = p; n++;
      });
      tx.oncomplete = () => { db.close(); resolve(n); };
      tx.onerror = tx.onabort = () => { db.close(); resolve(n); };
    };
  })).then(n => {
    if(n){
      try{ nmFltFillItems(""); }catch(_e){}
      try{ if(nmSectorWaiting() && nmStoreTryShow()) return n; }catch(_e){}
    }
    return n;
  }).catch(() => 0);
}
setTimeout(() => { nmStoreRestore(); }, 0);
`;

export function patchNotamTrackStorePage(html: string): string {
  return html
    .replace('\nfunction nmFltPick(id){', () => '\n' + nmStoreKeep.toString() + STORE_JS + '\nfunction nmFltPick(id){')
    .replace('  try{ window.bpSaveBase && window.bpSaveBase(id, snapshot); }catch(_e){}',
      '  try{ window.bpSaveBase && window.bpSaveBase(id, snapshot); }catch(_e){}\n  nmStorePut(id, snapshot);')
    .replace('  if(nmSectorWaiting()){ nmSectorPaintWaiting(true); nmSyncTuneUndo(); return; }',
      '  if(nmSectorWaiting() && !nmStoreTryShow()){ nmSectorPaintWaiting(true); nmSyncTuneUndo(); return; }');
}
