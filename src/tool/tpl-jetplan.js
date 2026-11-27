/* EXPORT TPL ATC: tự điền địa chỉ từ ADDRESSEE(S) trên View ICAO JetPlan của đúng CFP chuyến. */
function tplJpOne(m,f,i,tok,force){
  const ta=m.querySelector('#ftTplList textarea[data-i="'+i+'"]');if(!ta)return Promise.resolve();
  const info=ta.parentNode.querySelector(".ft-tpl-jp"),st=ftSt(f),E=encodeURIComponent;
  const digits=String(f.flt||"").replace(/\D/g,"");
  const live=()=>m._jpTok===tok&&m.classList.contains("open")&&ta.isConnected;
  const say=(t,c)=>{if(info){info.textContent=t;info.style.color=c;}};
  say("Đang lấy địa chỉ JetPlan…","#64748b");
  return fetch("/api/jetplan/addr?flt="+E(digits)+"&date="+E(st.date||"")+"&etd="+E(st.etd||"")+"&utc="+E(st.utc||"")
      +"&dep="+E(String(st.dep||"").toUpperCase())+"&arr="+E(String(st.arr||"").toUpperCase())+"&plan="+E(String(f.plan_no||"").replace(/\D/g,"")))
    .then(r=>r.json().catch(()=>({error:"HTTP "+r.status})))
    .then(j=>{
      if(!live())return;
      if(!j||j.error){say("⚠ JetPlan: "+((j&&j.error)||"không có phản hồi")+" — dán tay địa chỉ","#dc2626");return;}
      const a=j.addressees||[];
      if(!a.length){say("⚠ JetPlan CFP "+j.plan+": ô ADDRESSEE(S) trống — dán tay địa chỉ","#dc2626");return;}
      if(!force&&ta.value.trim()){say("JetPlan · CFP "+j.plan+" · "+a.length+" địa chỉ (giữ nội dung bạn đã nhập)","#b45309");return;}
      ta.value=a.join(" ");ta.dispatchEvent(new Event("input",{bubbles:true}));
      say("JetPlan · CFP "+j.plan+" · "+a.length+" địa chỉ","#16a34a");
    })
    .catch(e=>{if(live())say("⚠ JetPlan: "+((e&&e.message)||"lỗi mạng")+" — dán tay địa chỉ","#dc2626");});
}
async function tplJpFill(m,picked){
  const tok=m._jpTok=(m._jpTok||0)+1,go=m.querySelector("#ftTplGo");
  m._jpPicked=picked;
  if(!m._jpWired){m._jpWired=1;m.addEventListener("click",e=>{
    const b=e.target&&e.target.closest?e.target.closest(".ft-tpl-re"):null;if(!b||b.disabled)return;
    const i=+b.dataset.i,f=m._jpPicked&&m._jpPicked[i];if(!f)return;
    b.disabled=true;tplJpOne(m,f,i,m._jpTok,true).then(()=>{b.disabled=false;});});}
  go.disabled=true;
  try{
    for(let i=0;i<picked.length;i++){
      if(m._jpTok!==tok||!m.classList.contains("open"))return;
      await tplJpOne(m,picked[i],i,tok,false);
    }
  }finally{if(m._jpTok===tok)go.disabled=false;}
}
