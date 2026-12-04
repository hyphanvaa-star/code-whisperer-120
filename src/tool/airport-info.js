/* Shared reference catalogue. Network auth is supplied by the existing tool fetch shim. */
(function(){
  var $ = function(id){ return document.getElementById(id); };
  var esc = function(v){ return String(v == null ? '' : v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); };
  var show = function(v){return v || 'Chưa có dữ liệu';};
  var labels = {fir:'FIR',coordinates:'Coordinates',elevation:'Elevation (MSL)',transition_altitude:'Transition Altitude',arff:'RFFS / ARFF',timezone:'Time Zone',magnetic_variation:'Magnetic Variation',pattern_altitude:'Pattern Altitude',airport_type:'Airport Type',airport_of_entry:'Airport of Entry',slots:'Slots',fuel:'Fuel',city:'City',state_province:'State / Province',length:'Length',width:'Width',surface:'Surface',pair:'Runway',customs:'Customs',fbos:'FBO',information:'Operating Hours / Information',contacts:'Contacts',remarks:'Remarks',list:'Procedures'};
  var groupNames = {overview:'Overview',runways:'Runways',operational:'Operational Info',procedures:'Procedures'};
  var admin=false, page=0, total=0, file=null, preview=[], detail=null, tab='overview', editing=false, sequence=0, detailSequence=0;
  async function api(path,body){
    var r=await fetch('/api/airport-info'+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    var d=await r.json(); if(!r.ok || d.error) throw new Error(d.error || 'Không đọc/lưu được Airport Info.'); return d;
  }
  function msg(e){$('apMsg').textContent=e && e.message || String(e || '');}
  function button(text,fn,cls){var b=document.createElement('button');b.type='button';b.className='btn small '+(cls||'');b.textContent=text;b.onclick=fn;return b;}
  function init(){
    var grid=document.querySelector('#wrapDatabase .dbx-grid'); if(!grid || $('apDialog')) return;
    var launch=button('Airport Info',open);launch.id='apOpen';launch.hidden=true;document.body.appendChild(launch);
    var card=document.createElement('button');card.type='button';card.className='dbx-card';card.dataset.btn='apOpen';
    card.innerHTML='<span class="dbx-ic">🛬</span><span class="dbx-t">Airport Info</span><span class="dbx-d">RWY · RFFS / ARFF · Operational Info</span><span class="dbx-go">Mở bảng →</span>';
    grid.appendChild(card);
    var dialog=document.createElement('dialog');dialog.id='apDialog';dialog.className='ap-dialog';dialog.setAttribute('aria-label','Airport Info');
    dialog.innerHTML='<header class="ap-head"><div><h2 id="apTitle">Airport Info</h2><p id="apSubtitle">Airport reference · ForeFlight</p></div><button type="button" class="btn small" id="apClose" aria-label="Đóng Airport Info">✕</button></header><div class="ap-body"><div id="apMsg" class="ap-message" role="status"></div><div id="apContent"></div></div>';
    document.body.appendChild(dialog);$('apClose').onclick=function(){dialog.close();detailSequence++;sequence++;file=null;preview=[];};
    dialog.addEventListener('cancel',function(){detailSequence++;sequence++;file=null;preview=[];});
  }
  async function open(){ $('apDialog').showModal();page=0;await list(); }
  function filters(){return {q:($('apSearch')||{}).value||'',country:($('apCountry')||{}).value||'',missing:($('apMissing')||{}).checked||false};}
  async function list(savedFilters){
    var f=savedFilters||filters(), id=++sequence, searchActive=document.activeElement===$('apSearch'), caret=searchActive?document.activeElement.selectionStart:0; msg('Đang tải…');detail=null;editing=false;
    try{
      var d=await api('?page='+page+'&q='+encodeURIComponent(f.q)+'&country='+encodeURIComponent(f.country)+'&missing='+(f.missing?'1':'0'));
      if(id!==sequence || !$('apDialog').open)return;
      if($('apSearch') && JSON.stringify(filters())!==JSON.stringify(f)){list();return;}
      msg('');
      admin=d.admin;total=d.total||0;$('apTitle').textContent='Airport Info';$('apSubtitle').textContent='ForeFlight · '+(admin?'Bảng chung':'Chỉ xem · Bảng chung');
      var h='<div class="ap-toolbar"><input id="apSearch" type="search" aria-label="Tìm sân bay" placeholder="ICAO, IATA hoặc tên sân…" value="'+esc(f.q)+'"><select id="apCountry" aria-label="Quốc gia"><option value="">Tất cả quốc gia</option>';
      (d.countries||[]).forEach(function(c){h+='<option '+(c===f.country?'selected':'')+'>'+esc(c)+'</option>';});
      h+='</select><label><input type="checkbox" id="apMissing" '+(f.missing?'checked':'')+'> Thiếu dữ liệu</label><button type="button" class="btn small" id="apReload" aria-label="Tải lại Airport Info">↻</button></div>';
      if(admin)h+='<div class="ap-toolbar"><button type="button" class="btn primary small" id="apImport">↓ Nhập JSON</button><button type="button" class="btn small" id="apSource">Bộ dữ liệu 136 sân · 04/12/2026</button><input type="file" id="apFile" accept=".json,application/json" hidden></div>';
      h+='<div class="ap-table-scroll"><table class="ap-list" aria-label="Danh sách sân bay"><thead><tr><th>ICAO / IATA</th><th>Airport</th><th>Country / FIR</th><th>RFFS / ARFF</th><th>Longest RWY</th><th>Ngày dữ liệu</th></tr></thead><tbody>';
      (d.rows||[]).forEach(function(r){h+='<tr><td><button type="button" class="ap-link ap-code" data-airport="'+esc(r.icao)+'">'+esc(r.icao)+'</button><span class="ap-sub">'+esc(r.iata)+'</span></td><td>'+esc(r.airport_name)+(r.has_runways?'':'<span class="ap-sub">Chưa có đường băng</span>')+'</td><td>'+esc(r.country)+'<span class="ap-sub">'+esc(r.fir)+'</span></td><td>'+esc(show(r.arff))+'</td><td>'+esc(r.longest_runway_m?r.longest_runway_m.toLocaleString()+' m':'—')+'</td><td>'+esc(r.capture_date)+'</td></tr>';});
      h+='</tbody></table></div>';
      if(!d.rows.length)h+='<div class="ap-empty">'+(total===0 && !f.q && !f.country?'Chưa có sân đã lưu.':'Không có sân phù hợp.')+'</div>';
      h+='<footer class="ap-foot"><span>'+total+' sân · Trang '+(page+1)+'</span><div><button type="button" class="btn small" id="apPrev" '+(!page?'disabled':'')+' aria-label="Trang trước">←</button> <button type="button" class="btn small" id="apNext" '+((page+1)*40>=total?'disabled':'')+' aria-label="Trang sau">→</button></div></footer>';
      $('apContent').innerHTML=h;
      document.querySelectorAll('[data-airport]').forEach(function(b){b.onclick=function(){loadDetail(b.dataset.airport);};});
      var timer; $('apSearch').oninput=function(){clearTimeout(timer);timer=setTimeout(function(){page=0;list();},300);};
      if(searchActive){$('apSearch').focus();$('apSearch').setSelectionRange(caret,caret);}
      $('apCountry').onchange=$('apMissing').onchange=function(){page=0;list();};$('apReload').onclick=function(){list();};
      $('apPrev').onclick=function(){page--;list();};$('apNext').onclick=function(){page++;list();};
      if(admin){
        $('apImport').onclick=function(){$('apFile').click();};
        $('apFile').onchange=async function(){var picked=this.files[0];if(!picked)return;try{if(picked.size>2500000)throw new Error('File quá lớn.');file=JSON.parse(await picked.text());await importPreview();}catch(e){msg(e);}};
        $('apSource').onclick=async function(){this.disabled=true;try{file=(await api('/source')).file;await importPreview();}catch(e){msg(e);this.disabled=false;}};
      }
    }catch(e){msg(e);}
  }
  function fieldLabel(key){var parts=key.split('.');return (parts[0]==='runway'?parts[1]+' · ':'')+(labels[parts[parts.length-1]]||parts[parts.length-1]);}
  function fieldValue(key,value){
    var manual=Object.prototype.hasOwnProperty.call(detail.row.overrides,key);
    if(editing)return '<textarea data-edit="'+esc(key)+'" aria-label="'+esc(fieldLabel(key))+'">'+esc(value)+'</textarea>'+(manual?'<label class="ap-sub"><input type="checkbox" data-reset="'+esc(key)+'"> Dùng lại nguồn ForeFlight</label>':'');
    return esc(show(value))+(manual?'<span class="ap-sub">Sửa tay</span>':'');
  }
  async function loadDetail(icao){
    var id=++detailSequence;sequence++;msg('');
    try{var d=await api('/detail?icao='+encodeURIComponent(icao));if(id!==detailSequence || !$('apDialog').open)return;detail=d;admin=d.admin;tab='overview';editing=false;drawDetail();}catch(e){msg(e);}
  }
  function drawDetail(){
    var p=detail.effective, fields=p.fields;$('apTitle').textContent=p.icao+' · '+p.airport_name;
    $('apSubtitle').textContent=[p.iata,p.country,'ForeFlight · '+p.capture_date,'Nhập/cập nhật '+new Date(detail.row.updated_at).toLocaleString()].filter(Boolean).join(' · ');
    var h='<div class="ap-toolbar"><button type="button" class="btn small" id="apBack">← Danh sách</button>'+(admin?'<button type="button" class="btn '+(editing?'primary':'')+' small" id="apEdit">'+(editing?'Lưu thay đổi':'✎ Sửa')+'</button>':'');
    if(editing)h+='<button type="button" class="btn small" id="apCancelEdit">Hủy</button>';
    h+='</div><nav class="ap-tabs" aria-label="Thông tin sân bay">';Object.keys(groupNames).forEach(function(g){h+='<button type="button" data-tab="'+g+'" role="tab" aria-selected="'+(tab===g)+'">'+groupNames[g]+'</button>';});h+='</nav>';
    if(tab==='overview'){
      h+='<dl class="ap-overview">';Object.keys(labels).filter(function(k){return Object.prototype.hasOwnProperty.call(fields,'overview.'+k)||['fir','coordinates','elevation','transition_altitude','arff','timezone','slots','fuel'].indexOf(k)>=0;}).forEach(function(k){var key='overview.'+k;h+='<div class="ap-field"><dt>'+esc(labels[k])+'</dt><dd>'+fieldValue(key,fields[key]||'')+'</dd></div>';});h+='</dl>';
      if(fields['overview.fuel']==='None')h+='<p class="ap-warning">Nguồn ghi Fuel: None — cần xác minh, không kết luận sân không có nhiên liệu.</p>';
    }else if(tab==='runways'){
      var ends=Array.from(new Set(Object.keys(fields).filter(function(k){return k.indexOf('runway.')===0;}).map(function(k){return k.split('.')[1];}))).sort();
      var groups={};ends.forEach(function(end){var pair=fields['runway.'+end+'.pair']||end;(groups[pair]||(groups[pair]=[])).push(end);});
      if(!ends.length)h+='<div class="ap-empty">Chưa có dữ liệu đường băng.</div>';
      Object.keys(groups).forEach(function(pair){var end=groups[pair][0],prefix='runway.'+end+'.';h+='<section class="ap-rwy-group"><h3 class="ap-rwy-title">RWY '+esc(pair)+'<span>'+esc(show(fields[prefix+'length']))+' × '+esc(show(fields[prefix+'width']))+' · '+esc(show(fields[prefix+'surface']))+'</span></h3><div class="ap-table-scroll"><table class="ap-rwy"><thead><tr><th>Đầu RWY</th>';
        var cols=['Heading','TORA','TODA','LDA','ASDA','PCR','PCN','Displaced Threshold','Glideslope Indicator','Appr. Lighting','Edge Lighting','Touchdown Elevation'];if(editing)cols=cols.concat(['length','width','surface']);
        cols.forEach(function(c){h+='<th>'+esc(labels[c]||c)+'</th>';});h+='</tr></thead><tbody>';
        groups[pair].forEach(function(e){h+='<tr><td><strong>'+esc(e)+'</strong></td>';cols.forEach(function(c){var key='runway.'+e+'.'+c;h+='<td>'+fieldValue(key,fields[key]||'')+'</td>';});h+='</tr>';});h+='</tbody></table></div></section>';
      });
    }else if(tab==='operational'){
      ['information','customs','fbos','contacts','remarks'].forEach(function(k){h+='<section class="ap-operation"><h3>'+esc(labels[k])+'</h3><div class="ap-text">'+fieldValue('operational.'+k,fields['operational.'+k]||'')+'</div></section>';});
    }else h+='<div class="ap-text">'+fieldValue('procedures.list',fields['procedures.list']||'')+'</div>';
    h+='<details class="ap-raw"><summary>Nội dung nguồn · '+esc(p.capture_date)+'</summary><p class="ap-meta">Ngày ghi nhận, không phải ngày hiệu lực AIP.</p>';
    Object.keys(p.raw_sections).forEach(function(k){h+='<h4>'+esc(k)+'</h4><pre>'+esc(p.raw_sections[k])+'</pre>';});h+='</details>';
    $('apContent').innerHTML=h;$('apBack').onclick=function(){detailSequence++;list();};
    document.querySelectorAll('[data-tab]').forEach(function(b){b.onclick=function(){if(editing){msg('Lưu hoặc hủy thay đổi trước khi chuyển mục.');return;}tab=b.dataset.tab;drawDetail();};});
    if(admin)$('apEdit').onclick=async function(){if(!editing){editing=true;drawDetail();return;}var overrides={},reset=[];document.querySelectorAll('[data-edit]').forEach(function(i){if(i.value!==(fields[i.dataset.edit]||''))overrides[i.dataset.edit]=i.value;});document.querySelectorAll('[data-reset]:checked').forEach(function(i){reset.push(i.dataset.reset);});this.disabled=true;try{var d=await api('/edit',{icao:p.icao,revision:detail.row.revision,overrides:overrides,reset:reset});if(!d.results.length||d.results[0].status!=='saved')throw new Error('Sân vừa được sửa ở nơi khác. Mở lại để xem bản mới.');var currentTab=tab;await loadDetail(p.icao);tab=currentTab;drawDetail();msg('Đã lưu thay đổi.');}catch(e){msg(e);this.disabled=false;}};
    if(editing)$('apCancelEdit').onclick=function(){editing=false;msg('');drawDetail();};
  }
  function chosenSections(){return Array.from(document.querySelectorAll('[data-section]:checked')).map(function(i){return i.dataset.section;});}
  async function importPreview(sections){
    if(!file)return;msg('');var id=++sequence;detailSequence++;
    try{var d=await api('/preview',{file:file,sections:sections||['overview','runways','operational','procedures']});if(id!==sequence||!$('apDialog').open)return;preview=d.rows;drawPreview(sections||['overview','runways','operational','procedures'],d.capture_date);}catch(e){if(id===sequence)msg(e);}
  }
  function drawPreview(sections,date){
    $('apTitle').textContent='Nhập Airport Info';$('apSubtitle').textContent='ForeFlight · '+date+' · '+preview.length+' sân · Chưa lưu';
    var h='<div class="ap-toolbar"><button type="button" class="btn small" id="apImportBack">← Danh sách</button><button type="button" class="btn primary small" id="apSaveImport">Lưu đã chọn</button></div><div class="ap-options">';
    Object.keys(groupNames).forEach(function(g){h+='<label><input type="checkbox" data-section="'+g+'" '+(sections.indexOf(g)>=0?'checked':'')+'>'+groupNames[g]+'</label>';});h+='</div><div class="ap-table-scroll"><table aria-label="Xem trước nhập sân bay"><thead><tr><th><input type="checkbox" id="apSelectAll" checked aria-label="Chọn tất cả sân hợp lệ"></th><th>ICAO</th><th>Airport</th><th>Trạng thái</th><th>Thay đổi</th></tr></thead><tbody>';
    var statuses={new:'Sân mới',changed:'Có thay đổi',same:'Không đổi',older:'Bản cũ · không ghi đè'};
    preview.forEach(function(r){var eligible=r.status==='new'||r.status==='changed';h+='<tr><td><input type="checkbox" data-import="'+esc(r.icao)+'" '+(eligible?'checked':'disabled')+' aria-label="Chọn '+esc(r.icao)+'"></td><td class="ap-code">'+esc(r.icao)+'</td><td>'+esc(r.airport_name)+'</td><td><span class="ap-status">'+esc(statuses[r.status])+'</span>'+(r.missing?'<span class="ap-sub">Thiếu ARFF hoặc đường băng</span>':'')+'</td><td><details><summary>'+r.changes.length+' giá trị</summary><div class="ap-diff">';
      r.changes.forEach(function(c){h+=esc(fieldLabel(c.key))+': '+esc(c.before||'—')+' → '+esc(c.after)+(c.manual?' · giữ giá trị sửa tay':'')+'<br>';});h+='</div></details></td></tr>';});h+='</tbody></table></div>';
    $('apContent').innerHTML=h;$('apImportBack').onclick=function(){file=null;preview=[];page=0;list();};
    $('apSelectAll').onchange=function(){var checked=this.checked;document.querySelectorAll('[data-import]:not(:disabled)').forEach(function(i){i.checked=checked;});};
    document.querySelectorAll('[data-section]').forEach(function(i){i.onchange=function(){importPreview(chosenSections());};});
    $('apSaveImport').onclick=async function(){var selected=Array.from(document.querySelectorAll('[data-import]:checked')).map(function(i){var r=preview.find(function(r){return r.icao===i.dataset.import;});return {icao:r.icao,revision:r.revision};});if(!selected.length){msg('Chọn sân cần lưu.');return;}this.disabled=true;try{var d=await api('/import',{file:file,selected:selected,sections:chosenSections()});var saved=d.results.filter(function(r){return r.status==='saved';}).length;var skipped=d.results.filter(function(r){return r.status!=='saved'&&r.status!=='same';});file=null;preview=[];page=0;await list();msg('Đã lưu '+saved+' sân.'+(skipped.length?' Không lưu: '+skipped.map(function(r){return r.icao+' ('+r.status+')';}).join(', ')+'. Xem trước lại trước khi cập nhật.':''));}catch(e){msg(e);this.disabled=false;}};
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();