/* Taxi fuel: nút "Nhập Excel" đọc file Taxi-out Fuel theo quý vào bảng để xem trước; chỉ lưu khi bấm Lưu.
   DSP thường không thấy nút (db-access.js ẩn mọi nút sửa trong bảng chỉ xem); máy chủ cũng chặn. */
(function(){
  var save = document.getElementById("ftTaxiSave"), box = document.getElementById("ftTaxiBox");
  var msg = document.getElementById("ftTaxiMsg"), title = document.getElementById("ftTaxiTitle");
  if(!save || !box || !msg || document.getElementById("ftTaxiImport")) return;
  var MONTHS = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  var KEYS = ["oct","nov","dec"];
  var btn = document.createElement("button");
  btn.type = "button"; btn.className = "btn small"; btn.id = "ftTaxiImport";
  btn.textContent = "📥 Nhập Excel";
  btn.title = "Chọn file Excel Taxi-out Fuel theo quý — bảng tự điền 3 tháng của từng sân bay, kiểm tra rồi bấm Lưu";
  var pick = document.createElement("input");
  pick.type = "file"; pick.accept = ".xlsx,.xlsm"; pick.id = "ftTaxiFile"; pick.style.display = "none";
  var sheetSel = document.createElement("select");
  sheetSel.id = "ftTaxiSheet"; sheetSel.title = "Sheet đang đọc trong file Excel"; sheetSel.setAttribute("aria-label", "Sheet trong file Excel");
  sheetSel.style.cssText = "display:none;margin-right:6px;padding:4px 6px;font-size:12px";
  save.parentNode.insertBefore(sheetSel, save);
  save.parentNode.insertBefore(btn, save);
  save.parentNode.insertBefore(pick, save);
  var file = null;
  function reset(){ file = null; window.__taxiImportSource = ""; sheetSel.style.display = "none"; }
  function cell(cls, key, value, active){
    var td = document.createElement("td"), inp = document.createElement("input");
    if(cls) inp.className = cls;
    if(key) inp.dataset.k = key;
    inp.value = value == null ? "" : value;
    if(active) td.className = "oct";
    td.appendChild(inp);
    return td;
  }
  function paint(d){
    var table = box.querySelector("table.fttx"), tb = table && table.querySelector("tbody");
    if(!tb) return false;
    var now = MONTHS[new Date().getUTCMonth()];
    var active = d.months.indexOf(now); if(active < 0) active = 0;
    table.querySelectorAll("thead th").forEach(function(th, i){
      if(i < 2) return;
      th.className = i - 2 === active ? "oct" : "";
      var inp = th.querySelector("input.mon"); if(inp) inp.value = d.months[i - 2] || "";
    });
    /* User choice: bảng sau khi nhập chỉ còn đúng các dòng trong file Excel (dòng tự thêm trước đó bị thay). */
    var rows = d.rows.concat([{}, {}, {}]);
    tb.textContent = "";
    rows.forEach(function(rec){
      var tr = document.createElement("tr");
      tr.appendChild(cell("apt", "", rec.airport));
      tr.appendChild(cell("kind", "", rec.type));
      KEYS.forEach(function(k, i){ tr.appendChild(cell("", k, rec[k], i === active)); });
      tb.appendChild(tr);
    });
    box.scrollTop = 0;
    if(title) title.textContent = "Taxi fuel — xem trước từ Excel, chưa lưu";
    return true;
  }
  function send(sheet){
    if(!file) return;
    btn.disabled = true; msg.textContent = "Đang đọc file Excel…";
    fetch("/api/fpltext/taxi/import" + (sheet ? "?sheet=" + encodeURIComponent(sheet) : ""), {
      method: "POST",
      headers: {"Content-Type": "application/octet-stream", "x-filename": encodeURIComponent(file.name)},
      body: file
    }).then(function(r){ return r.json(); }).then(function(d){
      if(!d || d.error || !d.ok){ msg.textContent = (d && d.error) || "Không đọc được file Excel."; return; }
      if(!paint(d)){ msg.textContent = "Bảng chưa mở xong, thử lại."; return; }
      window.__taxiImportSource = d.source || "";
      sheetSel.textContent = "";
      (d.sheets || []).forEach(function(n){
        var o = document.createElement("option"); o.value = n; o.textContent = "Sheet: " + n; o.selected = n === d.sheet;
        sheetSel.appendChild(o);
      });
      sheetSel.style.display = (d.sheets || []).length > 1 ? "" : "none";
      var now = MONTHS[new Date().getUTCMonth()];
      msg.textContent = "Đã đọc sheet \"" + d.sheet + "\" (" + d.months.join(" / ") + "): " + d.rows.length + " dòng. "
        + (d.has_current ? "" : "File không có tháng hiện tại (" + now + "): sau khi lưu, chuyến cất cánh trong tháng cũ (giờ UTC) vẫn dùng bảng đang lưu được nhớ lại, chuyến từ " + d.months[0] + " dùng bảng mới. ")
        + "Bảng chỉ còn các dòng trong file. Kiểm tra rồi bấm Lưu.";
    }).catch(function(){ msg.textContent = "Không gửi được file Excel."; })
      .then(function(){ btn.disabled = false; });
  }
  btn.onclick = function(){ pick.click(); };
  pick.onchange = function(){
    var f = pick.files && pick.files[0];
    pick.value = "";
    if(!f) return;
    file = f; send("");
  };
  sheetSel.onchange = function(){ send(sheetSel.value); };
  ["ftTaxiBtn", "ftTaxiClose"].forEach(function(id){
    var el = document.getElementById(id); if(el) el.addEventListener("click", reset, true);
  });
})();
