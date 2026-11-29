// Công tắc tạm dừng mọi chức năng AviWeb (browser-safe, dùng chung cho máy chủ và tool-page shim).
// Người dùng yêu cầu dừng (V 8.18); bật lại bằng cách đổi AVIWEB_PAUSED về false.

/** true = dừng Check ATC, Submit FPL và điện DLA/CHG qua AviWeb. AMHS không bị ảnh hưởng. */
export const AVIWEB_PAUSED: boolean = true;

export const AVIWEB_PAUSED_MESSAGE = 'Chức năng AviWeb đang tạm dừng — chưa chạy Check ATC, Submit ATC hay gửi điện qua AviWeb.';

/** Câu trả lời cho mọi yêu cầu AviWeb khi đang dừng; null khi đang bật. */
export function aviwebPausedReply(paused: boolean = AVIWEB_PAUSED): { error: string; paused: true } | null {
  return paused ? { error: AVIWEB_PAUSED_MESSAGE, paused: true } : null;
}

/** Các đường dẫn gọi AviWeb bị chặn khi đang dừng (đọc file ATC, upload, reg-context vẫn chạy). */
export function isAviwebCall(path: string): boolean {
  return /^\/api\/atc\/(check|submit|aviweb\/(plan|execute))(\?|$)/.test(path);
}

const MENU_FROM = '"CNL", "DLA AviWeb", "CHG AviWeb"]';
const MENU_TO = '"CNL"]';

const STYLE = `<style id="aviweb-pause-skin">
#cmpAtcBtn,.cmp-two-avi,.avi-menu,#cmpBatchModal [data-avi],#cmpBatchModal [data-via],#cmpMessageChannel [data-channel="AviWeb"]{display:none!important}
#cmpMessageChannel .cmp-channel-actions{grid-template-columns:minmax(0,1fr)!important}
#atRun,#atRetryFailed,#acRun,#acRetryFailed{pointer-events:none!important;opacity:.45!important}
</style>`;

// Không dùng ký tự xuống dòng trong chuỗi JS bên dưới (xem src/routes/AGENTS.md).
const script = () => `<script id="aviweb-pause">(function(){
var MSG=${JSON.stringify(AVIWEB_PAUSED_MESSAGE)};
var isAvi=${isAviwebCall.toString()};
var realFetch=window.fetch;
window.fetch=function(input,init){
  var u='';
  try{u=String(input&&input.url?input.url:input);if(u.indexOf(location.origin)===0)u=u.slice(location.origin.length);}catch(e){}
  if(isAvi(u))return Promise.resolve(new Response(JSON.stringify({error:MSG,paused:true}),{status:200,headers:{'Content-Type':'application/json'}}));
  return realFetch.apply(this,arguments);
};
window.__aviwebPaused=true;
window.__aviwebOpen=function(){return Promise.reject(new Error(MSG));};
window.cmpReadAtc=function(rows){try{(rows||[]).forEach(cmpAtcPaint);}catch(e){}};
window.atRun=function(){alert(MSG);};
window.vAviAutoCheck=function(){};
['atRun','atRetryFailed','acRun','acRetryFailed','cmpAtcBtn'].forEach(function(id){
  var b=document.getElementById(id);
  if(b){b.disabled=true;b.title=MSG;b.setAttribute('aria-disabled','true');}
});
})();</script>`;

/** Vá trang công cụ khi AviWeb đang dừng; trả về các đoạn không tìm thấy để test phát hiện trang đổi. */
export function patchAviwebPausePage(html: string, paused: boolean = AVIWEB_PAUSED, missing: string[] = []): string {
  if (!paused) return html;
  let out = html;
  if (out.includes(MENU_FROM)) out = out.replace(MENU_FROM, () => MENU_TO);
  else missing.push(MENU_FROM);
  for (const [tag, add] of [['</head>', STYLE], ['</body>', script()]] as const) {
    const at = out.lastIndexOf(tag);
    if (at < 0) { missing.push(tag); continue; }
    out = out.slice(0, at) + add + out.slice(at);
  }
  return out;
}
