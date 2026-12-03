/* Sohee AI chat: dán (Ctrl+V), kéo-thả hoặc chọn ảnh; thu nhỏ trong trình duyệt rồi gửi kèm tin nhắn. */
(function(){
  var MAX=4,SIDE=1600,KEEP_TURNS=2,pending=[],working=0;
  var css=document.createElement("style");
  css.textContent=
    ".ai-attach{flex:none;width:40px;height:40px;border:0;border-radius:50%;background:#f0f0f0;color:#8134af;cursor:pointer;display:grid;place-items:center}"+
    ".ai-attach:hover{background:#eadcf7}.ai-attach svg{width:20px;height:20px}"+
    ".ai-tray{display:none;gap:8px;flex-wrap:wrap;align-items:center;padding:8px 12px 0;background:#fff}"+
    ".ai-tray.on{display:flex}"+
    ".ai-thumb{position:relative;width:64px;height:64px;border-radius:12px;overflow:hidden;border:1px solid #e5e5e5;background:#fafafa}"+
    ".ai-thumb img{width:100%;height:100%;object-fit:cover;display:block}"+
    ".ai-thumb button{position:absolute;top:2px;right:2px;width:20px;height:20px;border:0;border-radius:50%;background:rgba(0,0,0,.7);color:#fff;font:700 12px/20px sans-serif;padding:0;cursor:pointer}"+
    ".ai-tray-note{font-size:12px;color:#888}"+
    ".ai-msg.user.ai-imgs{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;padding:6px;background:transparent}"+
    ".ai-msg.user.ai-imgs img{max-width:220px;max-height:180px;border-radius:12px;border:1px solid #e5e5e5;cursor:zoom-in;display:block}"+
    ".ai-panel.ai-drop{outline:3px dashed #dd2a7b;outline-offset:-6px}";
  document.head.appendChild(css);

  function say(t){
    var log=document.getElementById("aiLog");if(!log)return;
    var el=document.createElement("div");el.className="ai-msg sys";el.textContent=t;
    log.appendChild(el);log.scrollTop=log.scrollHeight;
  }
  function shrink(file){
    return new Promise(function(ok,fail){
      var url=URL.createObjectURL(file),im=new Image();
      im.onload=function(){
        try{
          var k=Math.min(1,SIDE/Math.max(im.naturalWidth,im.naturalHeight)||1);
          var c=document.createElement("canvas");
          c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
          var g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);
          ok(c.toDataURL("image/jpeg",0.88));
        }catch(e){fail(e);}finally{URL.revokeObjectURL(url);}
      };
      im.onerror=function(){URL.revokeObjectURL(url);fail(new Error("không đọc được ảnh"));};
      im.src=url;
    });
  }
  function paintTray(){
    var tray=document.getElementById("aiTray");if(!tray)return;
    tray.textContent="";
    pending.forEach(function(src,i){
      var box=document.createElement("div");box.className="ai-thumb";
      var im=document.createElement("img");im.src=src;im.alt="Ảnh "+(i+1);
      var x=document.createElement("button");x.type="button";x.textContent="✕";x.title="Bỏ ảnh này";
      x.onclick=function(){pending.splice(i,1);paintTray();};
      box.appendChild(im);box.appendChild(x);tray.appendChild(box);
    });
    if(working){var n=document.createElement("span");n.className="ai-tray-note";n.textContent="Đang xử lý ảnh…";tray.appendChild(n);}
    tray.classList.toggle("on",pending.length>0||working>0);
  }
  function addFiles(files){
    var list=[].slice.call(files||[]).filter(function(f){return f&&/^image\//.test(f.type||"");});
    if(!list.length)return false;
    list.forEach(function(f){
      if(pending.length+working>=MAX){say("Mỗi tin nhắn gửi tối đa "+MAX+" ảnh.");return;}
      working++;paintTray();
      shrink(f).then(function(src){pending.push(src);},function(){say("Không đọc được ảnh này — thử ảnh PNG hoặc JPG.");})
        .then(function(){working--;paintTray();});
    });
    return true;
  }
  window.__aiImgBusy=function(){return working>0;};
  window.__aiImgTake=function(){var out=pending;pending=[];paintTray();return out;};
  window.__aiImgPaint=function(imgs){
    var log=document.getElementById("aiLog");if(!log)return;
    var el=document.createElement("div");el.className="ai-msg user ai-imgs";
    imgs.forEach(function(src){
      var im=document.createElement("img");im.src=src;im.alt="Ảnh đã gửi";
      im.onclick=function(){var w=window.open("");if(w){var b=w.document.createElement("img");b.src=src;b.style.maxWidth="100%";w.document.body.appendChild(b);}};
      el.appendChild(im);
    });
    log.appendChild(el);log.scrollTop=log.scrollHeight;
  };
  /* Lịch sử chỉ giữ ảnh của vài lượt mới nhất để hỏi tiếp về ảnh; lượt cũ hơn còn chữ. */
  window.__aiImgPrune=function(hist){
    var seen=0;
    for(var i=hist.length-1;i>=0;i--){
      var m=hist[i];if(!m||!m.images)continue;
      if(++seen>KEEP_TURNS)delete m.images;
    }
  };
  function mount(){
    var foot=document.querySelector("#aiPanel .ai-foot"),inp=document.getElementById("aiInput"),panel=document.getElementById("aiPanel");
    if(!foot||!inp||!panel||document.getElementById("aiAttach"))return;
    var tray=document.createElement("div");tray.className="ai-tray";tray.id="aiTray";
    foot.parentNode.insertBefore(tray,foot);
    var pick=document.createElement("input");pick.type="file";pick.accept="image/png,image/jpeg,image/webp,image/gif";pick.multiple=true;pick.hidden=true;pick.id="aiFile";
    pick.onchange=function(){addFiles(pick.files);pick.value="";};
    var btn=document.createElement("button");btn.type="button";btn.className="ai-attach";btn.id="aiAttach";
    btn.title="Đính kèm ảnh (hoặc dán Ctrl+V)";btn.setAttribute("aria-label","Đính kèm ảnh");
    btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4 4 3 3-2 4 3"/></svg>';
    btn.onclick=function(){pick.click();};
    foot.insertBefore(btn,inp);foot.appendChild(pick);
    inp.placeholder="Nhắn sohee… dán ảnh bằng Ctrl+V (Enter gửi)";
    panel.addEventListener("paste",function(ev){
      var cd=ev.clipboardData;if(!cd)return;
      var files=[].slice.call(cd.files||[]);
      if(!files.length)[].forEach.call(cd.items||[],function(it){if(it.kind==="file"){var f=it.getAsFile();if(f)files.push(f);}});
      if(addFiles(files))ev.preventDefault();
    });
    panel.addEventListener("dragover",function(ev){
      if(ev.dataTransfer&&[].indexOf.call(ev.dataTransfer.types||[],"Files")>=0){ev.preventDefault();panel.classList.add("ai-drop");}
    });
    panel.addEventListener("dragleave",function(ev){if(ev.target===panel||!panel.contains(ev.relatedTarget))panel.classList.remove("ai-drop");});
    panel.addEventListener("drop",function(ev){
      panel.classList.remove("ai-drop");
      if(ev.dataTransfer&&addFiles(ev.dataTransfer.files))ev.preventDefault();
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
})();
