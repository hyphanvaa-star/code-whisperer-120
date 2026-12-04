(function(){
  const init = () => {
    bind('#afBook', '#afBookRows', '#afBookCnt', true);
    bind('#afDef', '#afDefRows', '#afDefCnt', false);
    const paste = document.querySelector('#afBookPaste');
    const source = document.querySelector('#afBook');
    const status = document.querySelector('#afBookPasteStatus');
    if(!paste || !source || !status) return;
    paste.addEventListener('input', () => {
      if(!paste.value.trim()){ status.textContent = ''; return; }
      const lines = paste.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      const rows = [];
      for(const line of lines){
        if(/^(CODE|CODE ADDRESS)\s+(ĐỊA CHỈ AFTN|AFTN ADDRESS)$/i.test(line)) continue;
        const match = line.match(/^([A-Z0-9]{8})\s+(\/\S.*)$/i);
        if(!match){ status.textContent = 'Dòng ' + (lines.indexOf(line) + 1) + ' không hợp lệ (cần CODE 8 ký tự + địa chỉ bắt đầu bằng "/"): ' + line.slice(0, 80) + ' — danh bạ cũ chưa thay đổi. Có thể thêm tay bằng ô "Thêm dòng" phía trên.'; return; }
        rows.push([match[1].toUpperCase(), match[2]]);
      }
      if(!rows.length){ status.textContent = 'Chưa có địa chỉ hợp lệ.'; return; }
      source.value = rows.map(row => row.join('\t')).join('\n');
      localStorage.setItem('aftn.book.replaced', '1');
      source.dispatchEvent(new Event('input', {bubbles:true}));
      status.textContent = 'Đã cập nhật ' + rows.length + ' địa chỉ.';
      paste.value = '';
    });
    addRow(source);
  };
  /* Thêm tay 1 dòng: CODE đã có thì đổi địa chỉ, chưa có thì chèn lên đầu danh bạ. */
  const addRow = source => {
    const code = document.querySelector('#afAddCode');
    const addr = document.querySelector('#afAddAddr');
    const button = document.querySelector('#afAddBtn');
    const note = document.querySelector('#afAddStatus');
    if(!code || !addr || !button || !note) return;
    const say = (text, bad) => { note.textContent = text; note.classList.toggle('bad', !!bad); };
    const add = () => {
      const c = code.value.trim().toUpperCase();
      const a = addr.value.trim();
      if(!/^[A-Z0-9]{8}$/.test(c)){ say('CODE phải đủ 8 ký tự chữ/số, ví dụ VVTSZPZX.', true); code.focus(); return; }
      if(!/^\/\S/.test(a)){ say('Địa chỉ phải bắt đầu bằng "/", ví dụ /CN=' + c + '/OU=…/C=XX/', true); addr.focus(); return; }
      const lines = source.value.split(/\r?\n/).filter(line => line.trim());
      const at = lines.findIndex(line => line.trim().split(/\s+/)[0].toUpperCase() === c);
      if(at >= 0) lines[at] = c + '\t' + a; else lines.unshift(c + '\t' + a);
      source.value = lines.join('\n');
      source.dispatchEvent(new Event('input', {bubbles:true}));
      const body = document.querySelector('#afBookRows');
      const row = body && Array.from(body.rows).find(r => r.cells[0] && r.cells[0].textContent.trim().toUpperCase() === c);
      if(row){ row.scrollIntoView({block:'nearest'}); row.classList.add('af-row-new'); setTimeout(() => row.classList.remove('af-row-new'), 2500); }
      say(at >= 0 ? 'Đã đổi địa chỉ của ' + c + ' (CODE đã có sẵn).' : 'Đã thêm ' + c + ' vào đầu danh bạ.', false);
      code.value = ''; addr.value = ''; code.focus();
    };
    button.addEventListener('click', add);
    [code, addr].forEach(input => input.addEventListener('keydown', event => {
      if(event.key !== 'Enter') return;
      event.preventDefault();
      if(input === code && !addr.value.trim()) addr.focus(); else add();
    }));
    /* Dán nguyên dòng "CODE  /địa chỉ" vào ô CODE thì tự tách sang 2 ô. */
    code.addEventListener('paste', event => {
      const text = (event.clipboardData && event.clipboardData.getData('text/plain') || '').trim();
      const match = text.match(/^([A-Z0-9]{8})\s+(\/\S.*)$/i);
      if(!match) return;
      event.preventDefault();
      code.value = match[1].toUpperCase(); addr.value = match[2].trim(); addr.focus();
    });
  };
  const bind = (sourceId, bodyId, countId, parenthesized) => {
    const source = document.querySelector(sourceId);
    const body = document.querySelector(bodyId);
    if(!source || !body) return;
    const rowsOf = text => text.split(/\r?\n/).map(line => line.trim().match(/^([A-Z0-9]+)\s+(\/.*)$/i)).filter(Boolean).map(m => [m[1], m[2]]);
    const count = length => { document.querySelector(countId).textContent = parenthesized ? '(' + length + ')' : String(length); };
    const commit = () => {
      source.value = Array.from(body.rows).map(row => Array.from(row.cells).map(cell => cell.textContent.trim()).join('\t')).filter(line => line.trim()).join('\n');
      source.dispatchEvent(new Event('input', {bubbles:true}));
      count(rowsOf(source.value).length);
    };
    const paint = rows => {
      const fragment = document.createDocumentFragment();
      for(const pair of rows){
        const row = document.createElement('tr');
        pair.forEach((value, column) => {
          const cell = document.createElement('td');
          cell.contentEditable = 'true';
          cell.spellcheck = false;
          cell.setAttribute('aria-label', (column ? 'Địa chỉ AFTN ' : 'CODE ') + pair[0]);
          cell.textContent = value;
          row.append(cell);
        });
        fragment.append(row);
      }
      body.replaceChildren(fragment);
      count(rows.length);
    };
    paint(rowsOf(source.value));
    source.addEventListener('input', () => {
      const current = Array.from(body.rows).map(row => Array.from(row.cells).map(cell => cell.textContent.trim()).join('\t')).join('\n');
      if(JSON.stringify(rowsOf(current)) !== JSON.stringify(rowsOf(source.value))) paint(rowsOf(source.value));
    });
    body.addEventListener('input', commit);
    body.addEventListener('paste', event => {
      const text = event.clipboardData?.getData('text/plain') || '';
      const rows = rowsOf(text);
      if(!rows.length) return;
      event.preventDefault();
      const cell = event.target.closest('td');
      if(!cell) return;
      let index = cell.parentElement.rowIndex - 1;
      for(const pair of rows){
        let row = body.rows[index++];
        if(!row){ row = body.insertRow(); for(let c=0;c<2;c++){ const td=row.insertCell(); td.contentEditable='true'; td.spellcheck=false; } }
        pair.forEach((value,c) => { row.cells[c].textContent=value; });
      }
      commit();
    });
  };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();