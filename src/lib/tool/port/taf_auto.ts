// Tự nạp TAF định kỳ + đọc phản hồi /api/taf/refresh an toàn (browser-safe, inlined by the tool-page shim).
// Máy chủ dùng lại bộ TAF vừa được người khác tải (tafReusable) để nhiều tab/nhiều người không cùng tải lại.

/** Chu kỳ tự nạp TAF khi web đang mở. */
export const TAF_AUTO_MS = 30 * 60_000;
/** Lượt tự nạp lỗi thì thử lại sớm hơn chu kỳ. */
export const TAF_AUTO_RETRY_MS = 5 * 60_000;
/** Lượt tự nạp dùng lại bộ TAF mới hơn mức này. */
export const TAF_REUSE_AUTO_MS = 20 * 60_000;
/** Bấm nút TAF chỉ dùng lại bộ TAF vừa tải trong mức này. */
export const TAF_REUSE_MANUAL_MS = 2 * 60_000;

/** Bộ TAF đã lưu còn đủ mới để trả lại thay vì tải lại từ đài? */
export function tafReusable(fetchedAt: string | null | undefined, nowMs: number, auto: boolean): boolean {
  if (!fetchedAt) return false;
  const t = new Date(fetchedAt).getTime();
  if (Number.isNaN(t)) return false;
  const age = nowMs - t;
  return age >= 0 && age < (auto ? TAF_REUSE_AUTO_MS : TAF_REUSE_MANUAL_MS);
}

/** Lượt tự nạp kế tiếp đã đến hạn chưa (lastAt = mốc lượt nạp gần nhất, đã lùi lại khi lỗi). */
export function tafAutoDue(lastAt: number, nowMs: number): boolean {
  return nowMs - lastAt >= TAF_AUTO_MS;
}

// Không dùng ký tự xuống dòng trong chuỗi JS bên dưới (xem src/routes/AGENTS.md).
export const TAF_AUTO_SCRIPT = `
var TAF_AUTO_MS=${TAF_AUTO_MS},TAF_AUTO_RETRY_MS=${TAF_AUTO_RETRY_MS},tafAutoAt=Date.now(),tafAutoBusy=false,tafAutoSeen='';
async function tafFetchRefresh(auto){
  var res;
  try{res=await fetch('/api/taf/refresh'+(auto?'?auto=1':''));}
  catch(e){return {error:'Không kết nối được máy chủ — kiểm tra mạng rồi bấm lại.'};}
  var txt='';
  try{txt=await res.text();}catch(e){}
  var d=null;
  try{d=JSON.parse(txt);}catch(e){}
  if(d&&typeof d==='object'){if(!d.error)tafAutoAt=Date.now();return d;}
  if(res.status===401)return {error:'Phiên đăng nhập đã hết — tải lại trang rồi đăng nhập lại.'};
  return {error:'Máy chủ đang bận (mã '+res.status+') — bấm lại sau ít phút.'};
}
async function tafAutoLoad(){
  if(tafAutoBusy)return;
  tafAutoBusy=true;
  try{
    var d=await tafFetchRefresh(true);
    if(!d||d.error){tafAutoAt=Date.now()-TAF_AUTO_MS+TAF_AUTO_RETRY_MS;return;}
    paintTafAge(d.fetched_at);
    if(d.fetched_at&&d.fetched_at===tafAutoSeen)return;
    tafAutoSeen=d.fetched_at||'';
    await loadFlights(false);
    ftBindTaf(false).catch(function(){});
    tafReflash();
  }catch(e){tafAutoAt=Date.now()-TAF_AUTO_MS+TAF_AUTO_RETRY_MS;}
  finally{tafAutoBusy=false;}
}
setInterval(function(){if(Date.now()-tafAutoAt>=TAF_AUTO_MS)tafAutoLoad();},60000);
`;

const SWAPS: [string, string][] = [
  // Hẹn giờ briefing
  ['const tafd = await (await fetch("/api/taf/refresh")).json();', 'const tafd = await tafFetchRefresh(false);'],
  // Nút TAF bấm tay
  ['    const d = await (await fetch("/api/taf/refresh")).json();\n    if(d.error){ alert("Tải TAF lỗi:', '    const d = await tafFetchRefresh(false);\n    if(d.error){ alert("Tải TAF lỗi:'],
  // Lượt tự tải khi mở web
  ['      const d = await (await fetch("/api/taf/refresh")).json();\n      if(d && !d.error){', '      const d = await tafFetchRefresh(true);\n      if(d && !d.error){\n        tafAutoSeen = d.fetched_at || "";'],
  ['async function refreshTafAge(){', TAF_AUTO_SCRIPT + 'async function refreshTafAge(){'],
];

/** Vá trang công cụ; trả về các đoạn không tìm thấy để test phát hiện page.html đổi. */
export function patchTafAutoPage(html: string, missing: string[] = []): string {
  let out = html;
  for (const [from, to] of SWAPS) {
    if (!out.includes(from)) { missing.push(from); continue; }
    out = out.replace(from, () => to);
  }
  return out;
}
