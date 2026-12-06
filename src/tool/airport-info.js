/* Shared reference catalogue. Network auth is supplied by the existing tool fetch shim. */
(function(){
  var $ = function(id){ return document.getElementById(id); };
  var esc = function(v){ return String(v == null ? '' : v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); };
  var show = function(v){return v || 'Chưa có dữ liệu';};
  var num = function(n){return Number(n).toLocaleString('en-US');};
  var day = function(d){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||'');return m?m[3]+'/'+m[2]+'/'+m[1]:(d||'—');};
  var labels = {fir:'FIR',coordinates:'Coordinates',elevation:'Elevation (MSL)',transition_altitude:'Transition Altitude',arff:'RFFS / ARFF',timezone:'Time Zone',magnetic_variation:'Magnetic Variation',pattern_altitude:'Pattern Altitude',airport_type:'Airport Type',airport_of_entry:'Airport of Entry',slots:'Slots',fuel:'Fuel',city:'City',state_province:'State / Province',length:'Length',width:'Width',surface:'Surface',pair:'Runway',customs:'Customs',fbos:'FBO',information:'Operating Hours / Information',contacts:'Contacts',remarks:'Remarks',list:'Procedures'};
  var groupNames = {overview:'Overview',runways:'Runways',operational:'Operational Info',procedures:'Procedures'};
  var ALL_SECTIONS = ['overview','runways','operational','procedures'];
  var ICON = {
    search:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>',
    plane:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 19h19M4 15.5l3.2.6 12.1-4.4a1.9 1.9 0 0 0-1.3-3.6l-3.6 1.3-5.6-4.1-2 .7 3.6 4.9-3.2 1.2-2.2-1.5-1.5.5z"/></svg>',
    back:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    reload:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6"/></svg>',
    upload:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0L7 9m5-5 5 5M4 20h16"/></svg>',
    edit:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/></svg>'
  };
  var filter={q:'',country:'',arff:'',sort:'icao',missing:false};
  var admin=false, page=0, pageSize=50, total=0, batches=[], preview=[], skippedIds=[], detail=null, tab='overview', editing=false, sequence=0, detailSequence=0, timer=null;
  async function api(path,body){
    var r=await fetch('/api/airport-info'+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    var d=await r.json(); if(!r.ok || d.error) throw new Error(d.error || 'Không đọc/lưu được Airport Info.'); return d;
  }
  function msg(e,ok){var m=$('apMsg');m.textContent=e && e.message || String(e || '');m.className='ap-message'+(ok?' ap-message-ok':'');}
  function head(title,sub){$('apTitle').textContent=title;$('apSubtitle').textContent=sub;}
  function arffCat(text){var m=/^(?:Fire\s+|YES,\s*(?:ICAO\s+)?CAT\s*:?\s*)?(\d{1,2})(?!\d)/i.exec(text||''),n=m?Number(m[1]):0;return n>=1&&n<=10?n:0;}
  function arffBadge(text,cat){
    if(!text)return '<span class="ap-pill ap-pill-none">—</span>';
    var label,cls;
    if(cat){label='CAT '+cat;cls=cat>=9?'ok':cat>=6?'info':'warn';}
    else if(/^[A-E]$/.test(text)){label='Index '+text;cls='info';}
    else{label=text.length>16?text.slice(0,15)+'…':text;cls='none';}
    var rest=cat?text.replace(/^(?:Fire\s+|YES,\s*)?\d{1,2}\s*[,.]?\s*/i,''):'';
    return '<span class="ap-pill ap-pill-'+cls+'" title="'+esc(text)+'">'+esc(label)+'</span>'+(rest?'<span class="ap-sub ap-clip" title="'+esc(text)+'">'+esc(rest)+'</span>':'');
  }
  function runwayCell(m){
    if(!m)return '<span class="ap-muted">—</span>';
    return '<div class="ap-len"><strong>'+num(m)+' m</strong><span>'+num(Math.round(m*3.28084))+' ft</span></div><div class="ap-bar" aria-hidden="true"><i style="width:'+Math.max(6,Math.min(100,Math.round(m/40)))+'%"></i></div>';
  }
  function close(){detailSequence++;sequence++;batches=[];preview=[];skippedIds=[];}
  function init(){
    var grid=document.querySelector('#wrapDatabase .dbx-grid'); if(!grid || $('apDialog')) return;
    var launch=document.createElement('button');launch.type='button';launch.textContent='Airport Info';launch.onclick=open;launch.id='apOpen';launch.hidden=true;document.body.appendChild(launch);
    var card=document.createElement('button');card.type='button';card.className='dbx-card';card.dataset.btn='apOpen';
    card.innerHTML='<span class="dbx-ic">🛬</span><span class="dbx-t">Airport Info</span><span class="dbx-d">RWY · RFFS / ARFF · Operational Info</span><span class="dbx-go">Mở bảng →</span>';
    grid.appendChild(card);
    var dialog=document.createElement('dialog');dialog.id='apDialog';dialog.className='ap-dialog';dialog.setAttribute('aria-label','Airport Info');
    dialog.innerHTML='<div class="ap-head"><span class="ap-logo">'+ICON.plane+'</span><div class="ap-head-text"><h2 id="apTitle">Airport Info</h2><p id="apSubtitle">Airport reference · ForeFlight</p></div><span class="ap-role" id="apRole"></span><button type="button" class="ap-btn ap-icon" id="apClose" aria-label="Đóng Airport Info">✕</button></div><div class="ap-body"><div id="apMsg" class="ap-message" role="status"></div><div id="apContent"></div></div>';
    document.body.appendChild(dialog);$('apClose').onclick=function(){dialog.close();close();};
    dialog.addEventListener('cancel',close);
  }
  async function open(){ $('apDialog').showModal();page=0;drawList();await loadRows(); }
  function drawList(){
    detail=null;editing=false;detailSequence++;
    head('Airport Info','Danh mục sân bay tham chiếu · nguồn ForeFlight');
    var h='<section class="ap-stats" id="apStats" aria-label="Tổng quan dữ liệu"></section><div class="ap-filter"><label class="ap-search">'+ICON.search+'<input id="apSearch" type="search" aria-label="Tìm sân bay" placeholder="Tìm ICAO, IATA hoặc tên sân bay…" value="'+esc(filter.q)+'"></label><select id="apCountry" aria-label="Quốc gia"><option value="">Tất cả quốc gia</option></select><select id="apArff" aria-label="RFFS tối thiểu"><option value="">Mọi cấp RFFS</option>';
    [10,9,8,7,6,5,4].forEach(function(n){h+='<option value="'+n+'" '+(String(n)===filter.arff?'selected':'')+'>RFFS ≥ CAT '+n+'</option>';});
    h+='</select><select id="apSort" aria-label="Sắp xếp"><option value="icao">Sắp theo ICAO</option><option value="rwy" '+(filter.sort==='rwy'?'selected':'')+'>RWY dài nhất trước</option></select><label class="ap-toggle"><input type="checkbox" id="apMissing" '+(filter.missing?'checked':'')+'><span>Thiếu dữ liệu</span></label><button type="button" class="ap-btn ap-icon" id="apReload" aria-label="Tải lại Airport Info">'+ICON.reload+'</button><span class="ap-grow"></span><span id="apAdminTools"></span></div><div id="apRows"></div><div class="ap-foot" id="apFoot"></div>';
    $('apContent').innerHTML=h;
    $('apSearch').oninput=function(){filter.q=this.value;clearTimeout(timer);timer=setTimeout(function(){page=0;loadRows();},300);};
    $('apCountry').onchange=function(){filter.country=this.value;page=0;loadRows();};
    $('apArff').onchange=function(){filter.arff=this.value;page=0;loadRows();};
    $('apSort').onchange=function(){filter.sort=this.value;page=0;loadRows();};
    $('apMissing').onchange=function(){filter.missing=this.checked;page=0;loadRows();};
    $('apReload').onclick=function(){loadRows();};
  }
  async function loadRows(){
    var id=++sequence, f=JSON.stringify(filter); msg('');
    if($('apRows') && !$('apRows').innerHTML)$('apRows').innerHTML='<div class="ap-empty">Đang tải…</div>';
    try{
      var d=await api('?page='+page+'&q='+encodeURIComponent(filter.q)+'&country='+encodeURIComponent(filter.country)+'&arff='+encodeURIComponent(filter.arff)+'&sort='+filter.sort+'&missing='+(filter.missing?'1':'0'));
      if(id!==sequence || !$('apDialog').open || !$('apRows'))return;
      if(JSON.stringify(filter)!==f){loadRows();return;}
      admin=d.admin;total=d.total||0;pageSize=d.page_size||50;
      $('apRole').textContent=admin?'Admin · được sửa':'Chỉ xem';$('apRole').className='ap-role'+(admin?' ap-role-admin':'');
      var s=d.stats||{},countries=d.countries||[];
      $('apStats').innerHTML=[['Sân bay',num(s.total||0)],['Quốc gia',num(countries.length)],['Có đường băng',num(s.with_runways||0)],['Có RFFS / ARFF',num(s.with_arff||0)],['Dữ liệu ngày',day(s.capture_date)]].map(function(t){return '<div class="ap-stat"><span>'+t[0]+'</span><strong>'+esc(t[1])+'</strong></div>';}).join('');
      var select=$('apCountry');
      if(select.options.length!==countries.length+1){var o='<option value="">Tất cả quốc gia</option>';countries.forEach(function(c){o+='<option value="'+esc(c.country)+'" '+(c.country===filter.country?'selected':'')+'>'+esc(c.country)+' ('+c.n+')</option>';});select.innerHTML=o;}
      if(admin && !$('apImport')){
        $('apAdminTools').innerHTML='<button type="button" class="ap-btn ap-primary" id="apImport">'+ICON.upload+'Nhập JSON</button><input type="file" id="apFile" accept=".json,application/json" hidden>';
        $('apImport').onclick=function(){$('apFile').value='';$('apFile').click();};
        $('apFile').onchange=async function(){var picked=this.files[0];if(!picked)return;try{if(picked.size>80000000)throw new Error('File quá lớn.');msg('Đang đọc file…',true);split(JSON.parse(await picked.text()));await importPreview();}catch(e){msg(e);}};
      }
      var h='<div class="ap-table-scroll"><table class="ap-list" aria-label="Danh sách sân bay"><thead><tr><th>Sân bay</th><th>Quốc gia / FIR</th><th>RFFS / ARFF</th><th>RWY dài nhất</th><th>Dữ liệu</th></tr></thead><tbody>';
      (d.rows||[]).forEach(function(r){
        h+='<tr class="ap-row" data-airport="'+esc(r.icao)+'"><td><div class="ap-airport"><button type="button" class="ap-code" data-open="'+esc(r.icao)+'" aria-label="Mở '+esc(r.icao)+'">'+esc(r.icao)+'</button><div class="ap-name"><strong>'+esc(r.airport_name||'—')+'</strong>'+(r.iata?'<span class="ap-iata">'+esc(r.iata)+'</span>':'')+'</div></div></td><td>'+esc(r.country||'—')+'<span class="ap-sub">'+esc(r.fir)+'</span></td><td>'+arffBadge(r.arff,r.arff_cat)+'</td><td>'+runwayCell(r.longest_runway_m)+'</td><td><span class="ap-date">'+esc(day(r.capture_date))+'</span>'+(r.has_runways?'':'<span class="ap-pill ap-pill-warn ap-pill-small">Chưa có RWY</span>')+'</td></tr>';
      });
      h+='</tbody></table></div>';
      if(!(d.rows||[]).length)h='<div class="ap-empty">'+(!s.total?'Chưa có sân đã lưu.':'Không có sân phù hợp với bộ lọc.')+'</div>';
      $('apRows').innerHTML=h;
      var pages=Math.max(1,Math.ceil(total/pageSize)),from=total?page*pageSize+1:0,to=Math.min(total,(page+1)*pageSize);
      $('apFoot').innerHTML='<span>'+num(from)+'–'+num(to)+' trong '+num(total)+' sân</span><div class="ap-pager"><button type="button" class="ap-btn ap-icon" id="apFirst" '+(!page?'disabled':'')+' aria-label="Trang đầu">«</button><button type="button" class="ap-btn ap-icon" id="apPrev" '+(!page?'disabled':'')+' aria-label="Trang trước">‹</button><span>Trang '+(page+1)+' / '+pages+'</span><button type="button" class="ap-btn ap-icon" id="apNext" '+(page+1>=pages?'disabled':'')+' aria-label="Trang sau">›</button><button type="button" class="ap-btn ap-icon" id="apLast" '+(page+1>=pages?'disabled':'')+' aria-label="Trang cuối">»</button></div>';
      $('apFirst').onclick=function(){page=0;loadRows();};$('apPrev').onclick=function(){page--;loadRows();};$('apNext').onclick=function(){page++;loadRows();};$('apLast').onclick=function(){page=pages-1;loadRows();};
      document.querySelectorAll('#apRows [data-airport]').forEach(function(row){row.onclick=function(){loadDetail(row.dataset.airport);};});
    }catch(e){if(id===sequence)msg(e);}
  }
  function fieldLabel(key){var parts=key.split('.');return (parts[0]==='runway'?parts[1]+' · ':'')+(labels[parts[parts.length-1]]||parts[parts.length-1]);}
  function fieldValue(key,value){
    var manual=Object.prototype.hasOwnProperty.call(detail.row.overrides,key);
    if(editing)return '<textarea data-edit="'+esc(key)+'" aria-label="'+esc(fieldLabel(key))+'">'+esc(value)+'</textarea>'+(manual?'<label class="ap-sub"><input type="checkbox" data-reset="'+esc(key)+'"> Dùng lại nguồn ForeFlight</label>':'');
    return (value?esc(value):'<span class="ap-muted">Chưa có dữ liệu</span>')+(manual?'<span class="ap-pill ap-pill-info ap-pill-small">Sửa tay</span>':'');
  }
  async function loadDetail(icao){
    var id=++detailSequence;sequence++;msg('');
    try{var d=await api('/detail?icao='+encodeURIComponent(icao));if(id!==detailSequence || !$('apDialog').open)return;detail=d;admin=d.admin;tab='overview';editing=false;drawDetail();$('apDialog').querySelector('.ap-body').scrollTop=0;}catch(e){msg(e);}
  }
  function drawDetail(){
    var p=detail.effective, fields=p.fields;
    head(p.icao+' · '+p.airport_name,'ForeFlight · dữ liệu ngày '+day(p.capture_date)+' · cập nhật '+new Date(detail.row.updated_at).toLocaleString('vi-VN'));
    var ends=Array.from(new Set(Object.keys(fields).filter(function(k){return k.indexOf('runway.')===0;}).map(function(k){return k.split('.')[1];}))).sort();
    var groups={};ends.forEach(function(end){var pair=fields['runway.'+end+'.pair']||end;(groups[pair]||(groups[pair]=[])).push(end);});
    var longest=0;ends.forEach(function(e){var n=Number(String(fields['runway.'+e+'.length']||'').replace(/[^\d.]/g,''));if(n>longest)longest=n;});
    var place=[fields['overview.city'],fields['overview.state_province'],p.country].filter(function(v,i,a){return v && a.indexOf(v)===i;}).join(' · ');
    var h='<div class="ap-toolbar"><button type="button" class="ap-btn" id="apBack">'+ICON.back+'Danh sách</button><span class="ap-grow"></span><button type="button" class="ap-btn" id="apDocs">Tài liệu AIP / Jeppesen</button>'+(p.source_url?'<a class="ap-btn" href="'+esc(p.source_url)+'" target="_blank" rel="noopener noreferrer">ForeFlight ↗</a>':'');
    if(admin)h+='<button type="button" class="ap-btn '+(editing?'ap-primary':'')+'" id="apEdit">'+(editing?'Lưu thay đổi':ICON.edit+'Sửa')+'</button>';
    if(editing)h+='<button type="button" class="ap-btn" id="apCancelEdit">Hủy</button>';
    h+='</div><section class="ap-hero"><div class="ap-hero-id"><span class="ap-hero-icao">'+esc(p.icao)+'</span>'+(p.iata?'<span class="ap-iata">'+esc(p.iata)+'</span>':'')+'</div><div class="ap-hero-text"><h3>'+esc(p.airport_name||'—')+'</h3><p>'+esc(place||'—')+(fields['overview.fir']?' · FIR '+esc(fields['overview.fir']):'')+'</p></div></section>';
    h+='<section class="ap-kpis" aria-label="Thông số chính">'+[['Elevation',fields['overview.elevation']],['Transition Altitude',fields['overview.transition_altitude']],['RFFS / ARFF',null],['RWY dài nhất',longest?num(longest)+' m':''],['Số đường băng',Object.keys(groups).length?String(Object.keys(groups).length):''],['Time Zone',fields['overview.timezone']]].map(function(t){return '<div class="ap-kpi"><span>'+t[0]+'</span><strong>'+(t[1]===null?arffBadge(fields['overview.arff']||'',arffCat(fields['overview.arff'])):(t[1]?esc(t[1]):'<span class="ap-muted">—</span>'))+'</strong></div>';}).join('')+'</section>';
    h+='<nav class="ap-tabs" role="tablist" aria-label="Thông tin sân bay">';Object.keys(groupNames).forEach(function(g){h+='<button type="button" data-tab="'+g+'" role="tab" aria-selected="'+(tab===g)+'">'+groupNames[g]+(g==='runways'&&ends.length?'<em>'+ends.length+'</em>':'')+'</button>';});h+='</nav>';
    if(tab==='overview'){
      h+='<dl class="ap-overview">';Object.keys(labels).filter(function(k){return Object.prototype.hasOwnProperty.call(fields,'overview.'+k)||['fir','coordinates','elevation','transition_altitude','arff','timezone','slots','fuel'].indexOf(k)>=0;}).forEach(function(k){var key='overview.'+k;h+='<div class="ap-field"><dt>'+esc(labels[k])+'</dt><dd>'+fieldValue(key,fields[key]||'')+'</dd></div>';});h+='</dl>';
      if(fields['overview.fuel']==='None')h+='<p class="ap-warning">Nguồn ghi Fuel: None — cần xác minh, không kết luận sân không có nhiên liệu.</p>';
    }else if(tab==='runways'){
      if(!ends.length)h+='<div class="ap-empty">Chưa có dữ liệu đường băng.</div>';
      Object.keys(groups).forEach(function(pair){
        var end=groups[pair][0],prefix='runway.'+end+'.',names=pair.split('/');
        h+='<section class="ap-rwy-group"><div class="ap-rwy-title"><h3>RWY '+esc(pair)+'</h3><span class="ap-pill ap-pill-none">'+esc(show(fields[prefix+'length']))+' × '+esc(show(fields[prefix+'width']))+'</span>'+(fields[prefix+'surface']?'<span class="ap-pill ap-pill-none">'+esc(fields[prefix+'surface'])+'</span>':'')+'</div><div class="ap-strip" aria-hidden="true"><b>'+esc(names[0])+'</b><i></i><b>'+esc(names[names.length-1])+'</b></div><div class="ap-table-scroll"><table class="ap-rwy"><thead><tr><th>Đầu RWY</th>';
        var cols=['Heading','TORA','TODA','ASDA','LDA','PCR','PCN','Displaced Threshold','Glideslope Indicator','Appr. Lighting','Edge Lighting','Touchdown Elevation'];
        ['TORA Day/Night','TODA Day/Night','ASDA Day/Night'].forEach(function(c){if(groups[pair].some(function(e){return fields['runway.'+e+'.'+c];}))cols.push(c);});
        if(editing)cols=cols.concat(['length','width','surface']);
        cols.forEach(function(c){h+='<th>'+esc(labels[c]||c)+'</th>';});h+='</tr></thead><tbody>';
        groups[pair].forEach(function(e){h+='<tr><td><span class="ap-end">'+esc(e)+'</span></td>';cols.forEach(function(c){var key='runway.'+e+'.'+c;h+='<td>'+(editing||fields[key]||Object.prototype.hasOwnProperty.call(detail.row.overrides,key)?fieldValue(key,fields[key]||''):'<span class="ap-muted">—</span>')+'</td>';});h+='</tr>';});h+='</tbody></table></div></section>';
      });
    }else if(tab==='operational'){
      h+='<div class="ap-cards">';['information','customs','fbos','contacts','remarks'].forEach(function(k){h+='<section class="ap-operation"><h3>'+esc(labels[k])+'</h3><div class="ap-text">'+fieldValue('operational.'+k,fields['operational.'+k]||'')+'</div></section>';});h+='</div>';
    }else h+='<section class="ap-operation ap-procrwy" id="apProcRwy"><h3>SID / STAR ↔ RWY</h3><p class="ap-meta">Đang đọc…</p></section><section class="ap-operation"><h3>Procedures</h3><div class="ap-text">'+fieldValue('procedures.list',fields['procedures.list']||'')+'</div></section>';
    h+='<details class="ap-raw"><summary>Nội dung nguồn · '+esc(day(p.capture_date))+'</summary><p class="ap-meta">Ngày ghi nhận, không phải ngày hiệu lực AIP.</p>';
    Object.keys(p.raw_sections).forEach(function(k){h+='<h4>'+esc(k)+'</h4><pre>'+esc(p.raw_sections[k])+'</pre>';});h+='</details>';
    $('apContent').innerHTML=h;$('apBack').onclick=function(){drawList();loadRows();};$('apDocs').onclick=function(){var code=detail&&detail.row&&detail.row.icao;if(code&&typeof window.adOpen==='function'){$('apDialog').close();close();window.adOpen(code);}};
    document.querySelectorAll('#apDialog [data-tab]').forEach(function(b){b.onclick=function(){if(editing){msg('Lưu hoặc hủy thay đổi trước khi chuyển mục.');return;}tab=b.dataset.tab;drawDetail();};});
    if(admin)$('apEdit').onclick=async function(){if(!editing){editing=true;drawDetail();return;}var overrides={},reset=[];document.querySelectorAll('#apDialog [data-edit]').forEach(function(i){if(i.value!==(fields[i.dataset.edit]||''))overrides[i.dataset.edit]=i.value;});document.querySelectorAll('#apDialog [data-reset]:checked').forEach(function(i){reset.push(i.dataset.reset);});this.disabled=true;try{var d=await api('/edit',{icao:p.icao,revision:detail.row.revision,overrides:overrides,reset:reset});if(!d.results.length||d.results[0].status!=='saved')throw new Error('Sân vừa được sửa ở nơi khác. Mở lại để xem bản mới.');var currentTab=tab;await loadDetail(p.icao);tab=currentTab;drawDetail();msg('Đã lưu thay đổi.',true);}catch(e){msg(e);this.disabled=false;}};
    if(editing)$('apCancelEdit').onclick=function(){editing=false;msg('');drawDetail();};
    if(tab==='procedures')loadProcRwy(p.icao);
  }
  /* Which runway a SID/STAR serves: learned from NOTAMs that state it, or entered by Admin. Kept apart from the ForeFlight profile. */
  async function procRwyApi(path,body){
    var r=await fetch('/api/proc-rwy'+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    var d=await r.json(); if(!r.ok || d.error) throw new Error(d.error || 'Không đọc/lưu được bảng SID/STAR ↔ RWY.'); return d;
  }
  async function loadProcRwy(icao){
    var id=detailSequence,d;
    try{d=await procRwyApi('?icao='+encodeURIComponent(icao));}catch(e){var b=$('apProcRwy');if(b)b.querySelector('.ap-meta').textContent=e.message;return;}
    var box=$('apProcRwy');if(!box || id!==detailSequence || !detail || detail.effective.icao!==icao)return;
    var srcName={manual:'Nhập tay',notam:'Học từ NOTAM',chart:'Chart Jeppesen'},srcTone={manual:'info',notam:'ok',chart:'none'},refText=function(r){return r.src==='chart'&&/^p\d+$/.test(r.ref)?'trang '+r.ref.slice(1):r.ref;};
    var h='<h3>SID / STAR ↔ RWY<em class="ap-count">'+d.rows.length+'</em></h3><p class="ap-meta">Khi NOTAM đóng hết RWY của một SID/STAR mà OFP của chuyến đang dùng, Check NOTAM sẽ báo cần đổi. Bảng lấy RWY in trong khung tiêu đề chart Jeppesen của sân (xem lại ở Airport Docs theo số trang), tự học thêm từ NOTAM có ghi rõ'+(d.admin?', và Admin nhập tay bên dưới; dòng nhập tay luôn được ưu tiên.':'; Admin có thể nhập tay.')+'</p>';
    if(d.rows.length){
      h+='<div class="ap-table-scroll"><table class="ap-list ap-procrwy-list" aria-label="SID/STAR theo RWY"><thead><tr><th>Thủ tục</th><th>Loại</th><th>RWY</th><th>Nguồn</th>'+(d.admin?'<th></th>':'')+'</tr></thead><tbody>';
      d.rows.forEach(function(r){h+='<tr><td><span class="ap-code">'+esc(r.proc)+'</span></td><td>'+esc(r.kind||'—')+'</td><td>'+r.rwys.map(function(x){return '<span class="ap-pill ap-pill-warn">'+esc(x)+'</span>';}).join(' ')+'</td><td><span class="ap-pill ap-pill-'+srcTone[r.src]+'">'+(r.src==='chart'&&!/^p\d+$/.test(r.ref||'')?'Tên sơ đồ':srcName[r.src])+'</span>'+(r.ref?'<span class="ap-sub">'+esc(refText(r))+'</span>':'')+'</td>'+(d.admin?'<td>'+(r.src==='chart'&&/^p\d+$/.test(r.ref||'')?'':'<button type="button" class="ap-btn" data-procdel="'+esc(r.proc)+'" aria-label="Xóa '+esc(r.proc)+'">Xóa</button>')+'</td>':'')+'</tr>';});
      h+='</tbody></table></div>';
    }else h+='<div class="ap-empty">Chưa có cặp SID/STAR ↔ RWY nào cho sân này.</div>';
    if(d.admin)h+='<form class="ap-procrwy-form" id="apProcForm"><input id="apProcName" placeholder="Tên, ví dụ DALAP1A" maxlength="14" aria-label="Tên SID/STAR" required><select id="apProcKind" aria-label="Loại"><option value="SID">SID</option><option value="STAR">STAR</option></select><input id="apProcRwys" placeholder="RWY, ví dụ 25L/R" maxlength="40" aria-label="RWY" required><button type="submit" class="ap-btn ap-primary">Thêm</button></form>';
    box.innerHTML=h;
    box.querySelectorAll('[data-procdel]').forEach(function(b){b.onclick=async function(){b.disabled=true;try{await procRwyApi('/delete',{icao:icao,proc:b.dataset.procdel});msg('Đã xóa '+b.dataset.procdel+'.',true);await loadProcRwy(icao);}catch(e){msg(e);b.disabled=false;}};});
    var form=$('apProcForm');
    if(form)form.onsubmit=async function(ev){ev.preventDefault();try{await procRwyApi('',{icao:icao,proc:$('apProcName').value,kind:$('apProcKind').value,rwys:$('apProcRwys').value});msg('Đã lưu.',true);await loadProcRwy(icao);var n=$('apProcName');if(n)n.focus();}catch(e){msg(e);}};
  }
  /* A big catalogue is sent batch by batch: each request stays small and the server checks every batch. */
  function split(source){
    if(!source || !Array.isArray(source.airports) || !source.airports.length)throw new Error('File không có danh sách airports.');
    batches=[];var current=[],size=0;
    source.airports.forEach(function(a){var n=JSON.stringify(a).length;if(current.length && (current.length>=250 || size+n>2000000)){batches.push({capture_date:source.capture_date,airports:current});current=[];size=0;}current.push(a);size+=n;});
    batches.push({capture_date:source.capture_date,airports:current});
  }
  function chosenSections(){return Array.from(document.querySelectorAll('#apDialog [data-section]:checked')).map(function(i){return i.dataset.section;});}
  async function importPreview(sections){
    if(!batches.length)return;var id=++sequence;detailSequence++;sections=sections||ALL_SECTIONS;
    var rows=[],skipped=[],date='',count=0,all=batches.reduce(function(n,b){return n+b.airports.length;},0);
    try{
      for(var i=0;i<batches.length;i++){
        msg('Đang đối chiếu '+num(count)+' / '+num(all)+' sân…',true);
        var d=await api('/preview',{file:batches[i],sections:sections});if(id!==sequence||!$('apDialog').open)return;
        d.rows.forEach(function(r){r.batch=i;rows.push(r);});skipped=skipped.concat(d.skipped||[]);date=d.capture_date;count+=batches[i].airports.length;
      }
      msg('');preview=rows;skippedIds=skipped;drawPreview(sections,date);
    }catch(e){if(id===sequence)msg(e);}
  }
  function drawPreview(sections,date){
    head('Nhập Airport Info','ForeFlight · '+day(date)+' · '+num(preview.length)+' sân · Chưa lưu');
    var statuses={new:'Sân mới',changed:'Có thay đổi',same:'Không đổi',older:'Bản cũ · không ghi đè'},tone={new:'ok',changed:'info',same:'none',older:'warn'},counts={new:0,changed:0,same:0,older:0};
    preview.forEach(function(r){counts[r.status]++;});
    var h='<div class="ap-toolbar"><button type="button" class="ap-btn" id="apImportBack">'+ICON.back+'Danh sách</button><span class="ap-grow"></span><button type="button" class="ap-btn ap-primary" id="apSaveImport">Lưu đã chọn</button></div><section class="ap-stats">';
    Object.keys(statuses).forEach(function(k){h+='<div class="ap-stat"><span>'+statuses[k]+'</span><strong>'+num(counts[k])+'</strong></div>';});
    h+='<div class="ap-stat"><span>Bỏ qua · không có mã ICAO</span><strong>'+num(skippedIds.length)+'</strong></div></section>';
    if(skippedIds.length)h+='<p class="ap-warning">Không nhập '+num(skippedIds.length)+' sân chỉ có mã nội địa: '+esc(skippedIds.slice(0,30).join(', '))+(skippedIds.length>30?'…':'')+'</p>';
    h+='<div class="ap-options">';
    Object.keys(groupNames).forEach(function(g){h+='<label class="ap-toggle"><input type="checkbox" data-section="'+g+'" '+(sections.indexOf(g)>=0?'checked':'')+'><span>'+groupNames[g]+'</span></label>';});h+='</div><div class="ap-table-scroll"><table class="ap-list" aria-label="Xem trước nhập sân bay"><thead><tr><th><input type="checkbox" id="apSelectAll" checked aria-label="Chọn tất cả sân hợp lệ"></th><th>ICAO</th><th>Sân bay</th><th>Trạng thái</th><th>Thay đổi</th></tr></thead><tbody>';
    preview.forEach(function(r,i){var eligible=r.status==='new'||r.status==='changed';h+='<tr><td><input type="checkbox" data-import="'+i+'" '+(eligible?'checked':'disabled')+' aria-label="Chọn '+esc(r.icao)+'"></td><td><span class="ap-code">'+esc(r.icao)+'</span></td><td>'+esc(r.airport_name)+'<span class="ap-sub">'+esc(r.country)+'</span></td><td><span class="ap-pill ap-pill-'+tone[r.status]+'">'+esc(statuses[r.status])+'</span>'+(r.missing?'<span class="ap-sub">Thiếu ARFF hoặc đường băng</span>':'')+'</td><td><details data-changes="'+i+'"><summary>'+r.changes.length+' giá trị</summary><div class="ap-diff"></div></details></td></tr>';});
    h+='</tbody></table></div>';
    $('apContent').innerHTML=h;$('apImportBack').onclick=function(){batches=[];preview=[];skippedIds=[];page=0;drawList();loadRows();};
    $('apSelectAll').onchange=function(){var checked=this.checked;document.querySelectorAll('#apDialog [data-import]:not(:disabled)').forEach(function(i){i.checked=checked;});};
    document.querySelectorAll('#apDialog [data-changes]').forEach(function(box){box.ontoggle=function(){var target=box.querySelector('.ap-diff');if(!box.open||target.innerHTML)return;target.innerHTML=preview[Number(box.dataset.changes)].changes.map(function(c){return esc(fieldLabel(c.key))+': '+esc(c.before||'—')+' → '+esc(c.after)+(c.manual?' · giữ giá trị sửa tay':'');}).join('<br>');};});
    document.querySelectorAll('#apDialog [data-section]').forEach(function(i){i.onchange=function(){importPreview(chosenSections());};});
    $('apSaveImport').onclick=async function(){
      var chosen=Array.from(document.querySelectorAll('#apDialog [data-import]:checked')).map(function(i){return preview[Number(i.dataset.import)];}),picked=chosenSections(),button=this;
      if(!chosen.length){msg('Chọn sân cần lưu.');return;}
      button.disabled=true;var saved=0,failed=[],done=0;
      try{
        for(var b=0;b<batches.length;b++){
          var selected=chosen.filter(function(r){return r.batch===b;}).map(function(r){return {icao:r.icao,revision:r.revision};});if(!selected.length)continue;
          msg('Đang lưu '+num(done)+' / '+num(chosen.length)+' sân…',true);
          var d=await api('/import',{file:batches[b],selected:selected,sections:picked});done+=selected.length;
          d.results.forEach(function(r){if(r.status==='saved')saved++;else if(r.status!=='same')failed.push(r.icao+' ('+r.status+')');});
        }
        batches=[];preview=[];skippedIds=[];page=0;drawList();await loadRows();
        msg('Đã lưu '+num(saved)+' sân.'+(failed.length?' Không lưu: '+failed.slice(0,20).join(', ')+'. Xem trước lại trước khi cập nhật.':''),!failed.length);
      }catch(e){msg((e&&e.message||String(e))+(saved?' · Đã lưu '+num(saved)+' sân trước khi lỗi.':''));button.disabled=false;}
    };
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
