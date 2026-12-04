// Công tắc tạm dừng mọi chức năng AviWeb (browser-safe, dùng chung cho máy chủ và tool-page shim).
// Global emergency pause plus an optional Admin-only switch; both are enforced on the server.

/** true = dừng Check ATC, Submit FPL và điện DLA/CHG qua AviWeb. AMHS không bị ảnh hưởng. */
export const AVIWEB_PAUSED: boolean = false;

/** true = chỉ Admin dùng AviWeb; false = mọi tài khoản dispatcher đều dùng được. */
export const AVIWEB_ADMIN_ONLY: boolean = false;

export const AVIWEB_ADMIN_MESSAGE = 'Chỉ tài khoản Admin được sử dụng AviWeb.';

export const AVIWEB_PAUSED_MESSAGE = 'Chức năng AviWeb đang tạm dừng — chưa chạy Check ATC, Submit ATC hay gửi điện qua AviWeb.';

/** Câu trả lời cho mọi yêu cầu AviWeb khi đang dừng; null khi đang bật. */
export function aviwebPausedReply(paused: boolean = AVIWEB_PAUSED): { error: string; paused: true } | null {
  return paused ? { error: AVIWEB_PAUSED_MESSAGE, paused: true } : null;
}

/** Lý do từ chối một tài khoản dùng AviWeb; null khi được phép. */
export function aviwebAccessDenied(admin: boolean, adminOnly: boolean = AVIWEB_ADMIN_ONLY, paused: boolean = AVIWEB_PAUSED): { error: string; paused: true } | { error: string; forbidden: true } | null {
  const hold = aviwebPausedReply(paused);
  if (hold) return hold;
  return adminOnly && !admin ? { error: AVIWEB_ADMIN_MESSAGE, forbidden: true } : null;
}

/** Các đường dẫn gọi AviWeb bị chặn khi đang dừng (đọc file ATC, upload, reg-context vẫn chạy). */
export function isAviwebCall(path: string): boolean {
  return /^\/api\/atc\/(check|submit|aviweb\/(plan|execute|status))(\?|$)/.test(path);
}

// Nút AviWeb vẫn hiện nhưng bị khoá (người dùng không muốn ẩn).
const MENU_FROM = 'option.value = kind; option.textContent = kind || "Điện văn…";';
const MENU_TO = MENU_FROM + ' if(/ AviWeb$/.test(kind) && !window.__aviwebAllowed){ option.disabled = true; option.dataset.aviLock = "1"; }';
const LOCKED = '#cmpAtcBtn,.cmp-two-avi,.avi-menu,#cmpBatchModal [data-avi],#cmpMessageChannel [data-channel="AviWeb"],#atRun,#atRetryFailed,#acRun,#acRetryFailed';

const STYLE = `<style id="aviweb-pause-skin">
${LOCKED.split(',').map(s => 'body.aviweb-locked ' + s).join(',')}{opacity:.45!important;cursor:not-allowed!important;filter:grayscale(1)}
</style>`;

// The server remains the authority; start locked until the authenticated access read succeeds.
const script = (paused: boolean) => `<script id="aviweb-pause">(function(){
var PAUSED=${JSON.stringify(paused)};
var MSG=PAUSED?${JSON.stringify(AVIWEB_PAUSED_MESSAGE)}:${JSON.stringify(AVIWEB_ADMIN_MESSAGE)};
var isAvi=${isAviwebCall.toString()};
var realFetch=window.fetch;
var allowed=false;
var LOCKED=${JSON.stringify(LOCKED)};
window.__aviwebAllowed=false;
window.__aviwebPaused=PAUSED;
function paint(){
  document.body.classList.toggle('aviweb-locked',!allowed);
  document.querySelectorAll(LOCKED+',option[value$=" AviWeb"]').forEach(function(b){
    if(b.tagName==='OPTION'&&!/ AviWeb$/.test(b.value||''))return;
    if(!allowed){
      if(!b.disabled){b.dataset.aviLock='1';b.disabled=true;}
      if(b.getAttribute('aria-disabled')!=='true')b.setAttribute('aria-disabled','true');
      if(b.title!==MSG)b.title=MSG;
    }else if(b.dataset.aviLock==='1'){
      delete b.dataset.aviLock;b.disabled=false;b.removeAttribute('aria-disabled');
      if(b.title===MSG)b.removeAttribute('title');
    }
  });
}
paint();
var access=PAUSED?Promise.resolve(false):realFetch('/api/atc/aviweb/access').then(function(r){return r.ok?r.json():null;}).then(function(d){allowed=!!(d&&d.ok&&d.allowed===true);window.__aviwebAllowed=allowed;paint();return allowed;}).catch(function(){paint();return false;});
window.fetch=function(input,init){
  var u='';
  try{u=String(input&&input.url?input.url:input);if(u.indexOf(location.origin)===0)u=u.slice(location.origin.length);}catch(e){}
  var self=this,args=arguments;
  if(isAvi(u))return access.then(function(ok){
    if(!ok)return new Response(JSON.stringify({error:MSG,paused:PAUSED,forbidden:!PAUSED}),{status:403,headers:{'Content-Type':'application/json'}});
    return realFetch.apply(self,args);
  });
  return realFetch.apply(self,args);
};
['__aviwebOpen','atRun','cmpReadAtc'].forEach(function(name){
  var original=window[name];
  if(typeof original!=='function')return;
  window[name]=function(){var self=this,args=arguments;return access.then(function(ok){
    if(ok)return original.apply(self,args);
    if(name==='cmpReadAtc'){try{(args[0]||[]).forEach(cmpAtcPaint);}catch(e){}return;}
    if(name==='atRun'){alert(MSG);return;}
    throw new Error(MSG);
  });};
});
document.addEventListener('click',function(ev){
  var t=ev.target&&ev.target.closest?ev.target.closest(LOCKED):null;
  if(!t||allowed)return;
  ev.preventDefault();ev.stopImmediatePropagation();
  if(!t.disabled)alert(MSG);
},true);
var repaint=false;
new MutationObserver(function(){if(repaint)return;repaint=true;queueMicrotask(function(){repaint=false;paint();});}).observe(document.body,{childList:true,subtree:true});
})();</script>`;

/** Vá trang công cụ khi AviWeb đang dừng; trả về các đoạn không tìm thấy để test phát hiện trang đổi. */
export function patchAviwebPausePage(html: string, paused: boolean = AVIWEB_PAUSED, missing: string[] = []): string {
  let out = html;
  if (out.includes(MENU_FROM)) out = out.replace(MENU_FROM, () => MENU_TO);
  else missing.push(MENU_FROM);
  for (const [tag, add] of [['</head>', STYLE], ['</body>', script(paused)]] as const) {
    const at = out.lastIndexOf(tag);
    if (at < 0) { missing.push(tag); continue; }
    out = out.slice(0, at) + add + out.slice(at);
  }
  return out;
}
