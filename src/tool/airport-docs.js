/* Airport Docs: chart-pack library per airport + admin-approved notes/warnings. Network auth comes from the tool fetch shim. */
(function(){
  var $ = function(id){ return document.getElementById(id); };
  var esc = function(v){ return String(v == null ? '' : v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); };
  var KINDS = [['briefing','Airport Briefing'],['noise','Noise'],['works','Hạn chế / thi công'],['airport','Sơ đồ sân'],['star','STAR'],['sid','SID'],['approach','Approach'],['other','Khác']];
  var STATUS = {suggested:'Gợi ý',approved:'Đã duyệt',review:'Cần duyệt lại',ignored:'Bỏ qua'};
  var ROLES = [['DEP','DEP'],['ARR','ARR'],['ALT','ALT'],['ERA','ENROUTE ALT']];
  var admin = false, listPage = 0, listQ = '', seq = 0, cur = null, pdf = null, pdfUrl = '', pageNo = 1, renderSeq = 0, tab = 'pages', editing = null, timer = null;
  async function api(path, body){
    var r = await fetch('/api/airport-docs' + path, body === undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    var d = await r.json(); if(!r.ok || (d && d.error)) throw new Error((d && d.error) || 'Không đọc/lưu được Airport Docs.'); return d;
  }
  function msg(e, ok){ var m = $('adMsg'); if(!m) return; m.textContent = e && e.message || String(e || ''); m.className = 'ad-message' + (ok ? ' ad-ok' : ''); }
  function head(t, s){ $('adTitle').textContent = t; $('adSub').textContent = s; }
  function mb(n){ return n ? (n/1048576).toFixed(n > 10485760 ? 0 : 1) + ' MB' : '—'; }
  function day(s){ var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : '—'; }
  async function pdfLib(){
    if(!window.__adPdfjs){ var lib = await import('/vendor/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs'; window.__adPdfjs = lib; }
    return window.__adPdfjs;
  }
  function init(){
    var grid = document.querySelector('#wrapDatabase .dbx-grid'); if(!grid || $('adDialog')) return;
    var launch = document.createElement('button'); launch.type = 'button'; launch.id = 'adOpen'; launch.hidden = true; launch.onclick = function(){ open(''); }; document.body.appendChild(launch);
    var card = document.createElement('button'); card.type = 'button'; card.className = 'dbx-card'; card.dataset.btn = 'adOpen'; card.style.setProperty('--c', '#0e7490');
    card.innerHTML = '<span class="dbx-ic">📚</span><span class="dbx-t">Airport Docs</span><span class="dbx-d">Tài liệu AIP / Jeppesen theo sân · lưu ý và cảnh báo đã duyệt</span><span class="dbx-go">Mở bảng →</span>';
    grid.appendChild(card);
    var dialog = document.createElement('dialog'); dialog.id = 'adDialog'; dialog.setAttribute('aria-label', 'Airport Docs');
    dialog.innerHTML = '<div class="ad-head"><div class="ad-head-text"><h2 id="adTitle">Airport Docs</h2><p id="adSub"></p></div><span class="ad-role" id="adRole"></span><button type="button" class="ad-btn ad-icon" id="adClose" aria-label="Đóng Airport Docs">✕</button></div><div id="adMsg" class="ad-message" role="status"></div><div class="ad-body" id="adContent"></div>';
    document.body.appendChild(dialog);
    $('adClose').onclick = function(){ dialog.close(); closed(); };
    dialog.addEventListener('cancel', closed);
  }
  function closed(){ seq++; renderSeq++; if(pdf){ try{ pdf.destroy(); }catch(e){} } pdf = null; pdfUrl = ''; cur = null; editing = null; }
  async function open(icao){
    init(); var d = $('adDialog'); if(!d) return;
    if(!d.open) d.showModal();
    msg('');
    if(icao) await openAirport(icao); else { drawList(); await loadList(); }
  }
  window.adOpen = open;

  /* ---------- list ---------- */
  function drawList(){
    closedDetail();
    head('Airport Docs', 'Tài liệu khai thác sân bay · AIP / Jeppesen');
    $('adContent').innerHTML = '<div class="ad-bar"><input id="adQ" type="search" aria-label="Tìm mã sân" placeholder="Tìm mã ICAO…" maxlength="4" value="' + esc(listQ) + '"><span id="adCount" class="ad-muted"></span><span class="ad-grow"></span><span id="adAdmin"></span></div><div id="adDrop" class="ad-drop" hidden>Thả file PDF vào đây (tên file là mã sân, ví dụ UHMP.pdf)</div><div id="adUp" class="ad-up"></div><div class="ad-scroll"><table class="ad-table"><thead><tr><th>Sân</th><th>Số trang</th><th>Dung lượng</th><th>Lưu ý / cảnh báo</th><th>Ngày nạp</th></tr></thead><tbody id="adRows"></tbody></table></div><div class="ad-foot" id="adFoot"></div>';
    $('adQ').oninput = function(){ clearTimeout(timer); var v = this.value; timer = setTimeout(function(){ listQ = v; listPage = 0; loadList(); }, 250); };
  }
  function closedDetail(){ renderSeq++; if(pdf){ try{ pdf.destroy(); }catch(e){} } pdf = null; pdfUrl = ''; cur = null; editing = null; }
  async function loadList(){
    var mine = ++seq;
    try{
      var d = await api('?page=' + listPage + '&q=' + encodeURIComponent(listQ)); if(mine !== seq || !$('adRows')) return;
      admin = !!d.admin; $('adRole').textContent = admin ? 'Admin' : 'Chỉ xem';
      $('adCount').textContent = d.total + ' sân';
      $('adRows').innerHTML = d.rows.length ? d.rows.map(function(r){
        var ru = r.rules || {}, chips = '';
        if(ru.approved) chips += '<span class="ad-chip ok">' + ru.approved + ' đã duyệt</span>';
        if(ru.review) chips += '<span class="ad-chip warn">' + ru.review + ' cần duyệt lại</span>';
        if(admin && ru.suggested) chips += '<span class="ad-chip">' + ru.suggested + ' gợi ý</span>';
        return '<tr data-icao="' + esc(r.icao) + '" tabindex="0"><td><strong class="ad-icao">' + esc(r.icao) + '</strong>' + (r.ready ? '' : ' <span class="ad-chip warn">đang nạp</span>') + '</td><td>' + r.pages + '</td><td>' + mb(r.bytes) + '</td><td>' + (chips || '<span class="ad-muted">—</span>') + '</td><td>' + day(r.uploaded_at) + '</td></tr>';
      }).join('') : '<tr><td colspan="5" class="ad-empty">Không có sân nào khớp.</td></tr>';
      Array.prototype.forEach.call($('adRows').querySelectorAll('tr[data-icao]'), function(tr){
        tr.onclick = function(){ openAirport(tr.dataset.icao); };
        tr.onkeydown = function(ev){ if(ev.key === 'Enter') openAirport(tr.dataset.icao); };
      });
      var pages = Math.max(1, Math.ceil(d.total / d.page_size));
      $('adFoot').innerHTML = '<button type="button" class="ad-btn" id="adPrev"' + (listPage ? '' : ' disabled') + '>← Trước</button><span>Trang ' + (listPage + 1) + ' / ' + pages + '</span><button type="button" class="ad-btn" id="adNext"' + (listPage + 1 < pages ? '' : ' disabled') + '>Sau →</button>';
      $('adPrev').onclick = function(){ listPage--; loadList(); }; $('adNext').onclick = function(){ listPage++; loadList(); };
      if(admin && !$('adFile')){
        $('adAdmin').innerHTML = '<label class="ad-btn ad-primary">Tải PDF lên<input id="adFile" type="file" accept="application/pdf,.pdf" multiple hidden></label>';
        $('adFile').onchange = function(){ upload(Array.prototype.slice.call(this.files || [])); this.value = ''; };
        var body = $('adContent'), drop = $('adDrop');
        body.ondragover = function(ev){ ev.preventDefault(); drop.hidden = false; };
        body.ondragleave = function(ev){ if(ev.target === drop) drop.hidden = true; };
        body.ondrop = function(ev){ ev.preventDefault(); drop.hidden = true; upload(Array.prototype.slice.call(ev.dataTransfer.files || [])); };
      }
    }catch(e){ if(mine === seq) msg(e); }
  }
  /* Admin upload: file straight to storage, page texts read here, the old file stays current until the last batch. */
  async function upload(files){
    var box = $('adUp'); if(!box) return;
    for(var i = 0; i < files.length; i++){
      var f = files[i], m = /^([A-Za-z]{4})\.pdf$/.exec(f.name), line = document.createElement('div');
      line.className = 'ad-upline'; line.textContent = f.name + ' — '; box.appendChild(line);
      var say = function(t, cls){ line.textContent = f.name + ' — ' + t; line.className = 'ad-upline' + (cls ? ' ' + cls : ''); };
      if(!m){ say('bỏ qua: tên file phải là mã ICAO, ví dụ UHMP.pdf', 'bad'); continue; }
      try{
        var icao = m[1].toUpperCase();
        say('đang tải lên…');
        var slot = await api('/upload-url', {icao: icao});
        var put = await fetch(slot.url, {method:'PUT', headers:{'content-type':'application/pdf','x-upsert':'false'}, body: f});
        if(!put.ok) throw new Error('kho từ chối file (' + put.status + ')');
        say('đang đọc trang…');
        var lib = await pdfLib(), doc = await lib.getDocument({data: new Uint8Array(await f.arrayBuffer())}).promise, total = doc.numPages, batch = [], start = 0;
        for(var p = 1; p <= total; p++){
          var tc = await (await doc.getPage(p)).getTextContent();
          batch.push(tc.items.map(function(it){ return (it.str || '') + (it.hasEOL ? '\n' : ' '); }).join(''));
          if(batch.length === 40 || p === total){
            await api('/commit', {icao: icao, path: slot.path, start: start, total: total, pages: batch, last: p === total, bytes: f.size});
            start = p; batch = []; say('đang đọc trang ' + p + '/' + total + '…');
          }
        }
        try{ doc.destroy(); }catch(e){}
        say('xong, ' + total + ' trang', 'ok');
      }catch(e){ say('lỗi: ' + (e && e.message || e), 'bad'); }
    }
    loadList(); refreshActive();
  }

  /* ---------- one airport ---------- */
  async function openAirport(icao){
    var mine = ++seq; msg('');
    try{
      var d = await api('/pages?icao=' + encodeURIComponent(icao)); if(mine !== seq) return;
      admin = !!d.admin; $('adRole').textContent = admin ? 'Admin' : 'Chỉ xem';
      cur = d; tab = 'pages'; editing = null; pageNo = 1; pdf = null; pdfUrl = d.url || '';
      drawAirport();
    }catch(e){ if(mine === seq) msg(e); }
  }
  function drawAirport(){
    var d = cur, live = (d.rules || []).filter(function(r){ return r.status === 'approved' || r.status === 'review'; }).length;
    head(d.icao + ' · Airport Docs', d.found ? d.doc.pages + ' trang · ' + mb(d.doc.bytes) + ' · nạp ' + day(d.doc.uploaded_at) : 'Chưa có tài liệu cho sân này');
    $('adContent').innerHTML = '<div class="ad-bar"><button type="button" class="ad-btn" id="adBack">← Danh sách</button><div class="ad-tabs" role="tablist"><button type="button" role="tab" id="adTabPages" class="ad-tab">Trang tài liệu</button><button type="button" role="tab" id="adTabRules" class="ad-tab">Lưu ý &amp; cảnh báo' + (d.rules.length ? ' (' + (admin ? d.rules.length : live) + ')' : '') + '</button></div><span class="ad-grow"></span>' + (d.url ? '<a class="ad-btn" href="' + esc(d.url) + '" target="_blank" rel="noopener noreferrer">Mở PDF tab mới</a>' : '') + '</div><div id="adPane" class="ad-pane"></div>';
    $('adBack').onclick = function(){ drawList(); loadList(); };
    $('adTabPages').onclick = function(){ tab = 'pages'; drawPane(); }; $('adTabRules').onclick = function(){ tab = 'rules'; editing = null; drawPane(); };
    drawPane();
  }
  function drawPane(){
    $('adTabPages').setAttribute('aria-selected', tab === 'pages'); $('adTabRules').setAttribute('aria-selected', tab === 'rules');
    if(tab === 'pages') drawPages(); else drawRules();
  }
  function pageLabel(p){ return (p.chart_id || 'p.' + p.page) + (p.title ? ' · ' + p.title : ''); }
  function drawPages(){
    var d = cur, pane = $('adPane');
    if(!d.found){ pane.innerHTML = '<div class="ad-empty">Sân ' + esc(d.icao) + ' chưa có tài liệu trong kho.</div>'; return; }
    var side = '<div class="ad-side"><input id="adFind" type="search" aria-label="Tìm chữ trong tài liệu" placeholder="Tìm chữ trong tài liệu của sân…"><div id="adHits"></div><div id="adToc">';
    KINDS.forEach(function(k){
      var list = d.pages.filter(function(p){ return p.kind === k[0]; }); if(!list.length) return;
      side += '<details ' + (k[0] === 'briefing' || k[0] === 'noise' || k[0] === 'works' || k[0] === 'airport' ? 'open' : '') + '><summary>' + k[1] + ' <span class="ad-muted">' + list.length + '</span></summary>'
        + list.map(function(p){ return '<button type="button" class="ad-pg" data-p="' + p.page + '"><span>' + esc(pageLabel(p)) + '</span><i>' + esc(p.eff || '') + '</i></button>'; }).join('') + '</details>';
    });
    pane.innerHTML = side + '</div></div><div class="ad-view"><div class="ad-viewbar"><button type="button" class="ad-btn" id="adPgPrev" aria-label="Trang trước">←</button><span id="adPgInfo"></span><button type="button" class="ad-btn" id="adPgNext" aria-label="Trang sau">→</button><span class="ad-grow"></span>' + (admin ? '<button type="button" class="ad-btn" id="adPgRule">+ Lưu ý từ trang này</button>' : '') + '</div><div class="ad-canvas" id="adCanvasBox"><canvas id="adCanvas"></canvas><div id="adPgState" class="ad-muted"></div></div></div>';
    Array.prototype.forEach.call(pane.querySelectorAll('.ad-pg'), function(b){ b.onclick = function(){ show(Number(b.dataset.p)); }; });
    $('adPgPrev').onclick = function(){ show(pageNo - 1); }; $('adPgNext').onclick = function(){ show(pageNo + 1); };
    if(admin) $('adPgRule').onclick = function(){ tab = 'rules'; editing = {icao: d.icao, title: '', quote: '', page: pageNo, severity: 'amber', cond: {}, status: 'approved'}; drawPane(); };
    $('adFind').oninput = function(){ clearTimeout(timer); var v = this.value.trim(); timer = setTimeout(function(){ find(v); }, 300); };
    show(pageNo);
  }
  async function find(q){
    var box = $('adHits'); if(!box) return;
    if(q.length < 2){ box.innerHTML = ''; return; }
    try{
      var d = await api('/search?icao=' + cur.icao + '&q=' + encodeURIComponent(q)); if(!$('adHits') || $('adFind').value.trim() !== q) return;
      box.innerHTML = d.hits.length ? d.hits.map(function(h){ return '<button type="button" class="ad-pg ad-hit" data-p="' + h.page + '"><span>' + esc(pageLabel(h)) + '</span><em>…' + esc(h.snippet) + '…</em></button>'; }).join('') : '<div class="ad-muted ad-pad">Không thấy trong phần chữ của tài liệu.</div>';
      Array.prototype.forEach.call(box.querySelectorAll('.ad-pg'), function(b){ b.onclick = function(){ show(Number(b.dataset.p)); }; });
    }catch(e){ msg(e); }
  }
  async function show(n){
    var d = cur; if(!d || !d.found) return;
    n = Math.max(1, Math.min(d.doc.pages, n || 1)); pageNo = n;
    var mine = ++renderSeq, info = d.pages.filter(function(p){ return p.page === n; })[0] || {page: n};
    $('adPgInfo').textContent = 'Trang ' + n + ' / ' + d.doc.pages + ' · ' + pageLabel(info) + (info.eff ? ' · ' + info.eff : '');
    Array.prototype.forEach.call(document.querySelectorAll('#adPane .ad-pg'), function(b){ b.classList.toggle('on', Number(b.dataset.p) === n); });
    var state = $('adPgState'); state.textContent = 'Đang mở trang…';
    try{
      var lib = await pdfLib();
      if(!pdf) pdf = await lib.getDocument({url: pdfUrl, disableAutoFetch: true, disableStream: true, rangeChunkSize: 262144}).promise;
      if(mine !== renderSeq) return;
      var page = await pdf.getPage(n), box = $('adCanvasBox'); if(mine !== renderSeq || !box) return;
      var base = page.getViewport({scale: 1}), css = Math.max(320, box.clientWidth - 24) / base.width, dpr = Math.min(2, window.devicePixelRatio || 1);
      var vp = page.getViewport({scale: css * dpr}), canvas = document.createElement('canvas');
      canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height); canvas.style.width = Math.floor(vp.width / dpr) + 'px'; canvas.id = 'adCanvas';
      await page.render({canvasContext: canvas.getContext('2d'), viewport: vp}).promise;
      if(mine !== renderSeq || !$('adCanvas')) return;
      $('adCanvas').replaceWith(canvas); state.textContent = ''; box.scrollTop = 0;
    }catch(e){ if(mine === renderSeq) state.textContent = 'Không mở được trang này: ' + (e && e.message || e) + '. Thử nút "Mở PDF tab mới".'; }
  }

  /* ---------- rules ---------- */
  function condText(c){
    c = c || {}; var out = [];
    if(c.roles && c.roles.length) out.push(c.roles.join('/'));
    if(c.lt_from && c.lt_to) out.push(c.lt_from + '–' + c.lt_to + ' LT');
    if(c.types && c.types.length) out.push('tàu ' + c.types.join(', '));
    if(c.regs && c.regs.length) out.push('reg ' + c.regs.join(', '));
    if(c.valid_from || c.valid_to) out.push('hiệu lực ' + (c.valid_from || '…') + ' → ' + (c.valid_to || '…'));
    return out.length ? out.join(' · ') : 'Luôn áp dụng cho mọi vai trò của sân';
  }
  function drawRules(){
    var d = cur, pane = $('adPane');
    if(editing){ drawEditor(); return; }
    var h = '<div class="ad-rules"><div class="ad-bar">' + (admin ? '<button type="button" class="ad-btn ad-primary" id="adSuggest"' + (d.found ? '' : ' disabled') + '>Gợi ý từ tài liệu</button><button type="button" class="ad-btn" id="adNew">+ Thêm tay</button>' : '') + '<span class="ad-muted">Chỉ mục “Đã duyệt” mới hiện cảnh báo ở Flight Planning và Flight Supervisor. Sân chưa có mục nào không có nghĩa là không có hạn chế.</span></div>';
    var order = ['review','approved','suggested','ignored'];
    var rows = d.rules.slice().sort(function(a, b){ return order.indexOf(a.status) - order.indexOf(b.status) || (a.page || 0) - (b.page || 0); });
    if(!rows.length) h += '<div class="ad-empty">Chưa có lưu ý nào cho ' + esc(d.icao) + '.' + (admin ? ' Bấm “Gợi ý từ tài liệu” để máy đọc các trang chữ và đề xuất, hoặc thêm tay.' : '') + '</div>';
    rows.forEach(function(r){
      h += '<article class="ad-rule st-' + r.status + ' sev-' + r.severity + '"><div class="ad-rule-top"><span class="ad-sev">' + (r.severity === 'red' ? 'ĐỎ' : 'VÀNG') + '</span><strong>' + esc(r.title) + '</strong><span class="ad-chip st">' + STATUS[r.status] + '</span></div>'
        + '<div class="ad-rule-cond">' + esc(condText(r.cond)) + '</div>' + (r.quote ? '<blockquote>' + esc(r.quote) + '</blockquote>' : '')
        + '<div class="ad-rule-act">' + (r.page ? '<button type="button" class="ad-btn" data-go="' + r.page + '">Xem trang ' + esc(r.chart_id || r.page) + '</button>' : '')
        + (admin ? (r.status !== 'approved' ? '<button type="button" class="ad-btn ad-primary" data-ok="' + r.id + '">Duyệt</button>' : '') + '<button type="button" class="ad-btn" data-edit="' + r.id + '">Sửa</button>' + (r.status !== 'ignored' ? '<button type="button" class="ad-btn" data-skip="' + r.id + '">Bỏ qua</button>' : '') + '<button type="button" class="ad-btn ad-danger" data-del="' + r.id + '">Xoá</button>' : '') + '</div></article>';
    });
    pane.innerHTML = h + '</div>';
    var by = function(id){ return d.rules.filter(function(r){ return r.id === id; })[0]; };
    Array.prototype.forEach.call(pane.querySelectorAll('[data-go]'), function(b){ b.onclick = function(){ tab = 'pages'; pageNo = Number(b.dataset.go); drawPane(); }; });
    Array.prototype.forEach.call(pane.querySelectorAll('[data-edit]'), function(b){ b.onclick = function(){ editing = JSON.parse(JSON.stringify(by(b.dataset.edit))); drawPane(); }; });
    Array.prototype.forEach.call(pane.querySelectorAll('[data-ok]'), function(b){ b.onclick = function(){ var r = by(b.dataset.ok); save(Object.assign({}, r, {status: 'approved'})); }; });
    Array.prototype.forEach.call(pane.querySelectorAll('[data-skip]'), function(b){ b.onclick = function(){ var r = by(b.dataset.skip); save(Object.assign({}, r, {status: 'ignored'})); }; });
    Array.prototype.forEach.call(pane.querySelectorAll('[data-del]'), function(b){ b.onclick = async function(){
      if(!confirm('Xoá hẳn lưu ý này?')) return;
      try{ await api('/rule/delete', {id: b.dataset.del}); d.rules = d.rules.filter(function(r){ return r.id !== b.dataset.del; }); drawAirport(); tab = 'rules'; drawPane(); refreshActive(); }catch(e){ msg(e); }
    }; });
    if(admin){
      $('adNew').onclick = function(){ editing = {icao: d.icao, title: '', quote: '', page: null, severity: 'amber', cond: {}, status: 'approved'}; drawPane(); };
      $('adSuggest').onclick = async function(){
        this.disabled = true; this.textContent = 'Đang đọc tài liệu…'; msg('');
        try{
          var res = await api('/suggest', {icao: d.icao});
          var again = await api('/pages?icao=' + d.icao); cur.rules = again.rules; drawAirport(); tab = 'rules'; drawPane();
          msg(res.note || ('Đã thêm ' + res.added + ' gợi ý từ ' + res.pages + ' trang' + (res.dropped ? ' (bỏ ' + res.dropped + ' mục không có đoạn trích đúng nguyên văn)' : '') + '. Các gợi ý chưa cảnh báo cho tới khi được duyệt.'), true);
        }catch(e){ msg(e); var b = $('adSuggest'); if(b){ b.disabled = false; b.textContent = 'Gợi ý từ tài liệu'; } }
      };
    }
  }
  async function save(rule){
    try{
      var res = await api('/rule', {id: rule.id, icao: rule.icao, title: rule.title, quote: rule.quote, page: rule.page, severity: rule.severity, status: rule.status === 'review' ? 'approved' : rule.status, cond: rule.cond || {}});
      var d = cur, at = -1; d.rules.forEach(function(r, i){ if(r.id === res.rule.id) at = i; });
      if(at >= 0) d.rules[at] = res.rule; else d.rules.push(res.rule);
      editing = null; drawAirport(); tab = 'rules'; drawPane(); refreshActive();
    }catch(e){ msg(e); }
  }
  function drawEditor(){
    var r = editing, c = r.cond || {}, pane = $('adPane');
    var h = '<form class="ad-form" id="adForm"><h3>' + (r.id ? 'Sửa lưu ý' : 'Lưu ý mới') + ' · ' + esc(r.icao) + '</h3>'
      + '<label>Nội dung hiện cho Dispatcher<input name="title" maxlength="200" required value="' + esc(r.title) + '"><small>Ngắn gọn, ví dụ: Không có TWR, chỉ CTAF.</small></label>'
      + '<div class="ad-row"><label>Mức độ<select name="severity"><option value="amber"' + (r.severity !== 'red' ? ' selected' : '') + '>Vàng — cần lưu ý</option><option value="red"' + (r.severity === 'red' ? ' selected' : '') + '>Đỏ — không được vi phạm</option></select></label>'
      + '<label>Trang gốc trong PDF<input name="page" type="number" min="1" value="' + (r.page || '') + '"><small>Số trang trong file, để bấm mở đúng trang.</small></label></div>'
      + '<label>Đoạn trích nguyên văn<textarea name="quote" rows="3" maxlength="1000">' + esc(r.quote || '') + '</textarea></label>'
      + '<fieldset><legend>Áp dụng khi sân là</legend>' + ROLES.map(function(x){ return '<label class="ad-check"><input type="checkbox" name="role" value="' + x[0] + '"' + ((c.roles || []).indexOf(x[0]) >= 0 ? ' checked' : '') + '>' + x[1] + '</label>'; }).join('') + '<small>Không chọn gì = mọi vai trò.</small></fieldset>'
      + '<div class="ad-row"><label>Giờ địa phương từ (HHMM)<input name="lt_from" inputmode="numeric" maxlength="5" value="' + esc(c.lt_from || '') + '"></label><label>đến (HHMM)<input name="lt_to" inputmode="numeric" maxlength="5" value="' + esc(c.lt_to || '') + '"><small>So với ETD (DEP) hoặc ETA (ARR/ALT) theo múi giờ của sân. Để trống = mọi giờ.</small></label></div>'
      + '<div class="ad-row"><label>Loại tàu<input name="types" value="' + esc((c.types || []).join(', ')) + '"><small>Ví dụ: A330. Để trống = mọi loại.</small></label><label>Số đăng ký<input name="regs" value="' + esc((c.regs || []).join(', ')) + '"><small>Ví dụ: A688, A689.</small></label></div>'
      + '<div class="ad-row"><label>Hiệu lực từ ngày<input name="valid_from" type="date" value="' + esc(c.valid_from || '') + '"></label><label>đến ngày<input name="valid_to" type="date" value="' + esc(c.valid_to || '') + '"><small>Qua ngày này lưu ý tự hết.</small></label></div>'
      + '<div class="ad-bar"><button type="submit" class="ad-btn ad-primary">Lưu và duyệt</button><button type="button" class="ad-btn" id="adCancel">Huỷ</button></div></form>';
    pane.innerHTML = h;
    $('adCancel').onclick = function(){ editing = null; drawPane(); };
    $('adForm').onsubmit = function(ev){
      ev.preventDefault(); var f = new FormData(this), from = String(f.get('lt_from') || '').replace(/\D/g, ''), to = String(f.get('lt_to') || '').replace(/\D/g, '');
      if((from || to) && !(/^([01]\d|2[0-3])[0-5]\d$/.test(from) && /^([01]\d|2[0-3])[0-5]\d$/.test(to))){ msg('Giờ địa phương phải đủ cả hai ô, dạng HHMM (ví dụ 2300 và 0600).'); return; }
      save({id: r.id, icao: r.icao, title: String(f.get('title') || '').trim(), quote: String(f.get('quote') || ''), page: Number(f.get('page')) || null, severity: f.get('severity'), status: 'approved',
        cond: {roles: f.getAll('role'), lt_from: from, lt_to: to, types: String(f.get('types') || ''), regs: String(f.get('regs') || ''), valid_from: f.get('valid_from'), valid_to: f.get('valid_to')}});
    };
  }
  /* Approved rules feed the Flight Planning limits; reload them after every change here. */
  function refreshActive(){ if(typeof window.ftDocRulesLoad === 'function') window.ftDocRulesLoad(true); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(init, 0); }); else setTimeout(init, 0);
  var tries = 0, wait = setInterval(function(){ init(); if($('adDialog') || ++tries > 40) clearInterval(wait); }, 500);
})();
