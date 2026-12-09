import { createFileRoute } from "@tanstack/react-router";
import icaoCountries from "@/lib/tool/data/icao-countries.json";
import dispatchSkyHeader from "@/assets/dispatch-sky-header.jpg";
import dispatchAirportClean from "@/assets/vietjet-starlink-header-web.jpg?inline";
import vietjetLogo from "@/assets/vj-logo.png";
import notamGeometryFixes from '@/tool/notam-geometry.js?raw';
import checklistScript from '@/tool/checklist.js?raw';
import checklistEdtoAsset from '@/assets/checklist-edto.asset.json';
import formMnlScript from '@/tool/formmnl.js?raw';
import tplJetplanScript from '@/tool/tpl-jetplan.js?raw';
import formMnlAsset from '@/assets/form-mnl.asset.json';
import mnlSigAsset from '@/assets/mnl-signature.asset.json';
import aftnAddresses from '@/tool/aftn-addresses.txt?raw';
import aftnBookScript from '@/tool/aftn-book.js?raw';
import khbEzfwScript from '@/tool/khb-ezfw.js?raw';
import khbPilotNameScript from '@/lib/khb-pilot-name.js?raw';
import notamPinBarScript from '@/lib/notam-pin-bar.js?raw';
import { patchNotamFleetRoutePage } from '@/lib/notam-fleet-route';
import { patchNotamObstaclePage } from '@/lib/notam-obstacle-page';
import { patchCmpQuietLogPage } from '@/lib/cmp-quiet-log';
import { patchCmpQuietRefreshPage } from '@/lib/cmp-quiet-refresh';
import owaAutoLoginScript from '@/lib/owa-auto-login.js?raw';
import agentUpdateScript from '@/lib/agent-update.js?raw';
const AGENT_UPDATE_JS = agentUpdateScript.replaceAll('export function', 'function');
import specialRulesScript from '@/lib/special-rules.js?raw';
import stormToolbarScript from '@/tool/storm-toolbar.js?raw';
import databaseTabScript from '@/tool/database-tab.js?raw';
import airportInfoScript from '@/tool/airport-info.js?raw';
import airportInfoCss from '@/tool/airport-info.css?raw';
import { patchAirportTimezoneDisplayPage } from '@/lib/tool/port/airport_timezone_display';
import airportDocsScript from '@/tool/airport-docs.js?raw';
import airportDocsCss from '@/tool/airport-docs.css?raw';
import { patchKhbAirportDocsPage } from '@/lib/tool/port/khb_airport_docs';
import dbAccessScript from '@/tool/db-access.js?raw';
import taxiImportScript from '@/tool/taxi-import.js?raw';
import costMailScript from '@/tool/cost-mail.js?raw';
import aipSupDbScript from '@/tool/aip-sup-db.js?raw';
import manualAreaScript from '@/tool/manual-area.js?raw';
import sigmetLayerScript from '@/tool/sigmet-layer.js?raw';
import aimsCrewlistScript from '@/tool/aims-crewlist.js?raw';
import ofpCheckModalScript from '@/tool/ofp-check-modal.js?raw';
import { maParse, maBand, maCheck } from '@/lib/tool/port/manual_area';
import { svAiracCycle, svPrevCycle, SV_DEFAULT_BASE } from '@/lib/tool/port/skyvector';
import { enrCatalogue } from '@/lib/tool/port/aip_enr_catalog';
import { auDahCatalogue } from '@/lib/tool/port/au_dah_catalog';
import { airportCatalogue } from '@/lib/tool/port/airport_catalogue';
import { notamCounts } from '@/lib/tool/port/notam_counts';
import { bpParsePack, bpWebIds, bpCompare, bpNewIds, bpDueRescan } from '@/lib/tool/port/briefing_pack';
import { patchFlightRefreshPage } from '@/lib/tool/port/flight_refresh';
import { patchAccountMemoryPage } from '@/lib/tool/port/account_memory';
import { patchFlightIdentityPage } from '@/lib/tool/port/flight_identity_page';
import { patchKhbPayloadPage } from '@/lib/tool/port/khb_payload';
import { patchKhbCrewSyncPage } from '@/lib/tool/port/khb_crew_sync';
import { patchKhbPersistencePage } from '@/lib/tool/port/khb_persistence';
import { patchCmpValidationPage } from '@/lib/tool/port/cmp_validation';
import { patchHandoverDatePage } from '@/lib/tool/port/handover_date';
import { patchCmpBatchPage } from '@/lib/tool/port/cmp_batch';
import { patchCmpDspFastPage } from '@/lib/tool/port/cmp_dsp_fast';
import { patchCmpLimitAutoPage } from '@/lib/tool/port/cmp_limit_auto';
import { patchLimitTipPage } from '@/lib/tool/port/limit_tip';
import { patchBriefingAttentionPage } from '@/lib/tool/port/briefing_attention';
import { patchTabLauncherPage } from '@/lib/tool/port/tab_launcher';
import { patchCrewlistTabKeepPage } from '@/lib/tool/port/crewlist_tab_keep';
import { patchToolRowsSkinPage } from '@/lib/tool/port/tool_rows_skin';
import { patchCmpBarSkinPage } from '@/lib/tool/port/cmp_bar_skin';
import { patchNotamBarSkinPage } from '@/lib/tool/port/notam_bar_skin';
import { patchTafAutoPage } from '@/lib/tool/port/taf_auto';
import { patchAviwebPausePage } from '@/lib/tool/port/aviweb_pause';
import { patchAdAvailabilityPage } from '@/lib/tool/port/ad_availability';
import { patchNotamAltitudePage } from '@/lib/tool/port/notam_altitude';
import { patchPibwxAttachStatePage } from '@/lib/tool/port/pibwx_attach_state';
import { patchCmpColFilterPage } from '@/lib/tool/port/cmp_col_filter';
import { patchAtcMsgSummaryPage } from '@/lib/tool/port/atc_msg_summary';
import { patchKhbAirportHoverPage } from '@/lib/tool/port/khb_airport_hover';
import { patchKhbAirportWxPage } from '@/lib/tool/port/khb_airport_wx';
import { patchKhbEnrouteAlertPage } from '@/lib/tool/port/khb_enroute_alert';
import { patchCmpCrewHoverPage } from '@/lib/tool/port/cmp_crew_hover';
import { patchNotamChangePopupPage } from '@/lib/tool/port/notam_change_popup';
import { patchNotamProcedureHighlightPage } from '@/lib/tool/port/notam_procedure_highlight';
import { patchNotamMapSearchPage } from '@/lib/tool/port/notam_map_search';
import { patchNotamSectorStatePage } from '@/lib/tool/port/notam_sector_state';
import { patchNotamTrackStorePage } from '@/lib/tool/port/notam_track_store';
import { patchKhbGridNavPage } from '@/lib/tool/port/khb_grid_nav';
import { patchKhbDuplicateFlightsPage } from '@/lib/tool/port/khb_duplicate_flights';
import { patchKhbSectorIdentityPage } from '@/lib/tool/port/khb_sector_identity';
import { patchAiChatImagePage } from '@/lib/tool/port/ai_chat_images';
import aiImageScript from '@/tool/ai-image.js?raw';
import { patchDefectSourcePage } from '@/lib/tool/port/defect_source_page';
import { patchAviwebEditorPage } from '@/lib/tool/port/aviweb_editor';
import { patchThemeRestorePage } from '@/lib/tool/port/theme_restore';
import { assessedVerdict } from '@/lib/tool/port/notam_summary';
import { patchNotamRunwayCountPage } from '@/lib/tool/port/notam_runway_count';
import { isVipMovement } from '@/lib/tool/port/notam_vip';
import { EXTRA_CFG_JS } from '@/lib/tool/extra-cfg-shim';
const NM_TRACK_UNID = 'if(n.unidentified_area){ const u = document.createElement("i"); u.className = "nm-unid"; u.textContent = "⚠ UNIDENTIFIED AREA"; u.title = "Không xác định được vùng ảnh hưởng — cần xem NOTAM/tài liệu tham chiếu"; tag.appendChild(u); }';
const NM_VIP_BADGE = 'if(n.vip_hold || (window.nmIsVip && window.nmIsVip([n.e_field, n.text].join(" ")))){ const v = document.createElement("i"); v.className = "nm-vip" + (n.vip_hold ? " on" : ""); v.textContent = n.vip_hold ? "⚠ VIP MOV · CẦN EXTRA FUEL HOLDING" : "⚠ VIP MOV"; v.title = n.vip_hold ? "Chuyến hạ cánh trùng giờ VIP — có thể phải holding, cần nạp extra fuel" : "VIP MOV: chuyến nào hạ cánh trong khung giờ này cần extra fuel để holding (xem mục VIP MOV ở Thông tin chung)"; tag.appendChild(v); }';

// SkyVector tiles: edition from /api/map/skyvector (SkyVector's own init),
// computed AIRAC until it answers; if every tile 404s, step back one cycle once.
const SV_SHIM = `(function(){
  var airac = ${svAiracCycle.toString()};
  var prev = ${svPrevCycle.toString()};
  var cfg = {base: ${JSON.stringify(SV_DEFAULT_BASE)}, edition: airac(Date.now())};
  window.__svGet = function(){ return cfg; };
  window.__svSync = function(layers){
    var ok = 0, bad = 0, stepped = false;
    function redraw(){ ok = 0; bad = 0; layers.forEach(function(l){ try { l.redraw(); } catch(e){} }); }
    layers.forEach(function(l){
      l.on("tileload", function(){ ok++; });
      l.on("tileerror", function(){
        bad++;
        if (!stepped && ok === 0 && bad >= 6) { stepped = true; cfg = {base: cfg.base, edition: prev(cfg.edition, Date.now())}; redraw(); }
      });
    });
    fetch("/api/map/skyvector").then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
      if (!j || !j.edition || !j.base) return;
      if (j.edition !== cfg.edition || j.base !== cfg.base) { cfg = {base: j.base, edition: j.edition}; stepped = true; redraw(); }
    }).catch(function(){});
  };
})();`;

// Serves the original Dispatch Board screen (web.py PAGE) unchanged, plus a tiny
// shim that attaches the signed-in user's token to every /api/ call. The old
// local passcode popup was removed — the web app's own login is the only gate.
const SHIM = `<script>
(function(){
  window.__WEB_AUTH = true;
  // Desktop zoom is handled once by fit() below; a second fixed-width
  // html zoom compounded with it and left a grey band under 100vh layouts.
  document.documentElement.style.zoom = '';
  document.documentElement.style.setProperty('--taf-read-scale', '1');
  if (window.parent === window) { location.replace('/tool'); return; }
  function tok(){ try { return window.parent.__fbToken ? window.parent.__fbToken() : null; } catch(e){ return null; } }
  function isApi(u){ return typeof u === 'string' && (u.indexOf('/api/') === 0 || u.indexOf(location.origin + '/api/') === 0); }
  var of = window.fetch.bind(window);
  // Token hết hạn (tab để lâu, máy ngủ) -> xin parent làm mới phiên rồi gửi lại,
  // chỉ khi làm mới thất bại mới về trang đăng nhập (không reload cứng trang).
  var refreshing = null;
  function refreshTok(){
    if (!refreshing) {
      refreshing = Promise.resolve().then(function(){
        try { return window.parent.__fbRefresh ? window.parent.__fbRefresh() : null; } catch(e){ return null; }
      }).catch(function(){ return null; }).finally(function(){ setTimeout(function(){ refreshing = null; }, 3000); });
    }
    return refreshing;
  }
  function withTok(input, init, t){
    init = Object.assign({}, init || {});
    var h = new Headers(init.headers || (typeof input !== 'string' && input.headers) || {});
    if (t) h.set('Authorization', 'Bearer ' + t);
    init.headers = h;
    return init;
  }
  window.fetch = function(input, init){
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var api = isApi(url);
    var canRetry = api && (!init || !init.body || typeof init.body === 'string' || init.body instanceof FormData || init.body instanceof Blob || init.body instanceof URLSearchParams);
    var first = api ? withTok(input, init, tok()) : init;
    return of(input, first).then(async function(r){
      if (r.status === 401 && api) {
        var nt = await refreshTok();
        if (nt) {
          setCookie();
          if (canRetry) {
            var r2 = await of(input, withTok(input, init, nt));
            if (r2.status !== 401) { r = r2; }
            else { try { window.parent.__fbExpired && window.parent.__fbExpired(); } catch(e){} return r2; }
          }
        } else {
          try { window.parent.__fbExpired && window.parent.__fbExpired(); } catch(e){}
        }
      }
      if(r.ok && (url.endsWith('/api/excel/upload') || url.endsWith('/api/excel/select')) && String((init && init.method) || '').toUpperCase() === 'POST'){
        try {
          var changed = await r.clone().json();
          if(!changed.error && typeof ftCrewChanged === 'function') ftCrewChanged();
        } catch(e){}
      }
      return r;
    });
  };
  function setCookie(){ var t = tok(); if (t) document.cookie = 'fbt=' + t + '; path=/api; SameSite=Strict; Secure'; }
  setCookie(); setInterval(setCookie, 20000);
  if (navigator.sendBeacon) { navigator.sendBeacon = function(){ return true; }; }
  // Fit-to-screen: the original layout is designed for ~1440px desktops.
  // On smaller screens, scale the whole page down proportionally so nothing
  // overflows or breaks apart; on larger screens keep 100%. The needed width
  // is measured from the real content (not assumed), so late-loading fonts
  // or images cannot push buttons off-screen.
  var BASE_W = 1440;
  // Content inside a scrolling/clipping box (wide tables, panels) scrolls
  // there and never widens the page, so it must not trigger page zoom.
  function clipped(el){
    for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      var ox = getComputedStyle(p).overflowX;
      if (ox && ox !== 'visible') return true;
    }
    return false;
  }
  function fit(){
    var de = document.documentElement, b = document.body;
    if (!b) return;
    b.style.zoom = ''; b.style.transform = ''; b.style.width = '';
    var need = Math.max(de.scrollWidth, b.scrollWidth, BASE_W);
    // Fixed/absolute rows (header buttons, switches) may not expand
    // scrollWidth — measure the real right edge of every element instead.
    var els = b.querySelectorAll('*');
    for (var i = 0; i < els.length; i++) {
      // Leaflet pre-loads tiles far outside the map box; the map clips them
      // (overflow:hidden), so they never widen the page — skip them.
      if (els[i].closest && els[i].closest('.leaflet-container')) continue;
      var r = els[i].getBoundingClientRect();
      if (r.width > 0 && r.width < 4000 && r.right > need && !clipped(els[i])) need = r.right;
    }
    var z = Math.min(1, window.innerWidth / need);
    // Điện thoại: không thu nhỏ quá mức đọc được — giữ sàn zoom và cho
    // vuốt ngang phần còn lại. Máy tính/bảng lớn giữ nguyên hành vi cũ.
    var isPhone = window.innerWidth < 820;
    if (isPhone) z = Math.max(z, 0.5);
    de.style.setProperty('--account-body-scale', String(z < 0.999 ? 1 / z : 1));
    // Narrow-screen CSS keys off viewport width; while zoom-fit is active the
    // real layout width is innerWidth/z, so mark <html> and disable those rules.
    de.classList.toggle('fit-scaled', z < 0.999);
    if (z >= 0.999) { de.style.overflowX = ''; return; }
    if ('zoom' in b.style) {
      // zoom already reflows the layout viewport; do NOT also set width.
      b.style.zoom = z;
    } else {
      b.style.transformOrigin = '0 0';
      b.style.transform = 'scale(' + z + ')';
      b.style.width = (100 / z) + '%';
    }
    de.style.overflowX = isPhone ? 'auto' : 'hidden';
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  window.addEventListener('load', function(){
    // Keep the review above hover panels, including on zoom-fitted desktops.
    // Observe only its open state; never replace existing Send/Copy handlers.
    var atcReview=document.getElementById('ftAtcModal');
    if(atcReview){
      var syncAtcReview=function(){
        document.documentElement.classList.toggle('atc-review-open',atcReview.classList.contains('open'));
      };
      syncAtcReview();
      new MutationObserver(syncAtcReview).observe(atcReview,{attributes:true,attributeFilter:['class']});
    }
    var room=document.getElementById('mdRoom'), actions=document.querySelector('.filt-actions');
    if(room && actions && actions.parentElement!==room) room.appendChild(actions);
    // EFB field lives in the Tạo KHB tab, right next to the Dispatcher box.
    if(!document.getElementById('fEfb')){
      var ftDsp=document.getElementById('ftDspBox');
      if(ftDsp){
        var efbField=document.createElement('label');
        efbField.className='ftdsp ftefb';
        efbField.innerHTML='EFB : <input type="text" id="fEfb" placeholder="EFB-01" autocomplete="off" spellcheck="false">';
        ftDsp.closest('label').insertAdjacentElement('afterend', efbField);
        var efbInput=efbField.querySelector('#fEfb');
        try{ efbInput.value=localStorage.getItem('fb_efb')||''; }catch(e){}
        efbInput.addEventListener('input', function(){ try{ localStorage.setItem('fb_efb', this.value); }catch(e){} });
        // Nút ↻: lấy mã EFB qua trợ lý PC (mở Outlook trên máy công ty) —
        // chỉ chạy khi người dùng bấm, không tự chạy khi mở trang.
        var efbBtn=document.createElement('button');
        efbBtn.type='button';
        efbBtn.className='efb-refresh';
        efbBtn.title='Lấy mã EFB mới nhất từ mail hộp thư chung (qua trợ lý PC)';
        efbBtn.textContent='↻';
        efbBtn.addEventListener('click', function(){
          efbBtn.disabled=true;
          fetch('/api/efb/latest?pc=1').then(function(r){return r.json();}).then(function(d){
            efbBtn.disabled=false;
            if(d && d.value){
              efbInput.value=d.value;
              try{ localStorage.setItem('fb_efb', d.value); }catch(e){}
            }else{
              alert((d && d.error) || 'Không đọc được mail EFB từ hộp thư chung.');
            }
          }).catch(function(){ efbBtn.disabled=false; });
        });
        efbField.appendChild(efbBtn);
        // Hook cho page.html gọi sau khi đăng nhập OWA thành công:
        // tự lấy mã EFB qua trợ lý PC nếu ô còn trống.
        // Luôn lấy mã EFB mới nhất (qua phiên Outlook Web của trợ lý) và điền đè khi khác mã đang có.
        var efbApply=function(d){
          if(d && d.value && d.value!==efbInput.value){
            efbInput.value=d.value;
            try{ localStorage.setItem('fb_efb', d.value); }catch(e){}
          }
        };
        window.__efbAutoFill=function(){
          fetch('/api/efb/latest?pc=1').then(function(r){return r.json();}).then(efbApply).catch(function(){});
        };
        window.__efbAutoFill();
        setInterval(window.__efbAutoFill, 30*60*1000);
      }
    }
    // Cảnh báo thiếu mã EFB giống cảnh báo thiếu tên DSP khi Tạo KHB.
    if(typeof window.ftBuild==='function' && !window.ftBuild.__efbWrapped){
      var origFtBuild=window.ftBuild;
      var wrappedFtBuild=function(write){
        var eb=document.getElementById('fEfb');
        if(eb && !(eb.value||'').trim()){
          alert('Chưa có mã EFB — không đọc được từ mail EFB hộp thư chung, hãy điền tay vào ô EFB.');
          var st=document.getElementById('ftStat');
          if(st) st.textContent='Chưa có mã EFB.';
          eb.focus();
          return;
        }
        return origFtBuild(write);
      };
      wrappedFtBuild.__efbWrapped=true;
      window.ftBuild=wrappedFtBuild;
    }
    if(room && !room.querySelector('.ops-field-icon')){
      var iconSvg=function(paths){return '<span class="ops-field-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">'+paths+'</svg></span>';};
      var fieldIcons={
        fDispatcher:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
        fCallsign:'<path d="M4 14.5v-3a8 8 0 0 1 16 0v3"/><path d="M18 19h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3v3a4 4 0 0 1-4 4h-1"/><path d="M6 19H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h2v5a2 2 0 0 1-2 2"/>',
        fDep:'<path d="M10.5 21 14 11l7-7-10 3.5L4 4l2.5 7L3 14l7.5-3Z"/>',
        fDest:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
        fReg:'<path d="M2 16h20L13 9V4l-2-1-1 6-4-2-2 1 3 4-5 2Z"/>',
        fWindow:'<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
        fEfb:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>'
      };
      Object.keys(fieldIcons).forEach(function(id){var el=document.getElementById(id),lab=el&&document.querySelector('label[for="'+id+'"]');if(lab)lab.insertAdjacentHTML('afterbegin',iconSvg(fieldIcons[id]));});
      var buttonIcons={
        btnReload:'<path d="M20 6v6h-6M4 18v-6h6"/><path d="M18.5 9A7 7 0 0 0 6 6.5L4 9M5.5 15A7 7 0 0 0 18 17.5l2-2.5"/>',
        btnTaf:'<path d="M17.5 19H9a7 7 0 1 1 6.7-9H17a4.5 4.5 0 1 1 .5 9Z"/><path d="M12 12v4M10 14h4"/>',
        btnPickXls:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M16 11h6"/>',
        btnAims:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
        btnAcc:'<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M18 5l2 2M15 8l2 2"/>',
        btnOfpCheck:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M9 15l2 2 4-4"/>',
        aiFab:'<path d="M12 3 9.5 8.5 4 11l5.5 2.5L12 19l2.5-5.5L20 11l-5.5-2.5Z"/>'
      };
      Object.keys(buttonIcons).forEach(function(id){var el=document.getElementById(id);if(el)el.insertAdjacentHTML('afterbegin',iconSvg(buttonIcons[id]));});
      var board=room.querySelector('.hdr-switch'),theme=room.querySelector('.theme-switch');
      if(board){
        board.insertAdjacentHTML('afterbegin',iconSvg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>'));
        var blab=board.querySelector('.hdr-switch-lab.r'); if(blab)blab.textContent='AGENT';
        var llab=board.querySelector('.hdr-switch-lab.l'); if(llab)llab.style.display='none';
        var sui=board.querySelector('.hdr-switch-ui'); if(sui)sui.style.display='none';
        var hsw=document.getElementById('hdrSwitch'); if(hsw)hsw.style.display='none';
        board.title='Trợ lý PC: chưa kết nối';
        board.style.position='relative';
        var dot=document.createElement('span'); dot.className='agent-dot';
        dot.style.cssText='position:absolute;top:4px;right:5px;width:10px;height:10px;border-radius:50%;background:#9ca3af;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.15);pointer-events:none';
        board.appendChild(dot);
        ${AGENT_UPDATE_JS}
        /* V 7.19: nhãn cam cạnh AGENT khi trợ lý chạy bản cũ / cập nhật đầu ca lỗi — bấm để cập nhật ngay. */
        var agentTag=document.createElement('span'); agentTag.className='agent-upd';
        agentTag.style.cssText='display:none;position:absolute;top:-9px;right:-6px;padding:1px 6px;border-radius:9px;background:#f97316;color:#fff;font:800 10.5px/1.5 system-ui,sans-serif;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.25);pointer-events:none;z-index:2';
        board.appendChild(agentTag);
        var agentOn=false,agentBadgeState='off',agentUpdMsg='',agentUpdUntil=0,pairTok='',pairAt=0,LOCAL='http://127.0.0.1:47321';
        var agentPair=function(){
          var send=function(){ if(pairTok) fetch(LOCAL+'/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:pairTok})}).then(function(r){return r.json();}).then(function(d){ /* Máy nào bấm thì lệnh về đúng máy đó (không sang máy khác cùng mạng/cùng tài khoản). */ if(d&&typeof d.aid==='string'&&/^[0-9a-f]{12,64}$/.test(d.aid)) document.cookie='pc_aid='+d.aid+'; path=/; max-age=2592000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':''); }).catch(function(){}); };
          if(pairTok && Date.now()-pairAt<3600000){ send(); return; }
          fetch('/api/pc/pair-token',{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){ if(d&&d.token){pairTok=d.token;pairAt=Date.now();send();} }).catch(function(){});
        };
        var agentPoll=function(){
          agentPair();
          fetch('/api/pc/status',{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){
            var on=!!(d&&d.online); agentOn=on;
            var bd=agentBadge({online:on,version:d&&d.version,latest:window.__agentZipVer||'',updateError:d&&d.update_error,updateWant:d&&d.update_want});
            agentBadgeState=bd.state;
            var warn=bd.state==='old'||bd.state==='fail', col=warn?'#f97316':(on?'#16a34a':'#9ca3af');
            dot.style.background=col;
            dot.style.boxShadow=on?'0 0 0 1px rgba(0,0,0,.15),0 0 6px '+col:'0 0 0 1px rgba(0,0,0,.15)';
            agentTag.style.display=warn?'':'none'; agentTag.textContent=(warn&&agentUpdMsg&&Date.now()<agentUpdUntil)?agentUpdMsg:bd.label; if(!warn){agentUpdMsg='';}
            board.title=warn?bd.title:on?('Trợ lý PC: đã kết nối'+(d.version?' · bản '+d.version:'')):'Trợ lý PC: chưa kết nối';
          }).catch(function(){});
        };
        /* Chưa kết nối thì hỏi nhanh (4s) để vừa bật Bat-Tro-Ly là chấm xanh ngay; đã xanh thì 20s. */
        var agentTick=function(){ agentPoll(); setTimeout(agentTick, agentOn?20000:4000); }; agentTick();
        /* Bộ cài luôn ghi đúng bản mới nhất theo manifest, không ghi cứng số bản. */
        var agentZipVer=function(){ fetch('/agent/manifest.json',{cache:'no-store'}).then(function(r){ return r.json(); }).then(function(m){ if(m && m.version){ var was=window.__agentZipVer; window.__agentZipVer=m.version; if(was!==m.version) agentPoll(); } }).catch(function(){}); };
        agentZipVer(); setInterval(agentZipVer,600000);
        board.addEventListener('click',function(e){
          e.preventDefault(); e.stopPropagation();
          if(agentOn && (agentBadgeState==='old'||agentBadgeState==='fail')){
            if(agentUpdMsg && Date.now()<agentUpdUntil) return;
            if(confirm('Cập nhật Trợ lý PC lên bản '+(window.__agentZipVer||'mới')+' ngay?\\n(Trợ lý tự khởi động lại trong vài giây; đang chạy lệnh thì cập nhật ngay khi lệnh đó xong)')){
              /* Không báo bận: trợ lý cũ đang quét nền thì tự hỏi lại mỗi 3 giây. */
              var setUpd=function(m,ms){ agentUpdMsg=m; agentUpdUntil=Date.now()+ms; agentTag.textContent=m; };
              var after=function(){ [6000,12000,20000,30000,45000,70000,100000].forEach(function(t){ setTimeout(agentPoll,t); }); };
              var ask=function(tries){
                fetch(LOCAL+'/update',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(function(r){return r.json();}).catch(function(){return null;}).then(function(d){
                  var st=agentUpdateStep(d,tries);
                  if(st.action==='retry'){ setUpd(st.label,15000); setTimeout(function(){ ask(tries+1); },3000); return; }
                  if(st.action==='wait'){ setUpd(st.label,600000); var n=0,iv=setInterval(function(){ agentPoll(); if(++n>60||!agentUpdMsg) clearInterval(iv); },10000); return; }
                  if(st.action==='done'){ setUpd(st.label,120000); after(); return; }
                  agentUpdMsg=''; agentPoll(); alert(st.msg);
                });
              };
              ask(0);
              return;
            }
          }
          if(agentOn){
            if(confirm('Tắt trợ lý PC trên máy này?\\n(Bấm Cancel để tải lại file Bat-Tro-Ly)')){
              fetch(LOCAL+'/stop',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).catch(function(){}).then(function(){ setTimeout(agentPoll,2500); });
              return;
            }
          }
          /* Chỉ 1 file: Bat-Tro-Ly tự tải mã nguồn về thư mục ẩn, tự chạy ngầm, tự cập nhật. */
          var a=document.createElement('a'); a.href='/agent/Bat-Tro-Ly.vbs?t='+Date.now(); a.download='Bat-Tro-Ly.vbs';
          document.body.appendChild(a); a.click(); a.remove();
        },true);
      }
      // Giao ca: chỉ cho tick xanh các dòng có dữ liệu chuyến bay —
      // dòng trống bị khoá tick (kể cả tick cả cột hay shift-click).
      if(!window.__hoBlankGuard){
        window.__hoBlankGuard=true;
        var hoGuardBlanks=function(){
          var tb=document.getElementById('hoBody'); if(!tb)return;
          tb.querySelectorAll('tr').forEach(function(tr){
            var cs=tr.querySelector('input[data-ho="callsign"]');
            var empty=!cs||!String(cs.value||'').trim();
            tr.querySelectorAll('input[type="checkbox"][data-ho]').forEach(function(inp){
              if(empty){ if(inp.checked)inp.checked=false; inp.disabled=true; }
              else if(inp.disabled) inp.disabled=false;
            });
          });
        };
        document.addEventListener('click',function(e){
          var t=e.target;
          if(t&&t.matches&&t.matches('#hoBody input[type="checkbox"][data-ho]')){
            var tr=t.closest('tr'); var cs=tr&&tr.querySelector('input[data-ho="callsign"]');
            if(!cs||!String(cs.value||'').trim()){ e.preventDefault(); e.stopPropagation(); t.checked=false; }
          }
        },true);
        ['hoAllAtc','hoAllEzfw','hoAllAtfm','hoAllEdto','hoAllPib','hoAllWx'].forEach(function(id){
          var el=document.getElementById(id);
          if(el)el.addEventListener('click',function(){ setTimeout(hoGuardBlanks,0); });
        });
        var hoTb=document.getElementById('hoBody');
        if(hoTb)new MutationObserver(function(){ hoGuardBlanks(); }).observe(hoTb,{childList:true});
        setInterval(hoGuardBlanks,5000);
      }
      if(theme)theme.insertAdjacentHTML('afterbegin',iconSvg('<path d="M12 3a9 9 0 1 0 9 9c0-1.1-.2-2.1-.5-3A7 7 0 0 1 12 3Z"/>'));
    }
    // Share semantic global tokens with the embedded document, without touching
    // operational values. Empty-state marks are CSS-only, never saved as data.
    try {
      var parentTheme=window.parent.getComputedStyle(window.parent.document.documentElement);
      var acTokens=document.createElement('style');
      var acDeclarations=[];
      ['paper','stripe','hover','ink','line','header','on-color','success','danger','warning','warning-ink','neutral','missing','night-paper','night-stripe','night-hover','night-ink','night-line','night-missing'].forEach(function(key){
        var name='--atc-'+key;
        acDeclarations.push(name+':'+parentTheme.getPropertyValue(name));
      });
      ['panel','panel-ink','panel-muted','panel-line','panel-accent','panel-on-accent','panel-shadow'].forEach(function(key){
        var name='--ops-'+key;
        acDeclarations.push(name+':'+parentTheme.getPropertyValue(name));
      });
      acTokens.textContent=':root{'+acDeclarations.join(';')+'}';
      var validationDeclarations=[];
      ['paper','ink','line','shadow','fuel','tow','lwt','zfw','era','etp','good','on-good','warn','warn-ink','bad'].forEach(function(key){
        var name='--validation-'+key;
        validationDeclarations.push(name+':'+parentTheme.getPropertyValue(name));
      });
      acTokens.textContent+=':root{'+validationDeclarations.join(';')+'}';
      var handoverDeclarations=[];
      ['pink','on-pink','flower','halo'].forEach(function(key){
        var name='--handover-'+key;
        handoverDeclarations.push(name+':'+parentTheme.getPropertyValue(name));
      });
      acTokens.textContent+=':root{'+handoverDeclarations.join(';')+'}';
      document.head.prepend(acTokens);
    } catch(e){}
    var acBody=document.getElementById('acBody');
    if(acBody){
      var acMarkRows=function(){
        acBody.querySelectorAll('tr').forEach(function(tr){
          var inp=tr.querySelector('input[data-col="0"]');
          var filled=!!(inp&&String(inp.value||'').trim());
          if(tr.classList.contains('ac-has-flight')!==filled)tr.classList.toggle('ac-has-flight',filled);
        });
      };
      acMarkRows();
      acBody.addEventListener('input',acMarkRows);
      new MutationObserver(acMarkRows).observe(acBody,{childList:true,subtree:true});
      setInterval(acMarkRows,4000);
    }
    if(room && !document.getElementById('opsHeaderBrand')){
      var brand=document.createElement('div');
      brand.id='opsHeaderBrand'; brand.className='ops-header-brand';
      var _v=(document.getElementById('appVersion')||{}).textContent||'';
      brand.innerHTML='<div class="ops-hud" aria-hidden="true"></div><div class="ops-brand-top"><div class="ops-vj-mark"><span class="ops-vj-logo" aria-label="Vietjet Air"></span></div><div class="ops-sohee"><div class="ops-brand-title"><strong>OMC</strong><span>Dispatcher Board</span>'+(_v?'<b class="ops-brand-ver" title="Phiên bản tool">'+_v+'</b>':'')+'</div><div class="ops-brand-sub">Operation Management Center</div></div></div><div class="ops-brand-meta"><span class="ops-brand-credit">Design by <em>Hy &amp; Huy</em></span><span class="ops-brand-contact" title="Liên hệ"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg><a href="mailto:hyphanthanh@vietjetair.com">hyphanthanh@vietjetair.com</a><i aria-hidden="true">·</i><a href="mailto:huydoan@vietjetair.com">huydoan@vietjetair.com</a></span></div>';
      var live=document.createElement('div');
      live.className='ops-header-live';
      live.innerHTML='<div class="ops-weather" title="Thời tiết hiện tại tại TP. Hồ Chí Minh"><span class="ops-weather-icon">☀</span><strong id="opsWeatherTemp">--°C</strong><span><b>HO CHI MINH</b><small id="opsWeatherText">Đang cập nhật…</small></span></div><div class="ops-clock-wrap"><span class="ops-clock-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span><div class="ops-clock" title="Giờ địa phương TP. Hồ Chí Minh"><strong id="opsClockTime">--:--</strong><span id="opsClockDate">-- --- ----</span></div></div><div class="ops-account"><button type="button" class="ops-account-btn" id="opsAccountBtn" aria-haspopup="true" aria-expanded="false" title="Tài khoản đang đăng nhập"><span class="ops-avatar" id="opsAvatar">••</span><span class="ops-account-chevron" aria-hidden="true"></span></button></div>';
      room.appendChild(brand); room.appendChild(live);
      var acctMenu=document.createElement('div');
      acctMenu.id='opsAcctMenu'; acctMenu.className='ops-acct-menu'; acctMenu.hidden=true;
      acctMenu.innerHTML='<div class="ops-acct-who"><small>Đang đăng nhập</small><strong id="opsAcctMail">…</strong></div><button type="button" class="btn ops-acct-action" id="opsAcctEdit"><span class="ops-acct-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg></span><span><b>Tài khoản</b><small>Mật khẩu &amp; ảnh đại diện</small></span><span class="ops-acct-arrow" aria-hidden="true">›</span></button><button type="button" class="btn ops-acct-action ops-acct-logout" id="opsSignOut"><span class="ops-acct-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 4H4v16h5M14 8l4 4-4 4M8 12h12"/></svg></span><span><b>Đăng xuất</b></span></button>';
      // Outside the clipped header: keep both account actions above all panels.
      document.body.appendChild(acctMenu);
      var acctBtn=document.getElementById('opsAccountBtn'),acctMail=document.getElementById('opsAcctMail'),acctAvatar=document.getElementById('opsAvatar'),acctOut=document.getElementById('opsSignOut');
      var setAcctMail=function(mail,avatarUrl,displayName){ if(!acctMail||!mail)return; acctMail.textContent=displayName?displayName+' · '+mail:mail; if(acctAvatar){var nm=String(displayName||mail).split('@')[0].replace(/[^a-z0-9]/gi,''); acctAvatar.textContent=nm.slice(0,2).toUpperCase()||'••'; if(avatarUrl){var img=document.createElement('img');img.src=avatarUrl;img.alt='Ảnh đại diện';img.style.cssText='width:100%;height:100%;object-fit:cover;border-radius:50%';img.onerror=function(){acctAvatar.textContent=nm.slice(0,2).toUpperCase()||'••';};acctAvatar.replaceChildren(img);} } };
      var placeAcctMenu=function(){
        if(acctMenu.hidden||!acctBtn)return;
        var anchor=acctBtn.getBoundingClientRect();
        var scale=acctMenu.getBoundingClientRect().width/acctMenu.offsetWidth||1;
        var viewport=window.innerWidth/scale;
        acctMenu.style.left=Math.max(8,Math.min((anchor.right+window.scrollX)/scale-acctMenu.offsetWidth,viewport-acctMenu.offsetWidth-8))+'px';
        acctMenu.style.top=((anchor.bottom+window.scrollY)/scale+10)+'px';
        acctMenu.style.maxHeight=Math.max(120,(window.innerHeight-anchor.bottom)/scale-18)+'px';
      };
      var setAcctOpen=function(on){ if(!acctMenu||!acctBtn)return; acctMenu.hidden=!on; acctBtn.setAttribute('aria-expanded',on?'true':'false'); if(on)placeAcctMenu(); };
      if(acctBtn)acctBtn.addEventListener('click',function(e){ e.stopPropagation(); setAcctOpen(acctMenu.hidden); });
      if(acctMenu)acctMenu.addEventListener('click',function(e){ e.stopPropagation(); });
      document.addEventListener('click',function(){ setAcctOpen(false); });
      window.addEventListener('keydown',function(e){if(e.key==='Escape'&&!acctMenu.hidden){setAcctOpen(false);acctBtn.focus();}});
      window.addEventListener('resize',placeAcctMenu);
      window.addEventListener('scroll',placeAcctMenu);
      var acctEd=document.getElementById('opsAcctEdit'); if(acctEd)acctEd.addEventListener('click',function(){ setAcctOpen(false); try{ window.parent.postMessage({type:'sohee-account-edit'},window.location.origin); }catch(e){} });
      var aftnTab=document.getElementById('mAftn');
      if(aftnTab&&!document.getElementById('opsAcctManage')){ var acctMg=document.createElement('button'); acctMg.type='button'; acctMg.className='mode'; acctMg.id='opsAcctManage'; acctMg.hidden=true; acctMg.title='Chỉ hyphan và huydoan được quản lý tài khoản'; acctMg.textContent='Account Management'; var dbTab=document.getElementById('mDatabase'); (dbTab||aftnTab).insertAdjacentElement('afterend',acctMg); acctMg.addEventListener('click',function(e){ e.preventDefault(); e.stopImmediatePropagation(); try{ window.parent.postMessage({type:'sohee-accounts-manage'},window.location.origin); }catch(err){} },true); }
      if(acctOut)acctOut.addEventListener('click',function(){ try{ window.parent.postMessage({type:'sohee-signout'},window.location.origin); }catch(e){} });
      window.addEventListener('message',function(ev){ if(ev.origin!==window.location.origin||ev.source!==window.parent)return; var d=ev.data||{}; if(d.type==='sohee-account'){setAcctMail(d.email,d.avatarUrl,d.displayName); var mg=document.getElementById('opsAcctManage'); if(mg)mg.hidden=!d.canManage;} if(d.type==='sohee-live-count'){ var mg2=document.getElementById('opsAcctManage'); if(!mg2)return; var lb=document.getElementById('opsLiveCount'); if(!lb){ lb=document.createElement('span'); lb.id='opsLiveCount'; lb.className='ops-live'; mg2.appendChild(lb);} var n=Number(d.count)||0; lb.title=n+' người đang online'; lb.classList.toggle('off',n<=0); lb.innerHTML='<i class="ops-live-d"></i><b class="ops-live-n">'+n+'</b><span class="ops-live-t">online</span>'; } });
      try{ window.parent.postMessage({type:'sohee-account-request'},window.location.origin); }catch(e){}
      var tick=function(){
        var now=new Date();
        var parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hour12:false}).format(now);
        var date=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'short',year:'numeric'}).format(now).toUpperCase();
        var t=document.getElementById('opsClockTime'),d=document.getElementById('opsClockDate'); if(t)t.textContent=parts;if(d)d.textContent=date;
      };
      tick(); setInterval(tick,1000);
      fetch('https://api.open-meteo.com/v1/forecast?latitude=10.8231&longitude=106.6297&current=temperature_2m,weather_code&timezone=Asia%2FBangkok').then(function(r){return r.json()}).then(function(w){
        var cur=w&&w.current;if(!cur)return;var code=Number(cur.weather_code),label=code===0?'Trời quang':code<4?'Có mây':code<50?'Sương mù':code<70?'Có mưa':code<80?'Mưa rào':code<90?'Mưa lớn':'Dông';
        var icon=code===0?'☀':code<4?'⛅':code<50?'☁':code<90?'🌧':'⛈';
        var temp=document.getElementById('opsWeatherTemp'),text=document.getElementById('opsWeatherText'),ico=room.querySelector('.ops-weather-icon');
        if(temp)temp.textContent=Math.round(Number(cur.temperature_2m))+'°C';if(text)text.textContent=label;if(ico)ico.textContent=icon;
      }).catch(function(){var text=document.getElementById('opsWeatherText');if(text)text.textContent='Chưa có dữ liệu';});
    }
    fit(); setTimeout(fit, 800); setTimeout(fit, 2500);
  });
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', fit); } else { fit(); }
})();
</script>`;


// Lớp "skin" hiện đại: CHỈ đánh bóng hình thức (màu sắc, bo góc, đổ bóng,
// khoảng thở, hiệu ứng hover/focus, thanh cuộn). Không đổi bố cục, icon,
// tên tab, thứ tự nút hay bất kỳ logic nào — mọi selector đều bám theo class
// sẵn có của giao diện gốc.
const SKIN = `<style id="modern-skin">
/* ===== VIETJET OPS IDENTITY — thiết kế lại toàn bộ theo nhận diện hãng =====
   Đỏ VietJet #E31937 + vàng #FFC900, nền sáng phẳng, bề mặt trắng,
   header đỏ đậm kiểu bảng điều hành sân bay. Chỉ CSS — dữ liệu/logic nguyên vẹn. */
:root{
  --vj-red:#E31937; --vj-red-dark:#B01028; --vj-red-deep:#8E0C1F;
  --vj-yellow:#FFC900; --vj-yellow-soft:rgba(255,201,0,.14);
  --vj-bg:#F2F3F6; --vj-surface:#FFFFFF;
  --vj-ink:#1A1D24; --vj-ink-soft:#5C6472;
  --vj-dark:#14161C; --vj-dark-2:#1E2129; --vj-dark-ink:#E9ECF2;
  --vj-line:rgba(26,29,36,.10);
  --vj-green:#0E9F4E; --vj-amber:#C77800;
  --klein:#E31937; --klein-soft:rgba(227,25,55,.08);
  --radius:10px;
}
/* Nền tổng thể: xám sáng phẳng, bỏ ảnh nền loang */
body{
  background:var(--vj-bg) !important;
  background-image:none !important;
  letter-spacing:0;
}
body::before{content:none !important}
/* Khung .app của giao diện gốc mang ảnh nền + màu tối -> phủ nền sáng phẳng */
.app{
  background:var(--vj-bg) !important;
  background-image:none !important;
  color:var(--vj-ink);
}
/* ===== HEADER: dải đỏ VietJet đậm, chữ trắng, gạch vàng ===== */
header{
  background:linear-gradient(180deg,var(--vj-red) 0%,var(--vj-red-dark) 100%) !important;
  border-bottom:3px solid var(--vj-yellow) !important;
  box-shadow:0 4px 18px rgba(142,12,31,.35);
  backdrop-filter:none !important;
  -webkit-backdrop-filter:none !important;
}
/* Tắt lớp phủ trắng mờ + lớp trang trí "bầu trời" hồng của giao diện gốc */
header::after{content:none !important;display:none !important}
.hdr-sky,.hdr-sky *,.hdr-sky::before,.hdr-sky::after{display:none !important}
/* ===== HEADER GỌN & SANG: bỏ mèo Hello Kitty, nén chiều cao, tinh giản ===== */
.brand-peek,.brand-peek *{display:none !important}
header{
  min-height:0 !important;
  padding:8px 18px !important;
  display:flex !important;
  align-items:center !important;
  gap:14px !important;
}
/* Dẹp các lớp bọc trang trí của giao diện gốc để bố cục thành 1 hàng: lọc | brand | nút */
header .md-fit,header .md-stage,header .head-right{display:contents !important}
header .md-denpyo{
  display:flex !important;align-items:center !important;gap:10px !important;
  order:1 !important;background:none !important;border:none !important;box-shadow:none !important;
  padding:0 !important;
}
header .md-denpyo .head,header .md-denpyo .stamp,header .md-denpyo .md-cmd{display:none !important}
header .md-denpyo .md-row{display:flex !important;align-items:flex-end !important;gap:8px !important;margin:0 !important}
header .filt-actions{display:flex !important;align-items:center !important;gap:6px !important;margin:0 !important}
/* Brand: gọn một cụm, chữ trắng, nhấn vàng — đứng giữa */
header .brand{position:static !important;transform:none !important;margin:0 auto !important;order:2 !important}
/* Cụm nút phải — giao diện gốc dàn phẳng mọi nút thành flex item của header,
   nên gán thứ tự trực tiếp cho từng nút */
header .hstat,header .head-ops,header .md-hang,header .crew-jobs,header .quit-sohee{
  display:contents !important;
}
header .hstat > button,header .md-chochin{order:3 !important}
header .xls-name{order:3 !important}
header .live-ops{order:3 !important}
header #btnOfpCheck#btnOfpCheck{order:4 !important}
header #ofpCheckStat{order:5 !important}
header #btnQuit{display:none !important}
header #aiFab#aiFab{order:6 !important}
header .hdr-switch{order:7 !important;margin:0 !important}
header .theme-switch{order:8 !important;margin:0 !important}
header .brand h1{
  font-size:21px !important;letter-spacing:.06em !important;
  line-height:1.05 !important;margin:0 !important;
}
header .brand .brand-board{color:var(--vj-yellow) !important;-webkit-text-fill-color:var(--vj-yellow) !important}
header .brand .sig{
  font-size:9px !important;letter-spacing:.18em !important;text-transform:uppercase;
  opacity:.6 !important;margin-top:1px !important;
}
header .brand .brand-vj{
  display:inline-flex;align-items:center;gap:5px;
  font-size:10px !important;font-weight:700;letter-spacing:.12em;text-transform:uppercase;
  color:var(--vj-yellow) !important;-webkit-text-fill-color:var(--vj-yellow) !important;
  border:1px solid rgba(255,201,0,.55);border-radius:999px;padding:2px 10px;margin-top:4px;
  background:rgba(0,0,0,.12);
}
/* Bộ lọc: nhãn nhỏ thanh mảnh, ô trắng gọn */
.filters{gap:8px !important}
.field label{font-size:8.5px !important;letter-spacing:.14em !important;opacity:.75}
header input,header select{
  height:30px !important;padding:3px 10px !important;font-size:12.5px !important;
  border:none !important;border-radius:8px !important;
  box-shadow:0 1px 3px rgba(0,0,0,.18) !important;
}
.filt-rail{
  background:rgba(255,255,255,.10) !important;
  border:1px solid rgba(255,255,255,.22) !important;
  box-shadow:none !important;border-radius:10px !important;padding:5px 6px !important;
}
.filt-rail:focus-within{border-color:rgba(255,201,0,.6) !important;box-shadow:0 0 0 3px rgba(255,201,0,.15) !important}
/* Cụm nút phải: đồng bộ kính trắng mờ, gọn hàng */
.head-ops{gap:6px !important}
.head-ops .btn,.head-ops .ai-fab,.head-ops label.hdr-switch,.head-ops label.theme-switch{
  height:34px !important;border-radius:9px !important;
  box-shadow:0 1px 3px rgba(0,0,0,.20) !important;
}
.hdr-switch,.theme-switch{transform:scale(.88);transform-origin:right center}
/* Nút Acc/TAF/Crew/Refresh/OFP: đồng bộ kính trắng mờ trên nền đỏ — gọn & sang */
.filt-actions .btn,.head-ops .btn.act,.head-ops .btn.acbtn,.head-ops .ai-fab,
header:not(.md) #btnAcc,header:not(.md) #btnTaf,header:not(.md) #btnPickXls,header:not(.md) #btnReload,header:not(.md) #btnOfpCheck{
  background:rgba(255,255,255,.12) !important;
  background-image:none !important;
  color:#fff !important;-webkit-text-fill-color:#fff !important;
  border:1px solid rgba(255,255,255,.30) !important;
  border-radius:9px !important;font-size:12px !important;font-weight:600;
  padding:0 13px !important;box-shadow:none !important;
  height:34px !important;min-height:0 !important;
  width:auto !important;flex:0 0 auto !important;
  overflow:visible !important;white-space:nowrap !important;
  order:0 !important;margin:0 !important;
  display:inline-flex !important;align-items:center !important;gap:7px !important;
  backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);
}
.filt-actions .btn *,.head-ops .ai-fab *,header:not(.md) #btnAcc *{color:#fff !important;-webkit-text-fill-color:#fff !important}
.filt-actions .btn:hover,.head-ops .btn.act:hover,.head-ops .ai-fab:hover,
header:not(.md) #btnAcc:hover,header:not(.md) #btnTaf:hover,header:not(.md) #btnPickXls:hover,header:not(.md) #btnReload:hover,header:not(.md) #btnOfpCheck:hover{
  background:rgba(255,255,255,.22) !important;
  border-color:rgba(255,201,0,.65) !important;
  transform:translateY(-1px);
}
.filt-actions .btn::before,header:not(.md) #btnAcc::before,header:not(.md) #btnTaf::before,
header:not(.md) #btnPickXls::before,header:not(.md) #btnReload::before,header:not(.md) #btnOfpCheck::before{
  width:15px !important;height:15px !important;border-radius:0 !important;
  background:currentColor !important;border:0 !important;box-shadow:none !important;
  font-size:0 !important;line-height:0 !important;
}
header .brand h1,header .brand .sub,header .brand *{color:#fff !important;text-shadow:0 1px 2px rgba(0,0,0,.25);-webkit-text-fill-color:#fff !important}
header .brand .sub{opacity:.85}
/* Ô lọc trên header: nền trắng trong dải đỏ */
header input,header select{
  background:#fff !important;
  border:1px solid rgba(0,0,0,.15) !important;
  color:var(--vj-ink) !important;
  border-radius:8px !important;
  box-shadow:inset 0 1px 2px rgba(0,0,0,.06);
}
header label,header .flt label,header .flt span{color:rgba(255,255,255,.85) !important}
/* Chip thống kê / tên file trên header: kính trắng mờ trên nền đỏ */
.hstat > span,.head-ops .xls-name{
  background:rgba(255,255,255,.14) !important;
  border:1px solid rgba(255,255,255,.28) !important;
  color:#fff !important;
  border-radius:999px;
  box-shadow:none;
}
/* Nút hành động header: tile trắng, chữ đỏ, nổi khối */
.btn.act{
  background:#fff !important;
  color:var(--vj-red-dark) !important;
  border:none !important;
  border-radius:10px;
  box-shadow:0 2px 6px rgba(0,0,0,.22);
  font-weight:700;
}
.btn.act:hover:not(:disabled){box-shadow:0 5px 14px rgba(0,0,0,.30);transform:translateY(-1px)}
.btn.act:disabled{opacity:.55}
/* ===== Ô NHẬP / NÚT BẤM chung ===== */
input,select,textarea{
  border-radius:8px !important;
  border:1px solid var(--vj-line) !important;
  background:#fff;
  transition:border-color .15s ease,box-shadow .15s ease;
}
input:focus,select:focus,textarea:focus{
  outline:none;
  border-color:var(--vj-red) !important;
  box-shadow:0 0 0 3px rgba(227,25,55,.14) !important;
}
button{
  transition:transform .12s ease,box-shadow .15s ease,background .15s ease,
             border-color .15s ease,color .15s ease,filter .15s ease;
}
button:hover{filter:brightness(1.03)}
button:active{transform:translateY(1px) scale(.99)}
/* Nút chính: đỏ VietJet phẳng, gạch vàng dưới khi hover */
.btn.primary,.toolbars .btn.t-go{
  background:var(--vj-red) !important;
  color:#fff !important;
  box-shadow:0 2px 8px rgba(227,25,55,.30);
  border-radius:8px !important;
}
.btn.primary:hover,.toolbars .btn.t-go:hover{
  background:var(--vj-red-dark) !important;
  box-shadow:0 4px 14px rgba(227,25,55,.38);
}
/* ===== THANH TAB CHẾ ĐỘ: thanh trắng, tab chọn = đỏ đặc ===== */
.modes{
  background:var(--vj-surface) !important;
  border:1px solid var(--vj-line) !important;
  border-radius:12px !important;
  box-shadow:0 1px 3px rgba(26,29,36,.08);
  backdrop-filter:none !important;
  -webkit-backdrop-filter:none !important;
  padding:4px !important;
}
.mode{
  color:var(--vj-ink-soft) !important;
  background:transparent !important;
  border:none !important;
  border-radius:8px !important;
  font-weight:600;
}
.mode:hover{background:rgba(26,29,36,.05) !important;color:var(--vj-ink) !important}
.mode.on{
  color:#fff !important;
  background:var(--vj-red) !important;
  box-shadow:0 2px 8px rgba(227,25,55,.32);
}
/* Thanh tab phụ / toolbar: bề mặt trắng sạch */
.toolbars,nav.tabs,.subtabs{
  background:var(--vj-surface);
  border:1px solid var(--vj-line);
  border-radius:12px;
  backdrop-filter:none !important;
  -webkit-backdrop-filter:none !important;
  box-shadow:0 1px 3px rgba(26,29,36,.06);
}
.tabs button,.tab,[class*="tab"] button{border-radius:8px}
/* ===== BẢNG DỮ LIỆU: đầu bảng đỏ đậm VietJet, dòng hover vàng nhạt ===== */
table{border-collapse:separate;border-spacing:0}
thead th{
  position:sticky;top:0;z-index:3;
  background:var(--vj-red-deep) !important;
  color:#fff !important;
  font-size:10px;letter-spacing:.09em;text-transform:uppercase;
  border-bottom:2px solid var(--vj-yellow) !important;
  text-shadow:0 1px 1px rgba(0,0,0,.2);
}
#wrapGeneral .gtable thead th,
.xlstbl thead th,
#wrapCompare .cmptbl thead th,
#wrapVer .tooltbl thead th,
#wrapAtcCheck #acTbl thead th,
#wrapTool .tooltbl thead th,
#wrapLimits .limtbl thead th{
  background:var(--vj-red-deep) !important;
  color:#fff !important;
  border-color:var(--vj-red-deep) !important;
  border-bottom:2px solid var(--vj-yellow) !important;
}
#wrapGeneral .gtable thead th:first-child::before{
  background:rgba(255,255,255,.14);
  border-color:rgba(255,255,255,.25);
}
/* Giữ tiêu đề cột Callsign dính khi cuộn (CSS gốc ép position:relative) */
#wrapGeneral .gtable thead th:first-child{
  position:sticky !important;top:0;z-index:4;
}
tbody tr{transition:background .12s ease}
tbody tr:hover{background:var(--vj-yellow-soft)}
tbody tr:nth-child(even){background:rgba(26,29,36,.02)}
tbody tr:hover:nth-child(even){background:var(--vj-yellow-soft)}
td{border-bottom:1px solid rgba(26,29,36,.05)}
#wrapGeneral .gtable td{font-variant-numeric:tabular-nums}
/* Hàng được chọn: nền đỏ nhạt + gạch trái vàng */
#wrapGeneral .gtable tbody tr.sel td,
#wrapGeneral .gtable tbody tr.on td{
  background:rgba(227,25,55,.07) !important;
  box-shadow:inset 3px 0 0 var(--vj-yellow);
}
/* ===== THẺ / PANEL ===== */
.card,.panel,.box,[class*="card"],[class*="panel"]{border-radius:12px}
/* Khung chi tiết chuyến bên phải */
#detailWrap{
  border-radius:14px;
  overflow:hidden;
  box-shadow:0 8px 28px rgba(26,29,36,.16);
  border:1px solid var(--vj-line);
}
.detail-tabs{
  background:var(--vj-surface);
  border-bottom:1px solid var(--vj-line);
  backdrop-filter:none !important;
}
.dtab.on{color:var(--vj-red);box-shadow:inset 0 -2px 0 var(--vj-red);font-weight:700}
/* ===== ĐIỂM NHẤN PHỤ: đồng bộ về đỏ VietJet ===== */
.cmp-pick .hd,.nm-place .uses,.nm-tune-pop h5,.nm-place-head,#ftAtcMiss{color:var(--vj-red) !important}
.nm-find > button{background:var(--vj-red) !important}
.ftci input:focus,.fttx input:focus{border-color:var(--vj-red) !important}
.ftcrew-menu button.on{background:rgba(227,25,55,.12) !important}
/* ===== POPUP / HỘP THOẠI ===== */
.modal,.popup,.dialog,[class*="modal"],[class*="popup"]{
  border-radius:14px !important;
  box-shadow:0 16px 52px rgba(26,29,36,.28),0 2px 8px rgba(26,29,36,.12) !important;
}
/* ===== THANH CUỘN ===== */
::-webkit-scrollbar{width:9px;height:9px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{
  background:rgba(26,29,36,.20);border-radius:99px;
  border:2px solid transparent;background-clip:padding-box;
}
::-webkit-scrollbar-thumb:hover{background:rgba(227,25,55,.45);background-clip:padding-box}
::selection{background:rgba(255,201,0,.45)}
</style>`;

// Font pop-art (Archivo Black + Inter) — nạp qua <link> trong head của trang tool.
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Inter:wght@400;600;800&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600;700&display=swap" rel="stylesheet">`;

// Lớp POP-ART: áp dụng phong cách comic-print của mẫu BLARE người dùng cung cấp
// (vàng #FFC900 làm nền, viền mực, bóng đổ cứng 0-blur, đỏ #E31937 làm nhấn,
// halftone dot, font display Archivo Black). Nạp SAU SKIN để đè màu sắc;
// bố cục, thứ tự nút và mọi logic giữ nguyên theo SKIN phía trên.
const POPART = `<style id="popart-skin">
:root{
  --pp-red:#E31937; --pp-red-deep:#B01026; --pp-yellow:#FFC900;
  --pp-ink:#141210; --pp-paper:#F7F6F2; --pp-line:rgba(20,18,16,.14);
}
/* Nền sáng sạch — tuyệt đối không nền tối */
body,.app{
  background:var(--pp-paper) !important;
  background-image:none !important;
  font-family:'Inter',system-ui,sans-serif !important;
}
/* ===== HEADER: dải đỏ poster kiểu properprompts ===== */
header{
  background:#fff !important;
  background-image:none !important;
  border-bottom:3px solid var(--pp-red) !important;
  box-shadow:0 2px 0 rgba(20,18,16,.06) !important;
}
/* Brand: display khổng lồ chữ đỏ — điểm nhấn poster */
header .brand h1{
  font-family:'Archivo Black',sans-serif !important;
  color:var(--pp-red) !important;-webkit-text-fill-color:var(--pp-red) !important;
  letter-spacing:-.01em !important;
  font-size:24px !important;
  line-height:1.05 !important;
  text-transform:uppercase !important;
  text-shadow:none !important;
}
header .brand .sub,header .brand .sig,header .brand *{
  color:var(--pp-ink) !important;-webkit-text-fill-color:var(--pp-ink) !important;text-shadow:none !important;
}
header .brand .brand-board{color:var(--pp-ink) !important;-webkit-text-fill-color:var(--pp-ink) !important}
/* Dòng chữ ký: tắt animation gốc (gây đè chữ khi đứng ở keyframe đầu) */
header .brand .sig{
  animation:none !important;transform:none !important;
  opacity:.65 !important;margin-top:3px !important;
}
header .brand .brand-vj{
  margin-top:4px !important;
  background:var(--pp-red) !important;
  color:#fff !important;-webkit-text-fill-color:#fff !important;
  border:none !important;border-radius:6px !important;
  box-shadow:none !important;font-weight:800 !important;letter-spacing:.06em !important;
}
header label,header .flt label,header .flt span{
  color:var(--pp-ink) !important;opacity:.85 !important;font-weight:800 !important;
}
/* Ô lọc: khối trắng gọn, viền mảnh */
.filt-rail{
  background:#fff !important;border:1px solid var(--pp-line) !important;
  border-radius:10px !important;box-shadow:0 1px 0 rgba(20,18,16,.05) !important;
}
.filt-rail:focus-within{border-color:var(--pp-red) !important}
header input,header select{
  background:#fff !important;
  border:1px solid var(--pp-line) !important;
  color:var(--pp-ink) !important;
  border-radius:8px !important;
  box-shadow:none !important;
  font-weight:700 !important;
}
header input:focus,header select:focus{border-color:var(--pp-red) !important;box-shadow:0 0 0 2px rgba(227,25,55,.15) !important}
/* Nút header: nền đỏ đặc, chữ trắng — theo yêu cầu của người dùng */
.filt-actions .btn,.head-ops .btn.act,.head-ops .btn.acbtn,.head-ops .ai-fab,
header:not(.md) #btnAcc,header:not(.md) #btnTaf,header:not(.md) #btnPickXls,header:not(.md) #btnReload,header:not(.md) #btnOfpCheck{
  background:var(--pp-red) !important;background-image:none !important;
  color:#fff !important;-webkit-text-fill-color:#fff !important;
  border:1.5px solid var(--pp-red) !important;border-radius:8px !important;
  box-shadow:0 2px 6px rgba(227,25,55,.28) !important;
  font-weight:800 !important;
}
.filt-actions .btn *,.head-ops .btn.act *,.head-ops .btn.acbtn *,.head-ops .ai-fab *,
header:not(.md) #btnAcc *,header:not(.md) #btnTaf *,header:not(.md) #btnPickXls *,
header:not(.md) #btnReload *,header:not(.md) #btnOfpCheck *{
  color:#fff !important;-webkit-text-fill-color:#fff !important;
}
.filt-actions .btn:hover,.head-ops .btn.act:hover,.head-ops .btn.acbtn:hover,.head-ops .ai-fab:hover,
header:not(.md) #btnAcc:hover,header:not(.md) #btnTaf:hover,header:not(.md) #btnPickXls:hover,header:not(.md) #btnReload:hover,header:not(.md) #btnOfpCheck:hover{
  background:var(--pp-red-deep) !important;border-color:var(--pp-red-deep) !important;
  box-shadow:0 4px 12px rgba(227,25,55,.36) !important;
}
.filt-actions .btn:hover *,.head-ops .btn.act:hover *,.head-ops .btn.acbtn:hover *,
header:not(.md) #btnAcc:hover *,header:not(.md) #btnTaf:hover *,
header:not(.md) #btnPickXls:hover *,header:not(.md) #btnReload:hover *,header:not(.md) #btnOfpCheck:hover *{
  color:#fff !important;-webkit-text-fill-color:#fff !important;
}
/* Nút hành động chính & sohee AI: đỏ đặc chữ trắng */
.head-ops .btn.act,.head-ops .btn.acbtn,header #aiFab#aiFab{
  background:var(--pp-red) !important;color:#fff !important;-webkit-text-fill-color:#fff !important;
  border:1.5px solid var(--pp-red) !important;box-shadow:none !important;
}
.head-ops .btn.act *,.head-ops .btn.acbtn *,header #aiFab *{color:#fff !important;-webkit-text-fill-color:#fff !important}
/* Chip thống kê / tên file: pill trắng viền mảnh */
header .hstat > span,.head-ops .xls-name{
  background:#fff !important;border:1px solid var(--pp-line) !important;
  color:var(--pp-ink) !important;-webkit-text-fill-color:var(--pp-ink) !important;
  border-radius:999px !important;box-shadow:none !important;
}
header .hstat > span *,.head-ops .xls-name *{color:var(--pp-ink) !important;-webkit-text-fill-color:var(--pp-ink) !important}
/* ===== THANH TAB CHẾ ĐỘ: trắng sạch, tab chọn đỏ ===== */
/* Chừa 28px phía trên cho badge số (.mode-bang nằm top:-22px) — thiếu là mất số */
.modes{
  background:#fff !important;border:1px solid var(--pp-line) !important;
  border-radius:10px !important;box-shadow:0 1px 0 rgba(20,18,16,.05) !important;
  padding:28px 12px 4px !important;
}
.aside-head .modes{overflow-y:visible !important}
/* Tất cả tab: nền đỏ chữ trắng; tab đang chọn đỏ đậm + gạch vàng */
.mode,.aside-head .mode{
  background:var(--pp-red) !important;background-image:none !important;
  color:#fff !important;-webkit-text-fill-color:#fff !important;
  font-weight:700 !important;border-radius:7px !important;overflow:visible !important;
  border:none !important;box-shadow:none !important;margin:0 3px !important;
}
.mode *:not(.mode-bang):not(.mode-bang *){color:#fff !important;-webkit-text-fill-color:#fff !important}
.mode svg,.mode svg *{stroke:currentColor !important}
.mode:hover,.aside-head .mode:hover{background:var(--pp-red-deep) !important;color:#fff !important}
.mode.on,.aside-head .mode.on{
  background:var(--pp-red-deep) !important;color:#fff !important;
  box-shadow:inset 0 -3px 0 #FFC900 !important;
}
.mode.on::after{display:none !important}
/* Badge số: nổi hẳn phía trên góc phải tab, nền vàng chữ đen để không lẫn vào nút đỏ */
@keyframes pp-bang-blink{0%,100%{background:#FFC900;color:#1a1d24}50%{background:#fff;color:#c0362c}}
.mode-bang,.mode .mode-bang{
  top:-15px !important;left:auto !important;right:-8px !important;z-index:20 !important;
  min-width:22px !important;height:20px !important;padding:0 6px !important;
  background:#FFC900 !important;color:#1a1d24 !important;-webkit-text-fill-color:currentColor !important;
  border:2px solid #fff !important;border-radius:10px !important;
  font-size:11.5px !important;font-weight:800 !important;
  box-shadow:0 2px 6px rgba(20,18,16,.25) !important;
  animation:none !important;
}
#estBang.on,#genBang.att-wrong{animation:pp-bang-blink 1s ease-in-out infinite !important}
.aside-head,.modes,.aside-head .modes{overflow:visible !important}
/* Nút Board / Đêm cùng kiểu đỏ chữ trắng */
header .theme-toggle,header #btnBoard,header #btnNight,header .board-btn,header .night-btn{
  background:var(--pp-red) !important;color:#fff !important;-webkit-text-fill-color:#fff !important;
  border:none !important;
}
/* Thanh toolbar phụ */
.toolbars,nav.tabs,.subtabs{
  background:#fff !important;border:1px solid var(--pp-line) !important;
  border-radius:10px !important;box-shadow:0 1px 0 rgba(20,18,16,.05) !important;
}
/* Nút trong thanh công cụ: nền đỏ chữ trắng, đồng bộ nút header */
.toolbars .btn,nav.tabs .btn,.subtabs .btn{
  background:var(--pp-red) !important;background-image:none !important;
  color:#fff !important;-webkit-text-fill-color:#fff !important;
  border:1.5px solid var(--pp-red) !important;border-radius:8px !important;
  box-shadow:0 2px 6px rgba(227,25,55,.24) !important;font-weight:700 !important;
}
.toolbars .btn *,nav.tabs .btn *,.subtabs .btn *{color:#fff !important;-webkit-text-fill-color:#fff !important}
.toolbars .btn:hover,nav.tabs .btn:hover,.subtabs .btn:hover{
  background:var(--pp-red-deep) !important;border-color:var(--pp-red-deep) !important;
}
/* ===== BẢNG: đầu bảng đỏ poster, gạch đỏ đậm dưới ===== */
thead th{
  background:var(--pp-red) !important;
  border-bottom:3px solid var(--pp-red-deep) !important;
  color:#fff !important;text-shadow:none !important;
  letter-spacing:.04em !important;
}
#wrapGeneral .gtable thead th,
.xlstbl thead th,
#wrapCompare .cmptbl thead th,
#wrapVer .tooltbl thead th,
#wrapAtcCheck #acTbl thead th,
#wrapTool .tooltbl thead th,
#wrapLimits .limtbl thead th{
  background:var(--pp-red) !important;color:#fff !important;
  border-color:var(--pp-red-deep) !important;
  border-bottom:3px solid var(--pp-red-deep) !important;
}
tbody tr:hover{background:rgba(255,201,0,.22)}
tbody tr:hover:nth-child(even){background:rgba(255,201,0,.22)}
#wrapGeneral .gtable tbody tr.sel td,
#wrapGeneral .gtable tbody tr.on td{
  background:rgba(255,201,0,.30) !important;
  box-shadow:inset 3px 0 0 var(--pp-red);
}
/* ===== NÚT CHÍNH: đỏ đặc, gọn ===== */
.btn.primary,.toolbars .btn.t-go{
  background:var(--pp-red) !important;color:#fff !important;
  border:none !important;border-radius:8px !important;
  box-shadow:none !important;
}
.btn.primary:hover,.toolbars .btn.t-go:hover{
  background:var(--pp-red-deep) !important;
}
/* ===== PANEL CHI TIẾT & POPUP: thẻ trắng viền mảnh ===== */
#detailWrap{
  border:1px solid var(--pp-line) !important;border-radius:12px !important;
  box-shadow:0 10px 30px -18px rgba(20,18,16,.35) !important;
}
.detail-tabs{background:#fff !important}
.dtab.on{color:var(--pp-red);box-shadow:inset 0 -3px 0 var(--pp-red);font-weight:800}
.modal,.popup,.dialog,[class*="modal"],[class*="popup"]{
  border:1px solid var(--pp-line) !important;border-radius:12px !important;
  box-shadow:0 24px 60px -30px rgba(20,18,16,.45) !important;
}
/* ===== ĐIỂM NHẤN PHỤ ===== */
.cmp-pick .hd,.nm-place .uses,.nm-tune-pop h5,.nm-place-head,#ftAtcMiss{color:var(--pp-red) !important}
.nm-find > button{background:var(--pp-red) !important}
/* ===== THANH CUỘN & CHỌN CHỮ ===== */
::-webkit-scrollbar-thumb{background:rgba(20,18,16,.35);border-radius:99px;border:2px solid transparent;background-clip:padding-box}
::-webkit-scrollbar-thumb:hover{background:var(--pp-red);background-clip:padding-box}
::selection{background:rgba(255,201,0,.55)}
</style>`;


/* =====================================================================
   PRO — thiết kế lại toàn bộ: đỏ VietJet + trắng, IBM Plex, bảng gọn.
   Chỉ đổi giao diện; dữ liệu & logic giữ nguyên.
   ===================================================================== */
const PRO = `<style id="pro-skin">
:root{
  --x-red:#E31937;--x-red-d:#B8102A;--x-red-50:#FFF1F3;--x-red-100:#FFE1E6;
  --x-yel:#FFC900;--x-ink:#16181D;--x-ink2:#454B57;--x-mute:#7A808C;
  --x-line:#E4E6EA;--x-line2:#EEF0F3;--x-bg:#F4F5F7;--x-card:#FFFFFF;
  --x-ok:#15803D;--x-ok-bg:#E8F6EC;--x-warn:#B45309;--x-warn-bg:#FEF3E2;
  --x-khb-ink:#1E3A8A; /* chữ ô dữ liệu bảng KHB: xanh dương đậm */

  --x-sans:"IBM Plex Sans",system-ui,sans-serif;--x-mono:"IBM Plex Mono",ui-monospace,monospace;
  --x-r:8px;--x-sh:0 1px 2px rgba(16,18,24,.05),0 1px 1px rgba(16,18,24,.03);
}
html,body,.app{background:var(--x-bg) !important;background-image:none !important}
body,button,input,select,textarea,table,.app{font-family:var(--x-sans) !important;color:var(--x-ink)}
[style*="JetBrains"],.mono,code,pre,.fi-spec,.fi-fuel .val,.fi-load .n,.fi-oooi .t,.fi-grid .val,.xt-kg,.xt-min,.stdsta{font-family:var(--x-mono) !important}

/* ---------- HEADER ---------- */
header{background:#fff !important;background-image:none !important;border-bottom:3px solid var(--x-red) !important;box-shadow:0 1px 0 var(--x-line) !important}
header::before,header::after{display:none !important}
header .brand h1,header h1{font-family:var(--x-sans) !important;font-weight:700 !important;letter-spacing:-.01em !important;color:var(--x-ink) !important}
header .brand-board{color:var(--x-red) !important}
header label,header .lab,header .tlbl{font-family:var(--x-sans) !important;font-size:10px !important;font-weight:600 !important;letter-spacing:.08em !important;color:var(--x-mute) !important;text-transform:uppercase}

/* ---------- NÚT ---------- */
.btn,button.btn,a.btn{
  font-family:var(--x-sans) !important;font-weight:600 !important;font-size:12px !important;letter-spacing:.01em !important;
  background:var(--x-red) !important;background-image:none !important;color:#fff !important;-webkit-text-fill-color:#fff !important;
  border:1px solid var(--x-red) !important;border-radius:6px !important;box-shadow:0 1px 2px rgba(227,25,55,.25) !important;
  text-shadow:none !important;transition:background .15s,box-shadow .15s,transform .05s !important;
}
.btn *{color:inherit !important;-webkit-text-fill-color:inherit !important}
.btn svg,.btn svg *{stroke:currentColor !important}
.btn:hover{background:var(--x-red-d) !important;border-color:var(--x-red-d) !important;box-shadow:0 2px 6px rgba(227,25,55,.3) !important}
.btn:active{transform:translateY(1px)}
.btn:focus-visible{outline:2px solid var(--x-yel) !important;outline-offset:2px}
.btn:disabled,.btn[disabled]{background:#F1B3BE !important;border-color:#F1B3BE !important;box-shadow:none !important;cursor:not-allowed}
.btn.small{font-size:11px !important;padding:3px 9px !important}
.btn.ghost,.btn.sec,.btn.secondary,.btn.light{background:#fff !important;color:var(--x-red) !important;-webkit-text-fill-color:var(--x-red) !important;border-color:var(--x-red-100) !important;box-shadow:none !important}
.btn.ghost:hover,.btn.sec:hover,.btn.secondary:hover,.btn.light:hover{background:var(--x-red-50) !important}
/* FPL toolbar2: nút nền trắng chữ đỏ, chữ dày, không viền đỏ */
.toolbar2 .ft-tool-group .btn.small{
  font-size:13px !important;font-weight:800 !important;padding:6px 13px !important;border-radius:8px !important;
  background:#fff !important;background-image:none !important;color:var(--x-red) !important;-webkit-text-fill-color:var(--x-red) !important;
  border:1.5px solid rgba(227,25,55,.12) !important;box-shadow:0 1px 3px rgba(22,24,29,.1) !important;
  letter-spacing:.2px !important;
}
.toolbar2 .ft-tool-group .btn.small:hover{background:var(--x-red-50) !important;border-color:rgba(227,25,55,.2) !important;box-shadow:0 2px 6px rgba(22,24,29,.14) !important}
.toolbar2 .ft-tool-group .btn.small.act,.toolbar2 .ft-tool-group .btn.small[aria-pressed="true"]{background:var(--x-red) !important;color:#fff !important;-webkit-text-fill-color:#fff !important}
.toolbar2 .ft-tool-group .btn.small.act *,.toolbar2 .ft-tool-group .btn.small[aria-pressed="true"] *{color:#fff !important;-webkit-text-fill-color:#fff !important}
.toolbar2 .ft-tool-group .btn.small:disabled{background:#f2f2f2 !important;border-color:#d9d9d9 !important;color:#b9b9b9 !important;-webkit-text-fill-color:#b9b9b9 !important;box-shadow:none !important}

/* ---------- Ô NHẬP ---------- */
input[type=text],input[type=search],input[type=number],input[type=password],input[type=date],input[type=time],input:not([type]),select,textarea{
  font-family:var(--x-sans) !important;font-size:12px !important;color:var(--x-ink) !important;
  background:#fff !important;border:1px solid var(--x-line) !important;border-radius:6px !important;box-shadow:none !important;
}
/* Ô nhập trong bảng Briefing: chữ to hơn cỡ chung để dễ đọc */
#wrapFplText .fttbl input[type=text]{font-size:14px !important;height:32px !important;line-height:32px !important}
/* Chữ dữ liệu trong bảng KHB: xanh dương đậm thay cho đen. Đặt TRƯỚC các rule
   cảnh báo bên dưới (ft-lim-crit/warn, ft-extra-auto, ft-ac-a330) để ô alert
   vẫn giữ nguyên màu đỏ/cam/xanh của nó. */
#wrapFplText .fttbl td{color:var(--x-khb-ink) !important}
/* Badge chuyến trùng nổi bên trái, không chiếm chỗ ô FLT NO */
#wrapFplText .fttbl td.ftflt{position:relative !important;overflow:visible !important}
#wrapFplText .fttbl th:nth-child(2),#wrapFplText .fttbl td:nth-child(2){width:78px !important}
#wrapFplText .fttbl td:nth-child(2) .ftflt-in{position:static !important;display:block !important;width:100% !important}
#wrapFplText .fttbl td.ftflt > .ftbadge,#wrapFplText .fttbl td:nth-child(2) .ftflt-in > .ftbadge{position:absolute !important;left:-9px;top:50%;transform:translateY(-50%);z-index:3;border:0;padding:0;cursor:pointer;color:var(--x-card) !important}
#wrapFplText .fttbl td.ftflt > input,#wrapFplText .fttbl td:nth-child(2) .ftflt-in > input{width:100% !important;min-width:0 !important;padding-inline:4px !important;box-sizing:border-box !important}
#wrapFplText .fttbl input[type=text]{color:#1E3A8A !important;-webkit-text-fill-color:#1E3A8A;font-weight:600 !important}
#wrapFplText .fttbl input[type=text].ft-chg,#wrapFplText .fttbl .ft-chg input[type=text]{color:#EA580C !important;-webkit-text-fill-color:#EA580C;font-weight:700 !important;background:#FFF7ED !important;border-color:#FDBA74 !important}
#wrapFplText .fttbl input[type=text].ft-chg-fpl,#wrapFplText .fttbl .ft-chg-fpl input[type=text]{color:#7C3AED !important;-webkit-text-fill-color:#7C3AED !important;font-weight:700 !important;background:#F5F3FF !important;border-color:#C4B5FD !important}
#wrapFplText .fttbl input[type=text].ft-chg-both,#wrapFplText .fttbl .ft-chg-both input[type=text]{color:#DC2626 !important;-webkit-text-fill-color:#DC2626 !important;font-weight:700 !important;background:#FEF2F2 !important;border-color:#FCA5A5 !important}
#wrapFplText .fttbl input[type=text].ft-chg-ok,#wrapFplText .fttbl .ft-chg-ok input[type=text]{color:#16A34A !important;-webkit-text-fill-color:#16A34A !important;font-weight:700 !important;background:#F0FDF4 !important;border-color:#86EFAC !important}
#wrapFplText .fttbl .ft-bolt{font-variant-emoji:text}#wrapFplText .fttbl .ft-bolt.ok{color:#16A34A !important;filter:hue-rotate(75deg) saturate(1.6)}
#wrapFplText .fttbl td.dimcell{color:var(--x-mute) !important}

input:focus,select:focus,textarea:focus{outline:none !important;border-color:var(--x-red) !important;box-shadow:0 0 0 3px rgba(227,25,55,.12) !important}
/* Ô cảnh báo giới hạn trong bảng chuyến bay phải giữ màu (đè lại luật ô nhập chung) */
#wrapFplText .fttbl input.ft-lim-crit{color:#b91c1c !important;-webkit-text-fill-color:#b91c1c !important;background:#fecaca !important;border-color:#ef4444 !important;font-weight:800 !important}
#wrapFplText .fttbl input.ft-lim-warn{color:#92400e !important;-webkit-text-fill-color:#92400e !important;background:#fde68a !important;border-color:#f59e0b !important;font-weight:800 !important}
#wrapFplText .fttbl input.ft-extra-auto{color:#d10000 !important;-webkit-text-fill-color:#d10000 !important;font-weight:700 !important}
#wrapFplText .fttbl input[type=text].ft-ac-a330{color:#166534 !important;-webkit-text-fill-color:#166534 !important;background:#bbf7d0 !important;border-color:#22c55e !important;font-weight:800 !important}
html.night #wrapFplText .fttbl input[type=text].ft-ac-a330{color:#86efac !important;-webkit-text-fill-color:#86efac !important;background:#14532d !important;border-color:#166534 !important}
input::placeholder,textarea::placeholder{color:#A6ABB5 !important}

/* ---------- KHUNG / THẺ ---------- */
.pane,aside,main.split2,#detailWrap,.sheet,.lim-pane,.accard,.fpl-card,.tbl-wrap,.toolbar,.toolbars,.modes{
  background:var(--x-card) !important;background-image:none !important;border:1px solid var(--x-line) !important;
  border-radius:var(--x-r) !important;box-shadow:var(--x-sh) !important;backdrop-filter:none !important;
}
.tbl-wrap .tbl-wrap,.pane .tbl-wrap{box-shadow:none !important}
.sheet-head,.lim-title,.ftconv-h,.fpl-lead{
  font-family:var(--x-sans) !important;font-weight:700 !important;color:var(--x-ink) !important;
  background:#fff !important;border-bottom:1px solid var(--x-line) !important;box-shadow:inset 3px 0 0 var(--x-red) !important;
}
.modal{background:rgba(22,24,29,.35) !important;backdrop-filter:blur(2px)}
.modal > *:not(script){border-radius:12px !important}

/* ---------- BẢNG (mọi bảng) ---------- */
table{border-collapse:separate !important;border-spacing:0 !important;font-variant-numeric:tabular-nums}
table thead th,table > tr:first-child > th,.tooltbl th{
  font-family:var(--x-sans) !important;font-size:10.5px !important;font-weight:600 !important;letter-spacing:.06em !important;text-transform:uppercase;
  background:var(--x-red) !important;background-image:none !important;color:#fff !important;-webkit-text-fill-color:#fff !important;
  border:0 !important;border-bottom:2px solid var(--x-red-d) !important;padding:7px 8px !important;box-shadow:none !important;text-shadow:none !important;
}
table thead th:first-child{border-top-left-radius:6px}
table thead th:last-child{border-top-right-radius:6px}
table thead th *{color:#fff !important;-webkit-text-fill-color:#fff !important}
/* Ô nhập/select trong ô đầu bảng (vd. tên tháng Taxi fuel): nền trắng chữ đen,
   không kế thừa -webkit-text-fill-color trắng từ rule "th *" ở trên (thuộc tính
   này có tính kế thừa và đè lên color trong Chromium). */
table thead th input,table thead th select,table thead th textarea{
  color:#1a1a1a !important;-webkit-text-fill-color:#1a1a1a !important;background:#fff !important;
}
table tbody td{
  font-size:12px !important;color:var(--x-ink) !important;
  border:0 !important;border-bottom:1px solid var(--x-line2) !important;background:#fff;padding-top:3px !important;padding-bottom:3px !important;
}
table tbody tr:nth-child(even) > td{background:#FAFAFB}
table tbody tr:hover > td{background:var(--x-red-50) !important}
table tbody tr.sel > td,table tbody tr.on > td,table tbody tr.active > td,table tbody tr.selected > td{background:var(--x-red-100) !important}
table tbody tr.sel > td:first-child,table tbody tr.on > td:first-child,table tbody tr.active > td:first-child,table tbody tr.selected > td:first-child{box-shadow:inset 3px 0 0 var(--x-red) !important}
td .dim,.dim{color:var(--x-mute) !important}

/* ---------- TAB ---------- */
.dtab{font-family:var(--x-sans) !important;font-weight:600 !important;color:var(--x-ink2) !important;background:transparent !important}
.dtab.on{color:var(--x-red) !important;box-shadow:inset 0 -2px 0 var(--x-red) !important}
.mode,.aside-head .mode{font-family:var(--x-sans) !important;font-weight:600 !important;font-size:12px !important;border-radius:6px !important}
.mode.on,.aside-head .mode.on{background:var(--x-red-d) !important;box-shadow:inset 0 -3px 0 var(--x-yel) !important}

/* ---------- THẺ CHI TIẾT CHUYẾN: nền tối như bản gốc ---------- */
#detailWrap{background:#12161d !important;border:1px solid #2a3342 !important}
#detailWrap .pane{background:#12161d !important}
/* High-contrast text on the shared dark hover surface, including Defect/Limit. */
.taf-tip{
  pointer-events:none!important;
  --hover-text:var(--vj-dark-ink);--hover-muted:#c5cddb;
  --hover-danger:#ffb4ac;--hover-success:#9af0bf;--hover-warning:#ffe099;
  color:var(--hover-text) !important;
  box-sizing:border-box;max-width:min(calc(760px * var(--taf-read-scale,1)),calc((100vw - 24px) * var(--taf-read-scale,1))) !important;
  max-height:calc((100vh - 24px) * var(--taf-read-scale,1));overflow:auto;
  padding:calc(16px * var(--taf-read-scale,1)) calc(20px * var(--taf-read-scale,1)) !important;
  font-size:calc(18px * var(--taf-read-scale,1)) !important;line-height:1.65 !important;
  letter-spacing:0;border-radius:8px !important;
}
.taf-tip .meta{font-size:calc(15px * var(--taf-read-scale,1)) !important;margin-bottom:10px !important}
.taf-tip .tip-line,.taf-tip .tip-text,.taf-tip .tip-row{font-size:inherit !important;overflow-wrap:anywhere}
.taf-tip,.taf-tip *{-webkit-text-fill-color:currentColor !important}
.taf-tip .lim-tip-head,.taf-tip .tip-line,.taf-tip .tip-text{color:var(--hover-text) !important}
.taf-tip .meta,.taf-tip .tip-dim{color:var(--hover-muted) !important}
.taf-tip .lim-tip-rule,.taf-tip .tip-bad{color:var(--hover-danger) !important}
.taf-tip .lim-tip-advise,.taf-tip .tip-ok,.taf-tip .tip-hi{color:var(--hover-success) !important}
.taf-tip .tip-warn{color:var(--hover-warning) !important}
.taf-tip .lim-tip-rule,.taf-tip .lim-tip-advise{font-weight:600}
/* Tooltip PCR: ô giới hạn (hit) chữ trắng đậm trên nền đỏ đặc — bản cũ chữ đỏ nhạt trên nền đỏ mờ nên bị nhoè. */
.taf-tip .pcr-tbl th.hit,.taf-tip .pcr-tbl td.hit{color:#fff !important;background:#c3362c !important;font-weight:800;text-shadow:0 1px 2px rgba(0,0,0,.45)}
.taf-tip .pcr-tbl th.ok,.taf-tip .pcr-tbl td.ok{color:#fff !important;background:#2e7d32 !important;text-shadow:0 1px 2px rgba(0,0,0,.35)}
.taf-tip .pcr-tbl th{color:#d7dde8 !important}
/* Luật bảng chung "table tbody td{background:#fff}" sơn trắng ô thường của tooltip
   PCR nên chữ sáng bị chìm — ép mọi ô PCR trong suốt, chỉ hit/ok/tow có màu riêng. */
.taf-tip .pcr-tbl th,.taf-tip .pcr-tbl td{background-color:transparent !important}
.taf-tip .pcr-tbl td{color:#f2f5fa !important}
.taf-tip .pcr-tbl td.ac{color:#fff !important}
.taf-tip .pcr-tbl .tow{color:#ffe9a8 !important;background:rgba(255,255,255,.08) !important}
/* Check OFP shares the dark detail surface, not the light table palette. */
#paneLimitCheck{
  --ofp-text:var(--vj-dark-ink);--ofp-muted:#c5cddb;--ofp-evidence:#a9c9ff;
  --ofp-success:#7dff9a;--ofp-danger:#ffaaa3;--ofp-warning:#ffd477;
  --ofp-divider:#3a4558;
  color:var(--ofp-text) !important;-webkit-text-fill-color:currentColor !important;
}
#paneLimitCheck *{-webkit-text-fill-color:currentColor !important}
#paneLimitCheck .ofp-row,#paneLimitCheck .ofp-cs,#paneLimitCheck .ofp-sum,#paneLimitCheck .empty{
  color:var(--ofp-text) !important;
}
#paneLimitCheck .ofp-row{border-color:var(--ofp-divider) !important}
#paneLimitCheck .ofp-head,#paneLimitCheck .ofp-why{color:var(--ofp-muted) !important}
#paneLimitCheck .ofp-ev{color:var(--ofp-evidence) !important}
#paneLimitCheck .ofp-tag{background:transparent !important;border-color:currentColor !important}
#paneLimitCheck .ofp-tag.ok{color:var(--ofp-success) !important}
#paneLimitCheck .ofp-tag.crit{color:var(--ofp-danger) !important}
#paneLimitCheck .ofp-tag.wait{color:var(--ofp-muted) !important}
#paneLimitCheck .ofp-tag.fail,#paneLimitCheck .ofp-tag.warn{color:var(--ofp-warning) !important}
.detail-tabs{background:#12161d !important;border-bottom:1px solid #2a3342 !important}
.detail-tabs .hint{color:#8b93a7 !important}
.dtab{color:#9aa6bb !important;background:transparent !important}
.dtab:hover{color:#e8edf4 !important;background:rgba(255,255,255,.06) !important}
.dtab.on{color:#FFC900 !important;background:rgba(255,255,255,.08) !important}
.fi-pane,#pane.fi-pane{background:#12161d !important}
.fi-board{color:#e8edf4 !important}
.fi-card,.fi-card.fi-acft{background:#1b212c !important;border:1px solid #2a3342 !important;border-radius:10px !important;box-shadow:none !important}
.fi-k,.fi-fuel .lab,.fi-grid .lab,.fi-leg .dir,.fi-oooi .k{color:#8b93a7 !important;font-family:var(--x-sans) !important;font-weight:700 !important;background:transparent !important;-webkit-text-fill-color:#8b93a7 !important;border:0 !important;text-transform:uppercase}
.fi-load th{background:#232b38 !important;color:#c5cddb !important;-webkit-text-fill-color:#c5cddb !important;border:0 !important;border-bottom:1px solid #2a3342 !important;text-transform:uppercase}
.fi-id,.fi-reg,.fi-leg .codes,.fi-type b,.fi-fuel .val,.fi-grid .val,.fi-load tr.tot td,.fi-files li{color:#e8edf4 !important;-webkit-text-fill-color:#e8edf4 !important}
.fi-id .rt,.fi-date,.fi-leg .meta,.fi-fuel .u,.fi-files .who,.fi-files-empty,.fi-spec{color:#8b93a7 !important;-webkit-text-fill-color:#8b93a7 !important}
.fi-leg .nm,.fi-load td,.fi-type{color:#c5cddb !important;-webkit-text-fill-color:#c5cddb !important}
.fi-load td{background:transparent !important;border-top:1px solid #2a3342 !important;border-bottom:0 !important}
.fi-leg + .fi-leg{border-left:1px solid #2a3342 !important}
.fi-files li{border-top:1px solid #2a3342 !important}
.fi-oooi .dot{background:#3a4558 !important;border-color:#3a4558 !important}
.fi-oooi li:not(:last-child)::after{background:#3a4558 !important}
.fi-oooi li.done .dot{background:#39ff6a !important;border-color:#39ff6a !important;box-shadow:0 0 0 4px rgba(57,255,106,.28) !important}
.fi-oooi li.now .dot{box-shadow:0 0 0 4px rgba(57,255,106,.28),0 0 12px #39ff6a !important}
.fi-oooi li.done:not(:last-child)::after{background:#39ff6a !important;box-shadow:none !important}
.fi-oooi .t{color:#e8edf4 !important;text-shadow:none !important;-webkit-text-fill-color:#e8edf4 !important}
.fi-oooi li.done .t{color:#7dff9a !important;text-shadow:0 0 8px rgba(57,255,106,.55) !important}
.fi-board .lim-banner{background:rgba(192,54,44,.16) !important;border:1px solid rgba(192,54,44,.38) !important;color:#f3d4ce !important}
.fi-board .lim-banner *{color:#f3d4ce !important}
.fi-board .vd.air{color:#8fb8ff !important;background:rgba(30,64,201,.22) !important}
.fi-board .vd.taxi{color:#f0b95e !important;background:rgba(180,83,9,.22) !important}
.fi-board .vd.off{color:#ff9d6b !important;background:rgba(194,65,12,.2) !important}
.fi-board .vd.gnd,.fi-board .vd.dim{color:#9aa6bb !important;background:rgba(255,255,255,.07) !important}
.fi-board .vd.done,.fi-board .vd.complete{color:#7dff9a !important;background:rgba(21,128,61,.25) !important}
.fi-board .vd.in{color:#5ee6d8 !important;background:rgba(15,118,110,.25) !important}

/* gọn: dòng thấp, nhiều dòng */
table tbody tr{height:auto !important}
.aside-head{background:#fff !important;background-image:none !important;border:0 !important;box-shadow:none !important;border-bottom:1px solid var(--x-line) !important}
.aside-head .modes{border:0 !important;box-shadow:none !important}

/* ================= BỐ CỤC MỚI ================= */
/* Header 1 hàng gọn */
header#mdRoom{min-height:72px !important;padding:6px 16px !important;align-items:center !important}
header#mdRoom .brand{transform:scale(.82);transform-origin:center}
/* Nút header: ô vuông trắng, icon đỏ, chữ nhỏ — kiểu tile */
header .btn,header .ai-fab{
  background:#fff !important;color:var(--x-ink) !important;-webkit-text-fill-color:var(--x-ink) !important;
  border:1px solid var(--x-line) !important;box-shadow:none !important;border-radius:10px !important;
}
header .btn svg,header .btn svg *{stroke:var(--x-red) !important;color:var(--x-red) !important}
header .btn:hover{background:var(--x-red-50) !important;border-color:var(--x-red) !important;color:var(--x-red) !important;-webkit-text-fill-color:var(--x-red) !important}
header .ai-fab{background:var(--x-red) !important;color:#fff !important;-webkit-text-fill-color:#fff !important;border-color:var(--x-red) !important}

/* Khung chính: menu dọc trái | bảng | chi tiết */
.body{grid-template-columns:minmax(0,1fr) calc(420px + 5cm) !important;padding-left:274px !important;gap:12px !important;padding-top:12px !important;padding-right:12px !important}
/* Check NOTAM: bản đồ bên phải nới rộng sang trái thêm 5cm */
.app > .body:has(#wrapNotam:not([style*="none"])){grid-template-columns:minmax(0,1fr) calc(420px + 10cm) !important}
.aside-head{
  position:fixed !important;left:0 !important;top:var(--x-top,99px) !important;bottom:0 !important;width:262px !important;display:block !important;z-index:30 !important;
  background:#fff !important;border-right:1px solid var(--x-line) !important;border-bottom:0 !important;padding:16px 10px !important;overflow-y:auto !important;
}
.aside-head::before{content:"OPERATIONS";display:block;font:800 11.5px var(--x-sans);letter-spacing:.2em;color:#788494;padding:2px 12px 13px}
.aside-head .modes{flex-direction:column !important;align-items:stretch !important;gap:3px !important;padding:0 !important;background:transparent !important;flex-wrap:nowrap !important;overflow:visible !important}
.aside-head .mode,.mode{
  white-space:nowrap !important;overflow:visible !important;justify-content:flex-start !important;text-align:left !important;flex:0 0 auto !important;width:100% !important;margin:0 !important;
  padding:10px 12px !important;height:auto !important;
  background:transparent !important;color:var(--x-ink2) !important;-webkit-text-fill-color:var(--x-ink2) !important;
  border-radius:10px !important;box-shadow:none !important;font-size:13px !important;font-weight:500 !important;gap:11px !important;
}
.mode *:not(.mode-bang):not(.mode-bang *){color:inherit !important;-webkit-text-fill-color:inherit !important}
.mode svg,.mode svg *{stroke:var(--x-mute) !important}
.aside-head .mode:hover,.mode:hover{background:#E9EDF3 !important;color:#04060A !important;-webkit-text-fill-color:#04060A !important;font-weight:700 !important}
.aside-head .mode.on,.mode.on{
  background:var(--x-red-50) !important;color:var(--x-red) !important;-webkit-text-fill-color:var(--x-red) !important;font-weight:800 !important;
  box-shadow:inset 4px 0 0 var(--x-red) !important;
}
  .mode.on svg,.mode.on svg *{stroke:var(--x-red) !important}
 /* Giữ icon màu đỏ trên dòng đang chọn — không tô trắng phủ mất icon */
 .mode.on::before{background:var(--x-red) !important}
 .mode-bang,.mode .mode-bang{top:50% !important;transform:translateY(-50%);right:10px !important;left:auto !important;border-color:#fff !important}
/* Icon tab: to hơn một tí để dễ nhận ra từng chức năng. */
.aside-head .mode::before,.modes .mode::before{width:19px !important;height:19px !important;-webkit-mask-size:19px !important;mask-size:19px !important}

/* ===== MỖI TAB MỘT HÌNH + MỘT MÀU RIÊNG (theo mẫu thiết kế) =====
   Selector đặc biệt dài (.aside-head .modes .mode#id::before) để chắc chắn thắng
   hình/màu cũ trong page.html bất kể thứ tự nạp kiểu. Màu nền không dùng
   !important, nên dòng đang chọn vẫn đỏ nổi bật. */
.aside-head .modes .mode#mFplText::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z'/%3E%3Cpath d='M14 3v5h5M9 13h6M9 17h4'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z'/%3E%3Cpath d='M14 3v5h5M9 13h6M9 17h4'/%3E%3C/svg%3E");background:#D31027}
/* Giao ca: hai người — trước đây chỉ là một khối tím đặc vì thiếu hình. */
.aside-head .modes .mode#mHandover::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='9' cy='7' r='4'/%3E%3Cpath d='M22 21v-2a4 4 0 0 0-3-3.87'/%3E%3Cpath d='M16 3.13a4 4 0 0 1 0 7.75'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='9' cy='7' r='4'/%3E%3Cpath d='M22 21v-2a4 4 0 0 0-3-3.87'/%3E%3Cpath d='M16 3.13a4 4 0 0 1 0 7.75'/%3E%3C/svg%3E");background:#6366F1}
.aside-head .modes .mode#mGeneral::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Crect x='3' y='3' width='7' height='7' rx='1.5'/%3E%3Crect x='14' y='3' width='7' height='7' rx='1.5'/%3E%3Crect x='3' y='14' width='7' height='7' rx='1.5'/%3E%3Crect x='14' y='14' width='7' height='7' rx='1.5'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Crect x='3' y='3' width='7' height='7' rx='1.5'/%3E%3Crect x='14' y='3' width='7' height='7' rx='1.5'/%3E%3Crect x='3' y='14' width='7' height='7' rx='1.5'/%3E%3Crect x='14' y='14' width='7' height='7' rx='1.5'/%3E%3C/svg%3E");background:#E11D48}
/* Dữ liệu so sánh: ba cột biểu đồ. */
.aside-head .modes .mode#mCompare::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black'%3E%3Crect x='3' y='12' width='4.5' height='9' rx='1.6'/%3E%3Crect x='9.75' y='3' width='4.5' height='18' rx='1.6'/%3E%3Crect x='16.5' y='8' width='4.5' height='13' rx='1.6'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black'%3E%3Crect x='3' y='12' width='4.5' height='9' rx='1.6'/%3E%3Crect x='9.75' y='3' width='4.5' height='18' rx='1.6'/%3E%3Crect x='16.5' y='8' width='4.5' height='13' rx='1.6'/%3E%3C/svg%3E");background:#0D9488}
.aside-head .modes .mode#mTool::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M14.7 6.3a4.5 4.5 0 0 0-6.5 6.5L3 18l3 3 5.3-5.3a4.5 4.5 0 0 0 6.5-6.5L16 11l-3-3 1.7-1.7z'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M14.7 6.3a4.5 4.5 0 0 0-6.5 6.5L3 18l3 3 5.3-5.3a4.5 4.5 0 0 0 6.5-6.5L16 11l-3-3 1.7-1.7z'/%3E%3C/svg%3E");background:#F97316}
.aside-head .modes .mode#mNotam::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='M7 3h7l5 5v13H7z'/%3E%3Cpath d='M14 3v5h5M9 13h6M9 17h4'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='M7 3h7l5 5v13H7z'/%3E%3Cpath d='M14 3v5h5M9 13h6M9 17h4'/%3E%3C/svg%3E");background:#EAB308}
.aside-head .modes .mode#mVer::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linejoin='round'%3E%3Cpath d='M12 2 3 7l9 5 9-5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linejoin='round'%3E%3Cpath d='M12 2 3 7l9 5 9-5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5'/%3E%3C/svg%3E");background:#10B981}
/* Tự động tải: mũi tên rơi vào khay. */
.aside-head .modes .mode#mFpl::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 3v11'/%3E%3Cpath d='m7 10 5 5 5-5'/%3E%3Cpath d='M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 3v11'/%3E%3Cpath d='m7 10 5 5 5-5'/%3E%3Cpath d='M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2'/%3E%3C/svg%3E");background:#0284C7}
.aside-head .modes .mode#mAtcCheck::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M5 12a7 7 0 0 1 14 0M8.5 12a3.5 3.5 0 0 1 7 0M12 12v.01'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M5 12a7 7 0 0 1 14 0M8.5 12a3.5 3.5 0 0 1 7 0M12 12v.01'/%3E%3C/svg%3E");background:#BE123C}
/* Giới hạn tàu: bóng máy bay chếch lên. */
.aside-head .modes .mode#mLimits::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black'%3E%3Cpath d='M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black'%3E%3Cpath d='M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z'/%3E%3C/svg%3E");background:#7C3AED}
.aside-head .modes .mode#mNoticeRules::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round'%3E%3Crect x='3' y='3' width='18' height='18' rx='4'/%3E%3Cpath d='M12 8v8M8 12h8'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round'%3E%3Crect x='3' y='3' width='18' height='18' rx='4'/%3E%3Cpath d='M12 8v8M8 12h8'/%3E%3C/svg%3E");background:#EC4899}
.aside-head .modes .mode#mAftn::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='2' y='4' width='20' height='16' rx='2.5'/%3E%3Cpath d='m6 9 4 4-4 4'/%3E%3Cpath d='M13 17h5'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='2' y='4' width='20' height='16' rx='2.5'/%3E%3Cpath d='m6 9 4 4-4 4'/%3E%3Cpath d='M13 17h5'/%3E%3C/svg%3E");background:#3B82F6}
/* Database: trụ dữ liệu 3 tầng. */
.aside-head .modes .mode#mDatabase::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cellipse cx='12' cy='5' rx='9' ry='3'/%3E%3Cpath d='M3 5v14a9 3 0 0 0 18 0V5'/%3E%3Cpath d='M3 12a9 3 0 0 0 18 0'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cellipse cx='12' cy='5' rx='9' ry='3'/%3E%3Cpath d='M3 5v14a9 3 0 0 0 18 0V5'/%3E%3Cpath d='M3 12a9 3 0 0 0 18 0'/%3E%3C/svg%3E");background:#0D9488}
/* Quản lí tài khoản: một người kèm bánh răng phía sau. */
.aside-head .modes .mode#opsAcctManage::before{-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='9' cy='7' r='4'/%3E%3Cpath d='M2 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2'/%3E%3Ccircle cx='18' cy='16' r='2.5'/%3E%3Cpath d='M18 11.5V10M18 22v-1.5M22.5 16H21M15 16h-1.5M21.2 12.8l-1 1M15.8 19.2l-1 1M21.2 19.2l-1-1M15.8 12.8l1 1'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='9' cy='7' r='4'/%3E%3Cpath d='M2 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2'/%3E%3Ccircle cx='18' cy='16' r='2.5'/%3E%3Cpath d='M18 11.5V10M18 22v-1.5M22.5 16H21M15 16h-1.5M21.2 12.8l-1 1M15.8 19.2l-1 1M21.2 19.2l-1-1M15.8 12.8l1 1'/%3E%3C/svg%3E");background:#475569}

/* ===== SỐ NGƯỜI ĐANG ONLINE CẠNH "QUẢN LÍ TÀI KHOẢN" =====
   Số đứng trước, chấm xanh nhấp nháy phía sau — pill xanh lá rõ, chữ to dễ đọc. */
.aside-head .modes .mode#opsAcctManage .ops-live{
  position:static !important;display:inline-flex !important;visibility:visible !important;opacity:1 !important;
  align-items:center;gap:6px;margin-left:auto !important;flex:0 0 auto !important;
  padding:3px 9px 3px 8px;border-radius:999px;background:#fff !important;
  border:1px solid #D1FAE5 !important;box-shadow:0 1px 2px rgba(15,23,42,.08),0 0 0 3px rgba(22,163,74,.06) !important;animation:none !important}
.aside-head .modes .mode#opsAcctManage .ops-live .ops-live-n{font:800 13px/1 var(--x-sans) !important;color:#0F172A !important;-webkit-text-fill-color:#0F172A !important;font-variant-numeric:tabular-nums}
.aside-head .modes .mode#opsAcctManage .ops-live .ops-live-t{font:600 10px/1 var(--x-sans) !important;color:#16A34A !important;-webkit-text-fill-color:#16A34A !important;text-transform:uppercase;letter-spacing:.06em}
.aside-head .modes .mode#opsAcctManage .ops-live .ops-live-d{width:8px;height:8px;border-radius:50%;background:#22C55E !important;animation:ops-live-pulse 1.7s ease-out infinite}
.aside-head .modes .mode#opsAcctManage .ops-live.off{border-color:#E2E8F0 !important;box-shadow:none !important}
.aside-head .modes .mode#opsAcctManage .ops-live.off .ops-live-n,.aside-head .modes .mode#opsAcctManage .ops-live.off .ops-live-t{color:#94A3B8 !important;-webkit-text-fill-color:#94A3B8 !important}
.aside-head .modes .mode#opsAcctManage .ops-live.off .ops-live-d{background:#CBD5E1 !important;animation:none !important}
@keyframes ops-live-pulse{
  0%{box-shadow:0 0 0 2px rgba(22,163,74,.34),0 0 8px rgba(22,163,74,.5)}
  65%{box-shadow:0 0 0 8px rgba(22,163,74,0),0 0 12px rgba(22,163,74,.32)}
  100%{box-shadow:0 0 0 2px rgba(22,163,74,.34),0 0 8px rgba(22,163,74,.5)}
}
/* ===== NHÃN ĐẾM TRÊN TAB: vòng hổ phách cho số, viên xanh đậm cho chữ "Ver" ===== */
.aside-head .modes .mode-bang#genBang,.aside-head .modes .mode-bang#estBang{
  background:#FBBF24 !important;color:#1E293B !important;-webkit-text-fill-color:#1E293B !important;
  border:0 !important;border-radius:999px !important;min-width:24px !important;height:24px !important;
  font-size:12.5px !important;font-weight:800 !important;box-shadow:0 1px 4px rgba(120,90,10,.35) !important;
}
.aside-head .modes .mode-bang#verBang.on{
  background:#15803D !important;color:#fff !important;-webkit-text-fill-color:#fff !important;
  border:0 !important;border-radius:999px !important;min-width:54px !important;height:24px !important;
  padding:0 9px !important;font-size:12.5px !important;font-weight:800 !important;
}
.aside-head .modes .mode-bang#verBang.on{
  top:-7px !important;right:4px !important;transform:none !important;min-width:0 !important;height:18px !important;padding:0 2px 0 6px !important;gap:4px !important;z-index:25 !important;
  background:#fff !important;color:#0F172A !important;-webkit-text-fill-color:#0F172A !important;
  border:1px solid #CBD5E1 !important;box-shadow:0 1px 3px rgba(15,23,42,.12) !important;
  font-size:11px !important;letter-spacing:.3px !important;animation:none !important;opacity:1 !important}
.aside-head .modes .mode-bang#verBang .vb-dot{width:7px;height:7px;border-radius:50%;background:#16a34a;display:inline-block}
.aside-head .modes .mode-bang#verBang .vb-lab{font-weight:700;color:#64748B;-webkit-text-fill-color:#64748B}
.aside-head .modes .mode-bang#verBang .vb-no{background:#16a34a;color:#fff;-webkit-text-fill-color:#fff;border-radius:999px;padding:1px 6px;font-size:10.5px;font-weight:800}
.aside-head .modes .mode-bang#verBang.flash{border-color:#FCA5A5 !important;background:#FEF2F2 !important;animation:vbGlow 1.4s ease-in-out infinite !important}
.aside-head .modes .mode-bang#verBang.flash .vb-dot{background:#DC2626;animation:vbDot 1.4s ease-out infinite}
.aside-head .modes .mode-bang#verBang.flash .vb-no{background:#DC2626}
.aside-head .modes .mode-bang#verBang.flash .vb-lab{color:#B91C1C;-webkit-text-fill-color:#B91C1C}
@keyframes vbGlow{0%,100%{box-shadow:0 0 0 0 rgba(220,38,38,.35)}50%{box-shadow:0 0 0 4px rgba(220,38,38,.12)}}
@keyframes vbDot{0%{box-shadow:0 0 0 0 rgba(220,38,38,.7)}100%{box-shadow:0 0 0 6px rgba(220,38,38,0)}}

/* Bảng: không khối đỏ — đầu bảng trắng chữ đỏ, gạch đỏ; dòng thoáng phẳng */
aside,main.split2{border-radius:12px !important;overflow:hidden}
table thead th,table > tr:first-child > th,.tooltbl th{
  background:var(--x-red) !important;color:#fff !important;-webkit-text-fill-color:#fff !important;
  border-bottom:2px solid var(--x-yel) !important;
}
table thead th *{color:#fff !important;-webkit-text-fill-color:#fff !important}
/* Ô nhập/select trong ô đầu bảng: nền trắng chữ đen, không kế thừa fill trắng */
table thead th input,table thead th select,table thead th textarea{
  color:#1a1a1a !important;-webkit-text-fill-color:#1a1a1a !important;background:#fff !important;
}
table tbody tr:nth-child(even) > td{background:#fff}

table tbody td{border-bottom:1px solid var(--x-line2) !important}
table tbody tr:hover > td{background:#FAFBFC !important}
table tbody tr.sel > td,table tbody tr.on > td,table tbody tr.active > td,table tbody tr.selected > td{background:var(--x-red-50) !important}
/* Trạng thái: chấm + chữ thay vì viên thuốc đậm */
.status,td .vd{border-radius:6px !important;font-family:var(--x-sans) !important;font-weight:600 !important}

/* Tab chi tiết: dạng gạch chân */
.detail-tabs{border-bottom:1px solid var(--x-line) !important;padding:0 12px !important;gap:14px !important}
.dtab{padding:10px 2px !important;border-radius:0 !important}
/* Thanh công cụ con: nút viền mảnh */
.toolbar .btn,.toolbars .btn,.subtabs .btn,.sheet .btn,.lim-pane .btn{
  background:#fff !important;color:var(--x-red) !important;-webkit-text-fill-color:var(--x-red) !important;
  border:1px solid var(--x-red) !important;box-shadow:none !important;border-radius:8px !important;
}
.toolbar .btn:hover,.toolbars .btn:hover,.subtabs .btn:hover,.sheet .btn:hover,.lim-pane .btn:hover{background:var(--x-red) !important;color:#fff !important;-webkit-text-fill-color:#fff !important}
/* Nút nền đỏ đặc (primary / t-go / act): chữ trắng, không bị che */
.btn.primary,.btn.t-go,.btn.act,.btn[aria-pressed="true"],
.toolbar .btn.primary,.toolbars .btn.primary,.toolbars .btn.t-go,.toolbar .btn.t-go,.subtabs .btn.primary,.sheet .btn.primary,.lim-pane .btn.primary{
  background:var(--x-red) !important;color:#fff !important;-webkit-text-fill-color:#fff !important;border-color:var(--x-red) !important;
}
.btn.primary *,.btn.t-go *,.btn.act *{color:#fff !important;-webkit-text-fill-color:#fff !important}
#wrapAtcCheck .toolbar2 .btn:not(.primary):not(.t-go){background:#fff !important;color:#E31937 !important;-webkit-text-fill-color:#E31937 !important;border:1px solid rgba(227,25,55,.25) !important}
#wrapAtcCheck .toolbar2 .btn:not(.primary):not(.t-go):hover{background:#E31937 !important;color:#fff !important;-webkit-text-fill-color:#fff !important}
.xt-kg{min-width:0 !important}.xt-min{margin-right:3px !important;min-width:30px !important;padding:0 3px !important}td.extra-cell{overflow:hidden !important;white-space:nowrap !important}

/* ================= HEADER OPS — thành phần thật, bố cục theo ảnh tham chiếu ================= */
header#mdRoom{
  position:relative !important;
  min-height:172px !important;height:172px !important;padding:0 !important;box-sizing:border-box !important;
  display:block !important;overflow:hidden !important;
  background-color:#fff !important;background-image:linear-gradient(90deg,rgba(255,255,255,.08),rgba(255,255,255,.01)),var(--airport-clean) !important;
  background-size:cover !important;background-position:center 54% !important;background-repeat:no-repeat !important;
  background-position:center center !important;background-size:cover !important;background-repeat:no-repeat !important;
  border:0 !important;box-shadow:0 8px 22px rgba(20,36,52,.18) !important;
}
header#mdRoom .hdr-sky,header#mdRoom .brand-peek,header#mdRoom .room,header#mdRoom .rays,
header#mdRoom .leaves,header#mdRoom .sakura,header#mdRoom .hotaru,header#mdRoom .tsuki,
header#mdRoom .tsuru,header#mdRoom .furin,header#mdRoom .vignette,header#mdRoom .ranma,
header#mdRoom .hashira,header#mdRoom .sudare,header#mdRoom .toko,header#mdRoom .beam,
header#mdRoom .shoji,header#mdRoom .noren,header#mdRoom .tatami,header#mdRoom .engawa,
header#mdRoom .zabuton,header#mdRoom .menu,header#mdRoom .incense,header#mdRoom .tenugui,
header#mdRoom .kusari,header#mdRoom .tsukubai,header#mdRoom .toro,header#mdRoom .hibachi,
header#mdRoom .hishaku,header#mdRoom .wagashi,header#mdRoom .yunomi,header#mdRoom .byobu,
header#mdRoom .sensu,header#mdRoom .grain,header#mdRoom .md-kanban,header#mdRoom .md-sign,
header#mdRoom .md-set,header#mdRoom .md-open{display:none !important}
header#mdRoom .md-fit{display:block !important;position:static !important;width:100% !important;height:100% !important}
header#mdRoom{background-image:var(--airport-clean) !important;background-size:85% auto !important;background-position:calc(50% + 113px) center !important;background-repeat:no-repeat !important;background-color:#eef3f8 !important}
header#mdRoom::before{content:"";display:block !important;position:absolute;left:0;top:0;width:max(23%,546px);height:100%;z-index:10;background:linear-gradient(118deg,var(--x-red) 0 76%,var(--x-yel) 76% 80%,rgba(255,255,255,.92) 80% 84%,transparent 84%);pointer-events:none}
/* Brand block (V 8.06, draft A "bảng hiệu hãng bay"): one flat red plate with a slanted right edge and a thin yellow stripe; no glow, ticks or metallic text.
   Everything readable must end above the filter row (header 172px, filters start at 58%). */
header#mdRoom::before{display:none !important}
.ops-header-brand{display:block !important;position:absolute;left:0;top:0;width:max(26%,660px);height:100%;box-sizing:border-box;padding:12px 0 0 24px;z-index:16;color:#fff;pointer-events:none}
.ops-hud{position:absolute;inset:0;z-index:-1;background:var(--x-yel);clip-path:polygon(0 0,100% 0,calc(100% - 64px) 100%,0 100%)}
.ops-hud::before{content:"";position:absolute;inset:0;background:var(--x-red);clip-path:polygon(0 0,calc(100% - 7px) 0,calc(100% - 71px) 100%,0 100%)}
.ops-brand-top{display:flex;align-items:center;gap:15px;white-space:nowrap}
.ops-vj-mark{position:relative;display:flex;align-items:center;padding-right:17px}
.ops-vj-mark::before{content:"";position:absolute;right:0;top:-5px;bottom:-5px;width:1px;background:rgba(255,255,255,.45)}
.ops-vj-mark .ops-vj-logo{display:block;width:100px;height:29px;background:var(--vj-logo) center/contain no-repeat;filter:brightness(0) invert(1)}
.ops-sohee{display:flex;flex-direction:column;align-items:flex-start;gap:6px}
.ops-brand-title{display:flex;align-items:center;gap:12px}
.ops-brand-title strong{font:900 30px/1 var(--x-sans);letter-spacing:.03em;color:#fff}
.ops-brand-title span{color:#fff;font:600 18px/1 var(--x-sans);letter-spacing:.01em}
.ops-brand-ver{display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border-radius:4px;background:rgba(40,0,8,.5);color:#fff;font:700 11.5px/1 var(--x-mono);letter-spacing:.04em}
.ops-brand-ver::before{content:"";width:6px;height:6px;border-radius:50%;background:#4ADE80}
.ops-brand-sub{color:#fff;font:600 15px/1 var(--x-sans);letter-spacing:.03em}
.ops-brand-meta{display:flex;align-items:center;gap:16px;width:max-content;margin-top:10px;padding-top:9px;border-top:1px solid rgba(255,255,255,.38);color:#fff;font:500 13.5px/1 var(--x-sans);white-space:nowrap}
.ops-brand-credit em{font-style:normal;font-weight:700;color:var(--x-yel)}
.ops-brand-contact{display:inline-flex;align-items:center;gap:6px;pointer-events:auto}
.ops-brand-contact svg{flex:none;width:13px;height:13px;color:var(--x-yel)}
.ops-brand-contact i{font-style:normal;opacity:.6}
.ops-brand-contact a{color:#fff;text-decoration:none}.ops-brand-contact a:hover{color:var(--x-yel);text-decoration:underline;text-underline-offset:2px}
.ops-header-live{position:absolute;right:0;top:0;height:78px;display:flex;align-items:center;gap:0;z-index:24;color:#fff;padding:0 17px 0 21px;border:0;border-radius:0 0 0 18px;background:linear-gradient(90deg,rgba(20,30,40,.68),rgba(12,22,32,.84));box-shadow:-10px 10px 28px rgba(20,36,52,.18);backdrop-filter:blur(10px) saturate(1.16)}
.ops-weather{height:56px;display:grid;grid-template-columns:36px auto auto;align-items:center;gap:9px;padding-right:20px;border-right:1px solid rgba(255,255,255,.5)}.ops-weather-icon{font-size:30px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.25))}.ops-weather>strong{font:800 22px/1 var(--x-sans);color:#fff}.ops-weather>span:last-child{display:flex;flex-direction:column;gap:6px}.ops-weather b,.ops-weather small{font:900 12px/1.05 var(--x-sans);letter-spacing:.02em;color:#fff}.ops-weather small{font-weight:600;font-size:11px;color:rgba(255,255,255,.85);text-transform:none}
.ops-clock-wrap{height:56px;display:flex;align-items:center;gap:10px;padding:0 20px;border-right:1px solid rgba(255,255,255,.5)}.ops-clock-icon{display:grid;place-items:center;width:28px;height:28px;color:#fff}.ops-clock-icon svg{width:100%;height:100%}.ops-clock{display:flex;flex-direction:column;align-items:center;min-width:96px}.ops-clock strong{font:800 22px/1 var(--x-mono);color:#fff}.ops-clock span{margin-top:6px;font:800 12px/1 var(--x-sans);letter-spacing:.02em;color:#fff}
.ops-account{display:flex;align-items:center;gap:11px;padding-left:20px}.ops-avatar{width:36px;height:36px;display:grid;place-items:center;border:2px solid #fff;border-radius:50%;background:var(--x-red);box-shadow:0 3px 10px rgba(0,0,0,.3);color:#fff;font:800 11px var(--x-sans)}.ops-account-chevron{width:8px;height:8px;border-right:2px solid rgba(255,255,255,.9);border-bottom:2px solid rgba(255,255,255,.9);transform:rotate(45deg) translateY(-2px)}
.ops-account-btn{display:flex;align-items:center;gap:11px;margin:0;padding:0;border:0;background:none;cursor:pointer;font:inherit}.ops-acct-menu{position:absolute;right:17px;top:70px;min-width:246px;z-index:90;display:flex;flex-direction:column;padding:10px;border:1px solid rgba(255,255,255,.28);border-radius:14px;background:linear-gradient(180deg,#16222e,#0d1722);box-shadow:0 18px 42px rgba(10,18,28,.45)}.ops-acct-menu[hidden]{display:none}.ops-acct-who{display:flex;flex-direction:column;gap:5px;padding:2px 4px 10px;border-bottom:1px solid rgba(255,255,255,.18)}.ops-acct-who small{font:700 10px/1 var(--x-sans);letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.7)}.ops-acct-who strong{font:700 13px/1.2 var(--x-mono);color:#fff;word-break:break-all}.ops-acct-out{margin-top:10px;display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 12px;border:0;border-radius:10px;background:var(--x-red);color:#fff;font:800 13px var(--x-sans);letter-spacing:.02em;cursor:pointer}.ops-acct-out:hover{filter:brightness(1.1)}
/* Compact ivory-free utility strip; its bottom stays above both action rows. */
header#mdRoom .ops-header-live{top:8px;right:12px;height:62px;padding:0 14px;border:1px solid var(--ops-panel-line);border-top:3px solid var(--ops-panel-accent);border-radius:8px;background:var(--ops-panel);color:var(--ops-panel-ink);box-shadow:var(--ops-panel-shadow);backdrop-filter:blur(12px)}
header#mdRoom .ops-weather,header#mdRoom .ops-clock-wrap{height:40px;border-color:var(--ops-panel-line)}
header#mdRoom .ops-weather{grid-template-columns:30px auto auto;gap:8px;padding-right:16px}
header#mdRoom .ops-weather-icon{font-size:26px;filter:none}
header#mdRoom .ops-weather>strong,header#mdRoom .ops-clock strong{font-size:22px;color:var(--ops-panel-ink)}
header#mdRoom .ops-weather b,header#mdRoom .ops-clock span{color:var(--ops-panel-ink);letter-spacing:0}
header#mdRoom .ops-weather small{color:var(--ops-panel-muted)}
header#mdRoom .ops-clock-wrap{padding:0 16px;gap:8px}
header#mdRoom .ops-clock-icon{width:24px;height:24px;color:var(--ops-panel-accent)}
header#mdRoom .ops-account{padding-left:14px}
header#mdRoom .ops-account-btn{min-height:40px;padding:2px 4px;border-radius:6px}
header#mdRoom .ops-avatar{width:36px;height:36px;border-color:var(--ops-panel-accent);background:var(--ops-panel-accent);color:var(--ops-panel-on-accent);box-shadow:none}
header#mdRoom .ops-account-chevron{border-color:var(--ops-panel-muted)}
header#mdRoom .ops-account-btn:hover{background:var(--ops-panel-line)}
header#mdRoom .ops-account-btn:focus-visible{outline:2px solid var(--ops-panel-accent);outline-offset:3px}
#opsAcctMenu{position:absolute;right:auto;top:0;z-index:10000;width:310px;min-width:0;max-width:calc(100vw - 16px);box-sizing:border-box;padding:8px;border-radius:8px;background:var(--ops-panel);border:1px solid var(--ops-panel-line);box-shadow:var(--ops-panel-shadow);overflow-y:auto;letter-spacing:0;animation:ops-account-in .16s ease-out}
#opsAcctMenu .ops-acct-who{padding:12px 12px 16px;margin-bottom:6px;border-color:var(--ops-panel-line);gap:7px}
#opsAcctMenu .ops-acct-who small{color:var(--ops-panel-muted);font:600 12px/1.3 var(--x-sans);letter-spacing:0}
#opsAcctMenu .ops-acct-who strong{color:var(--ops-panel-ink);font:700 15px/1.5 var(--x-sans);overflow-wrap:anywhere}
#opsAcctMenu .ops-acct-action{display:flex;align-items:center;justify-content:flex-start;width:100%;min-height:58px;gap:12px;margin:0;padding:10px 12px;border:0 !important;border-radius:6px;background:transparent !important;color:var(--ops-panel-ink) !important;-webkit-text-fill-color:currentColor !important;text-align:left;box-shadow:none !important;white-space:normal;letter-spacing:0}
#opsAcctMenu .ops-acct-action *{-webkit-text-fill-color:currentColor !important}
#opsAcctMenu .ops-acct-action:hover{background:color-mix(in oklch,var(--ops-panel-line) 45%,var(--ops-panel)) !important}
#opsAcctMenu .ops-acct-action:focus-visible{outline:2px solid var(--ops-panel-accent);outline-offset:-2px}
#opsAcctMenu .ops-acct-action b{display:block;font:700 15px/1.4 var(--x-sans)}
#opsAcctMenu .ops-acct-action small{display:block;margin-top:2px;color:var(--ops-panel-muted);font:500 13px/1.4 var(--x-sans)}
#opsAcctMenu .ops-acct-icon{display:grid;place-items:center;flex:0 0 36px;height:36px;border-radius:6px;color:var(--ops-panel-accent);background:color-mix(in oklch,var(--ops-panel-accent) 8%,var(--ops-panel))}
#opsAcctMenu .ops-acct-icon svg{width:20px;height:20px}
#opsAcctMenu .ops-acct-arrow{margin-left:auto;font-size:24px;color:var(--ops-panel-muted)}
#opsAcctMenu .ops-acct-logout{margin-top:6px;border-top:1px solid var(--ops-panel-line) !important;border-radius:0 0 6px 6px;color:var(--ops-panel-accent) !important}
@keyframes ops-account-in{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}
@media(prefers-reduced-motion:reduce){#opsAcctMenu{animation:none}}
/* Sáu bộ lọc thật, cùng một hàng trên panel trắng. */
header#mdRoom .md-stage{
  display:block !important;position:absolute !important;left:38px !important;top:calc(58% + 10px) !important;
  width:calc(37% - 41px) !important;height:35.08% !important;padding:0 !important;margin:0 !important;z-index:18 !important;
}
header#mdRoom .md-denpyo{
  display:grid !important;grid-template-columns:1.18fr .92fr .84fr .84fr 1fr 1.4fr !important;
  align-items:stretch !important;gap:0 !important;width:100% !important;height:100% !important;
  padding:6px 4px !important;margin:0 !important;background:rgba(255,255,255,.96) !important;
  border:1px solid rgba(255,255,255,.95) !important;border-radius:10px !important;box-shadow:0 8px 22px rgba(20,36,52,.14) !important;backdrop-filter:blur(12px) !important;position:relative !important;
}
#ftPreviewBtn{display:none !important}
#ftExport{background:var(--x-red) !important;color:#fff !important;-webkit-text-fill-color:#fff !important;border:1.5px solid var(--x-red) !important;box-shadow:0 2px 6px rgba(227,25,55,.28) !important}
#ftExport:hover{filter:brightness(1.06)}
#wrapFplText .ftdsp.ftefb{padding:4px 8px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;display:flex;align-items:center;gap:6px;font-weight:700;white-space:nowrap;flex:0 0 auto}
#wrapFplText .ftdsp.ftefb input{width:300px;min-width:300px;flex:1 1 auto;background:#fff;border:1px solid var(--line);border-radius:var(--radius)}
#wrapFplText .efb-refresh{border:1px solid rgba(227,25,55,.25);background:#fff;color:#E31937;border-radius:8px;width:26px;height:26px;font-size:14px;font-weight:800;cursor:pointer;line-height:1;display:flex;align-items:center;justify-content:center}
#wrapFplText .efb-refresh:hover{background:#E31937;color:#fff}
#wrapFplText .efb-refresh:disabled{opacity:.5;cursor:wait}
html.night #wrapFplText .ftdsp.ftefb{background:#1e2430;border-color:#3a4050}
header#mdRoom .md-denpyo .head,header#mdRoom .md-denpyo .stamp,header#mdRoom .md-denpyo .md-cmd{display:none !important}
header#mdRoom .md-denpyo .md-row:not(.line){
  grid-column:1 !important;grid-row:1 !important;display:block !important;width:auto !important;height:100% !important;flex:none !important;
  padding:0 2px !important;margin:0 !important;position:static !important;border-right:1px solid rgba(32,42,56,.1) !important;
}
header#mdRoom .md-denpyo .md-row:not(.line)::after{display:none !important}
header#mdRoom .md-denpyo .filt-rail{
  display:contents !important;flex:none !important;min-width:0 !important;max-width:none !important;
  padding:0 !important;margin:0 !important;border:0 !important;background:transparent !important;box-shadow:none !important;
}
header#mdRoom .md-denpyo .filt-rail > *{position:static !important;min-width:0 !important;width:100% !important;height:100% !important;padding:0 2px !important;margin:0 !important;border-right:1px solid rgba(32,42,56,.1) !important}
header#mdRoom .md-denpyo .filt-rail > *:last-child{border-right:0 !important}
header#mdRoom .md-denpyo .filt-rail > *::after{display:none !important}
header#mdRoom .md-field{min-width:0 !important;width:100% !important;height:100% !important;display:grid !important;grid-template-rows:19px 30px !important;align-content:center !important;gap:2px !important}
header#mdRoom .md-field label,header#mdRoom .field label{
  display:flex !important;align-items:center !important;gap:4px !important;font-size:8px !important;line-height:1 !important;margin:0 !important;
  font-weight:900 !important;letter-spacing:0 !important;color:var(--x-ink) !important;opacity:1 !important;text-transform:uppercase !important;white-space:nowrap !important;overflow:hidden !important;
}
header#mdRoom .md-field label .cl-txt{display:inline !important;font:inherit !important;color:inherit !important;margin:0 !important;overflow:hidden !important;text-overflow:ellipsis !important}
.ops-field-icon{display:inline-grid !important;place-items:center !important;width:13px !important;height:13px !important;flex:0 0 13px !important;color:var(--x-red) !important}.ops-field-icon svg{display:block !important;width:100% !important;height:100% !important}
header#mdRoom .md-field label i.jp,header#mdRoom .field label i.jp{display:none !important}
header#mdRoom input,header#mdRoom select{
  width:100% !important;height:30px !important;border:1px solid rgba(49,61,76,.14) !important;border-radius:7px !important;
  background:#fff !important;box-shadow:0 2px 8px rgba(22,38,53,.07) !important;font:800 10.5px var(--x-sans) !important;
  color:#16181d !important;-webkit-text-fill-color:#16181d !important;padding:0 7px !important;
}
header#mdRoom select{font-size:9.5px !important;padding:0 4px !important;letter-spacing:0 !important}
header#mdRoom #fDispatcher{color:#16181d !important;-webkit-text-fill-color:#16181d !important}
header#mdRoom input::placeholder{color:rgba(22,24,29,.42) !important;-webkit-text-fill-color:rgba(22,24,29,.42) !important}
header#mdRoom input:focus,header#mdRoom select:focus{background:#fff !important;border-color:var(--x-red) !important;box-shadow:0 0 0 3px rgba(227,25,55,.12) !important;outline:none !important}
header#mdRoom .md-denpyo .md-row:not(.line){height:100% !important}
header#mdRoom .md-field label::before,header#mdRoom .md-field label::after{display:none !important}
/* --- Nút Refresh/TAF/Crew/Acc: hàng dưới của panel phải (neo theo header) --- */
header#mdRoom .filt-actions{
  position:absolute !important;top:120px !important;right:.68% !important;bottom:auto !important;left:auto !important;
  display:grid !important;grid-template-columns:repeat(5,1fr) !important;gap:6px !important;align-items:stretch !important;
  width:20.8% !important;height:44px !important;flex:none !important;padding:4px !important;border:1px solid var(--ops-panel-line) !important;border-radius:8px !important;margin:0 !important;z-index:20 !important;background:var(--ops-panel) !important;box-shadow:var(--ops-panel-shadow) !important;backdrop-filter:blur(14px) saturate(1.15) !important;
}
header#mdRoom .filt-actions .btn{
  height:100% !important;min-width:0 !important;padding:3px 2px !important;border:1px solid rgba(255,255,255,.96) !important;border-radius:9px !important;
  background:rgba(255,255,255,.96) !important;color:var(--x-ink) !important;-webkit-text-fill-color:var(--x-ink) !important;
  box-shadow:0 5px 13px rgba(22,38,53,.15),inset 0 1px 0 rgba(255,255,255,.96) !important;font:900 10.5px/1.05 var(--x-sans) !important;
  display:flex !important;flex-direction:column !important;align-items:center !important;justify-content:center !important;gap:3px !important;
  text-transform:uppercase !important;letter-spacing:0 !important;opacity:1 !important;cursor:pointer !important;
}
header#mdRoom .filt-actions .btn::before{display:block !important;content:attr(data-ico) !important;font:700 15px/1 var(--x-sans) !important;color:var(--x-red) !important}
header#mdRoom .filt-actions .btn::before,header#mdRoom #btnOfpCheck::before,header#mdRoom #aiFab::before{display:none !important}
header#mdRoom .filt-actions .ops-field-icon,header#mdRoom #btnOfpCheck .ops-field-icon,header#mdRoom #aiFab .ops-field-icon{width:18px !important;height:18px !important;flex:0 0 18px !important;color:var(--x-red) !important}
header#mdRoom .filt-actions #btnAcc .who{display:block !important;color:var(--x-ink) !important;-webkit-text-fill-color:var(--x-ink) !important;font:900 10.5px/1 var(--x-sans) !important}
header#mdRoom .filt-actions .btn:hover{background:var(--x-red) !important;border-color:var(--x-red) !important;color:#fff !important;-webkit-text-fill-color:#fff !important;transform:translateY(-2px) !important;box-shadow:0 8px 16px rgba(176,16,40,.28) !important}header#mdRoom .filt-actions .btn:hover .ops-field-icon{color:#fff !important}
header#mdRoom .filt-actions #btnAcc:hover .who{color:#fff !important;-webkit-text-fill-color:#fff !important}
header#mdRoom .filt-actions .btn:active{transform:translateY(1px) !important;box-shadow:0 2px 6px rgba(22,38,53,.16) !important}
/* --- GIỮA: Dispatch Board --- */
header#mdRoom .brand{
  display:none !important;
}
header#mdRoom .brand-txt{display:block !important;padding:0 !important;position:relative !important;text-align:center !important}
header#mdRoom .brand h1{position:relative !important;font-size:26px !important;line-height:1 !important;white-space:nowrap !important;text-transform:uppercase !important;color:#fff !important;-webkit-text-fill-color:#fff !important}
header#mdRoom .brand h1 .brand-board{color:#fff !important;-webkit-text-fill-color:#fff !important}
header#mdRoom .brand h1::before{display:none !important}
header#mdRoom .brand .sig{font-size:8px !important;white-space:nowrap !important;letter-spacing:.14em !important;color:#fff !important;-webkit-text-fill-color:#fff !important;opacity:.9 !important;margin-top:8px !important;text-transform:uppercase !important}
header#mdRoom .brand-vj{display:block !important;margin-top:4px !important;font-size:8px !important;font-weight:800 !important;letter-spacing:.18em !important;color:var(--x-yellow) !important;-webkit-text-fill-color:var(--x-yellow) !important;text-transform:uppercase !important}
/* --- BÊN PHẢI: panel nút trắng, 2 hàng 4 phím đỏ --- */
header#mdRoom .head-right{
  display:block !important;width:100% !important;height:100% !important;padding:0 !important;margin:0 !important;
  border:0 !important;background:transparent !important;box-shadow:none !important;backdrop-filter:none !important;
  position:absolute !important;inset:0 !important;z-index:18 !important;pointer-events:none !important;
}
header#mdRoom .hstat,header#mdRoom .crew-jobs,header#mdRoom .live-ops,header#mdRoom #ofpCheckStat,header#mdRoom #btnQuit{display:none !important}
header#mdRoom .head-ops,header#mdRoom .md-hang,header#mdRoom .quit-sohee{display:contents !important}
header#mdRoom #btnOfpCheck,header#mdRoom #aiFab,header#mdRoom .hdr-switch,header#mdRoom .theme-switch{
  position:absolute !important;top:78px !important;width:3.7% !important;height:36px !important;min-width:0 !important;
  margin:0 !important;padding:3px 2px !important;border-radius:9px !important;box-shadow:0 5px 13px rgba(22,38,53,.15),inset 0 1px 0 rgba(255,255,255,.96) !important;
  display:flex !important;flex-direction:column !important;align-items:center !important;justify-content:center !important;gap:3px !important;
  background:rgba(255,255,255,.96) !important;border:1px solid rgba(255,255,255,.96) !important;color:var(--x-ink) !important;-webkit-text-fill-color:var(--x-ink) !important;font:900 10px/1.05 var(--x-sans) !important;
  opacity:1 !important;pointer-events:auto !important;cursor:pointer !important;
}
header#mdRoom #btnOfpCheck{left:83.14% !important}
header#mdRoom .hdr-switch{left:87.07% !important;right:auto !important;transform:none !important;visibility:visible !important}
header#mdRoom .theme-switch{left:91.02% !important;right:auto !important;transform:none !important;visibility:visible !important}
header#mdRoom #aiFab{left:94.95% !important;right:auto !important}
header#mdRoom #btnOfpCheck{background:var(--x-red) !important;border-color:var(--x-red) !important;color:#fff !important;-webkit-text-fill-color:#fff !important;box-shadow:0 8px 18px rgba(176,16,40,.3),inset 0 1px 0 rgba(255,255,255,.22) !important}
header#mdRoom #btnOfpCheck .ops-field-icon{color:#fff !important}
header#mdRoom #btnOfpCheck small{display:none !important}
header#mdRoom #aiFab::before{content:"✦" !important;width:auto !important;height:auto !important;border-radius:0 !important;background:none !important;color:var(--x-red) !important;font-size:14px !important}
header#mdRoom #aiFab .n{font-size:10.5px !important;font-weight:900 !important;line-height:1.05 !important;color:var(--x-ink) !important;-webkit-text-fill-color:var(--x-ink) !important;text-transform:uppercase !important}header#mdRoom #aiFab .sub{display:none !important}
header#mdRoom #btnOfpCheck:hover,header#mdRoom #aiFab:hover,header#mdRoom .hdr-switch:hover,header#mdRoom .theme-switch:hover{background:var(--x-red) !important;color:#fff !important;-webkit-text-fill-color:#fff !important;transform:translateY(-2px) !important;box-shadow:0 6px 12px rgba(176,16,40,.2) !important}
header#mdRoom #btnOfpCheck:active,header#mdRoom #aiFab:active,header#mdRoom .hdr-switch:active,header#mdRoom .theme-switch:active{transform:translateY(2px) !important;box-shadow:0 1px 0 #8f1026 !important}
header#mdRoom .hdr-switch-lab.l,header#mdRoom .hdr-switch-ui,header#mdRoom .theme-switch-lab.l,header#mdRoom .theme-switch-paw{display:none !important}
header#mdRoom .hdr-switch::before,header#mdRoom .theme-switch::before{display:none !important}
header#mdRoom .hdr-switch .ops-field-icon,header#mdRoom .theme-switch .ops-field-icon{width:17px !important;height:17px !important;flex:0 0 17px !important;color:currentColor !important}
header#mdRoom .hdr-switch-lab.r,header#mdRoom .theme-switch-lab.r{display:block !important;position:static !important;width:auto !important;height:auto !important;margin:0 !important;padding:0 !important;clip:auto !important;clip-path:none !important;overflow:visible !important;white-space:nowrap !important;font-size:10.5px !important;font-weight:900 !important;line-height:1.05 !important;color:var(--x-ink) !important;-webkit-text-fill-color:var(--x-ink) !important;opacity:1 !important;text-transform:uppercase !important}
.aside-head{top:180px !important}
/* ---------- PHỤ ---------- */
.tag,.chk{border-radius:999px !important}
.hint,.note{color:var(--x-mute) !important}
::-webkit-scrollbar{width:10px;height:10px}
::-webkit-scrollbar-thumb{background:#C9CDD4 !important;border-radius:99px;border:2px solid #fff;background-clip:padding-box}
::-webkit-scrollbar-thumb:hover{background:var(--x-red) !important;background-clip:padding-box}
</style>`;

/* ===== TĂNG CỠ CHỮ: mọi tab trừ tab "Tạo KHB" =====
   Tab Tạo KHB (#wrapFplText + vùng ft*) giữ nguyên như cũ; mọi tab còn lại
   (Hiển thị chung, So sánh, Ver, Tự động tải, Công cụ, Check NOTAM, Check ATC,
   Giới hạn, Giao ca, Thiết lập file add, bản đồ NOTAM) dùng cỡ chữ lớn hơn,
   kể cả tên tab trên menu trái. */
const FONTUP = `<style id="fontup-skin">
.aside-head .mode,.modes .mode{font-size:16.5px !important;line-height:1.4 !important;font-weight:650 !important}
.aside-head .mode#mFplText,.modes .mode#mFplText{font-size:16.5px !important}
/* Menu trái: chữ + icon to hơn, các tab giãn cách thoáng hơn. */
.aside-head .modes{gap:7px !important}
.aside-head{width:282px !important}
.body{padding-left:294px !important}
.aside-head .mode,.modes .mode{padding:12px 12px !important;gap:12px !important}
.aside-head .mode::before,.modes .mode::before{width:22px !important;height:22px !important;-webkit-mask-size:22px !important;mask-size:22px !important;flex:0 0 22px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack){
  font-size:14px !important;
}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) table{font-size:13.5px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) thead th{font-size:12px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) tbody td{font-size:13.5px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) td .vd{font-size:12.5px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .btn{font-size:13px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .btn.small{font-size:13px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) button:not(.btn){font-size:13px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) label{font-size:13.5px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .chk{font-size:13.5px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) input,
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) select,
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) textarea{font-size:13.5px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .dim{font-size:13px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .tag{font-size:13px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) code{font-size:13px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .empty{font-size:13.5px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .diffhead{font-size:14px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .diffhead .rn,
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .diffhead .tail{font-size:12.5px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .difftbl{font-size:13px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .maprow{font-size:13.5px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .maprow code{font-size:12.5px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .cmpsum{font-size:13.5px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .nr-hero-copy p{font-size:13px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .nr-slogan{font-size:13.5px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .vfile-btn,
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .vfile-pick,
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .vfile-empty{font-size:13.5px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .tool-row .tlbl{font-size:13px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .nm-verdict h4{font-size:16px !important}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .nm-verdict .nm-vd-sub,
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .nm-verdict .nm-vd-empty,
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) .nm-verdict li{font-size:13.5px !important}
</style>`;

/* ===== DROPDOWN: danh sách chọn to chữ, dễ đọc =====
   Danh sách gốc do trình duyệt vẽ nên không chỉnh được khoảng cách dòng lẫn
   khung; phần này giữ nguyên <select> (mọi chỗ đọc .value / bắn onchange vẫn
   chạy) nhưng khi bấm thì tự vẽ danh sách riêng: chữ 15px, dòng cao 40px,
   khung bo góc có bóng, có ô tìm khi nhiều lựa chọn. */
const DROPDOWN = `<style id="dropdown-skin">
select:not([hidden]){font-size:14.5px !important;min-height:36px;padding-top:7px;padding-bottom:7px}
:is(#wrapGeneral,#wrapCompare,#wrapVer,#wrapFpl,#wrapTool,#wrapNotam,#wrapAtcCheck,#wrapLimits,#wrapHandover,#wrapNoticeRules,#wrapNmTrack) select:not([hidden]){font-size:14.5px !important}
.f-disp{flex:0 1 250px;min-width:170px;max-width:280px}
.f-disp select{font-size:15px !important}
.filt-rail .field select{font-size:14px !important}
/* Ô chọn ở đầu trang (DISPATCHER, Khung giờ) vốn bị ép 9.5px cho gọn —
   nay để 15px vì danh sách bật ra đã vẽ lại, không lo choáng chỗ. */
header#mdRoom select{font-size:15px !important;padding:0 8px !important;height:34px !important;letter-spacing:0 !important}
.tool-row select{font-size:14px !important;min-width:170px}
#ddPop{position:fixed;z-index:9999;box-sizing:border-box;max-width:min(520px,calc(100vw - 16px));
  background:var(--x-card,#fff);border:1px solid var(--x-line,#d7dbe4);border-radius:14px;
  box-shadow:0 18px 44px rgba(16,18,24,.22),0 2px 6px rgba(16,18,24,.10);
  padding:6px;color:var(--x-ink,#16181d);font-family:var(--x-sans,"IBM Plex Sans"),system-ui,sans-serif;
  overflow:hidden}
#ddPop[hidden]{display:none}
#ddPop .dd-hd{display:flex;align-items:baseline;justify-content:space-between;gap:10px;
  padding:4px 8px 6px;border-bottom:1px solid var(--x-line2,#eef0f3);margin-bottom:4px}
#ddPop .dd-tt{font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;
  color:var(--x-mute,#7a808c);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#ddPop .dd-ct{font-size:12px;font-weight:700;color:var(--x-red,#e31937);white-space:nowrap}
#ddPop .dd-q{display:block;box-sizing:border-box;width:100%;margin:0 0 4px;padding:9px 11px;
  font-size:15px;font-family:inherit;color:var(--x-ink,#16181d);background:var(--x-bg,#f4f5f7);
  border:1px solid var(--x-line,#e4e6ea);border-radius:10px;outline:none}
#ddPop .dd-q:focus{border-color:var(--x-red,#e31937);background:var(--x-card,#fff);
  box-shadow:0 0 0 3px rgba(227,25,55,.12)}
#ddPop .dd-q[hidden]{display:none}
#ddPop .dd-list{max-height:min(58vh,440px);overflow:auto;padding:2px}
#ddPop .dd-grp{padding:9px 10px 5px;font-size:11.5px;font-weight:800;letter-spacing:.09em;
  text-transform:uppercase;color:var(--x-mute,#7a808c)}
#ddPop .dd-row{display:flex;align-items:center;gap:9px;box-sizing:border-box;min-height:40px;
  padding:8px 10px;border-radius:10px;font-size:15px;line-height:1.35;cursor:pointer;
  color:var(--x-ink,#16181d)}
#ddPop .dd-row .dd-tx{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
#ddPop .dd-row .dd-ck{flex:0 0 20px;width:20px;text-align:center;font-size:15px;font-weight:900;
  color:var(--x-red,#e31937)}
#ddPop .dd-row.on{background:var(--x-red-50,#fff1f3);font-weight:800}
#ddPop .dd-row.on .dd-ck::before{content:"\\2713"}
#ddPop .dd-row.hi{background:var(--x-red,#e31937);color:#fff;font-weight:800}
#ddPop .dd-row.hi .dd-ck{color:#fff}
#ddPop .dd-row:hover{background:var(--x-red-100,#ffe1e6)}
#ddPop .dd-row.hi:hover{background:var(--x-red,#e31937)}
#ddPop .dd-none{padding:14px 10px;font-size:14px;color:var(--x-mute,#7a808c);text-align:center}
html.night #ddPop{background:#1c1c20;border-color:#5a3a48;color:#eee}
html.night #ddPop .dd-q{background:#2a1c22;color:#eee;border-color:#5a3a48}
html.night #ddPop .dd-row{color:#eee}
html.night #ddPop .dd-row.on{background:#3a2a30}
html.night #ddPop .dd-row:hover{background:#422f38}
html.night #ddPop .dd-row.hi{background:var(--x-red,#e31937);color:#fff}
/* Danh sách chuyến nâng cao (Check NOTAM): cùng cỡ chữ với dropdown mới */
#wrapNotam .nm-flt-menu button{font-size:14.5px !important;padding:9px 11px !important;min-height:38px !important}
#wrapNotam .toolbar2 #nmFltQ{font-size:14.5px !important;padding:9px 11px !important}
#wrapNotam .toolbar2 #nmFltBtn{font-size:14px !important;padding:8px 22px 8px 10px !important}
#wrapNotam .nm-flt-menu{border-radius:12px !important;box-shadow:0 18px 44px rgba(16,18,24,.22) !important}
</style>`;

const ddScript = `
(function(){
  var pop=null,qEl=null,listEl=null,ttEl=null,ctEl=null,cur=null,rows=[],items=[],act=-1;
  function ok(sel){
    if(!sel||sel.tagName!=='SELECT')return false;
    if(sel.multiple||sel.size>1||sel.disabled||sel.hidden)return false;
    var cs=getComputedStyle(sel);
    if(cs.display==='none'||cs.visibility==='hidden')return false;
    var r=sel.getBoundingClientRect();
    if(r.width<3||r.height<3)return false;
    return sel.options.length>0;
  }
  function build(){
    pop=document.createElement('div');pop.id='ddPop';pop.hidden=true;
    pop.innerHTML='<div class="dd-hd"><span class="dd-tt"></span><span class="dd-ct"></span></div>'
      +'<input class="dd-q" type="text" autocomplete="off" spellcheck="false" placeholder="G\\u1EE9 \\u0111\\u1EC3 t\\u00ECm\\u2026">'
      +'<div class="dd-list"></div>';
    document.body.appendChild(pop);
    qEl=pop.querySelector('.dd-q');listEl=pop.querySelector('.dd-list');
    ttEl=pop.querySelector('.dd-tt');ctEl=pop.querySelector('.dd-ct');
    qEl.addEventListener('input',function(){paint(qEl.value);});
  }
  function flat(sel){
    var out=[];
    (function walk(node){
      var k=node.children||[];
      for(var i=0;i<k.length;i++){
        var n=k[i];
        if(n.tagName==='OPTGROUP'){ if(!n.disabled){ out.push({grp:1,label:n.label}); walk(n); } }
        else if(n.tagName==='OPTION'){ if(!n.disabled || n.selected) out.push({opt:1,el:n,val:n.value,text:(n.textContent||'').replace(/\\s+/g,' ').trim()}); }
      }
    })(sel);
    return out;
  }
  function low(s){ return String(s||'').toLowerCase().replace(/\\s+/g,''); }
  function paint(filt){
    var f=low(filt);
    listEl.innerHTML='';items=[];act=-1;
    var keep=[],i,j,m;
    for(i=0;i<rows.length;i++){
      var r=rows[i];
      keep.push(r.opt ? (!f||low(r.text).indexOf(f)>=0) : false);
    }
    for(j=rows.length-1;j>=0;j--){
      if(rows[j].grp){
        var g=false;
        for(m=j+1;m<rows.length&&rows[m].grp===undefined;m++){ if(keep[m]){ g=true; break; } }
        keep[j]=g;
      }
    }
    var nOpt=0;
    for(i=0;i<rows.length;i++){
      if(!keep[i])continue;
      var rw=rows[i];
      if(rw.grp){
        var h=document.createElement('div');h.className='dd-grp';h.textContent=rw.label;
        listEl.appendChild(h);continue;
      }
      nOpt++;
      var d=document.createElement('div');
      var on=rw.el.selected;
      d.className='dd-row'+(on?' on':'');d.setAttribute('role','option');
      if(cur.id==='fDispatcher' && rw.val){
        var plus=document.createElement('button');plus.type='button';plus.className='btn dd-handover';
        var received=cmpHandoverHas(rw.val);
        plus.textContent=received?'−':'+';plus.setAttribute('aria-pressed',String(received));
        plus.setAttribute('aria-label',(received?'Bỏ giao ca ':'Nhận giao ca ')+rw.val);
        plus.title=(received?'Bỏ giao ca ':'Nhận giao ca ')+rw.val;
        plus.disabled=dspKey(rw.val)===dspKey(cur.value);
        (function(name,button){button.addEventListener('click',function(ev){
          ev.stopPropagation();cmpHandoverToggle(name);paint(qEl.value);
        });})(rw.val,plus);
        d.appendChild(plus);
      }
      var ck=document.createElement('span');ck.className='dd-ck';d.appendChild(ck);
      var tx=document.createElement('span');tx.className='dd-tx';tx.textContent=rw.text||'—';d.appendChild(tx);
      if(!on){
        try{
          var cs=getComputedStyle(rw.el),bg=cs.backgroundColor;
          if(bg&&bg!=='rgba(0, 0, 0, 0)'&&bg!=='transparent')d.style.backgroundColor=bg;
          if(cs.color)d.style.color=cs.color;
          if(cs.fontWeight&&cs.fontWeight!=='400'&&cs.fontWeight!=='normal')d.style.fontWeight=cs.fontWeight;
        }catch(e){}
      }
      (function(row,el){ el.addEventListener('click',function(){pick(row);}); })(rw,d);
      d.__i=i;
      listEl.appendChild(d);items.push(d);
    }
    if(!nOpt){
      var em=document.createElement('div');em.className='dd-none';em.textContent='Không tìm thấy lựa chọn nào';
      listEl.appendChild(em);
    }
    var s=-1;
    for(i=0;i<items.length;i++){ if(items[i].classList.contains('on')){ s=i; break; } }
    jump(s);
  }
  function jump(i){
    if(i<0)i=0;
    if(i>items.length-1)i=items.length-1;
    if(!items.length)i=-1;
    act=i;
    for(var k=0;k<items.length;k++)items[k].classList.toggle('hi',k===act);
    if(act>=0&&items[act].scrollIntoView)items[act].scrollIntoView({block:'nearest'});
  }
  function move(d){
    if(!items.length)return;
    var n=act<0?(d>0?0:items.length-1):act+d;
    if(n<0)n=0;
    if(n>items.length-1)n=items.length-1;
    jump(n);
  }
  function clean(l){
    try{
      var c=l.cloneNode(true);
      var x=c.querySelectorAll('i.jp,.ops-field-icon');
      for(var i=0;i<x.length;i++)x[i].parentNode.removeChild(x[i]);
      return (c.textContent||'').replace(/\\s+/g,' ').trim();
    }catch(e){ return (l.textContent||'').trim(); }
  }
  function labelOf(sel){
    try{
      if(sel.labels&&sel.labels.length)return clean(sel.labels[0]);
      var p=sel.previousElementSibling;
      if(p&&p.tagName==='LABEL')return clean(p);
      var w=sel.closest('.field');
      if(w){ var l=w.querySelector('label'); if(l)return clean(l); }
    }catch(e){}
    var t=sel.getAttribute('title')||'';
    return t.length>46?t.slice(0,46)+'\\u2026':t;
  }
  function open(sel){
    if(!pop)build();
    // Ô chọn nằm trong hộp thoại modal (top layer) thì danh sách phải nằm cùng
    // hộp thoại — để ở body sẽ bị che và không bấm được.
    var host=(sel.closest&&sel.closest('dialog[open]'))||document.body;
    if(pop.parentNode!==host)host.appendChild(pop);
    cur=sel;rows=flat(sel);
    ttEl.textContent=labelOf(sel);
    var n=0;for(var i=0;i<rows.length;i++)if(rows[i].opt)n++;
    ctEl.textContent=n+' lựa chọn';
    qEl.hidden=n<9;
    qEl.value='';
    paint('');
    pop.hidden=false;
    place();
    if(!qEl.hidden)qEl.focus();
  }
  function place(){
    if(!cur||!pop||pop.hidden)return;
    // Trang có thể đang bị thu nhỏ vừa màn (html[zoom]); đặt zoom ngược cho
    // khung danh sách để chữ hiện đúng cỡ, rồi mới tính chỗ đặt.
    var z=1;
    try{
      var ph=pop.parentNode,zf=function(el){ return parseFloat(getComputedStyle(el).zoom)||1; };
      z=zf(document.documentElement);
      if(ph&&ph!==document.body){
        z=(typeof ph.currentCSSZoom==='number'&&ph.currentCSSZoom>0)?ph.currentCSSZoom:z*zf(document.body)*zf(ph);
      }
    }catch(e){}
    pop.style.zoom=(z>0.05&&Math.abs(z-1)>0.001)?String(1/z):'';
    var r=cur.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight,m=8;
    if(r.bottom<m||r.top>vh-m){ close(); return; }
    var w=Math.max(r.width,260);
    w=Math.min(w,Math.max(220,vw-m*2));
    pop.style.width=w+'px';
    var x=Math.min(Math.max(m,r.left),Math.max(m,vw-w-m));
    pop.style.left=x+'px';
    var h=pop.offsetHeight;
    var y=r.bottom+6;
    if(y+h>vh-m&&r.top-(h+6)>m)y=r.top-h-6;
    pop.style.top=Math.max(m,y)+'px';
  }
  function close(){
    if(pop)pop.hidden=true;
    cur=null;rows=[];items=[];act=-1;
  }
  function pick(row){
    if(!cur||!row)return;
    var sel=cur,prev=sel.value;
    close();
    sel.value=row.val;
    try{ sel.focus({preventScroll:true}); }catch(e){}
    if(prev!==sel.value){
      try{
        sel.dispatchEvent(new Event('input',{bubbles:true}));
        sel.dispatchEvent(new Event('change',{bubbles:true}));
      }catch(e){}
    }
  }
  function onKey(e){
    if(!pop||pop.hidden)return;
    var k=e.key;
    if(k==='Escape'){ e.preventDefault(); var s=cur; close(); try{ if(s)s.focus(); }catch(x){} return; }
    if(k==='ArrowDown'){ e.preventDefault(); move(1); return; }
    if(k==='ArrowUp'){ e.preventDefault(); move(-1); return; }
    if(k==='Home'){ e.preventDefault(); jump(0); return; }
    if(k==='End'){ e.preventDefault(); jump(items.length-1); return; }
    if(k==='Enter'){
      e.preventDefault();
      if(items[act])pick(rows[items[act].__i]);
      else if(items.length)pick(rows[items[0].__i]);
      return;
    }
    if(k==='Tab'){ close(); }
  }
  document.addEventListener('mousedown',function(e){
    var t=e.target;
    if(pop&&!pop.hidden){
      if(pop.contains(t))return;
      var was=cur; close();
      // Bấm lại vào ô đang mở: chỉ đóng, không để trình duyệt bật danh sách cũ.
      if(t&&t.tagName==='SELECT'){
        e.preventDefault();
        if(t!==was&&ok(t)){ try{ t.focus({preventScroll:true}); }catch(x){} open(t); }
      }
      return;
    }
    if(t&&t.tagName==='SELECT'&&ok(t)){
      e.preventDefault();
      try{ t.focus({preventScroll:true}); }catch(x){}
      open(t);
    }
  },true);
  document.addEventListener('keydown',function(e){
    if(pop&&!pop.hidden){ onKey(e); return; }
    var t=e.target;
    if(t&&t.tagName==='SELECT'&&(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='Enter'||e.key===' '||e.key==='F4')){
      if(!ok(t))return;
      e.preventDefault();
      open(t);
    }
  },true);
  window.addEventListener('scroll',function(){ if(pop&&!pop.hidden)place(); },true);
  window.addEventListener('resize',function(){ if(pop&&!pop.hidden)close(); });
  document.addEventListener('click',function(e){
    if(!pop||pop.hidden)return;
    var t=e.target;
    if(t&&t.tagName==='SELECT'&&pop.contains(t))close();
  },true);
})();
`;

let cached: string | null = null;

const ATC_SKIN = `<style id="atc-result-skin">
/* The original review was z-index 50, below the 9999 hover/dropdown panels. */
#ftAtcModal{z-index:10080!important;isolation:isolate;box-sizing:border-box;pointer-events:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
#ftAtcModal:not(.open){display:none!important;visibility:hidden!important}
#ftAtcModal.open{display:flex!important;visibility:visible!important;pointer-events:auto!important}
#ftAtcModal>.sheet{position:relative;pointer-events:auto!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
#ftAtcModal .crew-foot{position:relative;z-index:1;display:flex;flex-wrap:wrap;align-items:center;gap:8px;pointer-events:auto!important}
#ftAtcModal .crew-foot button,#ftAtcClose{pointer-events:auto!important;touch-action:manipulation}
#ftAtcModal::before,#ftAtcModal::after,#ftAtcModal .sheet::before,#ftAtcModal .sheet::after{pointer-events:none!important}
html.atc-review-open .cmp-tip{visibility:hidden!important;pointer-events:none!important}
.cmp-tip:not(.on){display:none!important;visibility:hidden!important;pointer-events:none!important}
.cmp-tip.on{visibility:visible}
.taf-tip:not(.show){display:none!important;visibility:hidden!important;pointer-events:none!important}
html.atc-review-open .taf-tip{display:none!important;pointer-events:none!important}
html.night{--atc-paper:var(--atc-night-paper);--atc-stripe:var(--atc-night-stripe);--atc-hover:var(--atc-night-hover);--atc-ink:var(--atc-night-ink);--atc-line:var(--atc-night-line);--atc-missing:var(--atc-night-missing)}
#wrapAtcCheck #acTbl{border-collapse:separate;border-spacing:0;color:var(--atc-ink) !important}
#wrapAtcCheck #acTbl thead th{background:var(--atc-header) !important;color:var(--atc-on-color) !important;-webkit-text-fill-color:var(--atc-on-color) !important;border-color:var(--atc-header) !important;font-weight:800}
#wrapAtcCheck #acTbl tbody tr>td{background:var(--atc-paper) !important;color:var(--atc-ink) !important;-webkit-text-fill-color:var(--atc-ink) !important;border-bottom:1px solid var(--atc-line) !important;padding-top:7px;padding-bottom:7px;letter-spacing:0 !important}
#wrapAtcCheck #acTbl tbody tr:nth-child(even)>td{background:var(--atc-stripe) !important}
#wrapAtcCheck #acTbl tbody tr:hover>td{background:var(--atc-hover) !important}
#wrapAtcCheck #acTbl tbody tr>td:is(.ac-filed,.ac-true){background:var(--atc-success) !important;color:var(--atc-on-color) !important;-webkit-text-fill-color:var(--atc-on-color) !important;font-weight:800;text-shadow:none !important}
#wrapAtcCheck #acTbl tbody tr>td:is(.ac-false,.ac-cancelled){background:var(--atc-danger) !important;color:var(--atc-on-color) !important;-webkit-text-fill-color:var(--atc-on-color) !important;font-weight:800;text-shadow:none !important}
#wrapAtcCheck #acTbl tbody tr>td:is(.ac-departed,.ac-closed-op,.ac-na){background:var(--atc-warning) !important;color:var(--atc-warning-ink) !important;-webkit-text-fill-color:var(--atc-warning-ink) !important;font-weight:800;text-shadow:none !important}
#wrapAtcCheck #acTbl tbody tr>td.ac-closed{background:var(--atc-neutral) !important;color:var(--atc-on-color) !important;-webkit-text-fill-color:var(--atc-on-color) !important;font-weight:800}
#wrapAtcCheck #acTbl tbody tr>td:is(.ac-status,.ac-regchk,.ac-stdchk){text-align:center}
#wrapAtcCheck #acTbl tbody tr>td:is(.ac-reg,.ac-time,.ac-dof){font-weight:600}
#wrapAtcCheck #acTbl input[data-col="0"]{background:var(--atc-paper) !important;color:var(--atc-ink) !important;-webkit-text-fill-color:var(--atc-ink) !important;border-color:var(--atc-line) !important;letter-spacing:0 !important;font-weight:700}
#wrapAtcCheck #acTbl tbody tr.ac-has-flight>td:is(.ac-status,.ac-reg,.ac-regchk,.ac-time,.ac-stdchk,.ac-dof):empty::before{content:"- - - -";color:var(--atc-missing);-webkit-text-fill-color:var(--atc-missing);font-weight:600;white-space:nowrap}
</style>`;

// ==== MẪU THỬ (nháp): nút trong tab "Công cụ hỗ trợ" = nền đỏ, chữ trắng ====
// :not(#_) là mẹo tăng độ ưu tiên: nó luôn đúng với mọi phần tử nhưng
// được tính như một id, nên thắng được các quy định cũ có id/!important.
// Mọi quy định đều đóng trong #wrapTool nên tab khác và header giữ nguyên.
const BTNRED = `<style id="btn-red-skin">
#wrapTool{--x-red-solid:#E31937;--x-red-solid-d:#B01028}
/* 1. Mọi nút trong tab: đỏ đặc, chữ trắng */
#wrapTool .btn:not(#_):not(#_){
  background:var(--x-red-solid) !important;background-image:none !important;
  color:#fff !important;-webkit-text-fill-color:#fff !important;
  border-color:var(--x-red-solid) !important;
  box-shadow:0 1px 3px rgba(227,25,55,.26) !important;
}
/* 2. Chữ và biểu tượng bên trong nút cũng phải trắng */
#wrapTool .btn:not(#_):not(#_):not(#_) *,
#wrapTool .btn:not(#_):not(#_):not(#_) ::before,
#wrapTool .btn:not(#_):not(#_)::before{
  color:#fff !important;-webkit-text-fill-color:#fff !important;
}
#wrapTool .btn:not(#_):not(#_) svg,
#wrapTool .btn:not(#_):not(#_) svg *{stroke:currentColor !important}
/* 3. Rê chuột: đỏ đậm hơn */
#wrapTool .btn:not(#_):not(#_):hover:not(:disabled){
  background:var(--x-red-solid-d) !important;border-color:var(--x-red-solid-d) !important;
}
/* 4. Nút đang bật / đang chọn: cùng màu đỏ, thêm viền trắng trong để phân biệt */
#wrapTool .btn:is(.primary,.t-go,.act,.t-ok,.t-soft,.t-warn,.t-undo)[aria-pressed="true"]:not(#_):not(#_),
#wrapTool .btn[aria-pressed="true"]:not(#_):not(#_),
#wrapTool .btn.on:not(#_):not(#_){
  background:var(--x-red-solid) !important;border-color:var(--x-red-solid) !important;
  box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.6),0 1px 3px rgba(227,25,55,.26) !important;
}
/* 5. Nút đang tắt: vẫn đỏ chữ trắng, chỉ mờ đi cho dễ nhận */
#wrapTool .btn:not(#_):not(#_):disabled,
#wrapTool .btn:not(#_):not(#_)[disabled]{
  background:var(--x-red-solid) !important;border-color:var(--x-red-solid) !important;
  color:#fff !important;-webkit-text-fill-color:#fff !important;
  opacity:.45 !important;box-shadow:none !important;
}
</style>`;

// ==== Nút hành động chính trong tab FPL: nền đỏ chữ trắng (yêu cầu của người dùng) ====
// Extra autofill, Auto Rounding PLD, Get ATC convert, Checklist 2, FORM MNL,
// OFP check data, Tạo điện văn — cùng màu với các nút trong tab Công cụ hỗ trợ.
const BTNRED2 = `<style id="btn-red-skin-2">
#ftExtraFill:not(#_):not(#_),#ftPldRound:not(#_):not(#_),#ftAtcConvBtn:not(#_):not(#_),
#ftCkSaveBtn:not(#_):not(#_),#ftMnlBtn:not(#_):not(#_),#ftOfpRulesBtn:not(#_):not(#_),
#ftMsgBtn:not(#_):not(#_){
  --x-red-solid:#E31937;--x-red-solid-d:#B01028;
  background:var(--x-red-solid) !important;background-image:none !important;
  color:#fff !important;-webkit-text-fill-color:#fff !important;
  border-color:var(--x-red-solid) !important;
  box-shadow:0 1px 3px rgba(227,25,55,.26) !important;
}
#ftExtraFill:not(#_):not(#_):not(#_) *,#ftPldRound:not(#_):not(#_):not(#_) *,
#ftAtcConvBtn:not(#_):not(#_):not(#_) *,#ftCkSaveBtn:not(#_):not(#_):not(#_) *,
#ftMnlBtn:not(#_):not(#_):not(#_) *,#ftOfpRulesBtn:not(#_):not(#_):not(#_) *,
#ftMsgBtn:not(#_):not(#_):not(#_) *,
#ftExtraFill::before,#ftPldRound::before,#ftAtcConvBtn::before,#ftCkSaveBtn::before,
#ftMnlBtn::before,#ftOfpRulesBtn::before,#ftMsgBtn::before{
  color:#fff !important;-webkit-text-fill-color:#fff !important;
}
#ftExtraFill:not(#_):not(#_):hover:not(:disabled),#ftPldRound:not(#_):not(#_):hover:not(:disabled),
#ftAtcConvBtn:not(#_):not(#_):hover:not(:disabled),#ftCkSaveBtn:not(#_):not(#_):hover:not(:disabled),
#ftMnlBtn:not(#_):not(#_):hover:not(:disabled),#ftOfpRulesBtn:not(#_):not(#_):hover:not(:disabled),
#ftMsgBtn:not(#_):not(#_):hover:not(:disabled){
  background:var(--x-red-solid-d) !important;border-color:var(--x-red-solid-d) !important;
}
/* Auto Rounding PLD đang bật: cùng đỏ, viền trắng trong để phân biệt */
#ftPldRound[aria-pressed="true"]:not(#_):not(#_){
  background:var(--x-red-solid) !important;border-color:var(--x-red-solid) !important;
  box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.6),0 1px 3px rgba(227,25,55,.26) !important;
}
/* Đang bận / tắt: vẫn đỏ chữ trắng, chỉ mờ đi */
#ftExtraFill:not(#_):not(#_):disabled,#ftPldRound:not(#_):not(#_):disabled,
#ftAtcConvBtn:not(#_):not(#_):disabled,#ftCkSaveBtn:not(#_):not(#_):disabled,
#ftMnlBtn:not(#_):not(#_):disabled,#ftOfpRulesBtn:not(#_):not(#_):disabled,
#ftMsgBtn:not(#_):not(#_):disabled{
  background:var(--x-red-solid) !important;border-color:var(--x-red-solid) !important;
  color:#fff !important;-webkit-text-fill-color:#fff !important;
  opacity:.45 !important;box-shadow:none !important;
}
</style>`;

// ==== Skin điện thoại: CHỈ áp dụng khi màn hình < 820px ====
// Bản máy tính giữ nguyên 100%. Trên điện thoại: nút/ô nhập to hơn cho
// dễ bấm, khung dropdown bám theo màn hình, bảng cuộn ngang mượt.
const MOBILE = `<style id="mobile-skin">
@media (max-width:820px){
  html{-webkit-text-size-adjust:100%}
  body{overscroll-behavior-x:contain}
  /* Nút bấm & ô nhập đủ to cho ngón tay (sau khi zoom-fit 0.5, kích thước
     thực = giá trị CSS × 0.5, nên nhân đôi để chạm ~40px thật) */
  button,input[type="button"],input[type="submit"],select{
    min-height:34px;font-size:15px !important;
  }
  input[type="text"],input[type="number"],input[type="password"],textarea{
    font-size:15px !important;
  }
  /* Khung chọn (dropdown tùy biến) bám sát mép màn hình, chữ to */
  #ddPop{max-width:calc(100vw - 12px) !important;font-size:16px !important}
  /* Bảng KHB: cuộn ngang mượt, giữ thanh cuộn hiển thị */
  table{-webkit-overflow-scrolling:touch}
  /* Hộp thoại/modal không tràn màn hình */
  .modal,.dialog,[class*="popup"]{max-width:calc(100vw - 16px) !important}
}
</style>`;




const CMP_HEADER_SKIN = `<style id="cmp-header-skin">
#wrapCompare > #estBar{position:sticky;top:0;z-index:20;flex-shrink:0;display:flex;flex-wrap:nowrap;align-items:center;gap:8px!important;
  padding:8px 14px!important;background:#f8fafc!important;border-bottom:1px solid #e2e8f0!important;
  box-shadow:0 6px 14px -12px rgba(15,23,42,.35);overflow-x:auto;scrollbar-width:thin}
#estBar > *{flex-shrink:0}
#estBar > label.chk{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 12px!important;border:1px solid #e2e8f0;
  border-radius:10px;background:#fff;font-size:12px;font-weight:700;color:#334155;white-space:nowrap}
#estBar > label.chk input{accent-color:#E31937;width:15px;height:15px;margin:0}
#estBar > .btn{height:32px;padding:0 12px!important;border-radius:9px!important;font-size:12px!important;font-weight:700!important;
  white-space:nowrap;min-width:76px;justify-content:center}
#estBar > #estRefresh{min-width:84px}
#estBar #estStat[hidden]{display:inline-flex!important}
#estBar #estStat{display:inline-flex!important;align-items:center;gap:7px;height:32px;padding:0 12px;border-radius:10px;
  background:#fff;border:1px solid #e2e8f0;font:600 12px/1 'JetBrains Mono',monospace!important;color:#0f172a!important;
  white-space:nowrap;min-width:150px;max-width:300px;overflow:hidden;text-overflow:ellipsis}
#estBar #estStat::before{content:"EST";font:800 10px/1 system-ui,sans-serif;letter-spacing:.08em;color:#fff;background:#E31937;
  padding:4px 6px;border-radius:5px}
#estBar #estStat:empty::after{content:"chưa cập nhật";color:#94a3b8;font-weight:500}
#estBar #cmpFileBar{margin-left:auto}
#estBar .crew-using,#estBar #cmpVerBar{white-space:nowrap;max-width:360px;overflow:hidden;text-overflow:ellipsis}
</style>`;

const PLD_HOVER = `<style id="pld-hover-skin">
.pld-tip{position:fixed;z-index:10050;width:320px;border-radius:14px;background:#ffffff;color:#0f172a;border:1px solid #e2e8f0;box-shadow:0 18px 48px -12px rgba(15,23,42,.35);font:13px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;opacity:0;transform:translateY(-4px);transition:opacity .12s,transform .12s;pointer-events:none;overflow:hidden}
.pld-tip.on{opacity:1;transform:none}
.pld-tip .ph{padding:10px 14px;background:linear-gradient(135deg,#0f172a,#1e3a5f);color:#fff;display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.pld-tip .ph b{font-size:14px;letter-spacing:.02em}.pld-tip .ph span{font-size:11px;opacity:.8}
.pld-tip .pb{padding:10px 14px;display:grid;gap:8px}
.pld-tip .card{border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;background:#f8fafc}
.pld-tip .card.est{border-left:4px solid #7c3aed}.pld-tip .card.ofp{border-left:4px solid #0284c7}
.pld-tip .k{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#64748b}
.pld-tip .k i{font-style:normal;font-weight:600;text-transform:none;letter-spacing:0;color:#475569}
.pld-tip .big{font-size:20px;font-weight:800;font-variant-numeric:tabular-nums;margin-top:2px}
.pld-tip .sub{font-size:11.5px;color:#475569;font-variant-numeric:tabular-nums}
.pld-tip .dl{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:10px;font-weight:800}
.pld-tip .dl.ok{background:#dcfce7;color:#15803d}.pld-tip .dl.bad{background:#fee2e2;color:#b91c1c}.pld-tip .dl.n{background:#f1f5f9;color:#334155}
.pld-tip .dl em{font-style:normal;font-size:18px;font-variant-numeric:tabular-nums}
.pld-tip .muted{color:#94a3b8;font-weight:600}
</style>
<script>
(function(){
  var tip=null,cur=null;
  function n(v){return v==null||v===""||isNaN(Number(v))?"—":Number(v).toLocaleString("en-US");}
  function t(iso){if(!iso)return "";var d=new Date(iso);if(isNaN(d))return "";
    var p=function(x){return String(x).padStart(2,"0");};
    return p(d.getUTCDate())+"/"+p(d.getUTCMonth()+1)+" "+p(d.getUTCHours())+":"+p(d.getUTCMinutes())+"Z";}
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function build(sid){
    var w=(typeof W_CACHE!=="undefined"&&W_CACHE[sid])||null;
    var p=(typeof E_CACHE!=="undefined"&&E_CACHE[sid])||{};
    var f=(typeof flights!=="undefined"&&flights.find(function(x){return String(x.id)===String(sid);}))||{};
    var on=document.querySelector("#cmpPld")&&document.querySelector("#cmpPld").checked;
    var h='<div class="ph"><b>'+esc(f.callsign||"")+" "+esc(f.route||"")+'</b><span>STD '+esc(t(f.std))+'</span></div><div class="pb">';
    h+='<div class="card est"><div class="k">EST payload · Omni<i>'+(p.est_time?"cập nhật "+esc(t(p.est_time)):"")+'</i></div>';
    if(!on) h+='<div class="sub muted">Chưa bật "so PLD / EST"</div>';
    else if(p.est==null) h+='<div class="sub muted">'+esc(p.err||"Đang lấy EST…")+'</div>';
    else h+='<div class="big">'+n(p.est)+' kg</div><div class="sub">Khách '+n(p.pax)+' · Hành lý '+n(p.bag)+' · Cargo '+n(p.cargo)+(p.tare!=null?' · Tare '+n(p.tare):'')+'</div>'
      +'<div class="sub">'+esc(p.omni||"")+(p.omni_std?' (LT)':'')+'</div>';
    h+='</div><div class="card ofp"><div class="k">Payload OFP · FliteBrief<i>'+(f.plan_released_on?"REL "+esc(t(f.plan_released_on)):"")+'</i></div>';
    if(!w) h+='<div class="sub muted">Chưa có OFP</div>';
    else h+='<div class="big">'+n(w.pld)+' kg</div><div class="sub">'+(f.plan_no?"CFP "+esc(f.plan_no)+" · ":"")+'DOW '+n(w.dow)+'</div><div class="sub">ZFW '+n(w.zfw)+' / MZFW '+n(w.mzfw)+'</div>';
    h+='</div>';
    if(on&&w&&w.pld!=null&&p.est!=null){
      var v=Number(w.pld)-Number(p.est);
      h+='<div class="dl '+(v>0?"ok":v<0?"bad":"n")+'"><span>'+(v<0?"EST vượt PLD":"PLD − EST")+(Math.abs(v)>2000?" ⚠ > 2000":"")+'</span><em>'+(v>0?"+":"")+v.toLocaleString("en-US")+'</em></div>';
    }
    return h+'</div>';
  }
  function place(td){var r=td.getBoundingClientRect(),W=tip.offsetWidth,H=tip.offsetHeight;
    var x=r.right+8;if(x+W>innerWidth-8)x=Math.max(8,r.left-W-8);
    var y=Math.min(Math.max(8,r.top-10),innerHeight-H-8);tip.style.left=x+"px";tip.style.top=y+"px";}
  document.addEventListener("mouseover",function(e){
    var td=e.target&&e.target.closest&&e.target.closest('#cmpBody td[data-w="pld"]');
    if(td===cur)return;cur=td;
    if(!td){if(tip)tip.classList.remove("on");return;}
    if(td.title){td.dataset.tipT=td.title;td.removeAttribute("title");}
    if(!tip){tip=document.createElement("div");tip.className="pld-tip";document.body.appendChild(tip);}
    tip.innerHTML=build(td.dataset.sid);place(td);tip.classList.add("on");
  },true);
})();
</script>`;
const TOOL_HEADER_SKIN = `<style id="tool-header-skin">
#wrapTool #tlAddBrief,#wrapTool #mergePdfPick{display:none!important}
#wrapTool .tool-row{display:flex!important;align-items:center;gap:10px;flex-wrap:nowrap;padding:8px 12px!important;margin:0 0 8px!important;
  background:#fff!important;border:1px solid #e2e8f0!important;border-radius:12px!important;
  box-shadow:0 1px 2px rgba(15,23,42,.05)!important;overflow-x:auto;scrollbar-width:thin}
#wrapTool .tool-row > .tlbl{flex:0 0 104px;display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 10px!important;
  border-radius:8px!important;background:#0f172a!important;color:#fff!important;font:800 11px/1 system-ui,sans-serif!important;
  letter-spacing:.1em;text-transform:uppercase;border:0!important}
#wrapTool .tool-row > .tlbl::before{content:"";width:6px;height:6px;border-radius:50%;background:#E31937;box-shadow:0 0 0 3px rgba(227,25,55,.25)}
#wrapTool .tool-row .tg{display:flex!important;align-items:center;gap:6px;flex-wrap:nowrap;flex-shrink:0}
#wrapTool .tool-row .tg + .tg{padding-left:10px;border-left:1px solid #e2e8f0}
#wrapTool .tool-row .btn{height:30px;padding:0 12px!important;border-radius:8px!important;white-space:nowrap;flex-shrink:0;
  font-size:12px!important;font-weight:700!important;line-height:30px!important}
#wrapTool .tool-row select{height:30px;border-radius:8px;border:1px solid #e2e8f0;padding:0 8px;background:#f8fafc;font-size:12px}
#wrapTool .tool-row input[type=text],#wrapTool .tool-row input[type=number]{height:26px;border-radius:7px;border:1px solid #e2e8f0;background:#f8fafc}
#wrapTool .tool-row label.chk{display:inline-flex;align-items:center;gap:5px;white-space:nowrap;font-size:12px;font-weight:600;color:#334155}
#wrapTool .tool-row label.chk input{accent-color:#E31937}
#wrapTool #tlExportBrief{min-width:150px}
</style>`;

/* V 8.08 — hàng nút tab Flight Planning: một dải trắng phẳng, nút cùng cỡ có biểu tượng, nhóm cách nhau bằng vạch mảnh,
   trạng thái lưu thành nhãn nhỏ có chấm màu. Chỉ đổi hình thức; id/onclick của nút giữ nguyên. */
function khbBarIcon(id: string, d: string): string {
  const svg = "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='" + d + "'/%3E%3C/svg%3E";
  return `#wrapFplText > .toolbar2 #${id}::before{content:"";flex:none;width:14px;height:14px;background:currentColor;mask:url("data:image/svg+xml,${svg}") center/contain no-repeat}\n`;
}
const KHB_BAR_RED = '#ftExtraFill,#ftPldRound,#ftAtcConvBtn,#ftCkSaveBtn,#ftMnlBtn,#ftOfpRulesBtn,#ftMsgBtn';
const KHB_BAR_V2 = `<style id="khb-bar-v2">
#wrapFplText:not(#_) > .toolbar2{gap:10px 0!important;padding:10px 14px 12px!important;background:#fff!important;
  border-bottom:1px solid #e5e9f0!important;box-shadow:0 8px 16px -14px rgba(15,23,42,.3)!important}
#wrapFplText:not(#_) > .toolbar2 > .ft-tool-group{gap:6px!important;padding:0 12px 0 0!important;margin-right:12px;border:0!important;
  border-right:1px solid #e2e8f0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important}
#wrapFplText:not(#_) > .toolbar2 > .ft-tool-group:not(:has(.btn)),
#wrapFplText:not(#_) > .toolbar2 > .ft-tool-group[data-empty]{display:none!important}
#wrapFplText:not(#_) > .toolbar2 > .ft-tool-group[data-last]{border-right:0!important;margin-right:0;padding-right:0!important}
#wrapFplText:not(#_) > .toolbar2 .ft-tool-group .btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;
  height:34px!important;padding:0 13px!important;border-radius:9px!important;border:1px solid transparent!important;
  font-size:12.5px!important;font-weight:700!important;line-height:1!important;letter-spacing:.01em;
  transition:background-color .12s,border-color .12s,box-shadow .12s,transform .06s}
#wrapFplText:not(#_) > .toolbar2 .ft-tool-group .btn:active:not(:disabled){transform:translateY(1px)}
#wrapFplText:not(#_) > .toolbar2 .ft-tool-group .btn:focus-visible{outline:2px solid #0f172a;outline-offset:2px}
/* Nút phụ: nền trắng, viền xám, chữ đậm */
#wrapFplText:not(#_):not(#_):not(#_) > .toolbar2 .ft-tool-group .btn:not(:is(${KHB_BAR_RED},#ftExport,#ftClearBtn)){
  --tc:#0e7490;background:color-mix(in srgb,var(--tc) 8%,#fff)!important;background-image:none!important;border-color:color-mix(in srgb,var(--tc) 32%,#fff)!important;color:var(--tc)!important;
  -webkit-text-fill-color:var(--tc)!important;box-shadow:0 1px 1px rgba(15,23,42,.04)!important}
#wrapFplText:not(#_):not(#_):not(#_):not(#_) > .toolbar2 #ftEstLoad{--tc:#1d4ed8}
#wrapFplText:not(#_):not(#_):not(#_):not(#_) > .toolbar2 #ftTplBtn{--tc:#6d28d9}
#wrapFplText:not(#_):not(#_):not(#_):not(#_) > .toolbar2 #ftEzfwBtn{--tc:#b45309}
#wrapFplText:not(#_):not(#_):not(#_):not(#_) > .toolbar2 #ftPreviewBtn{--tc:#4338ca}
#wrapFplText:not(#_):not(#_):not(#_):not(#_) > .toolbar2 :is(#ftAtcBtn,#ftConvBtn){--tc:#0f766e}
#wrapFplText:not(#_):not(#_):not(#_) > .toolbar2 .ft-tool-group .btn:not(:is(${KHB_BAR_RED},#ftExport,#ftClearBtn)):hover:not(:disabled){
  background:color-mix(in srgb,var(--tc) 16%,#fff)!important;border-color:color-mix(in srgb,var(--tc) 60%,#fff)!important}
/* Nút đỏ: giữ màu thương hiệu, bỏ viền riêng */
:is(${KHB_BAR_RED}):not(#_):not(#_):not(#_){box-shadow:0 1px 2px rgba(176,16,40,.35)!important}
/* Xuất FPL.req: hành động chính của tab */
#wrapFplText:not(#_):not(#_):not(#_) > .toolbar2 #ftExport{background:#1d4ed8!important;background-image:none!important;border-color:#1d4ed8!important;
  color:#fff!important;-webkit-text-fill-color:#fff!important;padding:0 16px!important;box-shadow:0 2px 6px rgba(29,78,216,.32)!important}
#wrapFplText:not(#_):not(#_):not(#_) > .toolbar2 #ftExport:hover:not(:disabled){background:#1e40af!important;border-color:#1e40af!important}
/* Clear data: thao tác xoá, để nhẹ */
#wrapFplText:not(#_):not(#_):not(#_) > .toolbar2 #ftClearBtn{background:transparent!important;background-image:none!important;border-color:transparent!important;
  color:#b91c1c!important;-webkit-text-fill-color:#b91c1c!important;box-shadow:none!important}
#wrapFplText:not(#_):not(#_):not(#_) > .toolbar2 #ftClearBtn:hover:not(:disabled){background:#fef2f2!important;border-color:#fecaca!important}
#wrapFplText:not(#_) #ftPldRound{min-width:0}
${[['ftExtraFill','M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z'],['ftTplBtn','M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8'],['ftPldRound','M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],['ftClearBtn','M3 6h18 M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6 M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'],['ftExport','M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8 M16 6l-4-4-4 4 M12 2v13'],['ftEzfwBtn','M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M22 6l-10 7L2 6'],['ftAtcConvBtn','M17 1l4 4-4 4 M3 11V9a4 4 0 0 1 4-4h14 M7 23l-4-4 4-4 M21 13v2a4 4 0 0 1-4 4H3'],['ftCkSaveBtn','M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'],['ftMnlBtn','M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2 M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z'],['ftMsgBtn','M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z']].map(([id, d]) => khbBarIcon(id as string, d as string)).join("")}
/* Trạng thái */
#wrapFplText:not(#_) > .toolbar2 > .spacer{display:none!important}
#wrapFplText:not(#_) #ftStat{order:7;flex:1 1 0!important;width:auto!important;min-width:0;margin:0 10px 0 4px;text-align:right;
  font-size:12px;font-weight:600;color:#64748b;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#wrapFplText:not(#_) #ftKeepStatus{order:8;flex:none;display:inline-flex;align-items:center;gap:7px;height:28px;padding:0 11px;margin-right:8px;
  border-radius:999px;background:#f1f5f9;border:1px solid #e2e8f0;font-size:11.5px;font-weight:700;color:#475569;white-space:nowrap}
#wrapFplText:not(#_) #ftKeepStatus:empty{display:none}
#wrapFplText:not(#_) #ftKeepStatus::before{content:"";width:7px;height:7px;border-radius:50%;background:#f59e0b}
#wrapFplText:not(#_) #ftKeepStatus[data-state="ok"]{background:#f0fdf4;border-color:#bbf7d0;color:#166534}
#wrapFplText:not(#_) #ftKeepStatus[data-state="ok"]::before{background:#16a34a}
#wrapFplText:not(#_) #ftKeepStatus[data-state="warn"]{background:#fef2f2;border-color:#fecaca;color:#991b1b}
#wrapFplText:not(#_) #ftKeepStatus[data-state="warn"]::before{background:#dc2626}
#wrapFplText:not(#_) #ftCrewUse{order:9;height:28px;box-sizing:border-box;max-width:440px}
/* Hàng Dispatcher / EFB / DSP License */
#wrapFplText:not(#_) > .toolbar2 > label.ftdsp,#wrapFplText:not(#_) > .toolbar2 > .ftdsp{height:36px;margin-right:8px;border-radius:9px!important;
  border-color:#d5dbe5!important;background:#f8fafc!important;font-size:10.5px;letter-spacing:.08em;color:#64748b;transition:border-color .12s,box-shadow .12s}
#wrapFplText:not(#_) > .toolbar2 .ftdsp:focus-within{background:#fff!important;border-color:#0f172a!important;box-shadow:0 0 0 3px rgba(15,23,42,.08)}
/* Giao diện đêm */
html.night #wrapFplText:not(#_) > .toolbar2{background:#151922!important;border-bottom-color:#2a3140!important}
html.night #wrapFplText:not(#_) > .toolbar2 > .ft-tool-group{border-right-color:#2f3747!important}
html.night #wrapFplText:not(#_):not(#_):not(#_) > .toolbar2 .ft-tool-group .btn:not(:is(${KHB_BAR_RED},#ftExport,#ftClearBtn)){
  --tn:color-mix(in srgb,var(--tc) 45%,#fff);background:color-mix(in srgb,var(--tc) 24%,#1e2430)!important;border-color:color-mix(in srgb,var(--tc) 55%,#1e2430)!important;color:var(--tn)!important;-webkit-text-fill-color:var(--tn)!important}
html.night #wrapFplText:not(#_):not(#_):not(#_) > .toolbar2 .ft-tool-group .btn:not(:is(${KHB_BAR_RED},#ftExport,#ftClearBtn)):hover:not(:disabled){
  background:color-mix(in srgb,var(--tc) 38%,#1e2430)!important;border-color:color-mix(in srgb,var(--tc) 80%,#fff)!important}
html.night #wrapFplText:not(#_):not(#_):not(#_) > .toolbar2 #ftExport{background:#2563eb!important;border-color:#2563eb!important;color:#fff!important;-webkit-text-fill-color:#fff!important}
html.night #wrapFplText:not(#_):not(#_):not(#_) > .toolbar2 #ftClearBtn{color:#fca5a5!important;-webkit-text-fill-color:#fca5a5!important}
html.night #wrapFplText:not(#_):not(#_):not(#_) > .toolbar2 #ftClearBtn:hover:not(:disabled){background:#3b1418!important;border-color:#7f1d1d!important}
html.night #wrapFplText:not(#_) #ftStat{color:#94a3b8}
html.night #wrapFplText:not(#_) #ftKeepStatus{background:#1e2430;border-color:#3a4050;color:#cbd5e1}
html.night #wrapFplText:not(#_) #ftKeepStatus[data-state="ok"]{background:#12261a;border-color:#1f5a34;color:#86efac}
html.night #wrapFplText:not(#_) #ftKeepStatus[data-state="warn"]{background:#3b1418;border-color:#7f1d1d;color:#fca5a5}
html.night #wrapFplText:not(#_) > .toolbar2 > .ftdsp{background:#1e2430!important;border-color:#3a4050!important;color:#94a3b8}
</style>
<script id="khb-bar-v2-js">
/* Đánh dấu nhóm rỗng / nhóm cuối để vạch ngăn không thừa; nút được thêm muộn (FORM MNL, EZFW, TPL) nên theo dõi thay đổi. */
(function(){
  function mark(){
    var bar = document.querySelector("#wrapFplText > .toolbar2"); if(!bar) return;
    var groups = [].slice.call(bar.querySelectorAll(":scope > .ft-tool-group")), last = null;
    groups.forEach(function(g){
      var shown = [].some.call(g.querySelectorAll(".btn"), function(b){ return getComputedStyle(b).display !== "none"; });
      if(shown){ g.removeAttribute("data-empty"); last = g; } else g.setAttribute("data-empty", "");
      g.removeAttribute("data-last");
    });
    if(last) last.setAttribute("data-last", "");
    var st = document.getElementById("ftStat"); if(st) st.title = st.textContent || "";
  }
  function start(){
    var bar = document.querySelector("#wrapFplText > .toolbar2"); if(!bar) return;
    var t = 0; mark();
    new MutationObserver(function(){ clearTimeout(t); t = setTimeout(mark, 50); }).observe(bar, {childList:true, subtree:true});
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.addEventListener("load", mark);
})();
</script>`;

const KHB_HEADER_SKIN = `<style id="khb-header-skin">
#wrapFplText #ftAtcBtn{display:none!important}
#wrapFplText #ftCountLine{display:flex;align-items:center;gap:8px;margin:0!important;padding:8px 14px 0;
  background:#f8fafc;font:700 12px/1 'JetBrains Mono',monospace!important;color:#0f172a!important;letter-spacing:.04em;text-transform:uppercase}
#wrapFplText #ftCountLine::before{content:"";width:8px;height:8px;border-radius:50%;background:#E31937;box-shadow:0 0 0 3px rgba(227,25,55,.15)}
#wrapFplText > .toolbar2{position:sticky;top:0;z-index:20;flex-shrink:0;display:flex;flex-wrap:wrap;align-items:center;
  gap:8px 8px!important;padding:8px 14px 10px!important;background:#f8fafc!important;
  border-bottom:1px solid #e2e8f0!important;box-shadow:0 6px 14px -12px rgba(15,23,42,.35)}
#wrapFplText > .toolbar2::after{content:"";flex-basis:100%;height:0;order:5}
#wrapFplText > .toolbar2 > .ft-tool-group{order:1;flex-wrap:nowrap!important;flex-shrink:0;gap:3px!important;padding:3px!important;
  border-radius:10px!important;border:1px solid #e2e8f0!important;background:#fff!important}
#wrapFplText > .toolbar2 .ft-tool-group .btn{height:30px;padding:0 11px!important;border-radius:7px!important;white-space:nowrap;
  font-size:12px!important;font-weight:700!important;line-height:30px;flex-shrink:0}
#wrapFplText #ftPldRound{min-width:150px;text-align:center}
#wrapFplText #ftStat{order:2;flex:0 0 150px;width:150px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#64748b}
#wrapFplText > .toolbar2 > .spacer{order:3;flex:1 1 0;min-width:0}
#wrapFplText #ftCrewUse{order:4;flex-shrink:0;max-width:340px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#wrapFplText #ftCrewUse:empty{display:none}
#wrapFplText > .toolbar2 > label.ftdsp,#wrapFplText > .toolbar2 > .ftdsp{order:6;display:inline-flex;align-items:center;gap:8px;height:34px;
  padding:0 6px 0 12px!important;border-radius:10px!important;border:1px solid #e2e8f0!important;background:#fff!important;
  font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#475569;white-space:nowrap;flex-shrink:0}
#wrapFplText > .toolbar2 .ftdsp input{height:24px;border:0!important;border-left:1px solid #e2e8f0!important;border-radius:0!important;
  padding:0 8px!important;background:transparent!important;font:600 13px 'JetBrains Mono',monospace;color:#0f172a;outline:none;text-transform:none;letter-spacing:0}
#wrapFplText > .toolbar2 .ftdsp:focus-within{border-color:#E31937!important;box-shadow:0 0 0 3px rgba(227,25,55,.12)}
</style>`;

/* Bảng Tạo KHB (V 8.57): bảng dữ liệu phẳng trong thẻ bo góc — đầu bảng sáng có vạch đỏ thương hiệu,
   chỉ kẻ ngang + vạch ngăn giữa các nhóm cột, ô có cảnh báo/thay đổi thành nhãn bo tròn.
   Chỉ đổi trình bày; màu cảnh báo của từng ô (đổi tàu, giới hạn, PLD…) và cách gõ kiểu Excel giữ nguyên. */
const KHB_TABLE_MODERN = `<style id="khb-table-modern">
#wrapFplText{--khb-line:#E9EDF3;--khb-group:#D5DCE6;--khb-head:#F6F8FB;--khb-head-ink:#475569;--khb-hover:#F5F8FC;--khb-pick:#FFF6F7;--khb-brand:#E31937}
#wrapFplText > .tbl-wrap{margin:10px 14px 14px !important;border:1px solid #DDE3EC !important;border-radius:14px !important;
  background:#fff !important;box-shadow:0 1px 2px rgba(15,23,42,.04),0 16px 32px -22px rgba(15,23,42,.28) !important;overflow:auto !important}
#wrapFplText table.fttbl{width:2090px !important;font-size:14px !important;border-collapse:separate !important;border-spacing:0 !important}
#wrapFplText table.fttbl :is(th,td):nth-child(1){width:40px !important}
#wrapFplText table.fttbl :is(th,td):nth-child(3){width:250px !important}
#wrapFplText table.fttbl :is(th,td):nth-child(4){width:100px !important}
#wrapFplText table.fttbl :is(th,td):nth-child(5){width:108px !important}
#wrapFplText table.fttbl :is(th,td):nth-child(6){width:64px !important}
#wrapFplText table.fttbl :is(th,td):nth-child(7),#wrapFplText table.fttbl :is(th,td):nth-child(8){width:66px !important}
#wrapFplText table.fttbl :is(th,td):nth-child(9),#wrapFplText table.fttbl :is(th,td):nth-child(10),#wrapFplText table.fttbl :is(th,td):nth-child(11){width:76px !important}
#wrapFplText table.fttbl :is(th,td):nth-child(12),#wrapFplText table.fttbl :is(th,td):nth-child(13){width:244px !important}
#wrapFplText table.fttbl :is(th,td):nth-child(14){width:176px !important}
/* Đầu bảng: nền sáng, chữ nhỏ giãn đều, một vạch đỏ thương hiệu chạy ngang phía trên */
#wrapFplText table.fttbl thead th{
  height:40px !important;padding:2px 10px 0 !important;font-size:10.5px !important;font-weight:700 !important;letter-spacing:.09em !important;
  text-transform:uppercase !important;color:var(--khb-head-ink) !important;-webkit-text-fill-color:var(--khb-head-ink) !important;
  background:var(--khb-head) !important;background-image:none !important;
  border:0 !important;border-bottom:1px solid var(--khb-group) !important;box-shadow:inset 0 3px 0 var(--khb-brand) !important;
  vertical-align:middle !important;z-index:5 !important}
#wrapFplText table.fttbl thead th:nth-child(2){color:#0F172A !important;-webkit-text-fill-color:#0F172A !important}
#wrapFplText table.fttbl thead th:first-child{border-top-left-radius:13px !important}
#wrapFplText table.fttbl thead th:last-child{border-top-right-radius:13px !important}
/* Lưới: chỉ kẻ ngang; vạch dọc chỉ ngăn các nhóm cột (chuyến · tàu · chặng · giờ · tổ bay · đường bay · dự bị) */
#wrapFplText table.fttbl tbody td{padding:3px 4px !important;height:42px;border:0 !important;
  border-bottom:1px solid var(--khb-line) !important;font-size:14px;transition:background-color .12s}
#wrapFplText table.fttbl :is(th,td):is(:nth-child(3),:nth-child(6),:nth-child(8),:nth-child(11),:nth-child(13),:nth-child(17),:nth-child(20)){border-right:1px solid var(--khb-group) !important}
#wrapFplText table.fttbl tbody td:is(:nth-child(3),:nth-child(6),:nth-child(8),:nth-child(11),:nth-child(13),:nth-child(17),:nth-child(20)){border-right-color:var(--khb-line) !important}
#wrapFplText .fttbl tbody tr:nth-child(even) td{background:#fff}
#wrapFplText .fttbl tbody tr:hover td{background:var(--khb-hover)}
#wrapFplText .fttbl tbody tr:has(td:first-child input:checked) td{background:var(--khb-pick)}
#wrapFplText .fttbl tbody tr:has(td:first-child input:checked) td:first-child{box-shadow:inset 3px 0 0 var(--khb-brand)}
html:not(.tint):not(.night) #wrapFplText .fttbl tbody td.ft-pld-cell{background:#fff !important}
html:not(.tint):not(.night) #wrapFplText .fttbl tbody tr:hover td.ft-pld-cell{background:var(--khb-hover) !important}
html:not(.tint):not(.night) #wrapFplText .fttbl tbody tr:has(td:first-child input:checked) td.ft-pld-cell{background:var(--khb-pick) !important}
/* Ô nhập phẳng, chìm vào ô bảng */
#wrapFplText .fttbl :where(tbody input[type=text]){height:36px !important;line-height:36px !important;font-size:14.5px !important;
  padding:0 8px !important;border-radius:7px !important;border-color:transparent !important;background:transparent !important;
  font-variant-numeric:tabular-nums;letter-spacing:.01em;transition:border-color .12s,background-color .12s}
#wrapFplText .fttbl :where(tbody input[type=text]):hover{border-color:#CBD5E1 !important;background:#fff !important}
#wrapFplText .fttbl tbody input[type=text]:focus{border-color:transparent !important;background-color:#fff !important;box-shadow:none !important}
/* Thứ bậc chữ: số chuyến và chặng đậm nhất, ngày / giờ UTC / loại tàu nhẹ hơn (chỉ đổi độ đậm, không đổi màu theo bảng màu) */
#wrapFplText table.fttbl td:nth-child(2) input[type=text]{font-size:15.5px !important;font-weight:800 !important;letter-spacing:.02em}
#wrapFplText table.fttbl td:is(:nth-child(7),:nth-child(8),:nth-child(9)) input[type=text]{font-weight:700 !important}
#wrapFplText table.fttbl td:is(:nth-child(4),:nth-child(6),:nth-child(10),:nth-child(11),:nth-child(16),:nth-child(17)) input[type=text]:not([class*="ft-"]){font-weight:500 !important;opacity:.78}
#wrapFplText table.fttbl td:is(:nth-child(12),:nth-child(13),:nth-child(14)) input[type=text]:not([class*="ft-"]){font-weight:500 !important;letter-spacing:0}
/* Ô có thay đổi / cảnh báo / A330: nhãn bo tròn gọn, nằm giữa ô (màu do rule gốc quyết định) */
#wrapFplText table.fttbl tbody input[type=text]:is(.ft-chg,.ft-chg-fpl,.ft-chg-both,.ft-chg-ok,.ft-lim-crit,.ft-lim-warn,.ft-ac-a330),
#wrapFplText table.fttbl tbody :is(.ft-chg,.ft-chg-fpl,.ft-chg-both,.ft-chg-ok) > input[type=text]{
  height:30px !important;line-height:28px !important;border-radius:999px !important;border-width:1px !important;border-style:solid !important}
#wrapFplText .fttbl input[type=text].ft-chg,#wrapFplText .fttbl .ft-chg input[type=text]{-webkit-text-fill-color:#EA580C !important}
/* Mã ngắn, giờ, số: canh giữa cho thẳng cột */
#wrapFplText table.fttbl :is(th,td):is(:nth-child(4),:nth-child(5),:nth-child(6),:nth-child(7),:nth-child(8),:nth-child(9),:nth-child(10),:nth-child(11),:nth-child(15),:nth-child(16),:nth-child(17),:nth-child(18),:nth-child(19),:nth-child(20),:nth-child(21),:nth-child(22)){text-align:center !important}
#wrapFplText table.fttbl td:is(:nth-child(4),:nth-child(5),:nth-child(6),:nth-child(7),:nth-child(8),:nth-child(9),:nth-child(10),:nth-child(11),:nth-child(16),:nth-child(17),:nth-child(18),:nth-child(19),:nth-child(20),:nth-child(21),:nth-child(22)) input[type=text]{text-align:center !important;padding:0 4px !important}
/* Ô tick: vuông bo góc, đỏ thương hiệu khi chọn */
#wrapFplText table.fttbl input[type=checkbox]{appearance:none;width:18px !important;height:18px !important;margin:0;vertical-align:middle;cursor:pointer;
  border:1.5px solid #B8C2D0 !important;border-radius:5px !important;background:#fff center/12px 12px no-repeat;transition:background-color .12s,border-color .12s,box-shadow .12s}
#wrapFplText table.fttbl input[type=checkbox]:hover{border-color:var(--khb-brand)}
#wrapFplText table.fttbl input[type=checkbox]:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(227,25,55,.2)}
#wrapFplText table.fttbl input[type=checkbox]:checked{border-color:var(--khb-brand) !important;background-color:var(--khb-brand) !important;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='none' stroke='%23fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2.5 6.3l2.3 2.3 4.7-5'/%3E%3C/svg%3E") !important}
#wrapFplText table.fttbl input[type=checkbox]:indeterminate{border-color:var(--khb-brand) !important;background-color:var(--khb-brand) !important;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='none' stroke='%23fff' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M3 6h6'/%3E%3C/svg%3E") !important}
#wrapFplText table.fttbl td.ftperf{font-size:12px !important;line-height:1.45 !important;padding:7px 12px !important;vertical-align:middle !important;letter-spacing:.01em}
/* Dòng trống: để trắng như bảng tính, không rải dấu gạch */
#wrapFplText table.fttbl td.dimcell{color:transparent !important;-webkit-text-fill-color:transparent !important;user-select:none}
#wrapFplText .ft-pld-value{font-size:15px !important;line-height:22px !important}
html.night #wrapFplText{--khb-line:#2a303c;--khb-group:#3a4252;--khb-hover:#252d3b;--khb-pick:#2e222a}
html.night #wrapFplText > .tbl-wrap{background:#1b1f27 !important;border-color:#3a4050 !important}
html.night #wrapFplText .fttbl tbody td{background:#1b1f27}
html.night #wrapFplText .fttbl tbody tr:nth-child(even) td{background:#1b1f27}
html.night #wrapFplText .fttbl tbody tr:hover td{background:#252d3b !important}
html.night #wrapFplText .fttbl tbody input[type=text]:not([class*="ft-"]){color:#D7DEEA !important;-webkit-text-fill-color:#D7DEEA !important}
html.night #wrapFplText .fttbl tbody tr:has(td:first-child input:checked) td{background:#2e222a !important}
html.night #wrapFplText .fttbl :where(tbody input[type=text]):hover,html.night #wrapFplText .fttbl tbody input[type=text]:focus{border-color:#4a5468 !important;background-color:#232a36 !important}
html:is(.tint,.night) #wrapFplText{--khb-line:var(--theme-line);--khb-group:var(--theme-line)}
html:is(.tint,.night) #wrapFplText table.fttbl thead th{box-shadow:inset 0 3px 0 var(--theme-accent) !important;border-bottom-color:var(--theme-line) !important}
html:is(.tint,.night) #wrapFplText table.fttbl input[type=checkbox]:not(:checked):not(:indeterminate){background-color:var(--theme-paper);border-color:var(--theme-muted)}
/* Flight number is the entry point: keep a visible field even on empty rows. */
#wrapFplText table.fttbl #ftBody td:nth-child(2) input[type=text]{
  box-sizing:border-box;min-width:0;width:100%;border:1.5px solid var(--x-mute) !important;
  background:var(--x-card) !important;color:var(--x-khb-ink) !important;-webkit-text-fill-color:var(--x-khb-ink) !important;
  border-radius:6px !important;letter-spacing:0;box-shadow:0 1px 2px color-mix(in srgb,var(--x-ink) 8%,transparent) !important}
#wrapFplText table.fttbl #ftBody td:nth-child(2) input[type=text]::placeholder{
  color:var(--x-ink2) !important;-webkit-text-fill-color:var(--x-ink2) !important;opacity:1;font-size:12px;font-weight:500;letter-spacing:0}
#wrapFplText table.fttbl #ftBody td:nth-child(2) input[type=text]:hover{border-color:var(--khb-brand) !important}
#wrapFplText table.fttbl #ftBody td:nth-child(2) input[type=text]:focus{
  border-color:var(--khb-brand) !important;outline:2px solid var(--khb-brand) !important;outline-offset:1px;
  box-shadow:0 0 0 3px color-mix(in srgb,var(--khb-brand) 12%,transparent) !important}
</style>`;

/* Bảng Hiển thị chung + Công cụ hỗ trợ: cùng phong cách thẻ với bảng KHB
   (khung bo góc, đầu bảng đỏ chuyển sắc, dòng cao, sọc rất nhạt, hover hồng).
   Màu trạng thái dòng (done/fail/pending, dòng đang chọn) giữ nguyên. */
const TABLE_MODERN = `<style id="table-modern">
#wrapTool > .tbl-wrap,#wrapTool .tbl-wrap:has(> table.tooltbl){margin:12px 14px 14px !important;border:1px solid #E2E8F0 !important;border-radius:14px !important;
  background:#fff !important;box-shadow:0 1px 2px rgba(15,23,42,.04),0 8px 24px -12px rgba(15,23,42,.18) !important;overflow:auto !important}
#wrapGeneral.tbl-wrap{border:1px solid #E2E8F0 !important;border-radius:14px !important;background:#fff !important;
  box-shadow:0 1px 2px rgba(15,23,42,.04),0 8px 24px -12px rgba(15,23,42,.18) !important;overflow:auto !important}
:is(#wrapGeneral table.gtable,#wrapTool table.tooltbl) thead th{
  font-size:12.5px !important;font-weight:700 !important;letter-spacing:.05em !important;padding:13px 10px !important;
  background:#D7102B !important;background-image:linear-gradient(180deg,#E31937 0%,#C70F28 100%) !important;
  color:#fff !important;-webkit-text-fill-color:#fff !important;
  border:0 !important;border-right:1px solid rgba(255,255,255,.10) !important;border-bottom:0 !important;vertical-align:middle !important}
:is(#wrapGeneral table.gtable,#wrapTool table.tooltbl) thead th:first-child{border-top-left-radius:13px !important}
:is(#wrapGeneral table.gtable,#wrapTool table.tooltbl) thead th:last-child{border-top-right-radius:13px !important;border-right:0 !important}
#wrapGeneral table.gtable{font-size:13.5px !important}
#wrapGeneral table.gtable tbody td{padding:9px 10px !important;border-bottom:1px solid #EEF2F6 !important}
#wrapGeneral table.gtable tbody td:first-child{font-weight:700 !important;color:#0F172A}
#wrapGeneral table.gtable tbody tr{background:#fff}
#wrapGeneral table.gtable tbody tr:nth-child(even){background:#F8FAFC}
#wrapGeneral table.gtable tbody tr:hover{background:#FFF4F5;box-shadow:inset 3px 0 #E31937}
#wrapTool table.tooltbl{font-size:14px !important}
#wrapTool table.tooltbl tbody td{padding:7px 10px !important;border-bottom:1px solid #EEF2F6 !important;vertical-align:middle}
#wrapTool table.tooltbl tbody td:first-child{color:#94A3B8;font-weight:700;text-align:center;font-variant-numeric:tabular-nums}
#wrapTool table.tooltbl tbody tr:not(.done):not(.fail):not(.pending){background:#fff}
#wrapTool table.tooltbl tbody tr:nth-child(even):not(.done):not(.fail):not(.pending){background:#F8FAFC}
#wrapTool table.tooltbl tbody tr:hover{background:#FFF4F5;box-shadow:inset 3px 0 #E31937}
#wrapTool table.tooltbl input[type=text]{height:36px !important;font-size:14px !important;border-radius:9px !important;padding:0 10px !important;
  border-color:#E2E8F0 !important;transition:border-color .15s,box-shadow .15s}
#wrapTool table.tooltbl input[type=text]:hover{border-color:#CBD5E1 !important}
#wrapTool table.tooltbl input[type=text]:focus{border-color:#E31937 !important;box-shadow:0 0 0 3px rgba(227,25,55,.12) !important}
html.night #wrapTool .tbl-wrap,html.night #wrapGeneral.tbl-wrap{background:#1b1f27 !important;border-color:#3a4050 !important}
html.night :is(#wrapGeneral table.gtable,#wrapTool table.tooltbl) tbody td{border-bottom-color:#2a303c !important}
html.night #wrapGeneral table.gtable tbody td:first-child{color:#eeeae4}
html.night #wrapGeneral table.gtable tbody tr,html.night #wrapTool table.tooltbl tbody tr:not(.done):not(.fail):not(.pending){background:#18181c}
html.night #wrapGeneral table.gtable tbody tr:nth-child(even),html.night #wrapTool table.tooltbl tbody tr:nth-child(even):not(.done):not(.fail):not(.pending){background:#1e2430}
html.night :is(#wrapGeneral table.gtable,#wrapTool table.tooltbl) tbody tr:hover{background:#2a2230}
</style>`;

const KHB_RESULT_SKIN = `<style id="khb-result-skin">
#wrapFplText .fttbl :is(th,td):nth-child(15){width:76px!important;min-width:76px;max-width:76px}
#wrapFplText .fttbl :is(th,td):nth-child(16){width:100px!important;min-width:100px}
#wrapFplText .fttbl td.ft-pld-cell{padding:4px 2px!important;vertical-align:middle;background:var(--atc-paper)!important;letter-spacing:0}
.ft-pld-grid{display:grid;grid-template-columns:minmax(0,1fr);text-align:center;align-items:center}
.ft-pld-value{font-family:"IBM Plex Mono",monospace;font-variant-numeric:tabular-nums;font-size:13px;line-height:20px;font-weight:600;white-space:nowrap;color:var(--atc-ink)}
.ft-pld-input{width:100%;box-sizing:border-box;border:1px solid transparent;border-radius:6px;background:transparent;text-align:center;font:inherit;color:inherit;padding:1px 2px;outline:none}
.ft-pld-input:hover{border-color:var(--atc-line)}
.ft-pld-input:focus{border-color:var(--atc-accent,#2563eb);background:var(--atc-paper)}
.ft-pld-input.ft-pld-manual{border:2px solid var(--atc-danger)!important;color:var(--atc-danger)!important;-webkit-text-fill-color:currentColor!important;font-weight:800}
.ft-pld-input[data-empty="true"]{color:var(--atc-missing)}
.ft-pld-input.ft-pld-ok{color:var(--atc-success)!important;-webkit-text-fill-color:currentColor!important}
.ft-pld-input.ft-pld-bad{color:var(--atc-danger)!important;-webkit-text-fill-color:currentColor!important}
.ft-pld-difference{margin:5px 8px 0;text-align:center;font-size:10px;line-height:18px;font-weight:650;font-variant-numeric:tabular-nums;color:var(--atc-neutral);border-top:1px solid var(--atc-line);padding-top:3px}
.ft-pld-difference:empty{display:none}
.ft-pld-difference[data-tone="good"]{color:var(--atc-success)}
.ft-pld-difference[data-tone="bad"]{color:var(--atc-danger)}
.ft-pld-hi{animation:khb-payload-alert .85s ease-in-out infinite;font-weight:800}
@keyframes khb-payload-alert{50%{opacity:.5}}
@media(prefers-reduced-motion:reduce){.ft-pld-hi{animation:none;text-decoration:underline;text-decoration-thickness:2px}}
</style>`;


const FILE_CHECK_FN = `
function cmpFileCheckCell(f){
  const td = document.createElement("td");
  td.className = "bat-cell cmp-file-cell";
  if(!f){ td.textContent = "—"; return td; }
  const esc = v => String(v == null ? "" : v).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const a = f.attch || {};
  const items = a.items || [];
  const isVN = !!(f.dep && String(f.dep).toUpperCase().startsWith("VV"));
  const pib = !!f.has_pib, wx = !!f.has_wx;
  const okN = items.filter(m => m.state === "ok").length + (isVN ? (pib?1:0) + (wx?1:0) : 0);
  const total = items.length + (isVN ? 2 : 0);
  const wrong = (a.wrong_n || 0) > 0;
  const missing = total - okN - (a.wrong_n || 0);
  const full = total > 0 && okN === total;
  const soon = !full && fileDueSoon(f.std);
  const pct = total ? Math.round(100 * okN / total) : 0;
  const state = wrong ? "wrong" : soon ? "wrong" : (!full && total ? "miss" : "");
  if(!total){ td.textContent = "—"; return td; }
  td.appendChild(sysBat("att", pct, full, full ? "Đủ" : "Thiếu", state));
  const std = Date.parse(f.std || "");
  const mins = std ? Math.round((std - Date.now()) / 60000) : null;
  const badge = wrong ? ["bad", "⚠ SAI TÀU"] : soon ? ["bad", "⚠ ≤1H TỚI STD"] : full ? ["ok", "ĐỦ HỒ SƠ"] : ["warn", "THIẾU FILE"];
  const row = (ok, name, val) => '<div class="fc-row ' + ok + '"><span class="fc-ic">' + (ok === "ok" ? "✓" : ok === "bad" ? "⚠" : "✗") + '</span><span class="fc-n">' + esc(name) + '</span><b>' + esc(val) + '</b></div>';
  let h = '<div class="fc-tip"><div class="fc-head"><div><div class="fc-cs">' + esc(f.callsign || "") + '</div><div class="fc-sub">' + esc(f.route || "") + (std ? ' · STD ' + new Date(std).toISOString().slice(11,16) + 'Z' : '') + '</div></div><span class="fc-badge ' + badge[0] + '">' + badge[1] + '</span></div>';
  h += '<div class="fc-sec">File Notice add</div>';
  if(items.length) for(const m of items){
    const st = m.state === "ok" ? "ok" : m.state === "wrong" ? "bad" : "miss";
    h += row(st, (typeof attchLine === "function" ? attchLine(m) : (m.kind || "file")), st === "ok" ? "Có" : st === "bad" ? "Sai tàu" : "Thiếu");
  } else h += '<div class="fc-empty">Không có file Notice yêu cầu</div>';
  h += '<div class="fc-sec">PIB / WX</div>';
  if(isVN){ h += row(pib ? "ok" : "miss", "PIB (NOTAM)", pib ? "Đã có" : "Chưa có") + row(wx ? "ok" : "miss", "WX (thời tiết)", wx ? "Đã có" : "Chưa có"); }
  else h += '<div class="fc-empty">Sân đi nước ngoài (' + esc(f.dep || "?") + ') — không cần PIB/WX</div>';
  const why = [];
  if(wrong) why.push("Có " + a.wrong_n + " file gắn sai tàu " + (f.reg ? "(tàu đúng: " + f.reg + ")" : ""));
  if(soon) why.push(mins != null && mins >= 0 ? "Còn " + mins + " phút tới STD mà thiếu " + missing + " file" : "Đã qua STD mà còn thiếu " + missing + " file");
  if(why.length) h += '<div class="fc-alert">' + why.map(esc).join("<br>") + '</div>';
  h += '<div class="fc-foot"><div class="fc-bar"><i style="width:' + pct + '%"></i></div><span>' + okN + '/' + total + ' file · ' + pct + '%</span></div></div>';
  td.dataset.ctip = h;
  if(typeof cmpTipEnsure === "function") cmpTipEnsure();
  return td;
}
`;
const FILE_CHECK_CSS = `<style id="cmp-file-check">
.cmp-tip:has(.fc-tip){box-sizing:border-box;width:min(380px,calc(100vw - 24px))!important;padding:0!important;max-width:380px!important;overflow:hidden!important;background:#fff!important;color:#0f172a!important;border:1px solid #e2e8f0}
.fc-row .fc-n{color:#0f172a}.fc-row.miss .fc-n{color:#991b1b;font-weight:600}
.fc-tip{min-width:0;width:100%;font:13px/1.4 system-ui,sans-serif;color:#0f172a}
.fc-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 14px;background:linear-gradient(135deg,#f8fafc,#eef2ff);border-bottom:1px solid #e2e8f0;border-radius:10px 10px 0 0}
.fc-cs{font-weight:800;font-size:15px;letter-spacing:.02em}.fc-sub{font-size:11.5px;color:#64748b}
.fc-badge{font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;white-space:nowrap}
.fc-badge.ok{background:#16a34a;color:#fff}.fc-badge.warn{background:#fee2e2;color:#b91c1c}.fc-badge.bad{background:#dc2626;color:#fff;animation:att-wrong-blink .85s infinite}
.fc-sec{padding:8px 14px 3px;font-size:10.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#4f46e5}
.fc-row{display:flex;align-items:center;gap:8px;padding:4px 14px}
.fc-row .fc-n{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fc-ic{width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;flex:none}
.fc-row.ok .fc-ic{background:#dcfce7;color:#15803d}.fc-row.ok b{color:#15803d}
.fc-row.miss .fc-ic{background:#fee2e2;color:#b91c1c}.fc-row.miss b{color:#b91c1c}
.fc-row.bad .fc-ic{background:#dc2626;color:#fff}.fc-row.bad b{color:#dc2626}
.fc-empty{padding:3px 14px;color:#94a3b8;font-size:12px;font-style:italic}
.fc-alert{margin:8px 14px 0;padding:7px 10px;border-radius:8px;background:#fef2f2;border-left:3px solid #dc2626;color:#991b1b;font-weight:600;font-size:12px}
.fc-foot{display:flex;align-items:center;gap:10px;padding:10px 14px;margin-top:8px;border-top:1px solid #e2e8f0;font-size:12px;color:#475569;font-weight:600}
.fc-bar{flex:1;height:6px;border-radius:3px;background:#e2e8f0;overflow:hidden}.fc-bar i{display:block;height:100%;background:linear-gradient(90deg,#22c55e,#16a34a)}
.cmptbl td.cmp-file-cell{text-align:center}
</style>`;
async function page(): Promise<string> {
  if (cached) return cached;
  const raw = (await import("@/tool/page.html?raw")).default as string;
  cached = patchCmpDspFastPage(patchCmpBatchPage(patchCmpValidationPage(patchKhbCrewSyncPage(patchKhbPayloadPage(patchFlightIdentityPage(patchAccountMemoryPage(patchFlightRefreshPage(raw))))))))
    .replace('</head>', KHB_RESULT_SKIN + KHB_HEADER_SKIN + CMP_HEADER_SKIN + TOOL_HEADER_SKIN + KHB_TABLE_MODERN + TABLE_MODERN + '</head>')
    .replace('function ftFltInput(value, index, flight){\n  const inp = document.createElement("input");', 'function ftFltInput(value, index, flight){\n  const inp = document.createElement("input");\n  inp.setAttribute("aria-label", "Số chuyến bay dòng " + (index + 1));')
    .replace('</body>', PLD_HOVER + '</body>')
    // V 6.08: CFP time cell shows OFP STA (UTC) under STD instead of local time.
    .replace(`  if(r.std_excel){
    const lt = document.createElement("span");
    lt.className = "v lt";
    lt.textContent = r.std_excel + " LT";`, `  if(r.sta){
    const lt = document.createElement("span");
    lt.className = "v lt";
    lt.textContent = "STA " + r.sta + "Z";
    td.appendChild(lt);
    td.title = "STD " + r.std + "Z · STA " + r.sta + "Z (OFP/FliteBrief, UTC)"
      + (r.std_excel ? "\\nExcel " + (r.std_excel_src || "STD") + ": " + r.std_excel + " LT" : "");
  }else if(false){
    const lt = document.createElement("span");
    lt.textContent = "";`)
    // V 6.07: one PLD column = OFP payload + (PLD−EST) delta; EST/Δ columns hidden.
    .replace(`      td.appendChild(mk("span", "v n", NUM(w.pld)));
      if(w.dow)`, `      td.appendChild(mk("span", "v n", NUM(w.pld)));
      td.appendChild(mk("span", "pld-d", ""));
      setTimeout(function(){ paintDelta(sid); }, 0);
      if(w.dow)`)
    .replace(`  td.appendChild(wrap);
  td.title = (v > 0
    ? "còn dư "`, `  td.appendChild(wrap);
  const pd = document.querySelector('#cmpBody td[data-w="pld"][data-sid="' + sid + '"] .pld-d');
  if(pd){ pd.innerHTML = ""; const c = wrap.cloneNode(true); pd.appendChild(document.createTextNode(" (")); pd.appendChild(c); pd.appendChild(document.createTextNode(")")); }
  td.title = (v > 0
    ? "còn dư "`)
    .replace('</head>', '<style>.cmptbl thead th:nth-child(18),.cmptbl thead th:nth-child(19),.cmptbl td[data-w="est"],.cmptbl td[data-w="delta"]{display:none!important}.cmptbl td[data-w="pld"]{white-space:nowrap}.cmptbl .pld-d{margin-left:4px}</style></head>')
    .replace('el.textContent = (d.total != null ? d.total + " chuyến · " : "") + hm\n    + (d.added', 'el.title = "Payload EST (Omni) cập nhật lúc " + t.toLocaleString("vi-VN");\n  el.textContent = "EST cập nhật " + hm; void 0\n    + (d.added')
    // The embedded source stays intact; account fixes belong in this shim.
    // Team default accounts (Omni/AviWeb/OpsCore) always show a masked password.
    .replace('id="acOmniPass" placeholder="(giữ nguyên nếu để trống)"', 'id="acOmniPass" value="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" data-mask="1" placeholder="nhập mật khẩu"')
    .replace('id="acAviwebPass" placeholder="(giữ nguyên nếu để trống)"', 'id="acAviwebPass" value="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" data-mask="1" placeholder="nhập mật khẩu"')
    .replace(/id="acOpscorePass" placeholder="[^"]*"/, 'id="acOpscorePass" value="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" data-mask="1" placeholder="nhập mật khẩu"')
    .replace('      const hasPw = Boolean(info.has_password);', '      const hasPw = Boolean(info.has_password) || ((kind === "omni" || kind === "aviweb" || kind === "opscore") && (!info.username || info.username === AC_DEF_USER[kind]));')
    .replace('      $("#ac"+pf+"Pass").value = "";', `      pin.type = "password";
      pin.dataset.saved = "1";
      pin.dataset.mask = "1";
      pin.value = AC_MASK;
      pin.placeholder = "nhập mật khẩu";
      const savedEye = pin.parentNode.querySelector(".aceye");
      if(savedEye) savedEye.textContent = "👁";`)
    .replace('  fetch("/api/credentials").then(r => r.json()).then(d => {', '  return fetch("/api/credentials").then(r => r.json()).then(d => {')
    .replace('    acRefresh();\n  }catch(e){', '    await acRefresh();\n  }catch(e){')
    .replace('</head>', `<style>
#accModal{zoom:calc(var(--taf-read-scale,1) * var(--account-body-scale,1));padding:18px 8px}
#accModal .sheet{max-width:880px;width:100%;max-height:85vh;max-height:85dvh;display:flex;flex-direction:column;flex-shrink:0}
#accModal .sheet-head{flex-shrink:0}
#accModal .sheet-head h3{font-size:22px !important;line-height:1.35}
#accModal .sheet-body{padding:16px;min-height:0;overflow-y:auto;overscroll-behavior-y:contain;touch-action:pan-y;scrollbar-gutter:stable}
#accModal .accard{padding:13px;margin-bottom:12px}
#accModal .accard .top{gap:9px;flex-wrap:wrap}
#accModal .accard .top b{font-size:18px !important;line-height:1.35}
#accModal .accard .top .use,#accModal .achint,#accModal .acwarn{font-size:14.5px !important;line-height:1.5;overflow-wrap:anywhere}
#accModal .field label{font-size:14px !important;line-height:1.4;letter-spacing:0 !important;text-transform:none !important}
#accModal input{font-size:16.5px !important;min-height:40px;padding:8px 11px;min-width:0}
#accModal .acpw{min-width:0}
#accModal .acpw input{padding-right:44px;width:100%}
#accModal .aceye{font-size:19px !important;width:34px;height:34px}
#accModal .acmsg,#accModal .accaps{font-size:14px !important;line-height:1.4}
#accModal .btn.small{font-size:15px !important;min-height:36px;padding:7px 14px}
#accModal .acgrid{gap:11px}
#accModal .acfoot{flex-wrap:wrap;gap:9px}
@media(max-width:700px){#accModal .acgrid{grid-template-columns:minmax(0,1fr)}#accModal .sheet-body{padding:12px}}
</style></head>`)
    // Structured special limits (rules/aircraft groups) shared with the server checker.
    .replace('function limBlankAc(){', specialRulesScript.replace(/^export /gm, '') + '\nfunction limBlankAc(){')
    .replace('function paintLimitWarns(td, warns){', `function limitDisplayWarns(warns, f){
  if(!f) return warns || [];
  const route = String(f.route || "").split(/[-/ ]+/).filter(Boolean);
  const sector = {reg:f.reg, ac:f.ac_type || f.ac, dep:f.dep_icao || f.dep || route[0], dest:f.dest_icao || f.arr_icao || f.dest || f.arr || route[1]};
  let out = (warns || []).slice();
  (limData.special || []).filter(r => r.rule === "ONLY_ACS_APTS").forEach(row => {
    out = out.filter(w => !(w.check === "special" && (String(w.text || "").includes(srRuleLabel(row.rule)) || (row.note && String(w.text || "").includes(row.note)))));
    out.push(...srOnlyAircraftDisplay(row, sector, srGroups));
  });
  return out;
}
function paintLimitWarns(td, warns, f){
  warns = limitDisplayWarns(warns, f);`)
    .replaceAll('paintLimitWarns(td[6], warns);', 'paintLimitWarns(td[6], warns, f);')
    .replaceAll('paintLimitWarns(cell, warns);', 'paintLimitWarns(cell, warns, f);')
    .replace('return warns.some(w => (w.severity || "") === "critical") ? "critical" : "warning";', 'return warns.some(w => w.severity === "critical") ? "critical" : warns.some(w => w.severity !== "success") ? "warning" : "success";')
    .replace('s.className = "lim-bang " + (sev === "critical" ? "crit" : "warn");\n  s.textContent = "!";', 's.className = "lim-bang " + (sev === "critical" ? "crit" : sev === "success" ? "ok" : "warn");\n  s.textContent = sev === "success" ? "✓" : "!";')
    .replace('box.className = "lim-tip";', 'box.className = "lim-tip" + (w.severity === "success" ? " lim-pass" : "");')
    .replace('const tag = (w && w.severity || "") === "critical" ? "⚠ VI PHẠM: " : "• ";', 'const tag = (w && w.severity || "") === "critical" ? "⚠ VI PHẠM: " : w && w.severity === "success" ? "✓ " : "• ";')
    .replace('function srSyncText(row){', 'function srSyncText(row){')
    .replace('srRuleLabel(row.rule) + (row.note ? " — " + row.note : "")', '(row.rule === "ONLY_ACS_APTS" ? "Chỉ các tàu đã chọn được bay đến sân bay " + srAptLabel(row.apts) : srRuleLabel(row.rule)) + (row.note ? " — " + row.note : "")')
    .replace('function repaintLimitCells(ids){\n  const idset = new Set(ids);', 'function repaintLimitCells(ids){\n  const idset = new Set(ids);\n  try{ document.querySelectorAll("#cmpBody td[data-cmp-lim-sid]").forEach(c => { if(!idset.has(c.dataset.cmpLimSid) && !idset.has(Number(c.dataset.cmpLimSid))) return; const r = ((lastCmp && lastCmp.table) || []).find(x => String(x.sector_id) === c.dataset.cmpLimSid); const lf = r && cmpActionFlight(r); if(lf) paintLimitWarns(c, lf.limit_warns || [], lf); }); }catch(_){}')
    .replace('  if(mode === "limits") limRender();', '  if(mode === "limits") limRender();\n  repaintLimitCells(flights.map(f => f.id));')
    .replace('  if(typeof limRender === "function") limRender();', '  if(typeof limRender === "function") limRender();\n  repaintLimitCells(flights.map(f => f.id));')
    .replace('</head>', '<style>.lim-bang.ok{color:var(--vj-dark-ink);border-radius:50%;background:var(--vj-green)}.lim-bang.ok::before{display:none}.taf-tip .lim-pass .lim-tip-head,.taf-tip .lim-pass .lim-tip-rule{color:var(--hover-success)!important}</style></head>')
    // TAF cells show only the sun/storm icon: no green/red status fill behind it in any table or theme.
    .replace('</head>', '<style>html .vd.taf-wx,html .cmptbl .vd.taf-wx,html.night .vd.taf-wx,html.night .cmptbl .vd.taf-wx,html.tint.night .cmptbl .vd.taf-wx{background:transparent !important;border:0 !important;padding:0 !important;box-shadow:none}html .vd.taf-wx.taf-flash{box-shadow:0 0 0 0 rgba(192,54,44,.55)}</style></head>')
    // Shared pilot formatting for KHB load/pick/edit/export; source names remain intact.
    .replace('function ftCrewLabel(person){', khbPilotNameScript.replace('export function', 'function') + '\nfunction ftCrewLabel(person){')
    .replace('if(person && person.label) return String(person.label);', 'if(person && person.label) return limitKhbPilotName(person.label);')
    .replace('return ((person && person.id) ? person.id + " " : "") + ((person && person.name) || "");', 'return limitKhbPilotName(((person && person.id) ? person.id + " " : "") + ((person && person.name) || ""));')
    .replace('st.cptText = cpt ? ftCrewLabel(cpt).trim() : (f.cpt || "");', 'st.cptText = limitKhbPilotName(cpt ? ftCrewLabel(cpt) : f.cpt);')
    .replace('st.foText = fo ? ftCrewLabel(fo).trim() : (f.fo || "");', 'st.foText = limitKhbPilotName(fo ? ftCrewLabel(fo) : f.fo);')
    .replace('  const td = document.createElement("td");\n  td.className = "ftflt";\n  if(list.length >= 2){', '  st[key] = limitKhbPilotName(st[key]);\n  const td = document.createElement("td");\n  td.className = "ftflt";\n  if(list.length >= 2){')
    .replace('inp.addEventListener("input", function(){ st[key] = inp.value; });\n  td.appendChild(inp);\n  return ftPack(td);\n}\nfunction ftTafPlace', 'inp.addEventListener("input", function(){ st[key] = inp.value; });\n  inp.addEventListener("change", function(){ st[key] = limitKhbPilotName(inp.value); inp.value = st[key]; });\n  td.appendChild(inp);\n  return ftPack(td);\n}\nfunction ftTafPlace')
    .replace('    const typedCpt = String(st.cptText || "").trim().match', '    st.cptText = limitKhbPilotName(st.cptText);\n    st.foText = limitKhbPilotName(st.foText);\n    const typedCpt = String(st.cptText || "").trim().match')
    // Keep a dispatcher-picked duplicate sector: same id, then full route+ETD; never fall back to the first duplicate.
    .replace('    const nf = same.find(c => c.dep === f.dep) || same[0];', `    const nrm = v => String(v == null ? "" : v).trim().toUpperCase();
    const nf = same.find(c => String(c.id) === String(f.id))
      || same.find(c => nrm(c.dep) === nrm(f.dep) && nrm(c.arr) === nrm(f.arr) && nrm(c.etd) === nrm(f.etd))
      || (same.filter(c => nrm(c.dep) === nrm(f.dep) && nrm(c.arr) === nrm(f.arr)).length === 1 ? same.find(c => nrm(c.dep) === nrm(f.dep) && nrm(c.arr) === nrm(f.arr)) : null)
      || (same.length === 1 ? same[0] : null);`)
    .replace('function ftPickMate(index, id){', 'function ftPickMate(index, id){\n  setTimeout(() => { try{ ftKeepSave(); }catch(_){} }, 0);')
    // A new workbook invalidates both the lookup catalogue and selected KHB rows.
    .replace('if(fplText && !ftCatalog.length) ftLoad();', 'if(fplText) ftLoad();')
    .replace('async function ftLoad(){', `let ftCrewRevision = 0;
let ftKeep = null;
function ftSnap(){
  return ftRows.map(f => f ? {f: f, edit: ftEdit[f.id] ? JSON.parse(JSON.stringify(ftEdit[f.id])) : null} : null);
}
function ftRemap(snap){
  const norm = v => String(v == null ? "" : v).trim().toUpperCase();
  const key = (f, n) => [f.flt, f.date, f.dep, f.arr, f.etd].slice(0, n).map(norm).join("|");
  const used = new Set();
  const out = [];
  for(const k of Object.keys(ftEdit)) delete ftEdit[k];
  snap.forEach((s, i) => {
    if(!s) return;
    let hit = null;
    const candidates = ftCatalog.filter(c => !used.has(c.id) && key(c, 4) === key(s.f, 4));
    const exact = candidates.filter(c => key(c, 5) === key(s.f, 5));
    hit = exact.length === 1 ? exact[0] : candidates.length === 1 ? candidates[0] : null;
    if(!hit) return;
    used.add(hit.id);
    // Keep the prior source fields until ftApplyCrewDiff compares them with the
    // fresh catalogue; replacing them here hides changes behind saved edits.
    out[i] = Object.assign({}, s.f, {id: hit.id});
    if(s.edit) ftEdit[hit.id] = s.edit;
  });
  ftRows = out;
}
function ftCrewChanged(){
  ftCrewRevision++;
  // Keep the dispatcher's rows: remember them and re-match after the new Crewlist loads.
  if(ftRows.some(Boolean)) ftKeep = ftSnap();
  ftCatalog = [];
  ftRender();
  $("#ftStat").textContent = "Crewlist đã thay đổi — đang nạp dữ liệu mới…";
  ftLoad();
}
async function ftLoad(){
  const revision = ftCrewRevision;`)
    .replace('    ftCatalog = d.flights || [];', `    if(revision !== ftCrewRevision) return;
    const next = d.flights || [];
    const signature = rows => JSON.stringify(rows.map(f => [f.id, f.flt, f.date, f.dep, f.arr, f.etd, f.reg]));
    if(!ftKeep && ftCatalog.length && signature(ftCatalog) !== signature(next) && ftRows.some(Boolean)) ftKeep = ftSnap();
    ftCatalog = next;
    if(ftKeep){ const snap = ftKeep; ftKeep = null; ftRemap(snap); }`)
    // Flight count line above the KHB buttons.
    .replace('function ftRender(){', `function ftCountLine(){
  const g = $("#ftTaxiBtn") && $("#ftTaxiBtn").closest(".ft-tool-group");
  const bar = g && g.parentElement;
  if(!bar) return;
  let el = document.getElementById("ftCountLine");
  if(!el){
    el = document.createElement("div");
    el.id = "ftCountLine";
    el.style.cssText = "font:700 13px/1.4 'JetBrains Mono',monospace;color:var(--x-khb-ink,#1E3A8A);margin:0 0 4px 2px";
    bar.parentElement.insertBefore(el, bar);
  }
  let n = 0;
  for(let i = 0; i < ftRows.length; i++) if(ftRows[i]) n++;
  for(const k in ftBlank){ const b = ftBlank[k]; if(b && String(b.flt || "").trim() && !ftRows[+k]) n++; }
  el.textContent = "Tổng: " + n + " chuyến";
}
function ftRender(){
  setTimeout(ftCountLine, 0);`)
    // Crewlist uploads can renumber rows: send flight identity, not just the row ID.
    .replace('body: JSON.stringify({ids: ids})', 'body: JSON.stringify({ids: ids, rows: ftRows.filter(Boolean).map(f => ({id:f.id, flt:f.flt, date:f.date, dep:f.dep, arr:f.arr, etd:f.etd}))})')
    .replace('specs.push({id: f.id, talt:', 'specs.push({id: f.id, flt: f.flt, date: f.date, dep: f.dep, arr: f.arr, etd: f.etd, plan_date: st.date || "", talt:')
    // Sửa tay ô NGÀY (delay qua nửa đêm) thì đối chiếu lại TAF theo ngày mới.
    .replace('if(key === "talt" || key === "alt1" || key === "alt2" || key === "dep" || key === "arr"){', 'if(key === "talt" || key === "alt1" || key === "alt2" || key === "dep" || key === "arr" || key === "date"){')
    // Airport hover stays bound even before TAF arrives and reads current cell values.
    .replace('function ftWatchTaf(el, pack){', 'function ftWatchTaf(el, source){\n  const pack = typeof source === "function" ? source() : source;')
    .replace('  if(!el || !pack) return;\n  const segs = pack.segments || [];', '  if(!el) return;\n  const segs = (pack && pack.segments) || [];')
    .replace('  const raw = pack.raw || pack.why || "";\n  if(!segs.length && !raw) return;\n  const meta = [pack.code, pack.role, pack.when].filter(Boolean).join(" ");\n  el.addEventListener("mouseenter", ev => showTafTip(ev, meta, segs, raw));', `  let hovering = false;
  el.addEventListener("mouseleave", () => { hovering = false; });
  el.addEventListener("mouseenter", async ev => {
    hovering = true;
    const paint = p => showTafTip(ev, p ? [p.code, p.role, p.when].filter(Boolean).join(" ") : "TAF", (p && p.segments) || [], (p && (p.raw || p.why)) || "Chưa có TAF cho sân này; bấm TAF để cập nhật.");
    const current = () => typeof source === "function" ? source() : source;
    if(current()){ paint(current()); return; }
    showTafTip(ev, "TAF", [], "Đang lấy TAF…");
    try {
      if(!window.__ftTafPending) window.__ftTafPending = ftBindTaf(false, true).finally(() => { window.__ftTafPending = null; });
      await window.__ftTafPending;
      if(hovering && el.isConnected) paint(current());
    } catch(err) {
      if(hovering && el.isConnected) showTafTip(ev, "TAF", [], err.message || "Không tải được TAF; bấm TAF để thử lại.");
    }
  });`)
    .replace('ftWatchTaf(td, ftTafPlace(st, st[key], "ETA"));', 'ftWatchTaf(td, () => ftTafPlace(st, st[key], "ETA"));')
    .replace('ftWatchTaf(depCell, ftTafPlace(st, st.dep, "ETD"));', 'ftWatchTaf(depCell, () => ftTafPlace(st, st.dep, "ETD"));')
    .replace('ftWatchTaf(arrCell, ftTafPlace(st, st.arr, "ETA"));', 'ftWatchTaf(arrCell, () => ftTafPlace(st, st.arr, "ETA"));')
    .replace('async function ftBindTaf(fill){', 'async function ftBindTaf(fill, hoverOnly){')
    // Chỉ đối chiếu lại TAF khi dữ liệu thật sự đổi: nhớ chữ ký specs sau lần
    // chạy thành công, bỏ qua các lần gọi lặp (blur/hover) với cùng dữ liệu.
    .replace('  if(!specs.length) return;', '  if(!specs.length) return;\n  const tafSig = JSON.stringify(specs);\n  if(!fill && window.__ftTafSig === tafSig) return;')
    .replace('  const active = document.activeElement;', '  window.__ftTafSig = tafSig;\n  const active = document.activeElement;')
    // Blur chỉ chạy lại khi giá trị ô thật sự thay đổi, không phải cứ rời ô là chạy.
    .replace('    inp.addEventListener("blur", function(){ ftBindTaf(false).catch(function(){}); });', '    let v0 = inp.value;\n    inp.addEventListener("focus", function(){ v0 = inp.value; });\n    inp.addEventListener("blur", function(){ if(inp.value !== v0) ftBindTaf(false).catch(function(){}); });')
    // Bấm nút TAF tải bản mới: xoá chữ ký cache để lần đối chiếu kế chạy lại thật.
    .replace('    ftBindTaf(false).catch(function(){});\n    const n = tafLastIds.length;', '    window.__ftTafSig = null;\n    ftBindTaf(false).catch(function(){});\n    const n = tafLastIds.length;')
    .replace('    if(fill){ $("#ftStat").textContent = d.error; alert(d.error); }\n    return;', '    if(fill){ $("#ftStat").textContent = d.error; alert(d.error); }\n    if(hoverOnly) throw new Error(d.error);\n    return;')
    .replace('  if(!ftApplying) ftRender();\n  if(fill){', '  if(!ftApplying && !hoverOnly) ftRender();\n  if(fill){')
    // Name each flight that could not be matched to TAF and why.
    .replace('      + " · TAF " + (d.taf_count || 0) + " sân";', '      + " · TAF " + (d.taf_count || 0) + " sân"\n      + ((d.missed_list || []).length ? " — " + d.missed_list.join(" · ") : "");\n    $("#ftStat").title = (d.missed_list || []).join("\\n");')
    // FPL watcher polls every 10s: only re-diff when the watcher reports a new
    // ver pair, or when the newest pair differs from the table already shown.
    .replace('  if(old === fplVerApplied.old && neu === fplVerApplied.new){\n    paintVerBang(ver);\n    return;\n  }', '  const verSig = old + "\\0" + neu;\n  if(verSig === window.__fplVerSig || (old === fplVerApplied.old && neu === fplVerApplied.new)){\n    paintVerBang(ver);\n    return;\n  }\n  window.__fplVerSig = verSig;')
    .replace('  if(mode === "version" && $("#vOld").value && $("#vNew").value\n     && $("#vOld").value !== $("#vNew").value) vRun();', '  if(mode === "version" && $("#vOld").value && $("#vNew").value\n     && $("#vOld").value !== $("#vNew").value\n     && !(vLast && vLast._pair === $("#vOld").value + "\\0" + $("#vNew").value && $("#vBody").querySelector("tr"))) vRun();')
    // Summary comes from the original per-flight verdict pipeline, never raw map hits.
    .replace(/\/\/ Tóm tắt cả ca quốc nội:[\s\S]*?(?=function nmPaintVerdict\(\))/, '')
    .replace(/    let fleet = \(nmData && nmData\.fleet_verdict\) \|\| null;\s*if\(fleet && !\(fleet\.sections \|\| \[\]\)\.length\)\{[\s\S]*?\n    \}/, '    const fleet = (nmData && nmData.fleet_verdict) || null;')
    .replace('    if(rwy.length && !ad.length && status === "clear") status = "wait";', '    if(rwy.length) status = "risk";')
    .replace('function nmBuildVerdict(){', () => `const nmAssessedVerdict = ${assessedVerdict.toString()};\nfunction nmBuildVerdict(){`)
    .replace('    if(graded.size){', '    if(graded.size && !v.tracked){')
    .replace('  const tracked = !!(nmTrackData && String(tf.id || "") === id);', '  const tracked = !!(nmTrackData && String(tf.id || "") === id);\n  if(tracked && nmTrackData.verdict && (nmTrackData.verdict.sections || []).length){\n    const current = nmTrackData.tuned ? nmAssessedVerdict(nmTrackData.verdict, nmTrackData.places || [], nmClassifyEffect) : nmTrackData.verdict;\n    return Object.assign({}, current, {callsign:f.callsign, dep:f.dep, dest:f.dest});\n  }')
    .replace(/\/\* ===== Checklist F-017 ===== \*\/[\s\S]*?(?=\$\("#ftMsgBtn"\)\.onclick)/, () => 'const CK_EDTO_TEMPLATE_URL = '+JSON.stringify(checklistEdtoAsset.url)+';\n'+checklistScript + '\nconst FORM_MNL_TEMPLATE_URL = '+JSON.stringify(formMnlAsset.url)+';\nconst FORM_MNL_SIG_URL = '+JSON.stringify(mnlSigAsset.url)+';\n'+formMnlScript+'\n')
    .replace(/\s*<button type="button" class="btn small" id="ftLicBtn"[^>]*>DSP License<\/button>/, '')
    .replace('KHOUXAAF /OU=KHOUXAAF/O=AFTN/";', 'KHOUXAAF /OU=KHOUXAAF/O=AFTN/PRMD=K/ADMD=ICAO/C=XX/";')
    .replace('  $("#afDef").value=localStorage.getItem(K.def)??DEF_DEFAULT;', `  $("#afDef").value=(localStorage.getItem(K.def)??DEF_DEFAULT).split(/\\r?\\n/).map(line => /^KHOUXAAF\\s+\\/OU=KHOUXAAF\\/O=AFTN\\/\\s*$/i.test(line.trim()) ? "KHOUXAAF /OU=KHOUXAAF/O=AFTN/PRMD=K/ADMD=ICAO/C=XX/" : line).join("\\n");`)
    .replace(/<textarea id="afDef"[^>]*><\/textarea>/, `<textarea id="afDef" hidden></textarea><div class="af-default-scroll"><table id="afDefTable" aria-label="Địa chỉ AFTN mặc định"><colgroup><col class="af-code-col"><col></colgroup><thead><tr><th>CODE</th><th>ĐỊA CHỈ AFTN</th></tr></thead><tbody id="afDefRows"></tbody></table></div>`)
    .replace('  $("#afBook").value=localStorage.getItem(K.book)??BOOK_DEFAULT;', `  const suppliedBook = ${JSON.stringify(aftnAddresses)};
  const savedBook = localStorage.getItem(K.book);
  const customBook = savedBook && savedBook !== BOOK_DEFAULT ? savedBook : "";
  const customCodes = new Set(parse(customBook).map(row => row[0]));
  $("#afBook").value = localStorage.getItem("aftn.book.replaced") === "1" && savedBook !== null ? savedBook : customBook ? customBook + "\\n" + suppliedBook.split(/\\r?\\n/).filter(line => !customCodes.has(line.split(/\\s+/)[0])).join("\\n") : suppliedBook;`)
    .replace(/<textarea id="afBook"[^>]*><\/textarea>/, `<textarea id="afBook" hidden></textarea><div class="af-book-scroll"><table id="afBookTable" aria-label="Danh bạ AFTN"><colgroup><col class="af-code-col"><col></colgroup><thead><tr><th>CODE</th><th>ĐỊA CHỈ AFTN</th></tr></thead><tbody id="afBookRows"></tbody></table></div>`)
    .replace('<div style="font-size:12px;opacity:.8">Dán từ Excel 2 cột (CODE + địa chỉ). Tự lưu trên máy này.</div>', `<div class="af-add-area"><label for="afAddCode">THÊM DÒNG (nhập tay)</label><div class="af-add-row"><input id="afAddCode" maxlength="8" spellcheck="false" autocomplete="off" aria-label="CODE mới" placeholder="CODE"><input id="afAddAddr" spellcheck="false" autocomplete="off" aria-label="Địa chỉ AFTN mới" placeholder="/CN=…/OU=…/O=…/PRMD=…/ADMD=ICAO/C=XX/"><button type="button" class="btn small" id="afAddBtn">＋ Thêm dòng</button></div><div id="afAddStatus" role="status"></div></div><div class="af-paste-area"><label for="afBookPaste">DÁN DANH BẠ MỚI (thay toàn bộ)</label><textarea id="afBookPaste" spellcheck="false" aria-label="Dán danh bạ AFTN mới" placeholder="CODE&#9;ĐỊA CHỈ AFTN"></textarea><div id="afBookPasteStatus" role="status"></div></div>`)
    .replace('<label>File FPL (chọn thư mục hoặc nhiều file)<br>', '<label hidden>')
    .replace('<div><b>Nội dung FPL tìm được</b>', '<div hidden>')
    .replace('</body>', `<style>
      #afBook[hidden],#afDef[hidden]{display:none!important}
      .af-default-scroll{max-height:260px;overflow:auto;border:1px solid var(--x-line);background:var(--x-card)}
      .af-book-scroll{height:420px;overflow:auto;border:1px solid var(--x-line);background:var(--x-card)}
      .af-add-area{margin-top:10px;color:var(--x-ink)}
      .af-add-area label{display:block;font-weight:700;margin-bottom:6px}
      .af-add-row{display:grid;grid-template-columns:116px minmax(0,1fr) auto;gap:8px;align-items:center}
      .af-add-row input{box-sizing:border-box;width:100%;height:34px;padding:4px 8px;font-family:var(--x-mono);font-size:13px;border:1px solid var(--x-line);border-radius:6px;background:var(--x-card)!important;color:var(--x-ink)!important}
      .af-add-row input:focus{outline:2px solid var(--x-red);outline-offset:-1px}
      #afAddCode{text-transform:uppercase}
      #afAddBtn{height:34px;white-space:nowrap;font-weight:700}
      #afAddStatus{min-height:20px;font-size:13px;margin-top:4px;color:#16a34a;font-weight:600}
      #afAddStatus.bad{color:#c00}
      #afBookTable tr.af-row-new td{background:color-mix(in srgb,#16a34a 18%,var(--x-card))!important}
      .af-paste-area{margin-top:10px;color:var(--x-ink)}
      .af-paste-area label{display:block;font-weight:700;margin-bottom:6px}
      #afBookPaste{width:100%;height:100px;resize:vertical;font-family:var(--x-mono);border:1px solid var(--x-line);background:var(--x-card)!important;color:var(--x-ink)!important;-webkit-text-fill-color:var(--x-ink)!important}
      #afBookPasteStatus{min-height:22px;font-size:13px;color:var(--x-ink)}
      #afBookTable,#afDefTable{width:100%;table-layout:fixed;border-collapse:collapse;font-family:var(--x-mono)}
      #afBookTable .af-code-col,#afDefTable .af-code-col{width:116px}
      #afBookTable th,#afDefTable th{position:sticky;top:0;z-index:1;background:var(--x-bg)!important;color:var(--x-ink)!important;-webkit-text-fill-color:var(--x-ink)!important;text-align:left;padding:8px;border-bottom:1px solid var(--x-line)}
      #afBookTable td,#afDefTable td{padding:6px 8px;border-bottom:1px solid var(--x-line2);border-right:1px solid var(--x-line);vertical-align:top;color:var(--x-ink)!important;-webkit-text-fill-color:var(--x-ink)!important;background:var(--x-card)!important;font-size:13px!important;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}
      #afBookTable td:focus,#afDefTable td:focus{outline:2px solid var(--x-red);outline-offset:-2px}
      #wrapAftn>div:nth-child(2){grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important}
      #wrapAftn label:has(#afFl){display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-size:16px;font-weight:800;letter-spacing:.06em;color:var(--x-ink);-webkit-text-fill-color:var(--x-ink)}
      #wrapAftn #afFl{box-sizing:border-box!important;width:240px!important;min-height:68px!important;font-size:34px!important;font-weight:800!important;line-height:1;text-align:center!important;padding:8px 12px!important;border:2px solid var(--x-line)!important;border-radius:12px!important;background:var(--x-card)!important;color:#c00!important;-webkit-text-fill-color:#c00!important}
      #wrapAftn #afFl:focus{outline:3px solid var(--x-red);outline-offset:2px}
      #wrapNmTrack .nm-track-head{overflow-x:auto;overflow-y:hidden;flex-wrap:nowrap;scrollbar-width:thin;scrollbar-color:var(--x-ink2) var(--x-line);max-width:100%;min-width:0}
      #wrapNmTrack .nm-track-head #nmTrackHead{flex:0 0 auto;min-width:0;width:max-content}
      #wrapNmTrack .nm-track-head #nmTrackHead:empty{min-width:0;display:none}
      #wrapNmTrack .nm-th-tools{flex-wrap:nowrap;white-space:nowrap;flex:0 0 auto;margin-left:0}
      #wrapNmTrack .nm-th-meta{flex:0 0 auto;padding:0 8px}
      .nm-storm-lbl{background:rgba(17,24,39,.85);color:#fff;border:0;font:700 11px/1.2 sans-serif;padding:2px 5px;box-shadow:none}
      #wrapNmTrack .nm-th-arrow{position:sticky;z-index:3;flex:0 0 auto;align-self:stretch;min-width:28px;border:0;background:var(--x-red);color:#fff;font-size:13px;cursor:pointer;padding:0 6px}
      #wrapNmTrack .nm-th-arrow[hidden]{display:none}
      #wrapNmTrack .nm-th-l{left:0}
      #wrapNmTrack .nm-th-r{right:0;margin-left:auto}
    </style><script>${aftnBookScript}</script><script>${notamGeometryFixes}</script><script>${ddScript}</script><script>${khbEzfwScript}</script><script>${stormToolbarScript}</script><style>.dbx-wrap{flex-direction:column;flex:1;min-height:0;overflow:auto;padding:20px;gap:18px;background:linear-gradient(180deg,#fff7f7,#fff)}
.dbx-head{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}
.dbx-head h2{margin:0;font-size:26px;font-weight:800;color:#b91c1c;letter-spacing:-.02em}
.dbx-head p{margin:4px 0 0;color:#64748b;font-size:14px}
#dbxFind{padding:9px 14px;border:1px solid #fecaca;border-radius:999px;min-width:220px;font-size:14px}
.dbx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}
.dbx-card{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:6px;text-align:left;padding:18px;border:1px solid #f1f5f9;border-radius:16px;background:#fff;cursor:pointer;box-shadow:0 2px 10px rgba(15,23,42,.06);transition:transform .15s,box-shadow .15s,border-color .15s;overflow:hidden}
.dbx-card::before{content:"";position:absolute;inset:0 0 auto 0;height:4px;background:var(--c)}
.dbx-card:hover{transform:translateY(-3px);box-shadow:0 12px 28px rgba(15,23,42,.12);border-color:var(--c)}
.dbx-ic{font-size:26px;width:46px;height:46px;display:flex;align-items:center;justify-content:center;border-radius:12px;background:color-mix(in srgb,var(--c) 12%,#fff)}
.dbx-t{font-size:17px;font-weight:800;color:#0f172a}
.dbx-d{font-size:13px;color:#64748b;line-height:1.4;flex:1}
.dbx-go{font-size:12px;font-weight:700;color:var(--c);margin-top:4px}
</style><script>window.__namedAirspaceCatalogue=${JSON.stringify([...enrCatalogue(), ...auDahCatalogue()]).replace(/</g, '\\u003c')};</script><script>window.__airportCatalogue=${JSON.stringify(airportCatalogue())};</script><script>${databaseTabScript}</script><script>${aipSupDbScript}</script><script>window.__aftnSuppliedBook=${JSON.stringify(aftnAddresses).replace(/</g, '\\u003c')};</script><script>${dbAccessScript}</script><script>${taxiImportScript}</script><script>${costMailScript}</script></body>`)
    .replace(/function moveTafTip\(ev\)\{[\s\S]*?\n\}/, `function moveTafTip(ev){
  const el = tafTipEl();
  if(!el.classList.contains("show")) return;
  const zoom = (parseFloat(document.documentElement.style.zoom) || 1) * (parseFloat(document.body.style.zoom) || 1);
  el.style.setProperty('--taf-read-scale', String(1 / zoom));
  const rect = el.getBoundingClientRect();
  const pad = 16;
  let x = ev.clientX + pad, y = ev.clientY + pad;
  if(x + rect.width > window.innerWidth - 12) x = ev.clientX - rect.width - pad;
  if(y + rect.height > window.innerHeight - 12) y = ev.clientY - rect.height - pad;
  x = Math.max(12, Math.min(x, window.innerWidth - rect.width - 12));
  y = Math.max(12, Math.min(y, window.innerHeight - rect.height - 12));
  el.style.left = (x / zoom) + "px";
  el.style.top = (y / zoom) + "px";
  const placed = el.getBoundingClientRect();
  const dx = placed.right > window.innerWidth - 12 ? window.innerWidth - 12 - placed.right : placed.left < 12 ? 12 - placed.left : 0;
  const dy = placed.bottom > window.innerHeight - 12 ? window.innerHeight - 12 - placed.bottom : placed.top < 12 ? 12 - placed.top : 0;
  if(dx) el.style.left = ((parseFloat(el.style.left) || 0) + dx / zoom) + "px";
  if(dy) el.style.top = ((parseFloat(el.style.top) || 0) + dy / zoom) + "px";
}`)
    .replace("<head>", "<head>" + FONTS + SHIM)
    .replace("</head>", SKIN + POPART + PRO + FONTUP + ATC_SKIN + BTNRED + BTNRED2 + DROPDOWN + MOBILE + `<style>:root{--dispatch-sky:url("${dispatchSkyHeader}");--airport-clean:url("${dispatchAirportClean}");--vj-logo:url("${vietjetLogo}")}</style>` + "</head>")
    .replace(
      "const AP_EXACT = {",
      `const ICAO_COUNTRIES = ${JSON.stringify(icaoCountries)};\nconst AP_EXACT = {`,
    )
    .replace(
      '  let hit = AP_EXACT[c] || AP_META[c.slice(0, 2)];',
      '  let hit = AP_EXACT[c] || AP_META[c.slice(0, 2)];\n'
      + '  const airportIso = ICAO_COUNTRIES[c] || "";\n'
      + '  if(airportIso && (!hit || hit[3] !== airportIso)){\n'
      + '    let country = airportIso.toUpperCase();\n'
      + '    try { country = new Intl.DisplayNames(["vi"], {type:"region"}).of(country) || country; } catch(e){}\n'
      + '    hit = [country, "", hit ? hit[2] : "", airportIso];\n'
      + '  }',
    )
    .replace(
      'src="/static/flags/\' + iso + \'.png"',
      'src="/static/flags/\' + iso + \'.svg"',
    )
    .split("/static/shanghai-bund-inner-true-hd.jpg").join("/static/shanghai-bund-night.png")
    // Xuất briefing: khi job xong có link tải, tự động tải ZIP về máy người dùng.
    .replace(
      '+ (m.folder ? " → " + m.folder : ""),',
      '+ (m.folder ? " → " + m.folder : "") + (m.download ? " — đang tải ZIP về máy…" : ""),',
    )
    .replace(
      'bxEs.close(); bxEs = null; bxJob = null;\n            if(btn){ btn.disabled = false; btn.textContent = "Xuất briefing"; }\n            resolve(m);',
      'bxEs.close(); bxEs = null; bxJob = null;\n            if(btn){ btn.disabled = false; btn.textContent = "Xuất briefing"; }\n            if(m.download){ var _a=document.createElement("a"); _a.href=m.download; _a.download=""; document.body.appendChild(_a); _a.click(); _a.remove(); }\n            resolve(m);',
    )
    // Mở web KHÔNG tự đăng nhập Outlook nữa (tránh cửa sổ Microsoft Sign-in
    // hiện lên trên máy công ty) — chỉ chạy khi bấm nút "Đăng nhập Outlook".
    .replace("  startOwaBoot();", "  /* startOwaBoot() tắt: chỉ đăng nhập Outlook khi bấm nút */")
    // Watcher inactivity/token age is not a Microsoft login rejection.
    // Active login/PIB events still own setOwaState, including real auth errors.
    .replace('    if(!owaJob && !tlJob && !d.running) setOwaState("stale");', '')
    .replace(': "chưa chạy — đăng nhập Outlook Web";', ': "tạm dừng quét FPL";')
    .replace("    if(ok) await defPullSummary({quiet: true});", "    /* defect summary chỉ tải khi bấm nút */")
    // Use the persisted merge in the editor too.
    .replace(
      "    limData.aircraft = limPad(d.aircraft || [], LIM_ROWS, limBlankAc);",
      "    limData.aircraft = limPad(d.limits_aircraft || d.aircraft || [], LIM_ROWS, limBlankAc);",
    )
    .replace(/function nmMakeVjBrand\(\)\{[\s\S]*?\n\}/, `const nmOverviewCounts = ${notamCounts.toString()};
function nmMakeVjBrand(){
  const box = document.createElement("div");
  box.className = "nm-overview-counts";
  const pack = nmGroup === NM_GROUP_TRACK ? nmTrackBundle() : nmData;
  const counts = nmOverviewCounts(pack);
  for(const [label, key] of [["NOTAM tổng", "total"], ["CRITICAL", "impact"], ["MANUAL CHECK", "manual"], ["BRIEFING INFO", "brief"], ["MINOR", "noimpact"]]){
    const item = document.createElement("button");
    item.type = "button";
    item.title = "Xem toàn bộ NOTAM " + label;
    item.onclick = () => { window.nmOvGroup = (window.nmOvGroup === key) ? "" : key; nmRender(); };
    item.className = "nm-overview-count nm-overview-" + key + (window.nmOvGroup === key ? " on" : "");
    item.appendChild(document.createTextNode(label + " "));
    const num = document.createElement("b");
    num.textContent = String(counts[key]);
    item.appendChild(num);
    box.appendChild(item);
  }
  return box;
}
`)
    .replace('function nmPaintList(place, q){', `
function nmPaintList(place, q){
  if(window.nmOvGroup){ try{ if(nmPaintListAll(place, q)) return; }catch(e){} window.nmOvGroup = ""; }
  if(place && !place.error){
    // Sân/FIR: hiện nguyên toàn bộ NOTAM kéo về, không qua phân loại.
    const raw = (place.notams_src || [...(place.notams || []), ...(place.dropped || [])]).map(n => { const c = Object.assign({}, n); delete c.level; delete c._noimp; return c; });
    nmPaintListBase(Object.assign({}, place, {notams: raw, dropped: []}), q);
    return;
  }
  nmPaintListBase(place, q);
}
function nmPaintListAll(place, q){
  const list = $("#nmList"), head = $("#nmPlaceHead");
  if(!list) return false;
  const d = nmGroup === NM_GROUP_TRACK ? nmTrackBundle() : nmData;
  if(!d) return false;
  const key = window.nmOvGroup;
  const names = {total:"NOTAM TỔNG", impact:"CRITICAL", manual:"MANUAL CHECK", brief:"BRIEFING INFO", noimpact:"MINOR"};
  const grpOf = (n) => {
    if(n._noimp) return "noimpact";
    const l = n.level || "";
    if(l === "CRITICAL" || l === "DELAY-ONLY") return "impact";
    if(l === "NEED MANUAL CHECK") return "manual";
    if(l === "BRIEFING INFO") return "brief";
    if(l === "NO IMPACT") return "noimpact";
    return "brief";
  };
  const allRows = [];
  for(const p of (d.places || [])){
    const seen = new Set();
    for(const n of [...(p.notams || []), ...(p.dropped || []).map(x => Object.assign({}, x, {_noimp: true, level: x.level || "NO IMPACT"}))]){
      if(n.ident && seen.has(n.ident)) continue;
      if(n.ident) seen.add(n.ident);
      if(q && !nmMatchItem(n, q)) continue;
      allRows.push([p, n]);
    }
  }
  const rows = key === "total" ? allRows : allRows.filter(([, n]) => grpOf(n) === key);
  list.innerHTML = "";
  if(head) head.textContent = "TOÀN CHUYẾN  ·  " + names[key] + "  ·  " + rows.length + " NOTAM";
  const sum = document.createElement("div");
  sum.className = "nm-grp-sum";
  for(const k of ["total", "impact", "manual", "brief", "noimpact"]){
    const s = document.createElement("button");
    s.type = "button";
    s.className = "nm-grp-pill nm-grp-" + k + (key === k ? " on" : "");
    s.innerHTML = '<i class="nm-gp-dot"></i><span class="nm-gp-lb"></span><b class="nm-gp-n"></b>';
    s.children[1].textContent = names[k];
    s.children[2].textContent = String(k === "total" ? allRows.length : allRows.filter(([, n]) => grpOf(n) === k).length);
    s.onclick = () => { window.nmOvGroup = k === key ? "" : k; nmRender(); };
    sum.appendChild(s);
  }
  list.appendChild(sum);
  if(!rows.length){
    const empty = document.createElement("div");
    empty.className = "nm-item miss";
    empty.textContent = "Không có NOTAM nào trong mục này.";
    list.appendChild(empty);
    return true;
  }
  for(const [p, n] of rows){
    const item = document.createElement("div");
    const selected = !!nmFocusIdent && n.ident === nmFocusIdent;
    item.className = "nm-item" + (n._noimp || n.level === "NO IMPACT" ? " drop" : "") + (selected ? " nm-item-on" : "");
    if(selected){
      const pin = document.createElement("span");
      pin.className = "nm-map-pin";
      pin.textContent = "•";
      item.appendChild(pin);
      item.setAttribute("aria-current", "true");
    }
    if(n.ident) item.dataset.ident = n.ident;
    const lv = document.createElement("div");
    lv.className = "nm-lv nm-lv-" + String(n.level || "NO IMPACT").replace(/[^A-Z]/g, "").toLowerCase();
    const tag = document.createElement("b");
    tag.textContent = (n.level === "NO IMPACT" || !n.level ? "MINOR" : n.level)
      + (n.level === "DELAY-ONLY" && n.impact_delay != null ? " · trễ ≥" + n.impact_delay + "′" : "")
      + (n.level === "CRITICAL" && n.impact_delay > 0 ? " · trễ " + n.impact_delay + "′ trong buffer" : "")
      + (n.match_type ? " · " + n.match_type : "")
      + "  ·  " + (p.kind === "FIR" ? "FIR " : "") + (p.code || "");
    if(n.unidentified_area){ const u = document.createElement("i"); u.className = "nm-unid"; u.textContent = "⚠ UNIDENTIFIED AREA"; tag.appendChild(u); }
    if(n.vip_hold || (window.nmIsVip && window.nmIsVip([n.e_field, n.text].join(" ")))){ const v = document.createElement("i"); v.className = "nm-vip" + (n.vip_hold ? " on" : ""); v.textContent = n.vip_hold ? "⚠ VIP MOV · CẦN EXTRA FUEL HOLDING" : "⚠ VIP MOV"; v.title = n.vip_hold ? "Chuyến hạ cánh trùng giờ VIP — có thể phải holding, cần nạp extra fuel" : "VIP MOV: chuyến nào hạ cánh trong khung giờ này cần extra fuel để holding (xem mục VIP MOV ở Thông tin chung)"; tag.appendChild(v); }
    if(n.window){ const w = document.createElement("span"); w.className = "nm-win"; w.style.cssText = "display:block;font-weight:700"; w.textContent = "🕒 Khung giờ chuyến: " + n.window; lv.appendChild(w); }
    lv.appendChild(tag);
    const why = (n.reasons || []).length ? n.reasons.join(" ") : (n.skip_why || n.reason || "");
    if(why){ const r = document.createElement("span"); r.textContent = why; lv.appendChild(r); }
    item.appendChild(lv);
    const body = document.createElement("div");
    body.className = "nm-item-body";
    body.appendChild(nmPaintFliteText(n.text || n.e_field || "", n.ident || "", n, p));
    item.appendChild(body);
    if(selected){ try{ item.appendChild(nmPaintPinBar(n, p)); }catch(e){} }
    const icao = (p && p.code) || n.icao || "";
    const ident = n.ident || "";
    item.onclick = () => {
      /* Đang xem toàn chuyến thì giữ nguyên: chỉ tô sáng dòng và nhấp nháy
         vùng trên bản đồ, không nhảy về tab sân/FIR của NOTAM. */
      nmShowNotam(icao, ident, "");
    };
    list.appendChild(item);
  }
  if(nmFocusIdent){
    const on = [...list.querySelectorAll(".nm-item")].find(el => el.dataset.ident === nmFocusIdent);
    if(on) on.scrollIntoView({block: "nearest", behavior: "smooth"});
  }
  return true;
}
function nmPaintListBase(place, q){`)
    // Overview selection must resolve the clicked row across all places, not
    // only nmPick; otherwise map clicks clear the selected NOTAM identity.
    .replace('  const place = pack.find(p => p.code === nmPick);', '  const place = window.nmOvGroup ? here : pack.find(p => p.code === nmPick);')
    .replace('    nmPick = place.code;\n    nmShowDropped = false;\n    nmFocusIdent = "";\n    nmRender();', '    nmPick = place.code;\n    window.nmOvGroup = "";\n    nmShowDropped = false;\n    nmFocusIdent = "";\n    nmRender();')
    .replace('    nmGroup = NM_GROUP_TRACK;\n    nmPick = NM_HITS_TAB;', '    nmGroup = NM_GROUP_TRACK;\n    nmPick = NM_HITS_TAB;\n    window.nmOvGroup = "";')
    .replace('  btn.onclick = () => {\n    nmGroup = id;', '  btn.onclick = () => {\n    nmGroup = id;\n    window.nmOvGroup = "";')
    .replace('  close.title = "Đóng";', '  close.title = "Đóng NOTAM";\n  close.setAttribute("aria-label", "Đóng NOTAM");')
    // Keep checkboxes outside flight buttons so button styling/default actions
    // cannot hide or cancel the multi-selection control.
    .replace('    b.prepend(ck);', `    ck.setAttribute("aria-label", "Chọn " + opt.textContent);
    const row = document.createElement("div");
    row.className = "nm-flt-choice";
    row.appendChild(ck);
    row.appendChild(b);
    {
      const bp = document.createElement("span");
      const ok = opt.dataset.bp === "1";
      bp.className = "nm-flt-bp " + (ok ? "ok" : "no");
      bp.textContent = (ok ? "☑" : "☐") + " Briefing pack";
      bp.title = ok ? "Đã verify — có Briefing pack" : "Chưa verify — chưa có Briefing pack";
      row.appendChild(bp);
      try{ window.bpRowExtras && window.bpRowExtras(row, opt); }catch(_e){}
    }`)
    .replace('    el.value = String(f.id);\n    const t = String(f.std || "").match(/T(\\d{2}:\\d{2})/);', '    el.value = String(f.id);\n    el.dataset.bp = (f.verified_by || f.verified_on) ? "1" : "0"; el.dataset.dep = String(f.etd || f.std || "");\n    const t = String(f.std || "").match(/T(\\d{2}:\\d{2})/);')
    .replace('</head>', '<style>.nm-flt-choice{display:flex;align-items:center}.nm-flt-bp{margin-left:auto;padding-left:8px;white-space:nowrap;font:800 11px/1.2 system-ui,sans-serif}.nm-flt-bp.ok{color:#16a34a}.nm-flt-bp.no{color:#dc2626}</style></head>')
    .replace('  const cur = (($("#nmFlt") || {}).value || "");\n  hits.forEach(opt => {', `  const cur = (($("#nmFlt") || {}).value || "");
  {
    const allRow = document.createElement("label");
    allRow.className = "nm-flt-choice nm-flt-all";
    const allCk = document.createElement("input");
    allCk.type = "checkbox"; allCk.className = "nm-flt-ck";
    allCk.checked = hits.length > 0 && hits.every(o => nmMulti.has(o.value));
    allCk.setAttribute("aria-label", "Chọn tất cả chuyến");
    allCk.onmousedown = ev => ev.stopPropagation();
    allCk.onclick = ev => {
      ev.stopPropagation();
      hits.forEach(o => { if(allCk.checked) nmMulti.add(o.value); else nmMulti.delete(o.value); });
      box.querySelectorAll(".nm-flt-choice:not(.nm-flt-all) .nm-flt-ck").forEach(c => { c.checked = allCk.checked; });
      nmMultiLabel();
    };
    const t = document.createElement("span");
    t.textContent = "Tất cả (" + hits.length + " chuyến)";
    allRow.appendChild(allCk); allRow.appendChild(t);
    box.appendChild(allRow);
    const split = document.createElement("div");
    split.className = "nm-flt-split";
    [["intl", "Quốc tế", o => o.className.indexOf("intl") >= 0], ["dom", "Quốc nội", o => o.className.indexOf("intl") < 0]].forEach(([k, name, test]) => {
      const grp = hits.filter(test);
      const sb = document.createElement("button");
      sb.type = "button"; sb.className = "nm-flt-sp nm-flt-sp-" + k;
      const allOn = grp.length > 0 && grp.every(o => nmMulti.has(o.value));
      if(allOn) sb.classList.add("on");
      sb.textContent = name + " (" + grp.length + ")";
      sb.onmousedown = ev => ev.preventDefault();
      sb.onclick = ev => {
        ev.preventDefault(); ev.stopPropagation();
        grp.forEach(o => { if(allOn) nmMulti.delete(o.value); else nmMulti.add(o.value); });
        nmMultiLabel(); nmFltFillItems(($("#nmFltQ") || {}).value || "");
      };
      split.appendChild(sb);
    });
    box.appendChild(split);
  }
  hits.forEach(opt => {`)
    .replace('let nmBatchLbl = "";', `let nmBatchLbl = "";
let nmRteOverlays = [];
function nmRouteLayers(ids){
  const map = nmEnsureMap();
  if(!map || !nmLayerCtl) return;
  nmRteOverlays.forEach(g => { try{ nmLayerCtl.removeLayer(g); map.removeLayer(g); }catch(e){} });
  nmRteOverlays = [];
  const sel = $("#nmFlt");
  const rows = ids.map(id => {
    const d = nmTrackCache[String(id)];
    if(!d) return null;
    const f = d.flight || {};
    return {id: String(id), d, f, intl: nmIsIntl(f)};
  }).filter(Boolean).sort((a, b) => (b.intl - a.intl) || String(a.f.callsign || "").localeCompare(String(b.f.callsign || "")));
  for(const r of rows){
    const g = L.layerGroup();
    const legs = nmAddRouteLegs(r.d.track, r.d.line, {weight: 4, opacity: 1, flightId: r.id, color: r.intl ? "#c62828" : "#f2c200"});
    if(!legs.length) continue;
    const tip = (r.f.callsign || "") + "  " + (r.f.dep || "") + "–" + (r.f.dest || "");
    legs.forEach(l => { l.bindTooltip(tip); l.addTo(g); });
    const lab = '<b class="nm-rte-tag ' + (r.intl ? "qt" : "qn") + '">' + (r.intl ? "QT" : "QN") + "</b> " + esc(tip);
    nmLayerCtl.addOverlay(g, lab);
    nmRteOverlays.push(g);
  }
  if(sel) void sel;
}`)
    .replace('  $("#nmFlt").value = ids[0]; nmFltSyncQ(); nmTrackShow(ids[0]);', '  $("#nmFlt").value = ids[0]; nmFltSyncQ(); nmTrackShow(ids[0]);\n  if(ids.length > 1) nmRouteLayers(ids);')
    .replace('    box.appendChild(b);\n  });\n}\nfunction nmFltPlaceMenu', '    box.appendChild(row);\n  });\n}\nfunction nmFltPlaceMenu')
    .replace('</head>', `<style>
      #nmFltItems .nm-flt-choice{display:flex;align-items:center;gap:8px;padding-left:10px;min-height:42px}
      #nmFltItems .nm-flt-choice:has(input:checked){background:var(--x-red-50)}
      #nmFltItems .nm-flt-split{display:flex;gap:6px;padding:6px 10px;border-bottom:1px solid var(--x-line)}
      #wrapNotam #nmFltItems .nm-flt-sp{flex:1;text-align:center;border:1.5px solid;border-radius:8px;font-weight:800;padding:8px 4px}
      #wrapNotam #nmFltItems .nm-flt-sp-intl{color:#c62828;border-color:#c62828}
      #wrapNotam #nmFltItems .nm-flt-sp-dom{color:#1d4ed8;border-color:#1d4ed8}
      #wrapNotam #nmFltItems .nm-flt-sp-intl.on{background:#c62828;color:#fff}
      #wrapNotam #nmFltItems .nm-flt-sp-dom.on{background:#1d4ed8;color:#fff}
      #nmTrackMap .nm-rte-tag{display:inline-block;font-size:10px;padding:1px 5px;border-radius:4px;color:#fff}
      #nmTrackMap .nm-rte-tag.qt{background:#c62828}#nmTrackMap .nm-rte-tag.qn{background:#1d4ed8}
      #nmFltItems .nm-flt-all{font:800 15px/1.3 Arial,sans-serif;color:var(--x-red);border-bottom:1px solid var(--x-line);cursor:pointer;padding-right:10px}
      #wrapNotam #nmFltItems .nm-flt-choice>button{flex:1;min-width:0;text-align:left;width:auto}
      #nmFltItems .nm-flt-choice>.nm-flt-ck{display:block!important;visibility:visible!important;opacity:1!important;appearance:auto!important;position:static!important;flex:0 0 20px;width:20px!important;height:20px!important;margin:0!important;padding:0!important;accent-color:var(--x-red);cursor:pointer}
      #nmTrackMap .nm-side-pop{box-sizing:border-box;width:440px;max-width:calc(100% - 24px);max-height:calc(100% - 24px);padding:54px 20px 20px;background:var(--x-card);color:var(--x-ink);border:1px solid var(--x-line);border-top:4px solid var(--x-red);border-radius:8px;box-shadow:0 8px 24px color-mix(in srgb,var(--x-ink) 20%,transparent);font:16px/1.6 Arial,Helvetica,sans-serif;overflow:auto;overflow-wrap:anywhere;scrollbar-gutter:stable}
      #nmTrackMap .nm-side-pop::before{content:"NOTAM";position:absolute;top:14px;left:20px;font:800 14px/24px Arial,Helvetica,sans-serif;color:var(--x-red)}
      #nmTrackMap .nm-side-pop b{font-size:17px;line-height:1.5;color:var(--x-ink)}
      #nmTrackMap .nm-side-pop-x{top:8px;right:8px;width:40px;height:40px;display:grid;place-items:center;background:var(--x-bg);color:var(--x-ink2);border:1px solid var(--x-line);border-radius:6px;font:400 30px/1 Arial,sans-serif;cursor:pointer}
      #nmTrackMap .nm-side-pop-x:hover,#nmTrackMap .nm-side-pop-x:focus-visible{background:var(--x-red-50);color:var(--x-red);border-color:var(--x-red);outline:2px solid var(--x-red);outline-offset:2px}
      #nmTrackMap .nm-stack-pop{max-width:none}
      #nmTrackMap .nm-stack-item{padding:12px 8px;font:inherit;color:var(--x-ink);border-radius:6px}
      #nmTrackMap .nm-stack-item:hover{background:var(--x-red-50)}
      #nmTrackMap .nm-stack-pop hr{border-color:var(--x-line)}
      #nmTrackMap .nm-stack-n{font-size:14px;color:var(--x-ink2)}
      #nmTrackMap .leaflet-control-layers{background:var(--x-card);color:var(--x-ink);border:1px solid var(--x-line);border-radius:8px;box-shadow:0 4px 16px color-mix(in srgb,var(--x-ink) 16%,transparent);font:15px/1.4 Arial,Helvetica,sans-serif}
      #nmTrackMap .leaflet-control-layers-toggle{width:44px;height:44px}
      #nmTrackMap .leaflet-control-layers-expanded{box-sizing:border-box;width:280px;max-width:calc(100vw - 48px);padding:14px 12px}
      #nmTrackMap .leaflet-control-layers-list{max-height:min(580px,65vh);overflow-y:auto;scrollbar-gutter:stable;padding-right:4px}
      #nmTrackMap .leaflet-control-layers-base::before,#nmTrackMap .leaflet-control-layers-overlays::before{display:block;padding:4px 8px 10px;font:800 12px/1.4 Arial,sans-serif;color:var(--x-mute)}
      #nmTrackMap .leaflet-control-layers-base::before{content:"BẢN ĐỒ NỀN"}
      #nmTrackMap .leaflet-control-layers-overlays::before{content:"LỚP HIỂN THỊ";padding-top:8px}
      #nmTrackMap .leaflet-control-layers-list label{display:block;margin:2px 0;border-radius:6px;cursor:pointer}
      #nmTrackMap .leaflet-control-layers-list label>span{display:flex;align-items:center;gap:10px;min-height:38px;padding:6px 8px;box-sizing:border-box}
      #nmTrackMap .leaflet-control-layers-list label>span>span{flex:1;white-space:normal}
      #nmTrackMap .leaflet-control-layers-list label:hover{background:var(--x-bg)}
      #nmTrackMap .leaflet-control-layers-list label:has(input:checked){background:var(--x-red-50);color:var(--x-red-d);font-weight:700}
      #nmTrackMap .leaflet-control-layers-selector{position:static;flex:0 0 18px;width:18px;height:18px;margin:0;accent-color:var(--x-red);cursor:pointer}
      #nmTrackMap .leaflet-control-layers-separator{border-color:var(--x-line);margin:10px 0}
      #nmTrackMap .nm-ats-all{display:none!important}
      #nmTrackMap .leaflet-control-layers-expanded{border:0;border-radius:16px;padding:16px 14px;background:color-mix(in srgb,var(--x-card) 92%,transparent);backdrop-filter:blur(10px);box-shadow:0 12px 32px color-mix(in srgb,var(--x-ink) 22%,transparent)}
      #nmTrackMap .leaflet-control-layers-base::before,#nmTrackMap .leaflet-control-layers-overlays::before{font:800 11px/1.4 Arial,sans-serif;letter-spacing:.12em}
      #nmTrackMap .leaflet-control-layers-list label{margin:4px 0;border-radius:10px;border:1px solid transparent;transition:background .15s,border-color .15s}
      #nmTrackMap .leaflet-control-layers-list label:has(input:checked){border-color:var(--x-red)}
      #nmTrackMap .leaflet-control-layers-separator{margin:12px 4px}
      @media(max-width:600px){#nmTrackMap .nm-side-pop{top:8px;right:8px;max-width:calc(100% - 16px);padding-left:16px;padding-right:16px}}
      #wrapNotam #nmList .nm-item.nm-item-on{background:color-mix(in srgb,var(--x-red) 10%,var(--x-bg));color:var(--x-ink);outline:2px solid var(--x-red);outline-offset:-2px;border-left:5px solid var(--x-red);border-radius:6px;padding:12px 12px 12px 38px;margin:6px 2px;position:relative}
      #wrapNotam #nmList .nm-item.nm-item-on .nm-map-pin{background:var(--x-red);color:var(--x-bg);left:10px;top:12px}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-counts{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-left:8px;max-width:100%;font-size:13px}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-count{display:inline-flex;gap:7px;align-items:center;padding:5px 8px;border-radius:6px;background:var(--x-bg);color:var(--x-ink2);border:1px solid var(--x-line);white-space:nowrap;font-weight:650}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-count b{font-size:15px;font-weight:800;font-variant-numeric:tabular-nums;color:var(--x-ink)}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-impact{border-color:var(--x-red);color:var(--x-red)}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-impact b{color:var(--x-red)}
      :is(#nmTabs,.nm-vd-counts) button.nm-overview-count{cursor:pointer;font:inherit;font-weight:650}
      :is(#nmTabs,.nm-vd-counts) button.nm-overview-count:hover{transform:translateY(-1px);box-shadow:0 2px 6px rgba(0,0,0,.12)}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-manual{border-color:#d97706;color:#b45309}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-brief{border-color:#2563eb;color:#1d4ed8}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-count{transition:transform .15s ease, box-shadow .15s ease}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-count.on{outline:none;box-shadow:0 3px 10px rgba(0,0,0,.22)}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-total.on{background:#334155;border-color:#334155;color:#fff}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-impact.on{background:#dc2626;border-color:#dc2626;color:#fff}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-manual.on{background:#d97706;border-color:#d97706;color:#fff}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-brief.on{background:#2563eb;border-color:#2563eb;color:#fff}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-noimpact.on{background:#16a34a;border-color:#16a34a;color:#fff}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-count.on b{color:#fff}
      :is(#nmTabs,.nm-vd-counts) .nm-overview-noimpact{border-color:#16a34a;color:#15803d}
      .nm-vd-counts{margin:8px 12px 2px;padding:10px;border:1px solid #e4eaf3;border-radius:12px;background:#f8fafc}
      .nm-vd-counts .nm-overview-counts{display:flex;flex-wrap:wrap;gap:6px;margin:0}
      /* Ghim thanh công cụ + hàng nhóm khi cuộn danh sách NOTAM */
      #wrapNotam .toolbar2{position:sticky;top:0;z-index:130;box-shadow:0 2px 8px rgba(156,26,92,.12)}
      #wrapNotam .nm-bar2{position:sticky;top:var(--nm-tbh,46px);z-index:125;background:linear-gradient(145deg,#fff5fa,#fce9f1);padding-bottom:4px}
    </style></head>`)
    .replace('if(nmTrackData) nmTrackCache[id] = nmTrackData;', 'if(nmTrackData){ nmTrackCache[id] = nmTrackData; try{ window.bpSaveBase && window.bpSaveBase(id, nmTrackData); }catch(_e){} }')
    .replace('</body>', `<style>
#wrapNotam .nm-flt-menu{width:min(800px,96vw) !important;max-width:96vw !important;min-width:min(800px,96vw) !important}
#wrapNotam #nmFltItems .nm-flt-choice:not(.nm-flt-all){display:grid !important;grid-template-columns:22px minmax(0,1fr) 150px 130px 150px 72px;align-items:center;gap:8px;padding:4px 10px !important;min-height:40px;border-bottom:1px solid #eef0f4}
#wrapNotam #nmFltItems .nm-flt-choice:not(.nm-flt-all) > button{white-space:nowrap !important;overflow:hidden;text-overflow:ellipsis;text-align:left;min-height:32px !important;padding:6px 8px !important;border-radius:8px}
#wrapNotam #nmFltItems .nm-flt-choice .nm-flt-bp{margin:0;padding:0;justify-self:start}
#wrapNotam #nmFltItems .nm-flt-choice .nm-flt-cmp{margin:0;justify-self:start;text-align:center}
#wrapNotam #nmFltItems .nm-flt-choice .nm-flt-new{margin:0;justify-self:start}
#wrapNotam #nmFltItems .nm-flt-choice .nm-flt-cmp.none{visibility:hidden}
#wrapNotam #nmFltItems .nm-flt-choice .nm-flt-bp{font-size:14px !important;font-weight:800 !important}
#wrapNotam #nmFltItems .nm-flt-choice .nm-flt-cmp{font-size:13.5px;padding:4px 10px}
.nm-flt-cd{justify-self:start;padding:4px 10px;border-radius:999px;font:800 13px/1.2 ui-monospace,Consolas,monospace;white-space:nowrap;border:1px solid #cbd5e1;color:#475569;background:#f8fafc}
.nm-flt-cd.run{color:#1d4ed8;border-color:#93c5fd;background:#eff6ff}
.nm-flt-cd.ok{background:#16a34a;color:#fff;border-color:#16a34a;font-family:system-ui,sans-serif}
.nm-flt-cd.scan{color:#b45309;border-color:#fcd34d;background:#fffbeb}
.nm-flt-cmp{margin-left:6px;padding:2px 7px;border-radius:999px;white-space:nowrap;font:800 11px/1.2 system-ui,sans-serif;cursor:pointer;border:1px solid transparent}
.nm-flt-cmp.wait{color:#64748b;border-color:#cbd5e1;background:#f8fafc}
.nm-flt-cmp.ok{background:#16a34a;color:#fff}
.nm-flt-cmp.bad{background:#dc2626;color:#fff}
.nm-flt-new{margin-left:6px;padding:2px 7px;border-radius:999px;background:#dc2626;color:#fff;font:800 11px/1.2 system-ui,sans-serif;cursor:pointer;animation:bpPulse 1s infinite}
@keyframes bpPulse{50%{opacity:.35}}
#bpToast{position:fixed;right:18px;top:70px;z-index:99999;max-width:380px;background:#dc2626;color:#fff;padding:12px 14px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.3);font:600 14px/1.4 system-ui,sans-serif;white-space:pre-line;cursor:pointer}
</style><script>(function(){
  ${bpParsePack.toString()}
  ${bpWebIds.toString()}
  ${bpCompare.toString()}
  ${bpNewIds.toString()}
  ${bpDueRescan.toString()}
  function uid(){ try{ for(const k of Object.keys(localStorage)){ if(/^sb-.*-auth-token$/.test(k)){ const s = JSON.parse(localStorage.getItem(k)||"{}"); const u = (s.user||(s.currentSession||{}).user||{}).id; if(u) return u; } } }catch(e){} return "anon"; }
  const K = (kind, fid) => "nm." + kind + ":" + uid() + ":" + fid;
  const get = (k) => { try{ return JSON.parse(localStorage.getItem(k) || "null"); }catch(e){ return null; } };
  const set = (k, v) => { try{ if(v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
  const allIds = (places) => { const w = bpWebIds(places); return [...new Set(Object.values(w).flat())]; };
  function depOf(fid){ const o = document.querySelector('#nmFlt option[value="' + fid + '"]'); const t = Date.parse((o && o.dataset.dep) || ""); return t; }
  function label(fid){ const o = document.querySelector('#nmFlt option[value="' + fid + '"]'); return o ? String(o.textContent || "").trim().split(/\\s+/)[0] : ("#" + fid); }
  window.bpSaveBase = function(fid, data){
    const places = (data && data.places) || [];
    const old = get(K("watch", fid));
    const dep = depOf(fid);
    // Lần check trong giờ T-60 vẫn làm mốc mới; đã quét T-60 rồi thì giữ trạng thái done.
    setTimeout(() => { const o = document.querySelector('#nmFlt option[value="' + fid + '"]'); if(o && o.dataset.bp === "1") autoPack(fid); }, 500);
    set(K("watch", fid), { ids: allIds(places), dep: Number.isFinite(dep) ? dep : (old && old.dep) || null, done: !!(old && old.done && old.dep === dep) });
  };
  function refill(){ try{ if(typeof nmFltFillItems === "function") nmFltFillItems((document.getElementById("nmFltQ") || {}).value || ""); }catch(e){} }
  function toast(msg){
    let t = document.getElementById("bpToast"); if(t) t.remove();
    t = document.createElement("div"); t.id = "bpToast"; t.textContent = msg; t.title = "Bấm để đóng";
    t.onclick = () => t.remove(); document.body.appendChild(t);
    try{ const a = new (window.AudioContext || window.webkitAudioContext)(); [0, .18].forEach((d, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = i ? 1100 : 880; g.gain.value = .6; o.connect(g); g.connect(a.destination); o.start(a.currentTime + d); o.stop(a.currentTime + d + .15); }); }catch(e){}
  }
  const bpBusy = {};
  async function autoPack(fid, force){
    const data = (typeof nmTrackCache !== "undefined" && nmTrackCache[fid]) || null;
    if(!data || bpBusy[fid]) return;
    const prev = get(K("bpcmp", fid));
    if(prev && !force && prev.web === allIds(data.places || []).length) return;
    bpBusy[fid] = 1; refill();
    try{
      const r = await fetch("/api/notam/bpack?fid=" + encodeURIComponent(fid));
      if(!/pdf/.test(r.headers.get("content-type") || "")){ const j = await r.json().catch(() => ({})); set(K("bpcmp", fid), { err: j.error || ("HTTP " + r.status) }); return; }
      const pdfjs = await import("/vendor/pdf.min.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.mjs";
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await r.arrayBuffer()) }).promise;
      let text = "";
      for(let i = 1; i <= doc.numPages; i++){ const tc = await (await doc.getPage(i)).getTextContent(); text += tc.items.map(t => t.str).join(" ") + "\\n"; }
      const res = bpCompare(bpParsePack(text), bpWebIds(data.places || []));
      set(K("bpcmp", fid), { at: Date.now(), web: allIds(data.places || []).length, common: res.common, packCount: res.packCount, missing: res.missing });
      if(res.missing.length) toast(label(fid) + ": Briefing pack có " + res.missing.length + " NOTAM web chưa có\\n" + res.missing.map(m => m.loc + " " + m.id).join(", "));
    }catch(e){ set(K("bpcmp", fid), { err: String(e && e.message || e) }); }
    finally{ delete bpBusy[fid]; refill(); }
  }
  window.bpAutoPack = autoPack;
  window.bpRowExtras = function(row, opt){
    const fid = opt.value;
    if(opt.dataset.bp === "1"){
      const c = get(K("bpcmp", fid));
      const s = document.createElement("span");
      if(bpBusy[fid]){ s.className = "nm-flt-cmp wait"; s.textContent = "Đang so…"; }
      else if(!c){ s.className = "nm-flt-cmp wait"; s.textContent = "Chưa so"; s.title = "Check NOTAM chuyến này, web sẽ tự so với Briefing pack trên FliteBrief"; }
      else if(c.err){ s.className = "nm-flt-cmp wait"; s.textContent = "Lỗi pack"; s.title = c.err + " — bấm để thử lại"; }
      else if(!c.missing.length){ s.className = "nm-flt-cmp ok"; s.textContent = "✓ Đủ NOTAM"; s.title = "Web có đủ " + c.packCount + " NOTAM của pack ở " + c.common.join(", ") + ". Bấm để so lại."; }
      else { s.className = "nm-flt-cmp bad"; s.textContent = "✕ Thiếu " + c.missing.length; s.title = "Web chưa có:\\n" + c.missing.map(m => m.loc + "  " + m.id).join("\\n") + "\\n\\nBấm để so lại."; }
      s.onmousedown = ev => { ev.preventDefault(); ev.stopPropagation(); };
      s.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); if(!(typeof nmTrackCache !== "undefined" && nmTrackCache[fid])){ alert("Hãy Check NOTAM tracking chuyến " + label(fid) + " trước."); return; } autoPack(fid, true); };
      row.appendChild(s);
    } else { const s = document.createElement("span"); s.className = "nm-flt-cmp none"; s.textContent = "-"; row.appendChild(s); }
    const cd = document.createElement("span"); cd.className = "nm-flt-cd"; cd.dataset.fid = fid; cdPaint(cd); row.appendChild(cd);
    const nw = get(K("new", fid));
    if(nw && nw.ids && nw.ids.length){
      const b = document.createElement("span"); b.className = "nm-flt-new"; b.textContent = "+" + nw.ids.length + " mới";
      b.title = "NOTAM mới trước giờ bay 1h:\\n" + nw.ids.join("\\n") + "\\n\\nBấm để đã xem";
      b.onmousedown = ev => { ev.preventDefault(); ev.stopPropagation(); };
      b.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); set(K("new", fid), null); refill(); };
      row.appendChild(b);
    }
  };
  function fmt(ms){ const t = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), x = t % 60; return "⏱ " + (h ? h + ":" : "") + String(m).padStart(2, "0") + ":" + String(x).padStart(2, "0"); }
  function cdPaint(el){
    const fid = el.dataset.fid, w = get(K("watch", fid)), nw = get(K("new", fid));
    el.title = "Quét lại NOTAM lúc 1 giờ trước STD";
    if(!w || !w.dep){ el.className = "nm-flt-cd"; el.textContent = "Chưa check"; return; }
    if(w.done){ if(nw && nw.ids && nw.ids.length){ el.className = "nm-flt-cd scan"; el.textContent = "Đã quét T-60"; } else { el.className = "nm-flt-cd ok"; el.textContent = "✓ Không NOTAM mới"; } return; }
    const left = w.dep - 3600_000 - Date.now();
    if(left > 0){ el.className = "nm-flt-cd run"; el.textContent = fmt(left); }
    else { el.className = "nm-flt-cd scan"; el.textContent = "Đang quét…"; }
  }
  setInterval(() => document.querySelectorAll(".nm-flt-cd[data-fid]").forEach(cdPaint), 1000);
  let busy = false;
  async function tick(){
    if(busy) return; busy = true;
    try{
      const pre = "nm.watch:" + uid() + ":";
      for(const k of Object.keys(localStorage)){
        if(!k.startsWith(pre)) continue;
        const fid = k.slice(pre.length);
        const w = get(k); if(!w) continue;
        const now = Date.now();
        if(w.dep && (now > w.dep + 6 * 3600_000)){ set(k, null); continue; }
        if(!bpDueRescan(Number(w.dep), now, !!w.done)) continue;
        w.done = true; set(k, w);
        try{
          const r = await fetch("/api/notam/track?id=" + encodeURIComponent(fid) + "&days=2");
          const d = await r.json();
          if(!d || d.error) continue;
          const added = bpNewIds(w.ids || [], allIds(d.places || []));
          if(added.length){
            set(K("new", fid), { ids: added, at: now });
            toast(label(fid) + " có " + added.length + " NOTAM mới (" + (w.ids || []).length + " → " + ((w.ids || []).length + added.length) + ")\\n" + added.join(", "));
            refill();
          }
        }catch(e){}
      }
    }finally{ busy = false; }
  }
  setInterval(tick, 60000); setTimeout(tick, 15000);
})();</script></body>`)
    .replace('</body>', `<script>(function(){
  function nmStickyTb(){
    var w = document.getElementById("wrapNotam");
    var tb = w && w.querySelector(".toolbar2");
    if(!w || !tb) return;
    w.style.setProperty("--nm-tbh", tb.offsetHeight + "px");
  }
  window.addEventListener("resize", nmStickyTb);
  var t0 = Date.now();
  var iv = setInterval(function(){
    nmStickyTb();
    if(Date.now() - t0 > 15000) clearInterval(iv);
  }, 800);
  document.addEventListener("DOMContentLoaded", nmStickyTb);
})();</script></body>`)
    .replace('  if(nmMapIsTrack() && row) onSeg = !!nmFlashTrackNotam(row);', `  const areaHit = nmFindHit(ident);
  const hasBoundary = areaHit && ((areaHit.ring || []).length >= 3 || Number(areaHit.radius_nm) > 0 || ((areaHit.shape === "line" || areaHit.shape === "linestring") && (areaHit.ring || []).length >= 2));
  if(hasBoundary){ nmFocusMap(ident); onSeg = true; }
  else if(nmMapIsTrack() && row) onSeg = !!nmFlashTrackNotam(row);`)
    .replaceAll('A product by Rosie', 'Dispatch Board')
    .replace('Roise x HN', 'Hy x HN')
    .replace('["prefix_or_touches","Prefix quốc gia / sân bay"], ["touches_or_alt","Đi/đến/alternate"]\n];', '["prefix_or_touches","Prefix quốc gia / sân bay"], ["touches_or_alt","Đi/đến/alternate"],\n  ["prefix_touches_alt","Vùng/quốc gia (đi/đến/dự bị, !XX loại trừ)"]\n];')
    // V 7.05: header đổi tên OMC - Dispatcher Board, thêm credit Hy & Huy và email liên hệ.
    // V 7.04: nút ghim NOTAM luôn nhắm chuyến đang tracking; chuyến đã ghim trước hiện thành nhãn riêng có nút gỡ.
    .replace('#wrapNotam .nm-pin-msg.bad{color:#b71c1c}', '#wrapNotam .nm-pin-msg.bad{color:#b71c1c}\n#wrapNotam .nm-pin-tags{display:flex;flex-wrap:wrap;align-items:center;gap:6px;width:100%;font-size:11px}\n#wrapNotam .nm-pin-tags[hidden]{display:none}\n#wrapNotam .nm-pin-tags .lab{font-weight:800;color:#6b6f7b}\n#wrapNotam .nm-pin-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 4px 2px 9px;border-radius:999px;border:1px solid #e6b3c8;background:#fff5f9;color:#9c1a5c;font-weight:800}\n#wrapNotam .nm-pin-chip.cur{background:#16a34a;border-color:#16a34a;color:#fff}\n#wrapNotam .nm-pin-chip button{border:0;background:transparent;color:inherit;cursor:pointer;font-size:11px;line-height:1;padding:2px 4px;border-radius:999px}\n#wrapNotam .nm-pin-chip button:hover{background:rgba(0,0,0,.12)}\nhtml.night #wrapNotam .nm-pin-chip{background:#2a1818;color:#ff8ab8;border-color:#c62a72}\nhtml.night #wrapNotam .nm-pin-chip.cur{background:#16a34a;border-color:#16a34a;color:#fff}')
    .replace('function nmPaintPinBar(n, place){', notamPinBarScript.replaceAll('export function', 'function') + `
async function nmPinDropFlight(n, place, cs, msg){
  const p = nmPinPayload(n, place);
  try{
    const r = await fetch("/api/notam/pins/remove", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({scope: "flight", flight: cs, ident: p.ident, code: p.code, kind: p.kind})
    });
    const d = await r.json();
    if(d.error){ if(msg){ msg.textContent = d.error; msg.classList.add("bad"); } return false; }
    await nmLoadPins();
    if(msg){ msg.textContent = "Đã gỡ NOTAM khỏi " + cs + "."; msg.classList.remove("bad"); }
    return true;
  }catch(err){
    if(msg){ msg.textContent = "Không gỡ được: " + err.message; msg.classList.add("bad"); }
    return false;
  }
}
function nmPaintPinBar(n, place){`)
    .replace(`  btnFlt.textContent = st.flights.length
    ? ("Add chuyến · " + st.flights.join(" "))
    : "Add chuyến";`, `  const plan = nmPinBarPlan(nmTrackPinFlight(), st.flights);
  btnFlt.className = "nm-pin-btn" + (plan.pinnedHere ? " on" : "");
  btnFlt.textContent = plan.label;`)
    .replace('  if(st.flights.length) inp.value = st.flights.join(" ");', '  inp.value = plan.input;\n  inp.placeholder = plan.placeholder;')
    // V 7.10: "+ Ghim <chuyến>" ghim 1 chạm; ô trắng để trống, chỉ dùng cho chuyến khác (mở bằng nút "Chuyến khác…").
    .replace(`  btnFlt.onclick = ev => {
    ev.stopPropagation();
    box.hidden = !box.hidden;
    if(!box.hidden) inp.focus();
  };`, `  const btnOther = document.createElement("button");
  btnOther.type = "button";
  btnOther.className = "nm-pin-btn cloud nm-pin-other";
  btnOther.hidden = !nmTrackPinFlight();
  btnOther.textContent = "Chuyến khác…";
  btnOther.title = "Ghim NOTAM này vào chuyến khác ngoài chuyến đang tracking.";
  bar.insertBefore(btnOther, btnCloud);
  const toggleBox = () => {
    box.hidden = !box.hidden;
    if(!box.hidden) inp.focus();
  };
  btnOther.onclick = ev => { ev.stopPropagation(); toggleBox(); };
  btnFlt.onclick = ev => {
    ev.stopPropagation();
    const now = nmPinBarPlan(nmTrackPinFlight(), nmPinState(n, place).flights);
    if(now.oneTap){
      btnFlt.disabled = true;
      Promise.resolve(nmPinFlights(n, place, now.current, msg, btnFlt, null)).finally(() => { btnFlt.disabled = false; });
      return;
    }
    toggleBox();
  };`)
    .replace('  bar.appendChild(box);', `  bar.appendChild(box);
  const tags = document.createElement("div");
  tags.className = "nm-pin-tags";
  bar.appendChild(tags);
  const paintTags = () => {
    const now = nmPinBarPlan(nmTrackPinFlight(), nmPinState(n, place).flights);
    btnFlt.textContent = now.label;
    btnFlt.classList.toggle("on", now.pinnedHere);
    inp.placeholder = now.placeholder;
    const other = bar.querySelector(".nm-pin-other");
    if(other) other.hidden = !now.current;
    tags.innerHTML = "";
    tags.hidden = !now.pinned.length;
    if(!now.pinned.length) return;
    const lab = document.createElement("span");
    lab.className = "lab";
    lab.textContent = "Đã ghim:";
    tags.appendChild(lab);
    for(const cs of now.pinned){
      const chip = document.createElement("span");
      chip.className = "nm-pin-chip" + (cs === now.current ? " cur" : "");
      chip.textContent = cs;
      const x = document.createElement("button");
      x.type = "button";
      x.textContent = "✕";
      x.title = "Gỡ NOTAM này khỏi " + cs;
      x.setAttribute("aria-label", x.title);
      x.onclick = async ev => {
        ev.stopPropagation();
        x.disabled = true;
        if(await nmPinDropFlight(n, place, cs, msg)) paintTags();
        else x.disabled = false;
      };
      chip.appendChild(x);
      tags.appendChild(chip);
    }
  };
  btnFlt.__pinPaint = paintTags;
  paintTags();`)
    .replace('    if(btn){ btn.textContent = "Add chuyến · " + labs; btn.classList.add("on"); }', '    if(btn && btn.__pinPaint) btn.__pinPaint();\n    else if(btn){ btn.textContent = "Add chuyến · " + labs; btn.classList.add("on"); }')
    // V 7.12: mở web 30s tự đăng nhập Outlook Web; trạng thái không OK thì tự đăng nhập lại (giãn cách khi lỗi, 1 tab).
    .replace('$("#owaLogin").onclick = () => { owaEnsureLogin({force: true}); };', '$("#owaLogin").onclick = () => { owaEnsureLogin({force: true}); };\n' + owaAutoLoginScript.replaceAll('export function', 'function').replaceAll('export const', 'const') + `
(function(){
  var opened = Date.now(), last = 0, fails = 0, booted = false, running = false;
  var LOCK = "owa_auto_at";
  async function agentOnline(){
    try{ var d = await (await fetch("/api/pc/status", {cache: "no-store"})).json(); return !!(d && d.online); }catch(e){ return false; }
  }
  async function tick(){
    var btn = $("#owaLogin");
    if(!btn || running) return;
    var other = 0; try{ other = Number(localStorage.getItem(LOCK) || 0); }catch(e){}
    if(other === last) other = 0;
    var plan = owaAutoPlan({now: Date.now(), openedAt: opened, state: btn.dataset.state || "unknown",
      busy: !!owaJob || btn.disabled, booted: booted, lastTryAt: last, fails: fails, otherTabAt: other});
    if(!plan.run) return;
    running = true;
    try{
      if(!(await agentOnline())) return;
      last = Date.now(); booted = true;
      try{ localStorage.setItem(LOCK, String(last)); }catch(e){}
      if(plan.why === "relogin") write("🌐 Outlook Web chưa OK — tự đăng nhập lại.", "sys");
      var ok = await owaEnsureLogin({quiet: true, force: true});
      fails = ok ? 0 : fails + 1;
      if(ok) defWant = true;
    }finally{ running = false; }
  }
  /* V 7.13: Outlook Web OK → tự tải defect summary (1 tab, 30 phút/lần, lỗi thử lại sau 10 phút). */
  var DEF_LOCK = "def_auto_pull", defWant = true, defRunning = false, prevState = "";
  function defLast(){ try{ return JSON.parse(localStorage.getItem(DEF_LOCK) || "{}") || {}; }catch(e){ return {}; } }
  function defMark(ok){ try{ localStorage.setItem(DEF_LOCK, JSON.stringify({at: Date.now(), ok: !!ok})); }catch(e){} }
  var defBtn = $("#defPdfPick");
  if(defBtn) defBtn.addEventListener("click", function(){ defMark(true); defWant = false; });
  async function defTick(){
    var btn = $("#owaLogin");
    if(!btn || defRunning) return;
    var st = btn.dataset.state || "unknown";
    if(st === "healthy" && prevState && prevState !== "healthy") defWant = true;
    prevState = st;
    var last = defLast(), db = $("#defPdfPick");
    var plan = defAutoPlan({now: Date.now(), openedAt: opened, owaState: st, want: defWant,
      busy: running || !!owaJob || (db && db.disabled), dirty: typeof limDirty !== "undefined" && limDirty,
      lastAt: last.at, lastOk: last.ok});
    if(plan.why === "recent"){ defWant = false; return; }
    if(!plan.run) return;
    defRunning = true; defMark(false);
    try{
      write("📄 Outlook Web OK — tự tải defect summary.", "sys");
      var ok = await defPullSummary({quiet: true});
      defMark(ok);
      if(ok) defWant = false;
    }finally{ defRunning = false; }
  }
  setInterval(function(){ tick().then(defTick, defTick); }, 15000);
})();`)
    // ALT Route là bản riêng của từng người (cả Admin): bỏ nút "Khôi phục theo Admin", ghi rõ bản riêng.
    .replace('"#ftAltMsg":"fpl.alt_route",', '')
    .replace('<span class="status" id="ftAltMsg"></span>', '<span style="opacity:.7;font-size:12px;margin-left:6px">(Bản riêng của bạn — chỉ bạn thấy và tự quản lý)</span> <span class="status" id="ftAltMsg"></span>')
    // V 7.32: Cost Index/Taxi/Route/PCR/Data Convert chỉ Admin sửa (DSP chỉ xem); ERA thành bản riêng như ALT route.
    .replace('"#ftCostMsg":"fpl.cost_index","#ftTaxiMsg":"fpl.taxi_fuel","#ftRouteMsg":"fpl.route_suffix",', '')
    .replace('"#ftEraMsg":"fpl.era","#ftPcrMsg":"fpl.pcr_limits"', '')
    .replace('<span class="status" id="ftEraMsg"></span>', '<span style="opacity:.7;font-size:12px;margin-left:6px">(Bản riêng của bạn — chỉ bạn thấy và tự quản lý)</span> <span class="status" id="ftEraMsg"></span>')
    // Đổi hàng loạt (EFF): xem trước từng chuyến, chuyến FliteBrief đã đúng crew thì đánh dấu xong và bỏ qua, không gửi lệnh đổi.
    .replace('        await csRun(j.r, j.r._crewBtn, html);', '        let csNeed = true;\n        try{ const cp = new URLSearchParams({sector_id: j.r.sector_id, days: DAYS, out: (j.r.crew.out || []).join(","), in: (j.r.crew.in || []).join(",")}); const cd = await (await fetch("/api/crewswap/preview?" + cp.toString())).json(); if(cd && !cd.error && !(cd.remove || []).length && !(cd.add || []).length && !(cd.not_found || []).length){ csNeed = false; vMarkDone("crew", j.r, j.r._crewBtn); j.r._crewBtn.title = "Crew trên FliteBrief đã đúng — không cần đổi"; } }catch(_){ }\n        if(csNeed) await csRun(j.r, j.r._crewBtn, html);')
    // V 7.41: popup có ô nhập chỉ đóng bằng nút ✕ (hoặc Esc) — bấm ra nền mờ / lỡ kéo chuột khi đang nhập không còn tắt popup.
    .replace('</body>', () => `<script>(function(){function isOv(el){if(!el||el.nodeType!==1||el===document.body||el===document.documentElement)return false;if(el.classList.contains('modal')||el.classList.contains('ftlib-modal'))return true;var cs=getComputedStyle(el);if(cs.position!=='fixed')return false;var r=el.getBoundingClientRect();return r.width>=window.innerWidth*0.9&&r.height>=window.innerHeight*0.9;}window.addEventListener('click',function(e){var t=e.target;if(isOv(t)&&(t.querySelector('input,textarea,select,[contenteditable],[contenteditable="true"]')||t.id==='ftAtcModal'||t.id==='bfEditModal')){e.stopImmediatePropagation();}},true);})();</script></body>`)
    // REQ change actions keep only the old sector OFP's alternates; KHB exports are unchanged.
    .replace('Payload, Extra (phút), DSP giữ theo OFP cũ trên FliteBrief', 'Payload, Extra (phút), DSP, ALT1/ALT2/TALT giữ theo OFP cũ trên FliteBrief')
    .replace('+ \'<pre style="margin:0;padding:16px 20px;overflow:auto;flex:1;background:#0f172a;color:#e2e8f0;font:13px/1.55 Consolas,monospace;white-space:pre">\'+esc(d.text)', '+ \'<div data-req-alternates style="padding:0 20px 14px;font:700 14px/1.5 sans-serif">ALT (OFP cũ): \'+esc([d.alt1,d.alt2].filter(Boolean).join(" / ") || "Không có")+\' · TALT (OFP cũ): \'+esc(d.talt || "Không có")+\'</div>\'\n    + \'<pre style="margin:0;padding:16px 20px;overflow:auto;flex:1;background:#0f172a;color:#e2e8f0;font:13px/1.55 Consolas,monospace;white-space:pre">\'+esc(d.text)')
    // V 8.00: EXPORT TPL ATC tự điền địa chỉ từ ADDRESSEE(S) trên View ICAO JetPlan của đúng CFP chuyến; ô đã gõ tay không bị ghi đè.
    .replace('function khbTplInit(){', () => tplJetplanScript + '\nfunction khbTplInit(){')
    .replace(`+'<div class="ft-tpl-warn" style="color:#dc2626;font-weight:700;font-size:12px"></div>';`, () => `+'<div class="ft-tpl-warn" style="color:#dc2626;font-weight:700;font-size:12px"></div>'+'<div style="display:flex;gap:8px;align-items:center;font-size:12px;margin-top:2px"><span class="ft-tpl-jp" style="font-weight:700"></span><button type="button" class="btn small ft-tpl-re" data-i="'+i+'" style="margin-left:auto;white-space:nowrap">↻ Lấy lại từ JetPlan</button></div>';`)
    .replace('m.querySelector("#ftTplMsg").textContent="";m.classList.add("open");};', 'm.querySelector("#ftTplMsg").textContent="";m.classList.add("open");tplJpFill(m,picked);};')
    .replace('<div class="note">Mỗi chuyến một ô. Kèm DEFAULT ADDRESS;', '<div class="note">Mỗi chuyến một ô, địa chỉ tự lấy từ View ICAO JetPlan của đúng CFP (vẫn sửa được). Kèm DEFAULT ADDRESS;')
    // V 8.01: popup điện văn AMHS hiện đúng số CFP và số tàu của chuyến (trước đây hiện "CFP ?").
    // V 8.02: các tiêu đề cột Flight Supervisor cách nhau bằng một gạch dọc trắng (vẽ bằng nền để vẫn dính theo tiêu đề khi cuộn).
    .replace('</head>', '<style>#wrapCompare .cmptbl thead #cmpHead th:not(:first-child){background-image:linear-gradient(rgba(255,255,255,.85),rgba(255,255,255,.85))!important;background-repeat:no-repeat!important;background-position:left center!important;background-size:1px 62%!important}</style></head>')
    // V 8.04: khung thương hiệu đầu trang kiểu "Aero HUD" — tấm đa giác vát góc có mũi nhọn, viền kép vàng/trắng; tên đúng là Operation Management Center.
    // V 8.03: khối tên thương hiệu trên đầu trang thiết kế lại — cột logo | cột tên OMC, một dòng tác giả + liên hệ.
    // V 8.05: ô đỏ trong bảng Validation có nút Verify khi rê chuột; verify xong ô chuyển xanh kèm dấu "!", ô VALIDATION thành Good kèm "!".
    // V 8.06: khung tên đầu trang theo bản nháp A — tấm đỏ phẳng, sọc vàng mảnh, hàng 2/3 chữ to hơn.
    // V 8.07: sửa tay ô NGÀY ở Flight Planning (delay qua nửa đêm) thì TAF sân bay tự đối chiếu lại theo ngày mới.
    // V 8.08: gỡ thông báo "Có bản mới ở tab/máy khác" (tab đang sửa tự lưu tiếp); hàng nút Flight Planning thiết kế lại.
    .replace('</head>', () => KHB_BAR_V2 + '</head>')
    // V 8.09: 4 hàng nút tab công cụ (Nạp / PIB-WX / FliteBrief / Khác) thiết kế lại — bảng trắng phẳng, nút có biểu tượng nét (port/tool_rows_skin.ts).
    // V 8.10: nút phụ ở 4 hàng nút công cụ và hàng nút Flight Planning mỗi loại một màu thay cho xám đen; Xuất FPL.req xanh dương.
    // V 8.11 / PC 6.26: AviWeb CHG/DLA chế độ Hiện Chrome — người trực bấm Submit lần 1, Trợ lý PC tự bấm Submit lần 2 sau khi nhập đủ 2 địa chỉ nhận.
    // V 8.12: hàng nút tab Flight Supervisor thiết kế lại cùng kiểu các hàng nút khác (port/cmp_bar_skin.ts).
    // V 8.13: hai hàng nút tab NOTAM (thanh trái và thanh bản đồ) thiết kế lại, bỏ nền ảnh tối (port/notam_bar_skin.ts).
    // V 8.15: TAF tự nạp mỗi 30 phút khi web đang mở; sửa lỗi bấm nút TAF báo "Internal s..." (port/taf_auto.ts).
    // V 8.17: bảng tự nạp lại trong 20 giây khi chuyến được tính lại OFP / đổi tàu / đổi giờ; điện CHG đổi tàu chỉ gửi được khi FliteBrief đúng tàu Crewlist (nút xanh lá).
    // V 8.16: dropdown DISPATCHER ở header tự cập nhật danh sách và số chuyến theo chu kỳ quét nền 20 giây, giữ DSP đang chọn.
    // V 8.19: nút AviWeb không ẩn nữa, chỉ khoá (mờ, bấm báo đang tạm dừng).
    // V 8.18: tạm dừng toàn bộ AviWeb (Check ATC, Submit FPL, điện DLA/CHG qua AviWeb) bằng công tắc port/aviweb_pause.ts; AMHS giữ nguyên.
    // Server presence owns NOTAM retention; disable the delayed browser-local deletion race.
    .replace(/\(function\(\)\{ try\{\s*const K = "nmPinsAlive:"[\s\S]*?\}\)\(\);/, '')
    // V 8.38: bảng Taxi fuel có nút Nhập Excel — đọc file Taxi-out Fuel theo quý vào bảng để xem trước, bấm Lưu mới ghi (port/taxi_import.ts).
    .replace('body: JSON.stringify({rows: ftReadTaxi(), months: months})', 'body: JSON.stringify({rows: ftReadTaxi(), months: months, source: window.__taxiImportSource || ""})')
    // V 8.39: Taxi fuel tra theo tháng cất cánh UTC của từng chuyến; nạp quý mới thì bảng quý trước được nhớ lại cho chuyến tháng cũ.
    .replace('$("#ftTaxiTitle").textContent = "Taxi fuel — đang dùng cột " + active;', '$("#ftTaxiTitle").textContent = "Taxi fuel — tháng hiện tại " + active + ((d.prev_months || []).length ? " · đang nhớ quý trước " + d.prev_months.join(" / ") : "");')
    .replace('tool tự dùng cột trùng tháng hiện tại.', 'mỗi chuyến dùng cột trùng tháng cất cánh theo giờ UTC (23:55Z ngày cuối tháng vẫn là tháng cũ, 00:00Z là tháng mới). Khi nạp quý mới, bảng quý trước được nhớ lại cho các chuyến tháng cũ.')
    .replace('("Đã lưu. FPL đang dùng cột " + (d.month || "") + ".")', '("Đã lưu. Mỗi chuyến tra theo tháng cất cánh UTC" + ((d.prev_months || []).length ? "; chuyến tháng " + d.prev_months.join(" / ") + " vẫn dùng bảng quý trước đã nhớ." : "."))')
    .replace(/(id="appVersion"[^>]*>)V [\d.]+/, '$1V 8.99')
    // Briefing mặc định nằm trong D:\\Briefing (không xả ra gốc ổ D).
    .split("Briefing = D:\\, RegNotice").join("Briefing = D:\\Briefing, RegNotice")
    .split("Briefing: D:\\\\\\nRegNotice").join("Briefing: D:\\\\Briefing\\nRegNotice")
    // V 8.88: Database → Airport Docs (tài liệu AIP/Jeppesen theo sân); lưu ý Admin duyệt hiện ở ô sân Flight Planning và mục AIRPORT DOC của Validation.
    // V 8.87: NOTAM RWY gộp một thẻ cho mỗi sân, ghi Đóng x/y RWY, mỗi RWY một ô kèm số NOTAM.
    // V 8.86: ô ENROUTE ALT tô đỏ khi có sân WX xấu hoặc dính giới hạn (sân đóng, APU, luật mọi vai trò); curfew so với khung ETD→ETA.
    // V 8.85: Admin sửa múi giờ từng sân trong Database → Airport; mọi phép đổi giờ địa phương → UTC dùng giá trị đã sửa.
    // V 8.84: khôi phục bảng KHB không còn giữ gói TAF cũ (thiếu sân ENROUTE ALT); nạp lại TAF sau khi khôi phục.
    // V 8.83: TAF nạp luôn cho mọi sân trong ENROUTE ALT (khung ETD→ETA), chỉ để hover, không đổi Extra.
    // V 8.82: hover từng mã sân ENROUTE ALT, tái dùng Airport Info/TAF mà không thay ô nhập hay focus.
    // V 8.81: tô đỏ từng cặp RWY đóng và ghi ĐÓNG; các cặp khác giữ màu thường, không xác nhận đang mở.
    // V 8.80: liệt kê từng cặp RWY và chiều dài mét từ Airport Info; thiếu dữ liệu ghi rõ, không suy chiều dài từ tọa độ.
    // V 8.79: Thông tin chung ghi tổng số RWY theo danh mục tham khảo; hai đầu cùng một đường băng tính một, không suy các RWY còn lại đang mở.
    // V 8.78: NOTAM đóng RWY tại sân của chuyến luôn CRITICAL (xét lịch D, không đọc được D thì theo B–C, không chờ AIP SUP); Thông tin chung hiện đúng số RWY và báo mức critical.
    // V 8.77: màu giao diện chọn ở nút ĐÊM lưu theo tài khoản, mở web ở máy nào cũng tự hiện; rê qua ô Mặc định không còn xoá màu đã lưu.
    // V 8.76: thẻ rê chuột sân bay nhận cả sân nước ngoài (IATA → ICAO qua từ điển), thiết kế lại thẻ sân bay và khối TAF tô màu.
    // V 8.72: chỉ còn tên PHAN THANH HY được tô đỏ đặc biệt ở cột DSP (bỏ BUI T H NHUNG).
    // V 8.75: rê chuột vào ô sân bay Flight Planning hiện thêm thẻ Airport Info (tên, Elev, TA, RFFS, RWY) phía trên giới hạn và TAF.
    // V 8.74: bảng SID/STAR ↔ RWY (học từ NOTAM hoặc Admin nhập); Check NOTAM báo khi SID/STAR của chuyến chỉ dùng RWY đang đóng.
    // V 8.73: Airport Info nạp 2.236 sân, thiết kế lại bảng/chi tiết, lọc RFFS, nhập file lớn theo từng lô.
    .replace('const DSP_HL = new Set(["PHAN THANH HY", "BUI T H NHUNG"]);', 'const DSP_HL = new Set(["PHAN THANH HY"]);')
    // V 8.71: bảng Flight Planning — đổi sân dự bị/số chuyến rồi bấm sang ô khác, con trỏ ở lại đúng ô vừa bấm.
    // V 8.70: ô dán AFTN Address lưu các dòng đúng, bỏ qua và liệt kê dòng sai thay vì từ chối cả danh bạ.
    // V 8.69: AFTN Address có ô "Thêm dòng" nhập tay CODE + địa chỉ; ô dán báo rõ dòng nào lỗi.
    // V 8.68: NOTAM vùng hạn chế/bắn ngoài khung giờ D) hoặc B–C lúc tàu qua không còn báo "có ảnh hưởng".
    // V 8.67: OFP còn in tổ bay cũ → ô CREW báo ≠ Lệch OFP, số CFP nháy đỏ để xuất REQ.
    // V 8.66: Briefing loại sân đi khỏi Enroute Alternate; TAF và NOTAM sân đi giữ trong Dept. APT.
    // V 8.64: máy quét ngầm vẫn chạy khi bảng trống; dropdown luôn hiện tên DSP đang chọn dù tạm bị khóa.
    // V 8.63: REQ tự lấy PLD Omni giữ nguyên EST, không cộng thêm 1000 kg; PAY nhập tay giữ nguyên.
    // V 8.60: tab đang chọn giữ chữ và biểu tượng tương phản với màu nền ở mọi bảng màu/night mode.
    // V 8.59: CREW hover tách DHD khỏi tổ bay làm việc, báo CAPT trống và lý do khóa gửi FliteBrief khi Excel thiếu cơ trưởng.
    // V 8.58: AviWeb mở lại cho mọi tài khoản dispatcher (công tắc AVIWEB_ADMIN_ONLY = false).
    // V 8.57: bảng Flight Planning thiết kế lại — đầu bảng sáng có vạch đỏ, chỉ kẻ ngang + vạch ngăn nhóm cột, nhãn bo tròn, ô tick mới, dòng trống để trắng.
    // V 8.56: Sohee AI chat dán (Ctrl+V)/kéo-thả/chọn ảnh và đọc ảnh; ảnh thu nhỏ trong trình duyệt, máy chủ kiểm tra loại/dung lượng (port/ai_chat_images.ts).
    // V 8.55: khôi phục ảnh máy bay, bảo vệ màu thương hiệu và căn ô lọc/nút theo bảng màu.
    // V 8.54: giữ cảnh báo vòng chờ trong SID/STAR, ghi rõ HLDG PATTERN + tên điểm.
    // V 8.53: cảnh báo ổ gà khu vực GA là BRIEFING INFO; giữ mức đóng sân/RWY và thay đổi minima.
    // V 8.52: radar thời tiết mặt đất hỏng đơn lẻ là BRIEFING INFO; không hạ mức khi có hạn chế khai thác khác.
    // V 8.51: khôi phục bảng chọn màu toàn web + night mode; màu được nhớ sau refresh/mở lại, giữ thiết kế bảng Flight Planning mới.
    // V 8.50: bảng Flight Planning giao diện lưới phẳng — ô nhập không viền, đường kẻ mảnh, mã/giờ canh giữa, hàng được tick tô nhạt; màu cảnh báo giữ nguyên.
    // V 8.49: bảng Flight Planning thao tác kiểu Excel — Enter/Shift+Enter và phím mũi tên chuyển ô, vào ô tự bôi đen, bảng vẽ lại không làm mất con trỏ/chữ đang gõ (port/khb_grid_nav.ts).
    // V 8.48: kết quả Check NOTAM tracking được nhớ trong trình duyệt (24 giờ, theo tài khoản) nên refresh web không mất (port/notam_track_store.ts).
    // V 7.98: tiêu đề cột bảng Flight Supervisor có nút lọc — gõ chữ hoặc tick giá trị, chỉ ẩn dòng trên màn hình
    // V 7.97 / PC 6.25: CHG AviWeb đọc đúng callsign trên khung cam của trang Change và bấm Submit form trước rồi mới nhập địa chỉ nhận.
    // V 7.96 / PC 6.24: form Change của AviWeb được nhận diện chuyến từ các ô nhập (callsign/DEP/DEST/DOF) ngay khi mở, trước khi nhập.
    // V 7.95: nhận diện đóng RWY theo nhiều cách viết (TEMPO CLSD, NOT AVBL, CLOSURE OF RWY…) và đọc lịch D) linh hoạt (ON/AND/tên ngày tháng đầy đủ/giờ trước ngày)
    // V 7.94: bảng AviWeb nhiều màu hơn, bỏ bước Xem lại — một nút Submit gửi thẳng (máy chủ vẫn xác minh lại nguồn)
    // V 7.93: hàng nút bảng AviWeb gọn lại — bỏ Copy/Xuất TXT, công tắc Hiện Chrome, nút Đóng, nút gửi nổi bật
    // V 7.92: bảng "Tất cả" có nút Dừng khi đang chạy — chuyến đang chạy xong thì ngừng, chuyến sau không chạy
    // V 7.91: Crewlist mới/AIMS tự nạp không kéo về Flight Supervisor khi đang ở tab khác; đối chiếu chạy nền
    // V 7.90: chuột phải thẻ thanh bên mở đúng chức năng trong tab trình duyệt mới qua /tool?tab=...
    // V 7.89: bảng Tất cả của cột Điện văn có cột loại điện (DLA/CHG/CHG/DLA), nhãn lọc theo loại và hai nút Submit AMHS / AviWeb.
    // V 7.88: REQ ưu tiên FL đã cấu hình trong ALT Route; A330 chỉ dùng 100,410 khi FL trống.
    // V 7.87: REQ giữ đúng PLD nhập tay; PLD trống xuất PAY÷CHECK thay cho 9999.
    // V 7.86: nhóm CRUCIAL đổi tên CRITICAL; NOTAM đóng RWY tại sân của chuyến (kể cả dự bị) luôn vào CRITICAL.
    // V 7.53: bảng FLT NO kéo thả qua các ô tick để tick/bỏ tick nhiều chuyến một lần.
    // V 7.49: NOTAM Romania (LRBB) / Hungary (LHCC) gọi tên vùng D/R/P/TRA/TSA/SG được vẽ từ AIP; toạ độ châu Âu dấu phẩy thập phân (495750,21N…) được đọc.
    // V 7.48: Enter/↑↓ và dán nhiều dòng ở bảng FLT NO bỏ qua ô tick, đi đúng ô nhập dòng kế.
    .replace('  const inp = next.querySelectorAll("input")[col];\n  inp.focus();', () => '  const inp = next.querySelectorAll(\'input[type="text"]\')[col];\n  inp.focus();')
    .replace('    const inputs = tr.querySelectorAll("input");\n    for(let c = 0; c < cells.length', () => '    const inputs = tr.querySelectorAll(\'input[type="text"]\');\n    for(let c = 0; c < cells.length')
    // V 7.47: toạ độ NOTAM bị xuống dòng giữa số (vd EDWW M3011/26) được nối lại trước khi vẽ, không còn đỉnh văng sang châu lục khác.
    // V 7.46: tick chọn chuyến nằm riêng ở cột FLT NO — có tick thì Add/Xuất briefing/Hiệu chỉnh BF/Add file/Xoá FLT chỉ chạy đúng chuyến đã tick; cột PIB/WX không dính.
    .replace('$("#tlClearFlt").onclick = () => {\n  for(const tr of tlRows()){', () => '$("#tlClearFlt").onclick = () => {\n  for(const tr of (window.tlPickRows ? tlPickRows(true) : tlRows())){')
    .replace('function ntCallsigns(){\n  const out = new Set();\n  for(const tr of tlRows()){', () => 'function ntCallsigns(){\n  const out = new Set();\n  for(const tr of (window.tlPickRows ? tlPickRows() : tlRows())){')
    .replace('</body>', () => `<style>.tl-pick{width:14px;height:14px;margin:0 6px 0 0;vertical-align:middle;accent-color:#c8102e;cursor:pointer;flex:none;touch-action:none}body.tl-dragging,body.tl-dragging *{user-select:none!important;cursor:ns-resize!important}#tlBody td.tl-fltcell{white-space:nowrap}#tlBody td.tl-fltcell input[data-col="0"]{width:calc(100% - 22px);vertical-align:middle}#tlBody tr.tl-on td.tl-fltcell input[data-col="0"]{border-color:#c8102e;box-shadow:0 0 0 1px #c8102e inset}</style><script>(function(){
function picks(){return [].slice.call(document.querySelectorAll('#tlBody .tl-pick'));}
window.tlPickRows=function(clear){var all=tlRows();var on=all.filter(function(tr){var c=tr.querySelector('.tl-pick');return c&&c.checked;});var res=on.length?on:all;if(clear)setTimeout(function(){picks().forEach(function(c){c.checked=false;});mark();},0);return res;};
function mark(){tlRows().forEach(function(tr){var c=tr.querySelector('.tl-pick');tr.classList.toggle('tl-on',!!(c&&c.checked));});hdr();}
function sync(){var b=document.getElementById('tlBody');if(!b)return;b.querySelectorAll('tr').forEach(function(tr){var td=tr.children[1];if(!td||td.querySelector('.tl-pick'))return;var inp=td.querySelector('input[data-col="0"]');if(!inp)return;td.classList.add('tl-fltcell');var c=document.createElement('input');c.type='checkbox';c.className='tl-pick';c.title='Tick để Add / Xuất briefing / Xoá FLT chỉ chuyến này — giữ chuột kéo lên/xuống để tick nhiều chuyến';c.setAttribute('aria-label','Chọn chuyến');td.insertBefore(c,inp);});hdr();}
function hdr(){var h=document.getElementById('tlPickAll');if(!h)return;var cs=picks();var n=cs.filter(function(c){return c.checked;}).length;h.checked=cs.length>0&&n===cs.length;h.indeterminate=n>0&&n<cs.length;}
function init(){var th=document.querySelector('#tlClearFlt');th=th&&th.closest('th');if(th&&!document.getElementById('tlPickAll')){var h=document.createElement('input');h.type='checkbox';h.id='tlPickAll';h.className='tl-pick';h.title='Tick tất cả chuyến ở cột FLT NO';h.setAttribute('aria-label','Chọn tất cả chuyến');var sp=th.querySelector('.tl-th')||th;sp.insertBefore(h,sp.firstChild);h.onchange=function(){picks().forEach(function(c){c.checked=h.checked;});mark();};}
var b=document.getElementById('tlBody');if(!b)return;sync();new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){if(ms[i].type==='childList'){sync();return;}}}).observe(b,{childList:true,subtree:true});b.addEventListener('change',function(e){if(e.target.classList&&e.target.classList.contains('tl-pick'))mark();});
var drag=null,skipClick=false;
function rowOf(el){var tr=el&&el.closest?el.closest('#tlBody tr'):null;return tr&&tr.querySelector('.tl-pick')?tr:null;}
function paint(j){var a=Math.min(drag.start,j),z=Math.max(drag.start,j);drag.rows.forEach(function(r,k){var cb=r.querySelector('.tl-pick');if(cb)cb.checked=(k>=a&&k<=z)?drag.state:drag.orig[k];});mark();}
b.addEventListener('pointerdown',function(e){var c=e.target;if(!c.classList||!c.classList.contains('tl-pick')||e.button!==0)return;var rows=tlRows();var i=rows.indexOf(c.closest('tr'));if(i<0)return;e.preventDefault();drag={rows:rows,start:i,state:!c.checked,orig:rows.map(function(r){var k=r.querySelector('.tl-pick');return !!(k&&k.checked);})};skipClick=true;document.body.classList.add('tl-dragging');paint(i);});
document.addEventListener('pointermove',function(e){if(!drag)return;var tr=rowOf(document.elementFromPoint(e.clientX,e.clientY));if(!tr)return;var j=drag.rows.indexOf(tr);if(j>=0)paint(j);});
function end(){if(!drag)return;drag=null;document.body.classList.remove('tl-dragging');setTimeout(function(){skipClick=false;},0);}
document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
b.addEventListener('click',function(e){if(skipClick&&e.target.classList&&e.target.classList.contains('tl-pick'))e.preventDefault();},true);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();})();</script></body>`)
    // V 7.44: popup ATC convert / Điện văn (ô soạn contenteditable) chỉ đóng bằng ✕ hoặc Esc.
    // V 7.40: chuyến mới đẩy lên FliteBrief chưa có crew không còn bị báo sai crew; Đổi hàng loạt bỏ qua chuyến crew đã đúng.
    // V 7.39: bảng So sánh giữ CHG DLA khi chuyến vừa đổi tàu vừa delay (nhận delay từ Crewlist, nhớ đổi tàu không theo giờ STD).
    // V 7.38: nháp ATC + EZFW trên Outlook Web có chữ ký OMC + banner Vietjet (trợ lý PC 6.18).
    // V 7.37: Database → AIP SUP liệt kê thêm các nước chưa có bộ đọc, ghi "chưa xác định được".
    // V 7.36: AIP SUP Singapore / Hàn Quốc / Hồng Kông / Malaysia tự đọc vùng; tab Database có mục AIP SUP theo quốc gia.
    // V 7.35: AIP SUP Thái Lan (CAAT eAIP) tự tải và vẽ vùng, gồm cung tròn quanh VOR.
    // V 7.34: tự quét AIMS dùng đúng Từ ngày/Đến ngày đã chọn, không tự cộng thêm ngày.
    // V 7.33: bản đồ SkyVector tự nhận edition AIRAC mới (hết bị trắng khi SkyVector sang chu kỳ mới).
    .replace('return "https://t.skyvector.com/ABPNMzP6pI9L/" + this.options.svLayer + "/2610/" +', 'const g = window.__svGet(); return g.base + "/" + this.options.svLayer + "/" + g.edition + "/" +')
    .replace('<head>', '<head><script>' + SV_SHIM + '</script>')
    .replace('  svLo.addTo(nmMap);\n', '  svLo.addTo(nmMap);\n  window.__svSync([svLo, svVfr]);\n')
    // V 7.26: header — vùng đỏ rộng hơn chứa đủ email, chữ credit/contact to hơn, thanh lọc hạ 10px.
    // V 7.25: ALT Route lưu riêng từng tài khoản, kể cả Admin; Admin không còn sửa bản chung.
    // V 7.24: web tắt quá 2 giờ thì ca mới xoá hết file cũ, cả MEL trên web và D:\\MEL; cảnh báo đỏ khi chưa tách MEL.
    // V 7.13: Outlook Web OK thì tự tải defect summary (chạy êm, 1 tab, giãn 30 phút).
    // V 7.03: CHG DLA/DLA/CHG TIME lấy ETD mới (Crewlist → UTC) cho giờ mới; đầu điện giữ EOBT AviWeb.
    // V 7.02: điện văn giữ CHG DLA sau khi đẩy CFP đúng tàu (nhớ đổi tàu theo từng chuyến).
    // V 7.01: khung hover FILE CHECK rộng đủ nội dung, không còn bị cột bên phải che.
    // V 7.00: nút tải Trợ lý PC lấy số bản từ manifest (không còn ghi cứng 6.10), chống cache trình duyệt.
    // V 6.98: SIGMET + Tro bụi núi lửa trên bản đồ NOTAM.
    // V 6.97: NOTES by Dispatcher mặc định có Link AIP Việt Nam.
    // V 6.96: bảng AIMS thiết kế lại, chọn giờ 24h (00–23), bỏ SA/CH.
    // V 6.90: Trợ lý PC 6.9 — Gửi ATC dùng tài khoản AviWeb đã lưu trên web thay vì credentials.json cũ trên máy.
    // V 6.91: dọn lệnh tạm Trợ lý PC (giữ 48h), tự xoá lệnh quá 10 ngày; chat hiện tin ngay khi gửi.
    // V 6.92: chat mở ở tin mới nhất, khay xem trước tệp/ảnh, thẻ tệp màu theo loại, thanh công cụ màu.
    // V 6.94: chat nhớ tin đã tải, không còn báo "Chưa có tin nhắn" khi mạng chậm; đếm tin chưa đọc gộp một lượt.
    // V 6.95: Trợ lý PC 6.10 — nút Bat-Tro-Ly tự tải/tự phục hồi khi ổ bị xoá, tự cập nhật giữa các lệnh.
    // V 6.93: Dán toạ độ hiểu nhiều kiểu viết (chữ trước/sau số, độ-phút-giây, thập phân, Q-line); 1 điểm vẽ ghim, 2 điểm vẽ đoạn.
    // Preserve airway/FIR identity when re-filtering the live JetPlan/OFP track.
    .replace('lat: p.lat, lon: p.lon, fl_ft: p.fl_ft, ete_min: p.ete_min, name: p.name', () => 'lat: p.lat, lon: p.lon, fl_ft: p.fl_ft, ete_min: p.ete_min, name: p.name, airway: p.airway || p.awy || "", fir: p.fir')
    // V 6.83: bản đồ đội bay chỉ nháy chuyến bị NOTAM ảnh hưởng thật (theo verdict đã lọc giờ/trần).
    .replace("  const only = nmResolveFleetId(flightId);\n  const ids = [];\n  let changed = false;", () => "  const only = nmResolveFleetId(flightId);\n  const ids = [];\n  let changed = false;\n  /* V 6.83: chỉ nháy chuyến mà kết quả lọc (đã xét giờ D/B–C và trần) thật sự liệt NOTAM này. */\n  const nmIdent = String((n && n.ident) || \"\").toUpperCase();\n  let hitIds = null;\n  if(nmIdent) Object.keys(tracks).forEach(function(id){\n    const v = tracks[id] && tracks[id].verdict;\n    if(!v || !Array.isArray(v.sections)) return;\n    hitIds = hitIds || {};\n    const has = function(rows){ return (rows || []).some(function(r){ return String((r && r.ident) || \"\").toUpperCase() === nmIdent; }); };\n    if(v.sections.some(function(s){ return has(s.rows) || (s.groups || []).some(function(g){ return has(g.rows); }); })) hitIds[id] = 1;\n  });")
    .replace("    if(!used) return;\n    ids.push(id);", () => "    if(!used || (hitIds && !hitIds[id])) return;\n    ids.push(id);")
    .replace("  const blink = [];\n  const bounds = [];\n  const seenAwy = {};\n  const legCuts = [];", () => "  const flashIds = hitIds ? ids.filter(function(id){ return hitIds[id]; }) : ids;\n  const blink = [];\n  const bounds = [];\n  const seenAwy = {};\n  const legCuts = [];")
    .replace("      if(ids.length && layer._nmFid && ids.indexOf(String(layer._nmFid)) < 0) return;", () => "      if(layer._nmFid && (flashIds.length || hitIds) && flashIds.indexOf(String(layer._nmFid)) < 0) return;")
    .replace("  ids.forEach(function(id){\n    const pts = (tracks[id] && tracks[id].track) || [];\n    pts.forEach(function(p){\n      const name = String(p.name || \"\").toUpperCase();\n      if(!want[name] || seenPt[name]) return;", () => "  flashIds.forEach(function(id){\n    const pts = (tracks[id] && tracks[id].track) || [];\n    pts.forEach(function(p){\n      const name = String(p.name || \"\").toUpperCase();\n      if(!want[name] || seenPt[name]) return;")
    // V 6.76: route KAPLI theo STD UTC + thời gian tới KAPLI (< 1700Z), cột TIME TO KAPLI.
    .replace('UTC đến 1500 lấy cột KAPLI, sau 1500 lấy cột ENVAR.', () => 'STD UTC + TIME TO KAPLI trước 1700Z lấy cột KAPLI, sau đó lấy ENVAR. Route chưa có thời gian thì dùng mốc STD 1500Z.')
    .replace('for(const key of ["route", "kapli", "envar", "opt", "note"]){', () => 'for(const key of ["route", "kapli", "envar", "kapli_time", "opt", "note"]){')
    .replace('for(const label of ["ROUTE", "KAPLI", "ENVAR", "OPT", "NOTE"]){', () => 'for(const label of ["ROUTE", "KAPLI", "ENVAR", "TIME TO KAPLI", "OPT", "NOTE"]){')
    .replace('ftRouteRow({route: "", kapli: "", envar: "", opt: "", note: ""})', () => 'ftRouteRow({route: "", kapli: "", envar: "", kapli_time: "", opt: "", note: ""})')
    .replace('  const col = (!isNaN(n) && n > 1500) ? "envar" : "kapli";', () => '  let col = (!isNaN(n) && n > 1500) ? "envar" : "kapli";\n  const km = String(row.kapli_time || "").trim().match(/^(\\d{1,2})[:.hH]?(\\d{2})$/);\n  if(!isNaN(n) && km && Number(km[2]) < 60) col = (Math.floor(n / 100) * 60 + (n % 100) + Number(km[1]) * 60 + Number(km[2]) < 1020) ? "kapli" : "envar";')
    // V 6.73: ẩn Paths, In GD/Tạo EZFW xuống hàng FliteBrief, skin hàng công cụ mới.
    .replace("<button class=\"btn small\" type=\"button\" title=\"In GD (giống nút In GD ở Print GD)\" onclick=\"document.getElementById('gdPrint').click()\">🖨 In GD</button>", () => '')
    .replace("<button class=\"btn small\" type=\"button\" title=\"Tạo ATC + EZFW nháp Outlook (giống nút Soạn nháp)\" onclick=\"document.getElementById('aeDraft').click()\">✉ Tạo EZFW</button>", () => '')
    // V 6.86: khôi phục nút File ATC Aviweb, đưa lên hàng FliteBrief cùng In GD/Tạo EZFW (gỡ bản gốc ở hàng KHÁC).
    .replace(/<button class="btn ico small t-soft" id="atPick"[\s\S]*?<\/button>/, () => '')
    .replace('<span class="tlnext" id="tlNext"></span>', () => "<button class=\"btn tl-quick\" type=\"button\" title=\"In GD (giống nút In GD ở Print GD)\" onclick=\"document.getElementById('gdPrint').click()\">🖨 In GD</button><button class=\"btn tl-quick\" type=\"button\" title=\"Tạo ATC + EZFW nháp Outlook (giống nút Soạn nháp)\" onclick=\"document.getElementById('aeDraft').click()\">✉ Tạo EZFW</button><button class=\"btn tl-quick\" type=\"button\" id=\"atPick\" title=\"Chọn file ATC (.txt) từ máy để gửi FPL lên AviWeb\">📂 File ATC Aviweb</button><span class=\"tlnext\" id=\"tlNext\"></span>")
    .replace('</head>', () => "<style id=\"tool-row-v673\">#wrapTool #btnPaths{display:none!important}#wrapTool .toolbars{gap:10px!important;padding:14px 16px!important;background:#f4f6f9!important}#wrapTool .tool-row{min-height:52px;padding:10px 14px!important;margin:0!important;border:1px solid #e5e9f0!important;border-radius:14px!important;box-shadow:0 1px 2px rgba(15,23,42,.04),0 6px 18px -14px rgba(15,23,42,.25)!important;transition:box-shadow .2s,border-color .2s}#wrapTool .tool-row:hover{border-color:#f3c2ca!important}#wrapTool .tool-row>.tlbl{flex:0 0 118px!important;height:32px!important;border-radius:10px!important;background:linear-gradient(135deg,#0f172a,#1e293b)!important;letter-spacing:.12em!important}#wrapTool .tool-row>.tlbl::before{background:#ff3b55!important;box-shadow:0 0 0 3px rgba(255,59,85,.25),0 0 8px #ff3b55!important}#wrapTool .tool-row .tg+.tg{border-left:1px dashed #dfe4ec!important;padding-left:12px!important}#wrapTool .tool-row .btn:not(#_):not(#_){height:32px!important;line-height:32px!important;padding:0 14px!important;border-radius:10px!important;background:linear-gradient(180deg,#ec2340,#cc1230)!important;border:1px solid #b80f2a!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 2px 6px -2px rgba(204,18,48,.5)!important;transition:transform .12s,box-shadow .15s,filter .15s}#wrapTool .tool-row .btn:not(#_):not(#_):hover:not(:disabled){transform:translateY(-1px);filter:brightness(1.06)}#wrapTool .tool-row .btn.t-soft:not(#_):not(#_){background:#fff!important;border-color:#f1b8c1!important;color:#c8102e!important;-webkit-text-fill-color:#c8102e!important;box-shadow:0 1px 2px rgba(15,23,42,.05)!important}#wrapTool .tool-row .btn.t-soft:not(#_):not(#_):not(#_) *{color:#c8102e!important;-webkit-text-fill-color:#c8102e!important}#wrapTool .tool-row .btn.t-soft:not(#_):not(#_):hover:not(:disabled){background:#fff1f3!important;border-color:#e31937!important}#wrapTool .tool-row .btn.tl-quick:not(#_):not(#_){background:linear-gradient(180deg,#1e293b,#0f172a)!important;border-color:#0f172a!important}#wrapTool .tool-row select{height:32px!important;border-radius:10px!important;background:#f8fafc!important;border:1px solid #dfe4ec!important;font-weight:600}#wrapTool .tool-row select:focus,#wrapTool .tool-row input:focus{outline:none;border-color:#e31937!important;box-shadow:0 0 0 3px rgba(227,25,55,.14)}#wrapTool .tool-row label.chk{padding:0 10px;height:32px;border-radius:10px;background:#f8fafc;border:1px solid #e5e9f0}#wrapTool .bf-alarm{border-radius:12px!important}</style></head>")
    // V 6.72: ẩn PIB ±h / WX h / ghi đè / nút Tự đính kèm (giữ mặc định 10h, 8h, không ghi đè, luôn tự đính kèm).
    .replace('</head>', () => '<style>label.chk:has(#tlHours),label.chk:has(#tlWxAge),label.chk:has(#tlOver),#tlAttach{display:none!important}</style></head>')
    // V 6.71: nút Xoá FLT / Xoá PIB/WX chuyển lên tiêu đề cột, kiểu chip hiện đại.
    .replace('<button class="btn small" id="tlClearFlt" title="Xoá cột FLT NO (giữ nguyên PIB/WX và vòng lặp)">Xoá FLT</button>', () => '')
    .replace('<button class="btn small" id="tlClearPib" title="Xoá cột PIB/WX và reset trạng thái tải (dừng vòng lặp)">Xoá PIB/WX</button>', () => '')
    .replace('<th style="width:130px">FLT NO</th>', () => '<th style="width:130px"><span class="tl-th">FLT NO<button type="button" class="tl-clr" id="tlClearFlt" title="Xoá cột FLT NO (giữ nguyên PIB/WX và vòng lặp)" aria-label="Xoá cột FLT NO"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>Xoá</button></span></th>')
    .replace('<th style="width:150px" title="Số hiệu dùng để tìm PIB và WX — sửa được">PIB/WX</th>', () => '<th style="width:150px" title="Số hiệu dùng để tìm PIB và WX — sửa được"><span class="tl-th">PIB/WX<button type="button" class="tl-clr" id="tlClearPib" title="Xoá cột PIB/WX và reset trạng thái tải (dừng vòng lặp)" aria-label="Xoá cột PIB/WX"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>Xoá</button></span></th>')
    .replace('</head>', () => '<style>.tooltbl .tl-th{display:flex;align-items:center;justify-content:space-between;gap:6px}.tooltbl .tl-clr{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 8px;border-radius:999px;border:1px solid rgba(255,255,255,.55);background:rgba(255,255,255,.14);color:inherit;font:600 10.5px/1 inherit;letter-spacing:.02em;cursor:pointer;transition:background .15s,color .15s,border-color .15s}.tooltbl .tl-clr:hover{background:#fff;color:#c8102e;border-color:#fff}.tooltbl .tl-clr:active{transform:scale(.96)}.tooltbl .tl-clr:focus-visible{outline:2px solid #fff;outline-offset:1px}</style></head>')
    // V 6.70: Giao ca thêm cột PIB / WX, tự tích khi chuyến đã có file PIB / WX.
    .replace('<th class="ho-mark">EDTO<label class="ho-tick"><input type="checkbox" id="hoAllEdto" title="Tích cả cột EDTO"></label></th>', () => '<th class="ho-mark">EDTO<label class="ho-tick"><input type="checkbox" id="hoAllEdto" title="Tích cả cột EDTO"></label></th><th class="ho-mark">PIB<label class="ho-tick"><input type="checkbox" id="hoAllPib" title="Tích cả cột PIB"></label></th><th class="ho-mark">WX<label class="ho-tick"><input type="checkbox" id="hoAllWx" title="Tích cả cột WX"></label></th>')
    .replace('const HO_TICKS = ["atc", "ezfw", "atfm", "edto"];', () => 'const HO_TICKS = ["atc", "ezfw", "atfm", "edto", "pib", "wx"];')
    .replace('      edto: tick("edto"),', () => '      edto: tick("edto"),\n      pib: tick("pib"),\n      wx: tick("wx"),')
    .replace('    edto: hit.edto || "",', () => '    edto: hit.edto || "",\n    pib: hit.pib || (f.has_pib ? "✓" : ""),\n    wx: hit.wx || (f.has_wx ? "✓" : ""),')
    .replace('  hoSetMarkCell(tr, 10, "atfm", na);', () => '  hoSetMarkCell(tr, 10, "atfm", na);\n  ["pib","wx"].forEach(function(k){ const b = tr.querySelector(\'input[data-ho="\' + k + \'"]\'); if(b && f["has_" + k]) b.checked = true; });')
    .replace('["hoAllEdto","edto"]]', () => '["hoAllEdto","edto"],["hoAllPib","pib"],["hoAllWx","wx"]]')
    // V 6.69: Extra fuel (TAF sân đến) chỉnh được trong ⚙ Filter setting — admin cho team, người khác bản riêng.
    .replace('<div class="nm-assess-btns"><button type="button" class="btn t-undo" data-act="reset">Về mặc định</button>', () => '<div class="nm-assess-btns"><button type="button" class="btn t-undo" onclick="exFuelCfgOpen()">⛽ Extra fuel</button><button type="button" class="btn t-undo" data-act="reset">Về mặc định</button>')
    .replace('</body>', () => EXTRA_CFG_JS + '</body>')
    // V 6.68: Check NOTAM quốc nội tự phân loại 5 mức theo từng chuyến — 4 ô CRITICAL/MANUAL CHECK/BRIEFING INFO/MINOR có số, bấm để lọc.
    // V 6.67: NOTAM VIP MOV — chuyến đáp trùng giờ VIP (ETA ±30′) báo CẦN EXTRA FUEL HOLDING, có mục riêng ở Thông tin chung.
    .replace(NM_TRACK_UNID, () => NM_TRACK_UNID + ' ' + NM_VIP_BADGE)
    .replace('        patch.unidentified_area = !!as.unidentified_area;', '        patch.unidentified_area = !!as.unidentified_area;\n        patch.vip_hold = !!as.vip_hold;')
    // V 6.65: Thông tin chung NOTAM quốc nội — mỗi mục liệt kê NOTAM theo từng chuyến.
    // V 6.64: Trợ lý PC 6.8 — mọi file ưu tiên ổ D, chỉ dự phòng C khi máy thật sự không có D (kiểm tra 3 nhịp, nhật ký ghi rõ khi dự phòng).
    // V 6.63: cột EXTRA ở Flight Supervisor gọn gàng: ô giữa, phút trên kg dưới, thiếu extra do WX hiện NEED xxM.
    // V 6.62: tách MEL mới tự xoá MEL cũ (máy chủ + folder PC); reload khi đang online không xoá file; popup đổi tàu ghi rõ bước lỗi.
    // V 6.61: REG AIMS viền đỏ khi file tàu attach khác tàu Crewlist dù FliteBrief đã đúng tàu.
    // V 6.60: cột Validation chỉ ghi Margin/Violation, chi tiết xem khi hover.
    // V 6.59: Flight Supervisor CHG chuyển xanh lá khi FliteBrief đã lên đúng tàu theo Crewlist.
    // V 6.58: nhãn trọng lượng gọn — vàng chỉ ghi "Margin", đỏ chỉ ghi "Violation"; chi tiết xem khi hover.
    // V 6.57: NOTAM FIR WIIF nhắc vùng Singapore WS(D)-14/44 nhận đúng ranh giới AIP Singapore, không còn UNIDENTIFIED AREA.
    // V 6.56: NOTAM nhắc đoạn route (A - B) chỉ tô đúng đoạn đó, cả trên chặng bay của chuyến (không tô tới SGN).
    // V 6.55: NOTAM ATS route chỉ tô route trùng tên trong quốc gia của FIR phát hành, cắt đúng đoạn (A - B) nếu có.
    // V 6.54: NOTAM núi lửa: một điểm toạ độ → vòng đệm 10 NM; nhiều toạ độ nối nhau → vẽ đủ đa giác.
    // V 6.53: nạp đủ vùng ENR 5.1 Thái Lan kể cả tiểu khu (VT D30W AREA 1/2); mã vùng nguy hiểm không còn bị đọc nhầm thành ATS route.
    // V 6.52: Esc chỉ đóng popup / thoát toàn màn hình, không huỷ việc đang chạy (dùng nút Stop); huỷ chủ động không báo "mất kết nối".
    .replace('    if($("#pathModal").classList.contains("open")){ $("#pathModal").classList.remove("open"); return; }\n    stopRunningJobs();', '    if($("#pathModal").classList.contains("open")){ $("#pathModal").classList.remove("open"); return; }')
    .replace('try{ if(typeof es.onerror === "function") es.onerror(new Event("error")); }catch(e){}', 'window.__userStop = true; try{ if(typeof es.onerror === "function") es.onerror(new Event("error")); }catch(e){} window.__userStop = false;')
    .replace('function write(text, cls){\n  try{', 'function write(text, cls){\n  if(window.__userStop && /mất kết nối/.test(String(text))){ text = "— đã dừng theo yêu cầu —"; cls = "sys"; }\n  try{')
    // V 6.85: bỏ hẳn cơ chế tự phóng to toàn màn hình khi bấm tab NOTAM Tracking — tab mở trong khung bình thường như các tab khác.
    .replace('</body>', () => `<style>#nmFullBtn{display:none!important}</style><script>(function(){try{localStorage.removeItem('nm.fullscreen.off')}catch(e){}document.body.classList.remove('nm-full');document.body.classList.remove('nm-on')})();</script></body>`)
    // V 6.17: ERA hợp lệ khi có trong OFP và không bị cảnh báo AIR OPS; chỉ báo lỗi ERA với chuyến ≥ 3h.
    .replace('ERA: chuyến 3PCT phải có sân enroute và TIME dưới 60p.', 'ERA: có ERA và không bị cảnh báo AIR OPS → hợp lệ; chỉ chuyến ≥ 3h thiếu/không đạt ERA mới báo lỗi.')
    // V 6.16: NOTAM map box 'Ẩn vùng xa route (>50 NM)' keeps every area (incl. MINOR) within 50 NM of the route.
    // V 6.14: tên tab thanh bên bằng tiếng Anh (chuẩn OCC); id giữ nguyên.
    .replace('title="Tạo KHB / FPL.req theo sheet TOOL từ file sohee">Tạo KHB</button>', 'title="Tạo KHB / FPL.req theo sheet TOOL từ file sohee">Flight Planning</button>')
    .replace('title="Bảng giao ca: chuyến bay, extra, ATC, EZFW, ATFM, note">Giao ca</button>', 'title="Bảng giao ca: chuyến bay, extra, ATC, EZFW, ATFM, note">Shift Handover</button>')
    .replace('aria-selected="true">Hiển thị chung<span', 'aria-selected="true">Flight Overview<span')
    .replace('aria-live="polite"></span>Dữ liệu so sánh</button>', 'aria-live="polite"></span>Flight Supervisor</button>')
    .replace('aria-selected="false">Công cụ hỗ trợ</button>', 'aria-selected="false">Dispatch Tools</button>')
    .replace('rồi tóm tắt">Check NOTAM</button>', 'rồi tóm tắt">NOTAM Tracking</button>')
    .replace('xuống D:\\Omni">Tự động tải</button>', 'xuống D:\\Omni">Auto Downloader</button>')
    .replace('(Selenium chạy nền)">Check ATC avi</button>', '(Selenium chạy nền)">ATC AviWeb Check</button>')
    .replace('theo sân bay">Giới hạn tàu và sân bay</button>', 'theo sân bay">Aircraft &amp; Airport Limits</button>')
    .replace('thời gian hiệu lực">Thiết lập file add</button>', 'thời gian hiệu lực">Notice Rules</button>')
    .replace('theo số chuyến">AFTN filling</button>', 'theo số chuyến">AFTN Filing</button>')
    .replace('bấm tab Dữ liệu so sánh để xác nhận', 'bấm tab Flight Supervisor để xác nhận')
    .replace('<input type="file" id="fileXls"', '<button type="button" class="btn act ico" id="btnAims" data-ico="⬇" title="Tải Crewlist trực tiếp từ AIMS (Daily Flight Schedule) bằng tài khoản AIMS đã lưu, rồi nạp vào So sánh">AIMS</button>\n          <input type="file" id="fileXls"')
    .replace('      </div>\n    </div>\n  </div>\n</div>\n\n<div class="modal" id="nmPinModal">', `      </div>
      <div class="accard" id="acAims">
        <div class="top"><b>AIMS</b><span class="use" id="acAimsSrc"></span></div>
        <p class="achint">Dùng cho nút AIMS trên thanh đầu trang: tự tải Crewlist (Daily Flight Schedule) thay cho tải tay. Mỗi người lưu tài khoản AIMS riêng.</p>
        <div class="acgrid">
          <div class="field"><label for="acAimsUser">AIMS User ID</label>
            <input type="text" id="acAimsUser" value="" autocomplete="off" spellcheck="false"></div>
          <div class="field"><label for="acAimsPass">Password</label>
            <input type="password" id="acAimsPass" placeholder="(giữ nguyên nếu để trống)"></div>
          <div class="field"><label for="acAimsBox">Email AIMS</label>
            <input type="email" id="acAimsBox" autocomplete="off" spellcheck="false" placeholder="ten@vietjetair.com" oninput="this.dataset.dirty=1"></div>
        </div>
        <div class="acfoot">
          <button class="btn primary small" id="acAimsSave">Lưu</button>
          <span class="acmsg" id="acAimsMsg"></span>
        </div>
      </div>
    </div>
  </div>
</div>

<div class="modal" id="nmPinModal">`)
    .replace('if(kind === "outlook") body.mailbox = $("#acOutlookBox").value.trim();', 'if(kind === "outlook") body.mailbox = $("#acOutlookBox").value.trim();\n    if(kind === "aims") body.mailbox = $("#acAimsBox").value.trim();')
    .replace('if(kind === "outlook" && info.mailbox) $("#acOutlookBox").value = info.mailbox;', 'if(kind === "outlook" && info.mailbox) $("#acOutlookBox").value = info.mailbox;\n      if(kind === "aims" && info.mailbox) $("#acAimsBox").value = info.mailbox;')
    .replace('$("#acOpscoreSave").onclick = () => acSave("opscore", "Opscore");', '$("#acOpscoreSave").onclick = () => acSave("opscore", "Opscore");\n$("#acAimsSave").onclick = () => acSave("aims", "Aims");')
    .replace('Aviweb:"aviweb",Opscore:"opscore"}[pf] || "";', 'Aviweb:"aviweb",Opscore:"opscore",Aims:"aims"}[pf] || "";')
    .replace('</body>', () => `<style>
.aims-pop{position:fixed;z-index:5000;width:360px;background:var(--x-card,#fff);color:var(--x-ink,#1e293b);border:1px solid rgba(148,163,184,.35);border-radius:16px;box-shadow:0 24px 60px -12px rgba(15,23,42,.35),0 0 0 1px rgba(255,255,255,.6) inset;padding:0 0 14px;font:14px/1.45 system-ui;max-height:calc(100vh - 140px);overflow:auto}
.aims-pop[hidden]{display:none}
.aims-pop>*:not(.aims-hd){margin-left:16px;margin-right:16px}
.aims-hd{display:flex;justify-content:space-between;align-items:center;font-size:16px;padding:12px 16px;margin-bottom:12px;background:linear-gradient(135deg,var(--pp-red,#E31937),#b3122b);color:#fff;border-radius:16px 16px 0 0;position:sticky;top:0;z-index:1}
.aims-ic{display:inline-grid;place-items:center;width:26px;height:26px;margin-right:8px;border-radius:8px;background:rgba(255,255,255,.2);font-size:14px}
.aims-x{border:0;background:rgba(255,255,255,.15);width:28px;height:28px;border-radius:8px;cursor:pointer;font-size:14px;color:#fff}.aims-x:hover{background:rgba(255,255,255,.3)}
.aims-hint{margin:0 0 12px;font-size:12.5px;color:#64748b;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px}
.aims-row{display:flex;gap:10px;margin-bottom:12px}.aims-row label{flex:1;font-weight:700;font-size:11.5px;letter-spacing:.04em;text-transform:uppercase;color:#64748b}
.aims-row input[type=date]{display:block;width:100%;box-sizing:border-box;margin-top:5px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:10px;font:600 14px system-ui;background:#fff;color:#0f172a}
.aims-hm{display:flex;align-items:center;gap:4px;margin-top:5px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:10px;background:#fff}
.aims-hm:focus-within,.aims-row input:focus{border-color:var(--pp-red,#E31937);box-shadow:0 0 0 3px rgba(227,25,55,.15);outline:0}
.aims-hm i{font-style:normal;font-weight:800;color:#0f172a}
.aims-hm select{flex:1;display:block !important;width:auto !important;margin:0 !important;border:0 !important;background:transparent !important;font:700 15px ui-monospace,monospace !important;color:#0f172a;padding:4px 2px !important;text-align:center;cursor:pointer;outline:0}
.aims-go{width:100%;padding:11px;border:0;border-radius:10px;background:linear-gradient(135deg,var(--pp-red,#E31937),#b3122b);color:#fff;font-weight:800;font-size:14px;cursor:pointer;box-shadow:0 8px 18px -8px rgba(227,25,55,.6);transition:transform .1s}
.aims-go:hover{transform:translateY(-1px)}
.aims-go:disabled{opacity:.6;cursor:wait;transform:none}
.aims-msg{min-height:18px;margin-top:8px;font-size:13px;font-weight:600;color:#15803d}.aims-msg.bad{color:#c62828}
.aims-watch{margin-top:12px;padding:12px;border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc}
.aims-wrow{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}
.aims-sw{display:flex;align-items:center;gap:6px;font-weight:800;font-size:14px;cursor:pointer}.aims-sw input{width:17px;height:17px;accent-color:var(--pp-red,#E31937)}
.aims-ev{font-size:13px;font-weight:600;white-space:nowrap;display:flex;align-items:center;gap:4px}.aims-ev select{display:inline-block !important;width:auto !important;margin:0 !important;padding:3px 4px;border:1px solid var(--x-line,#ccc);border-radius:6px;font:13px system-ui;background:transparent;color:inherit}
.aims-wst{font-size:12.5px;font-weight:600;color:#15803d;margin:4px 0}.aims-wst.bad{color:#c62828}
.aims-lh{display:flex;justify-content:space-between;align-items:center;margin:8px 0 4px;font-size:13.5px}
.aims-clr{border:1px solid var(--x-line,#ccc);background:transparent;color:inherit;border-radius:6px;padding:2px 8px;font-size:12px;cursor:pointer}
.aims-le{border:1px solid var(--x-line,#e2e2e2);border-radius:9px;padding:6px 8px;margin-bottom:6px}
.aims-lt{font-size:12px;font-weight:700;opacity:.7;margin-bottom:3px}
.aims-li{padding:4px 0;border-top:1px dashed var(--x-line,#e5e5e5);font-size:13px}.aims-li:first-of-type{border-top:0}
.aims-d{opacity:.7;font-size:12px}.aims-tx{font-size:12.5px;margin-top:2px}
.aims-k{display:inline-block;margin-right:5px;padding:1px 6px;border-radius:999px;font:800 10.5px/1.5 system-ui;color:#fff;background:#64748b}
.aims-k.reg{background:#c62828}.aims-k.crew{background:#7c3aed}.aims-k.time{background:#d97706}.aims-k.add{background:#16a34a}.aims-k.rem{background:#475569}
.aims-bell{position:absolute;top:-7px;right:-7px;font-size:13px;line-height:1;filter:grayscale(1);opacity:.75;pointer-events:none;z-index:2}
.aims-bell.on{filter:none;opacity:1}
.aims-cnt{position:absolute;top:-6px;right:-10px;min-width:16px;height:16px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:#dc2626;color:#fff;-webkit-text-fill-color:#fff;font:800 10px/16px system-ui;font-style:normal;text-align:center;box-shadow:0 0 0 2px #fff}
.aims-bell.ring{animation:aimsRing 1s ease-in-out 3}
@keyframes aimsRing{0%,100%{transform:rotate(0)}15%{transform:rotate(18deg)}30%{transform:rotate(-16deg)}45%{transform:rotate(12deg)}60%{transform:rotate(-8deg)}75%{transform:rotate(4deg)}}
header#mdRoom .filt-actions #btnAims{overflow:visible !important}
.aims-toast{position:fixed;right:18px;bottom:18px;z-index:6000;width:380px;max-width:calc(100vw - 36px);background:var(--x-card,#fff);color:var(--x-ink,#222);border:2px solid #dc2626;border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,.3);padding:10px 12px;font:13px/1.45 system-ui;cursor:pointer;animation:aimsIn .25s ease-out}
.aims-toast[hidden]{display:none}
.aims-th{display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:15px;color:#dc2626;margin-bottom:4px}
.aims-th button{border:0;background:none;cursor:pointer;font-size:15px;color:inherit}
.aims-ti{padding:3px 0;border-top:1px dashed var(--x-line,#e5e5e5)}
.aims-tf{margin-top:5px;font-weight:700;color:#15803d}
@keyframes aimsIn{from{transform:translateY(20px);opacity:0}to{transform:none;opacity:1}}
</style><script>${aimsCrewlistScript}</script></body>`)
    .replace('      sid_star_hit_names: n.sid_star_hit_names\n    }))', '      sid_star_hit_names: n.sid_star_hit_names,\n      sup_geoms: n.sup_geoms\n    }))')
    .replace('if(as && as.level === "NO IMPACT" && critIds.has(ident)){', 'if(as && as.level === "NO IMPACT" && critIds.has(ident) && !/Lịch D\\)|Ngoài khung giờ|B–C ngoài cửa sổ|B–C không giao/.test((as.reasons || []).join(" "))){')
    // V 8.68: vùng hạn chế/bắn chỉ tính "có ảnh hưởng" khi tàu qua đúng khung giờ B–C và lịch D).
    .replace('      if(nmHitCutsArea(hit)){', '      if(nmHitCutsArea(hit) && nmHitTimeOk(hit)){')
    .replace('    if(h.impact === "ref") continue;\n    if(h.kind === "FIR"', '    if(h.impact === "ref") continue;\n    if(!nmHitTimeOk(h)) continue;\n    if(h.kind === "FIR"')
    .replace('  const n = (place.notams || []).filter(x => nmMatchItem(x, q)).length;', '  const n = (place.notams_src || [...(place.notams || []), ...(place.dropped || [])]).filter(x => nmMatchItem(x, q)).length;')
    .replace('    nmPick = place.code;\n    nmShowDropped = false;', '    nmPick = place.code;\n    window.nmOvGroup = "";\n    nmShowDropped = false;')
    .replace('</body>', () => `<style>
.ma-ctl button{background:var(--x-card,#fff);color:var(--x-ink,#222);border:0;padding:6px 10px;font:700 12px/1.2 system-ui;cursor:pointer}
.ma-panel{position:fixed;right:18px;top:90px;z-index:4000;width:380px;max-height:80vh;overflow:auto;background:var(--x-card,#fff);color:var(--x-ink,#222);border:1px solid var(--x-line,#ccc);border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,.25);padding:12px;font:13px/1.4 system-ui}
.ma-panel[hidden]{display:none}
.ma-hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:15px}
.ma-hd button,.ma-rh button{border:0;background:none;cursor:pointer;font-size:14px;color:inherit}
.ma-panel label{display:block;margin:6px 0;font-weight:600}
.ma-panel input,.ma-panel textarea{display:block;width:100%;box-sizing:border-box;margin-top:3px;padding:6px 8px;border:1px solid var(--x-line,#ccc);border-radius:6px;font:12px/1.4 monospace;background:transparent;color:inherit}
.ma-panel textarea{height:110px;resize:vertical}
.ma-act{display:flex;gap:8px;margin:8px 0}
.ma-act button{flex:1;padding:7px;border-radius:6px;border:1px solid #d84315;background:#d84315;color:#fff;font-weight:700;cursor:pointer}
.ma-act .ma-clear{background:transparent;color:#d84315}
.ma-msg{min-height:16px;font-size:12px;color:#2e7d32}.ma-msg.bad{color:#c62828}
.ma-hint{margin:-2px 0 6px;font-size:11px;line-height:1.45;opacity:.75}
.ma-row{border-left:4px solid #999;padding:6px 8px;margin:6px 0;border-radius:6px;background:rgba(127,127,127,.08)}
.ma-rh{display:flex;gap:6px;align-items:center}.ma-rh span{flex:1;opacity:.75;font-size:12px}
.ma-v{margin-top:3px;font-weight:600}
.ma-cr{border-color:#c62828}.ma-cr .ma-v{color:#c62828}.ma-br{border-color:#f9a825}.ma-ok{border-color:#16a34a}.ma-ok .ma-v{color:#16a34a}.ma-mu{opacity:.7}
.nm-unid{cursor:pointer}
.nm-vip{display:inline-block;margin-left:8px;padding:1px 8px;border-radius:10px;font:800 11px/1.5 system-ui;font-style:normal;background:#fff7ed;color:#9a3412;border:1px solid #fb923c}
.nm-vip.on{background:#dc2626;color:#fff;border-color:#991b1b;animation:nmUnidBlink 1s steps(2,start) infinite}
.nm-verdict .nm-vd-sec[data-key=vip] .nm-vd-ico{background:#ea580c;-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black'%3E%3Cpath d='M12 2a10 10 0 100 20 10 10 0 000-20zm1 5v5.4l4 2.4-.8 1.3L11 13V7z'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black'%3E%3Cpath d='M12 2a10 10 0 100 20 10 10 0 000-20zm1 5v5.4l4 2.4-.8 1.3L11 13V7z'/%3E%3C/svg%3E")}
.nm-verdict .nm-vd-sec[data-key=vip].hit{background:#fff7ed;border-color:#fdba74}
.nm-verdict .nm-vd-sec[data-key=vip].hit .nm-vd-h,.nm-verdict .nm-vd-sec[data-key=vip].hit .nm-vd-ans{color:#c2410c}
.nm-verdict .nm-vd-sec[data-key=vip].hit .nm-vd-ico{background:#dc2626}
</style><script>window.nmIsVip=${isVipMovement.toString()};window.__ma={parse:${maParse.toString()},band:${maBand.toString()},check:${maCheck.toString()}};</script><script>${manualAreaScript}</script><script>${sigmetLayerScript}</script><script>${aiImageScript}</script></body>`)
    .replaceAll('btn.textContent = "Xuất briefing"', 'btn.textContent = "Tạo briefing + Add"')
    .replace('title="Soạn PDF Official Briefing cho các chuyến trong cột FLT NO (dùng bản đã Lưu nếu có), lưu vào folder briefing trên server">Xuất briefing</button>', 'title="Soạn PDF Official Briefing cho các chuyến trong cột FLT NO (dùng bản đã Lưu nếu có), rồi tự Add lên FliteBrief">Tạo briefing + Add</button>')
    .replace('$("#tlExportBrief").onclick = tlExportBrief;', '$("#tlExportBrief").onclick = async () => { const ex = await tlExportBrief(); if(ex && ex.ok && !ex.cancelled) await tlAddBriefFromFlt({noConfirm: true}); };')
    .replace('  if(ex.ok) await tlAddBriefFromFlt();\n  bfDupRemember([]);', '  if(ex.ok) await tlAddBriefFromFlt({noConfirm: true});\n  bfDupRemember([]);')
    .replace('if(!quiet && !confirm("Đính kèm " + d0.ready', 'if(!quiet && !opts.noConfirm && !confirm("Đính kèm " + d0.ready')
    .replace('    }, ids, {quiet: quiet});', '    }, ids, {quiet: quiet, noConfirm: !!opts.noConfirm});')
    // Xuất briefing theo lô nhỏ: mỗi lô một luồng ngắn để không bị đứt giữa chừng.
    .replace('  const go = async (callsigns, sectorIds) => {\n    const btn = $("#tlExportBrief");', `  const go = async (callsigns, sectorIds) => {
    const CH = 4, tot = {ok:0, failed:0, skipped:0, elapsed:0, folder:""};
    for(let i = 0; i < callsigns.length; i += CH){
      const part = callsigns.slice(i, i + CH);
      if(callsigns.length > CH) write("▶ lô " + (i/CH + 1) + "/" + Math.ceil(callsigns.length/CH) + ": " + part.join(", "), "sys");
      const r = await goOne(part, sectorIds);
      if(!r || r.cancelled) return {...tot, cancelled: !!(r && r.cancelled)};
      tot.ok += r.ok || 0; tot.failed += r.failed || 0; tot.skipped += r.skipped || 0;
      tot.elapsed += r.elapsed || 0; tot.folder = r.folder || tot.folder;
    }
    const b2 = $("#tlExportBrief"); if(b2){ b2.disabled = false; b2.textContent = "Tạo briefing + Add"; }
    return tot;
  };
  const goOne = async (callsigns, sectorIds) => {
    const btn = $("#tlExportBrief");`)
    .replace('          write("mất kết nối khi đang xuất briefing — các chuyến đã ✓ vẫn lưu trong kho; bấm Xuất briefing lại cho chuyến còn thiếu", "fail");\n          bxEs.close(); bxEs = null; bxJob = null;', '          write("mất kết nối ở lô này — các chuyến đã ✓ vẫn lưu trong kho; tiếp tục lô sau", "fail");\n          bxEs.close(); bxEs = null; bxJob = null;')
    .replace(/<div class="nm-tune-pop" id="nmTunePop" hidden>[\s\S]*?<\/ul>\n<\/div>/, () => "<div class=\"nm-tune-pop nmlg\" id=\"nmTunePop\" hidden>\n<style>\n.nmlg{font-size:13px;line-height:1.5}\n.nmlg .lg-h{font:800 15px/1.3 system-ui;margin:0 0 4px;color:#0f172a}\n.nmlg .lg-sub{margin:0 0 10px;color:#475569;font-size:12.5px}\n.nmlg .lg-t{font:800 11px/1 system-ui;letter-spacing:.08em;text-transform:uppercase;color:#E31937;margin:12px 0 6px}\n.nmlg .lg-grp{display:grid;gap:6px}\n.nmlg .lg-g{display:grid;grid-template-columns:118px 1fr;gap:8px;align-items:start;padding:7px 9px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0}\n.nmlg .lg-g b{display:inline-block;text-align:center;padding:3px 8px;border-radius:999px;color:#fff;font:800 11px/1.3 system-ui}\n.nmlg .c1 b{background:#dc2626}.nmlg .c2 b{background:#f59e0b}.nmlg .c3 b{background:#2563eb}.nmlg .c4 b{background:#64748b}\n.nmlg .lg-step{display:grid;grid-template-columns:26px 1fr;gap:8px;padding:6px 0;border-bottom:1px dashed #e2e8f0}\n.nmlg .lg-step:last-child{border-bottom:0}\n.nmlg .lg-n{width:24px;height:24px;border-radius:50%;background:#0f172a;color:#fff;font:800 12px/24px system-ui;text-align:center}\n.nmlg .lg-step strong{color:#0f172a}\n.nmlg table{width:100%;border-collapse:collapse;margin-top:4px;font-size:12px}\n.nmlg td,.nmlg th{padding:4px 6px;border-bottom:1px solid #eef2f7;text-align:left}\n.nmlg th{background:#f1f5f9;font-weight:800}\n.nmlg .lg-key{display:flex;flex-wrap:wrap;gap:6px}\n.nmlg .lg-key span{padding:3px 9px;border-radius:999px;font-weight:700;font-size:12px}\n.nmlg .k15{background:#dcfce7;color:#166534}.nmlg .k100{background:#fee2e2;color:#991b1b}.nmlg .k24{background:#dbeafe;color:#1e40af}\n</style>\n<p class=\"lg-h\">C\u00e1ch web l\u1ecdc NOTAM</p>\n<p class=\"lg-sub\">Kh\u00f4ng xo\u00e1 NOTAM n\u00e0o. M\u1ed7i NOTAM \u0111\u01b0\u1ee3c x\u1ebfp v\u00e0o <b>m\u1ed9t nh\u00f3m</b> v\u00e0 c\u00f3 ghi l\u00fd do.</p>\n<div class=\"lg-t\">Lu\u1eadt ch\u00ednh</div>\n<div class=\"lg-key\"><span class=\"k15\">C\u00e1ch route \u2264 15 NM</span><span class=\"k100\">FIR enroute: b\u1ecf v\u00f9ng d\u01b0\u1edbi FL100 c\u00e1ch DEP/ARR &gt; 50 NM</span><span class=\"k24\">C\u00f2n hi\u1ec7u l\u1ef1c trong 24h</span></div>\n<div class=\"lg-t\">4 nh\u00f3m k\u1ebft qu\u1ea3</div>\n<div class=\"lg-grp\">\n<div class=\"lg-g c1\"><b>CRITICAL</b><span>D\u00ednh chuy\u1ebfn. Nh\u00e3n <b style=\"background:#dc2626;padding:0 6px\">CRITICAL</b> l\u00e0 d\u00ednh ngay gi\u1edd bay, <b style=\"background:#f59e0b;padding:0 6px\">DELAY-ONLY</b> l\u00e0 ch\u1ec9 d\u00ednh khi chuy\u1ebfn tr\u1ec5 h\u01a1n buffer.</span></div>\n<div class=\"lg-g c2\"><b>MANUAL CHECK</b><span>Ch\u01b0a \u0111\u1ee7 d\u1eef li\u1ec7u \u0111\u1ec3 k\u1ebft lu\u1eadn, c\u1ea7n \u0111\u1ecdc tay. V\u00ed d\u1ee5: thi\u1ebfu B/C/E, v\u00f9ng kh\u00f4ng c\u00f3 ranh gi\u1edbi, l\u1ecbch D kh\u00f3 hi\u1ec3u.</span></div>\n<div class=\"lg-g c3\"><b>BRIEFING INFO</b><span>C\u00f3 li\u00ean quan nh\u01b0ng ch\u1ec9 \u0111\u1ec3 bi\u1ebft: taxiway/stand \u0111\u00f3ng, chim, WIP, \u0111\u00e8n, UAV ho\u1eb7c ch\u01b0\u1edbng ng\u1ea1i kh\u00f4ng c\u1ea5m bay.</span></div>\n<div class=\"lg-g c4\"><b>MINOR</b><span>Ch\u1eafc ch\u1eafn kh\u00f4ng \u1ea3nh h\u01b0\u1edfng. M\u1eb7c \u0111\u1ecbnh \u0111\u01b0\u1ee3c \u1ea9n, v\u1eabn m\u1edf ra xem l\u00fd do \u0111\u01b0\u1ee3c.</span></div>\n</div>\n<div class=\"lg-t\">C\u00e1c b\u01b0\u1edbc ki\u1ec3m tra (d\u1eebng ngay khi c\u00f3 k\u1ebft lu\u1eadn)</div>\n<div class=\"lg-step\"><span class=\"lg-n\">1</span><div><strong>\u0110\u1ecdc NOTAM</strong>: thi\u1ebfu m\u1ee5c B, C ho\u1eb7c E th\u00ec x\u1ebfp v\u00e0o MANUAL CHECK.</div></div>\n<div class=\"lg-step\"><span class=\"lg-n\">2</span><div><strong>Gi\u1edd hi\u1ec7u l\u1ef1c</strong>: so v\u1edbi gi\u1edd chuy\u1ebfn t\u1ea1i t\u1eebng s\u00e2n v\u00e0 FIR, t\u00ednh th\u00eam th\u1eddi gian tr\u1ec5 t\u1ed1i \u0111a 180 ph\u00fat.\n<table><tr><th>N\u01a1i</th><th>Khung gi\u1edd</th></tr>\n<tr><td>S\u00e2n \u0111i</td><td>ETD \u221260 / +60\u2032</td></tr><tr><td>S\u00e2n \u0111\u1ebfn</td><td>ETA \u221260 / +60\u2032</td></tr>\n<tr><td>D\u1ef1 b\u1ecb c\u1ea5t c\u00e1nh</td><td>ETD \u221215 / +60\u2032</td></tr><tr><td>D\u1ef1 b\u1ecb \u0111\u01b0\u1eddng bay</td><td>ETD \u2192 ETA +60\u2032</td></tr>\n<tr><td>D\u1ef1 b\u1ecb s\u00e2n \u0111\u1ebfn</td><td>ETA \u221260 / +60\u2032</td></tr><tr><td>FIR</td><td>L\u00fac v\u00e0o \u221260\u2032 / l\u00fac ra +60\u2032</td></tr></table>\nC\u00f3 th\u1ec3 ch\u1ec9nh \u1edf n\u00fat <b>\u2699 Filter setting</b>.</div></div>\n<div class=\"lg-step\"><span class=\"lg-n\">3</span><div><strong>L\u1ecbch m\u1ee5c D</strong>: x\u00e9t t\u1eebng ph\u00fat c\u1ee7a chuy\u1ebfn (DAILY, th\u1ee9, ng\u00e0y, EXC, SR/SS, HJ/HN). Kh\u00f4ng ph\u00fat n\u00e0o tr\u00f9ng th\u00ec x\u1ebfp v\u00e0o MINOR.</div></div>\n<div class=\"lg-step\"><span class=\"lg-n\">4</span><div><strong>V\u1ecb tr\u00ed</strong>: v\u00f9ng NOTAM c\u00e1ch route trong <b>15 NM</b>, ho\u1eb7c nh\u1eafc \u0111\u00fang SID/STAR, \u0111\u01b0\u1eddng bay ATS ho\u1eb7c \u0111\u00e0i tr\u00ean FPL. RFFS so theo CAT t\u00e0u (A321/A21N c\u1ea7n CAT 7, A333 c\u1ea7n CAT 9).</div></div>\n<div class=\"lg-step\"><span class=\"lg-n\">5</span><div><strong>\u0110\u1ed9 cao</strong>: FL c\u1ee7a chuy\u1ebfn t\u1ea1i \u0111i\u1ec3m giao ph\u1ea3i n\u1eb1m trong d\u1ea3i \u0111\u1ed9 cao c\u1ee7a NOTAM.<br>\u2022 <b>FIR \u0111i v\u00e0 FIR \u0111\u1ebfn</b>: t\u00ednh c\u1ea3 NOTAM d\u01b0\u1edbi FL100.<br>\u2022 <b>FIR enroute</b>: NOTAM c\u00f3 tr\u1ea7n d\u01b0\u1edbi FL100 x\u1ebfp v\u00e0o MINOR, tr\u1eeb khi v\u00f9ng NOTAM c\u00e1ch s\u00e2n \u0111i/\u0111\u1ebfn trong 50 NM (ch\u1ec9nh \u1edf \u2699 Filter setting) th\u00ec v\u1eabn x\u00e9t ti\u1ebfp.<br>\u2022 Ch\u01b0\u1edbng ng\u1ea1i l\u1ea5y \u0111\u1ed9 cao \u0111\u1ec9nh (ft AMSL).</div></div>\n<div class=\"lg-step\"><span class=\"lg-n\">6</span><div><strong>M\u1ee9c \u0111\u1ed9</strong>: th\u1eed d\u1eddi gi\u1edd bay t\u1eeb 0 \u0111\u1ebfn 180 ph\u00fat. D\u00ednh ngay ho\u1eb7c ch\u1ec9 c\u1ea7n tr\u1ec5 trong buffer (m\u1eb7c \u0111\u1ecbnh 60\u2032) l\u00e0 CRITICAL, tr\u1ec5 h\u01a1n buffer m\u1edbi l\u00e0 DELAY-ONLY.</div></div>\n<div class=\"lg-t\">Sau khi l\u1ecdc</div>\n<div class=\"lg-step\"><span class=\"lg-n\">\u2713</span><div>So v\u1edbi <b>Briefing pack</b> \u1edf nh\u1eefng s\u00e2n v\u00e0 FIR c\u1ea3 hai b\u00ean \u0111\u1ec1u c\u00f3. \u0110\u1ebfn <b>1 gi\u1edd tr\u01b0\u1edbc gi\u1edd bay</b>, web t\u1ef1 qu\u00e9t l\u1ea1i v\u00e0 b\u00e1o n\u1ebfu c\u00f3 NOTAM m\u1edbi.</div></div>\n</div>\n")
    .replace('const NM_ASSESS_DEF = {corridor_nm:5,', 'const NM_ASSESS_DEF = {corridor_nm:15,')
    .replace('fir_before:60, fir_after:60, alt_buffer_ft:10000};', 'fir_before:60, fir_after:60, alt_buffer_ft:10000, delay_buffer_minutes:60, enroute_low_port_nm:50};')
    .replace('data-k="max_delay_minutes"></label>\'', 'data-k="max_delay_minutes"></label>\'\n      + \'<label title="Chỉ dính khi trễ trong số phút này vẫn tính CRITICAL (nháy đỏ); trễ hơn mới là DELAY-ONLY">Buffer trễ tính CRITICAL (phút) <input type="number" min="0" max="1440" data-k="delay_buffer_minutes"></label>\'\n      + \'<label title="FIR enroute: NOTAM trần dưới FL100 nằm trong bán kính này quanh sân đi/đến vẫn được xét (tàu đang leo/hạ); xa hơn mới bỏ qua">FIR enroute dưới FL100: giữ nếu cách DEP/ARR ≤ (NM) <input type="number" min="0" max="500" step="5" data-k="enroute_low_port_nm"></label>\'')
    .replace('    else body.textContent = n.text || n.e_field || "";\n    item.appendChild(body);', `    else body.textContent = n.text || n.e_field || "";
    try{ nmHlKeys(body); }catch(_e){}
    item.appendChild(body);`)
    .replace('</body>', `<style>.nm-kw{font-weight:800;padding:0 3px;border-radius:4px}.nm-kw.r{background:#fee2e2;color:#b91c1c}.nm-kw.o{background:#ffedd5;color:#c2410c}.nm-kw.b{background:#dbeafe;color:#1d4ed8}</style><script>
function nmHlKeys(root){
  var RED=/^(CLSD|CLOSED|U\\/S|UNSERVICEABLE|NOT AVBL|NOT AVAILABLE|UNAVBL|PROHIBITED|PROHIBITED AREA|SUSPENDED|OUT OF SERVICE|NOT USABLE|DANGER|MISSILE|FIRING|ROCKET|GUN FIRING)$/i;
  var ORG=/^(WIP|WORK IN PROGRESS|OBST|OBSTACLE|CRANE|RESTRICTED|LIMITED|REDUCED|DEGRADED|CAUTION|BIRD|ACT|ACTIVE|UNMANNED|UAS|DRONE|LGT|LIGHTING)$/i;
  var re=/\\b(CLSD|CLOSED|U\\/S|UNSERVICEABLE|NOT AVBL|NOT AVAILABLE|UNAVBL|PROHIBITED|SUSPENDED|OUT OF SERVICE|NOT USABLE|DANGER|MISSILE|ROCKET|GUN FIRING|FIRING|WIP|WORK IN PROGRESS|OBST|OBSTACLE|CRANE|RESTRICTED|LIMITED|REDUCED|DEGRADED|CAUTION|BIRD|UNMANNED|UAS|DRONE|RWY\\s?\\d{2}[LRC]?(?:\\/\\d{2}[LRC]?)?|TWY\\s?[A-Z]\\d?|ILS|VOR|DME|NDB|GP|LOC|PAPI|FL\\s?\\d{2,3})\\b/gi;
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),list=[],t;
  while((t=w.nextNode())){ if(t.parentNode&&t.parentNode.closest&&t.parentNode.closest(".nm-kw"))continue; list.push(t); }
  list.forEach(function(tn){
    var s=tn.nodeValue; re.lastIndex=0; if(!re.test(s))return; re.lastIndex=0;
    var f=document.createDocumentFragment(),last=0,m;
    while((m=re.exec(s))){
      if(m.index>last)f.appendChild(document.createTextNode(s.slice(last,m.index)));
      var k=m[0],sp=document.createElement("span");
      sp.className="nm-kw "+(RED.test(k)?"r":ORG.test(k)?"o":"b");
      sp.textContent=k; f.appendChild(sp); last=m.index+k.length;
    }
    if(last<s.length)f.appendChild(document.createTextNode(s.slice(last)));
    tn.parentNode.replaceChild(f,tn);
  });
}</script></body>`)
    // Check NOTAM quốc nội gửi cấu hình ⚙ Filter setting để server phân loại 5 mức theo chuyến.
    .replace('    p.set("tid", tid);\n    const r = await fetch("/api/notam/check?" + p.toString(), {signal: controller.signal});', '    p.set("tid", tid);\n    try{ p.set("cfg", JSON.stringify(nmAssessCfg())); }catch(_e){}\n    const r = await fetch("/api/notam/check?" + p.toString(), {signal: controller.signal});')
    .replace('const nmGrpName = {impact:"IMPACT", manual:"MANUAL CHECK", brief:"BRIEFING INFO", noimpact:"NO IMPACT"};', 'const nmGrpName = {impact:"CRITICAL", manual:"MANUAL CHECK", brief:"BRIEFING INFO", noimpact:"MINOR"};')
    .replace('      tag.textContent = n.level + (n.level === "DELAY-ONLY"', '      tag.textContent = (n.level === "NO IMPACT" ? "MINOR" : n.level) + (n.level === "DELAY-ONLY"')
    .replace('BRIEFING INFO, NO IMPACT. Không xoá NOTAM nào; NO IMPACT nằm', 'BRIEFING INFO, MINOR. Không xoá NOTAM nào; MINOR nằm')
    .replace('(kể cả khi trễ tối đa) sẽ là NO IMPACT.', '(kể cả khi trễ tối đa) sẽ là MINOR.')
    .replace('<li><b>NO IMPACT</b> — chứng minh', '<li><b>MINOR</b> — chứng minh')
    .replace('Không phút nào bật → NO IMPACT.', 'Không phút nào bật → MINOR.')
    .replaceAll('if(nmLayerCtl) nmLayerCtl.addOverlay(nmAtsGroups[cc], nmAtsLabel(cc));', '')
    .replace('{"Sân bay": nmAdGroup, "Đài": nmNavGroup},', '{"Sân bay": nmAdGroup},')
    .replace('  $("#ftAtcMiss").textContent = (d.missed || []).join(" · ");', '  $("#ftAtcMiss").textContent = (d.missed || []).join(" · ");\n  $("#ftAtcMiss").style.cssText = /KHÔNG có giờ AviWeb/.test($("#ftAtcMiss").textContent) ? "color:#d10000;font-weight:800;font-size:14px" : "";')
    // Compare: NGÀY GIỜ -> NGÀY GIỜ CFP, plus a Crewlist STD/ETD column (ETD green).
    .replace('  ["NGÀY GIỜ", "Dòng trên:', '  ["NGÀY GIỜ CFP", "Dòng trên:')
    .replace('  ["CREW", "So theo mã nhân viên.', '  ["STD/ETD", "Giờ local theo Crewlist. Chỉ có STD thì hiện STD; có ETD mới thì hiện cả STD và ETD, ETD màu xanh lá."],\n  ["TAF", "Như bảng Hiển thị chung: TAF sân đáp trong ETA ±1 giờ."],\n  ["EXTRA", "Extra fuel OFP: giờ:phút · kg."],\n  ["CREW", "So theo mã nhân viên.')
    .replace('    tr.appendChild(timeCell(r));\n', `    tr.appendChild(timeCell(r));
    { const sx = document.createElement("td");
      if(r.crew_etd && r.crew_std && r.crew_etd !== r.crew_std){
        const s0 = document.createElement("span");
        s0.className = "v n"; s0.textContent = r.crew_std;
        s0.style.cssText = "text-decoration:line-through;opacity:.75";
        const ar = document.createElement("span");
        ar.textContent = " → "; ar.style.cssText = "opacity:.6";
        const v = document.createElement("span");
        v.className = "v"; v.style.cssText = "color:#16a34a;font-weight:700"; v.textContent = r.crew_etd;
        sx.title = "ETD mới (Crewlist)\\nSTD: " + r.crew_std;
        sx.appendChild(s0); sx.appendChild(ar); sx.appendChild(v);
      } else {
        const v = document.createElement("span");
        v.className = "v n"; v.textContent = r.crew_etd || r.crew_std || "—";
        if(r.crew_std || r.crew_etd) sx.title = (r.crew_etd ? "ETD" : "STD") + " (Crewlist)";
        sx.appendChild(v);
      }
      tr.appendChild(sx); }
    { const fx = (typeof cmpActionFlight === "function" && cmpActionFlight(r)) || null;
      const tt = document.createElement("td"); tt.className = "taf-cell";
      const xt = document.createElement("td"); xt.className = "num extra-cell";
      if(fx){ try{ paintTafWx(tt, fx); }catch(_){ tt.textContent = "—"; } try{ paintExtra(xt, fx); cmpExtraTidy(xt, fx); }catch(_){ xt.textContent = "—"; } }
      else { tt.textContent = "—"; xt.textContent = "—"; }
      tr.appendChild(tt); tr.appendChild(xt); }
`)
    // Compare EXTRA: one tidy centred badge per row (minutes on top, kg below);
    // WX shortfall becomes a readable NEED badge instead of a tiny blinking dash.
    .replace('function paintExtra(td, f){', `function cmpExtraTidy(td, f){
  const v = Number(f.extra_fuel) || 0;
  const w = (typeof W_CACHE !== "undefined" && W_CACHE[f.id]) || null;
  const kg = v || Number((w && w.extra_fuel) || 0);
  const raw = String((w && w.extra_time) || f.extra_time || "");
  const phut = raw && raw !== "0:00" ? raw : "";
  const need = extraNeedMin(f), low = need > 0 && extraHaveMin(f) < need;
  td.className = "num extra-cell cmp-xt";
  td.innerHTML = "";
  if(!kg && !low){
    const n = document.createElement("span"); n.className = "cx-none"; n.textContent = "—";
    td.appendChild(n); if(!td.title) td.title = "Không có extra fuel"; return;
  }
  const box = document.createElement("span");
  box.className = "cx-box" + (low ? " cx-low" : kg >= 1000 ? " cx-hi" : "");
  if(low){
    const t = document.createElement("span"); t.className = "cx-need"; t.textContent = "NEED " + need + "M";
    box.appendChild(t);
  }
  if(phut){
    const m = document.createElement("b"); m.className = "cx-min"; m.textContent = phut;
    box.appendChild(m);
  }
  const k = document.createElement("span"); k.className = "cx-kg" + (phut || low ? "" : " cx-solo");
  k.textContent = kg ? kg.toLocaleString("en-US") : "NO EXTRA";
  if(kg){ const u = document.createElement("small"); u.textContent = (f.fuel_units || "KG").toLowerCase(); k.appendChild(u); }
  box.appendChild(k);
  td.appendChild(box);
}
function paintExtra(td, f){`)
    .replace('</head>', `<style>
#cmpBody td.cmp-xt{text-align:center;vertical-align:middle;padding:4px 6px;min-width:80px;white-space:nowrap}
#cmpBody .cx-none{color:#cbd5e1;font-weight:700}
#cmpBody .cx-box{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;
  min-width:66px;padding:3px 9px;border-radius:9px;background:#f1f5ff;border:1px solid #d9e2fb;
  line-height:1.15;font-variant-numeric:tabular-nums;box-shadow:0 1px 2px rgba(15,23,42,.06)}
#cmpBody .cx-min{font-size:12.5px;font-weight:800;color:#1e3a8a;letter-spacing:.02em}
#cmpBody .cx-kg{font-size:10.5px;font-weight:600;color:#475569}
#cmpBody .cx-kg.cx-solo{font-size:12px;font-weight:800;color:#1e3a8a}
#cmpBody .cx-kg small{font-size:9px;margin-left:3px;color:#94a3b8;font-weight:700}
#cmpBody .cx-box.cx-hi{background:#fff7ed;border-color:#fdba74}
#cmpBody .cx-box.cx-hi .cx-min{color:#9a3412}
#cmpBody .cx-box.cx-low{background:#fef2f2;border-color:#fca5a5;animation:cx-pulse 1.6s ease-in-out infinite}
#cmpBody .cx-box.cx-low .cx-min{color:#b91c1c}
#cmpBody .cx-box.cx-low .cx-kg{color:#991b1b}
#cmpBody .cx-need{font-size:10px;font-weight:800;letter-spacing:.04em;color:#fff;background:#dc2626;
  border-radius:999px;padding:1px 7px;margin-bottom:1px}
@keyframes cx-pulse{0%,100%{box-shadow:0 0 0 0 rgba(220,38,38,.35)}50%{box-shadow:0 0 0 4px rgba(220,38,38,0)}}
</style></head>`)
    // General-table weather belongs to the whole cell, not just its small icon.
    // Read current flight data on entry and distinguish missing TAF from good WX.
    .replace(`  if(!segs && !raw && !t.tip) return;
  s.onmouseenter = ev => showTafTip(ev, "", segs, raw);
  s.onmousemove = moveTafTip;
  s.onmouseleave = hideTafTip;`, `  td.onmouseenter = ev => {
    const wx = f.taf_wx || {};
    let parts = Array.isArray(wx.segments) ? wx.segments : [];
    if(wx.metar && wx.metar.raw){
      const mt = new Date(wx.metar.time);
      const hm = isNaN(mt) ? "" : " " + String(mt.getUTCHours()).padStart(2,"0") + String(mt.getUTCMinutes()).padStart(2,"0") + "Z";
      const tafPart = parts.length ? parts : [{text: wx.raw || wx.snippet || "", hit:false}];
      parts = [{text:"METAR mới nhất" + hm + ":\\n", hit:false}, {text: wx.metar.raw, hit:true}, {text:"\\n\\nTAF:\\n", hit:false}].concat(tafPart);
    }
    const text = wx.raw || wx.snippet || wx.tip || wx.why || wx.label || "Chưa có dữ liệu TAF cho sân đáp; bấm TAF để cập nhật.";
    const destination = f.dest_icao || f.arr_icao || f.dest || f.arr || String(f.route || "").split(/[-/ ]+/).pop();
    showTafTip(ev, [f.callsign, destination, "TAF sân đáp"].filter(Boolean).join(" · "), parts, text);
  };
  td.onmousemove = moveTafTip;
  td.onmouseleave = hideTafTip;`)
    .replace('  if(!t || !t.closest) return;\n  if(_tipHost', '  if(!t || !t.closest) return;\n  if(t.closest("#wrapGeneral td.taf-cell")) return;\n  if(_tipHost')
    .replace('  if(_tipHost && _tipHost.contains(t)) return;', '  if(t.closest("td[data-ctip],.cmp-tip")){ tipRelease(); return; }\n  if(_tipHost && _tipHost.contains(t)) return;')
    // V 6.12: Compare FILE CHECK = Notice add + PIB/WX in one battery (last column, keeps nth-child rules).
    .replace('    if(tip) th.title = tip;\n    head.appendChild(th);\n  }\n', '    if(tip) th.title = tip;\n    head.appendChild(th);\n  }\n  { const th = document.createElement("th"); th.textContent = "FILE CHECK"; th.title = "Gộp file Notice add + PIB/WX. Đỏ = thiếu; nháy = sai tàu hoặc còn ≤1h tới STD mà thiếu."; const ra = [...head.children].find(x => x.textContent === "REG AIMS"); if(ra) ra.after(th); else head.appendChild(th); }\n')
    .replace('    tr.append(messageCell, briefCell, verifyCell);', '    tr.append(messageCell, briefCell, verifyCell);\n    { const fcc = cmpFileCheckCell(actionFlight); const lim = tr.querySelector("td.cmp-lim-cell"); if(lim) tr.insertBefore(fcc, lim); else tr.appendChild(fcc); }')
    .replace('function renderCompareTable(d, opts){', FILE_CHECK_FN + 'function renderCompareTable(d, opts){')
    .replace('</head>', FILE_CHECK_CSS + '</head>')
    ;
  cached = patchDefectSourcePage(patchNotamChangePopupPage(patchCmpCrewHoverPage(patchKhbEnrouteAlertPage(patchKhbAirportWxPage(patchKhbAirportHoverPage(cached))))))
    // Compare re-run button label: "Reload" (runs last so earlier patches still find "Cmp").
    .replace('data-talk="so lại FliteBrief / OFP.">Cmp</button>', 'data-talk="so lại FliteBrief / OFP.">Reload</button>')
    // V 6.13: Check OFP results open in a floating modal; the general tab is hidden.
    .replace('</body>', () => `<script>${ofpCheckModalScript}</script></body>`)
    .replaceAll('btn.textContent = "Cmp";', 'btn.textContent = "Reload";');
  cached = patchKhbPersistencePage(cached);
  cached = patchKhbDuplicateFlightsPage(cached);
  cached = patchKhbSectorIdentityPage(cached);
  cached = patchKhbGridNavPage(cached);
  cached = patchAiChatImagePage(cached);
  cached = patchAviwebEditorPage(cached);
  cached = patchNotamProcedureHighlightPage(cached);
  cached = patchNotamMapSearchPage(cached);
  cached = patchNotamSectorStatePage(cached);
  cached = patchNotamTrackStorePage(cached);
  cached = patchNotamFleetRoutePage(cached);
  cached = patchNotamObstaclePage(cached);
  cached = patchNotamRunwayCountPage(cached);
  cached = patchCmpQuietLogPage(cached);
  cached = patchCmpQuietRefreshPage(cached);
  cached = patchHandoverDatePage(cached);
  cached = patchLimitTipPage(patchCmpLimitAutoPage(cached));
  cached = patchBriefingAttentionPage(cached);
  cached = patchTabLauncherPage(cached);
  cached = patchCrewlistTabKeepPage(cached);
  cached = patchCmpColFilterPage(cached);
  cached = patchAtcMsgSummaryPage(cached);
  cached = patchToolRowsSkinPage(cached);
  cached = patchCmpBarSkinPage(cached);
  cached = patchNotamBarSkinPage(cached);
  cached = patchTafAutoPage(cached);
  cached = patchAdAvailabilityPage(cached);
  cached = patchNotamAltitudePage(cached);
  cached = patchPibwxAttachStatePage(cached);
  cached = patchAviwebPausePage(cached);
  cached = patchThemeRestorePage(cached);
  cached = patchKhbAirportDocsPage(cached);
  cached = cached.replace('</head>', () => `<style>${airportInfoCss}${airportDocsCss}</style></head>`)
    .replace('</body>', () => `<script>${airportInfoScript}</script><script>${airportDocsScript}</script></body>`);
  cached = patchAirportTimezoneDisplayPage(cached);
  return cached;
}

export const Route = createFileRoute("/tool-page")({
  server: {
    handlers: {
      GET: async () =>
        new Response(await page(), {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
            "CDN-Cache-Control": "no-store",
            "Pragma": "no-cache",
            "Expires": "0",
            "X-Frame-Options": "SAMEORIGIN",
          },
        }),
    },
  },
});
