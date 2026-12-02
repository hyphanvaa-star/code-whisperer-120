/* Cost Index: nút "Quét mail FOE" tìm mail Cost Index trong Outlook Web (qua Trợ lý PC), điền bảng để xem trước;
   chỉ lưu khi bấm Lưu. DSP thường không thấy nút (db-access.js ẩn mọi nút sửa trong bảng chỉ xem); máy chủ cũng chặn. */
(function(){
  var save = document.getElementById("ftCostSave"), box = document.getElementById("ftCostBox"), msg = document.getElementById("ftCostMsg");
  if(!save || !box || !msg || document.getElementById("ftCostMail")) return;
  var KEYS = ["a320", "a321ceo", "a321neo", "a330"];
  var st = document.createElement("style");
  st.textContent = "#ftCostBox input.ci-new{background:#fff3c4;color:#1a1a1a;border-color:#d97706;font-weight:700}"
    + "#ftCostMsg{white-space:normal;text-align:left;line-height:1.45}";
  document.head.appendChild(st);
  var btn = document.createElement("button");
  btn.type = "button"; btn.className = "btn small"; btn.id = "ftCostMail";
  btn.textContent = "📧 Quét mail FOE";
  btn.title = "Tìm mail Cost Index mới nhất của FOE trong Outlook Web, điền bảng để kiểm tra rồi bấm Lưu";
  save.parentNode.insertBefore(btn, save);
  function dmy(iso){ var p = String(iso || "").split("-"); return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : ""; }
  function rowFor(rec){
    var tb = box.querySelector("table.ftci tbody"); if(!tb) return null;
    var trs = tb.querySelectorAll("tr"), i;
    for(i = 0; i < trs.length; i++) if(trs[i].dataset.id === rec.id) return trs[i];
    var last = trs[trs.length - 1]; if(!last) return null;
    var tr = last.cloneNode(true), side = tr.querySelector("td.side");
    if(side) side.remove();
    tr.dataset.id = rec.id;
    tr.querySelectorAll("input").forEach(function(inp){ inp.value = ""; });
    tb.appendChild(tr);
    var span = tb.querySelector("td.side"); if(span) span.rowSpan = span.rowSpan + 1;
    return tr;
  }
  function paint(d){
    if(!box.querySelector("table.ftci tbody")) return -1;
    box.querySelectorAll("input.ci-new").forEach(function(inp){ inp.classList.remove("ci-new"); });
    var n = 0;
    (d.rows || []).forEach(function(rec){
      var tr = rowFor(rec); if(!tr) return;
      var name = tr.querySelector("input.region");
      if(name && !name.value.trim() && rec.region){ name.value = rec.region; name.classList.add("ci-new"); }
      KEYS.forEach(function(k){
        var inp = tr.querySelector('input[data-k="' + k + '"]'); if(!inp) return;
        var next = rec[k] == null ? "" : String(rec[k]);
        if(inp.value.trim() !== next){ inp.value = next; inp.classList.add("ci-new"); n++; }
      });
    });
    return n;
  }
  btn.onclick = function(){
    btn.disabled = true;
    msg.textContent = "Đang tìm mail Cost Index trong Outlook Web… (có thể mất 1–2 phút)";
    fetch("/api/fpltext/cost/mail", {method: "POST", headers: {"Content-Type": "application/json"}, body: "{}"})
      .then(function(r){ return r.json(); }).then(function(d){
        if(!d || d.error || !d.ok){ msg.textContent = (d && d.error) || "Không đọc được mail Cost Index."; return; }
        var n = paint(d);
        if(n < 0){ msg.textContent = "Bảng chưa mở xong, thử lại."; return; }
        var eff = dmy(d.effective);
        var text = "Mail «" + d.subject + "»" + (d.from ? " của " + d.from : "") + (d.received ? ", nhận " + d.received : "")
          + (eff ? " — hiệu lực từ " + eff : " — không đọc được ngày hiệu lực trong mail") + ". ";
        text += n ? n + " ô thay đổi (tô vàng). " : "Bảng đang hiện đã đúng theo mail, không có ô nào thay đổi. ";
        if((d.added || []).length) text += "Vùng mới: " + d.added.join(", ") + ". ";
        if((d.kept || []).length) text += "Giữ nguyên dòng không có trong mail: " + d.kept.join(", ") + ". ";
        if((d.ignored || []).length) text += "Bỏ qua cột chưa có trong bảng: " + d.ignored.join(", ") + ". ";
        if(n && d.effective_future) text += "⚠ Chưa tới ngày hiệu lực: bấm Lưu là áp dụng ngay cho mọi chuyến, nên lưu vào ngày " + eff + ". ";
        else if(n) text += "Kiểm tra rồi bấm Lưu. ";
        msg.textContent = text;
      }).catch(function(){ msg.textContent = "Không gửi được yêu cầu quét mail."; })
      .then(function(){ btn.disabled = false; });
  };
})();
