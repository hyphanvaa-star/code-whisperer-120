# Tài liệu sân bay (AIP / Jeppesen) → tra cứu và cảnh báo

## Mục tiêu
Đưa bộ PDF tiêu chuẩn khai thác sân bay vào web theo hai lớp tách biệt:
- **Kho tài liệu**: mở đúng trang PDF của từng sân ngay trong web.
- **Quy tắc đã duyệt**: chỉ những điều Admin đã xác nhận mới sinh cảnh báo. Máy chỉ gợi ý, không tự quyết.

Cảnh báo hiện ở cả hai nơi: chi tiết theo sân trong Flight Planning, tổng hợp theo chuyến trong Flight Supervisor.

## Kết quả đọc 3 file mẫu
| File | Số trang | Nội dung |
|---|---|---|
| UHMP | 62 | 2 trang Airport Briefing, 1 Noise, 1 sơ đồ sân, 28 SID, 14 STAR, 14 approach |
| YMOG | 11 | sơ đồ sân, 4 approach, còn lại là chart; 1 trang không có chữ |
| YMML | 154 | Airport Briefing, Noise, hạn chế do thi công, sơ đồ sân, SID/STAR/approach; 8 trang không có chữ |

Nhận xét:
- Gần như mọi trang đọc được chữ, có mã trang Jeppesen (10-1P, 10-4, 10-9, 20-8G…) và ngày hiệu lực, nên phân loại trang tự động được.
- Phần đáng cảnh báo nằm ở vài trang chữ đầu mỗi sân (Briefing, Noise, hạn chế thi công, sơ đồ sân). SID/STAR/approach là hình vẽ, chỉ nên tra cứu.
- Chữ trong trang đôi khi bị xáo thứ tự (bảng, cột), vì vậy không thể để máy tự hiểu rồi tự cảnh báo.

Ví dụ lấy từ chính 3 file:

| Nội dung trong tài liệu | Cách dùng đề xuất |
|---|---|
| UHMP: "FOR RUSSIAN USERS ONLY", ATIS/Radar chỉ tiếng Nga | Lưu ý vàng cố định cho sân |
| UHMP: tránh đến ngoài giờ hoạt động của sân | Cảnh báo theo giờ, cần Admin nhập giờ hoạt động |
| UHMP: tàu sải động cơ ngoài ≥ 30 m, tàu động cơ thấp phải kéo | Lưu ý theo loại tàu |
| YMML: chế độ đường băng đêm 2300–0600 giờ địa phương | Lưu ý vàng khi ETD/ETA rơi vào khung giờ |
| YMML: thi công Taxiway Alpha đến 29/01/2027 | Lưu ý có hạn, tự hết sau ngày kết thúc |
| YMOG: không có TWR (CTAF), đèn do phi công bật, RWY rộng 30 m, RWY phụ nền đất | Cảnh báo đỏ/vàng theo loại tàu |
| Minima, SID/STAR, approach | Chỉ tra cứu, ghi "Cần kiểm tra", không bao giờ ghi "đạt" |

## Phần 1 — Kho tài liệu
- Mục mới **Airport Docs** trong Database, đặt cạnh Airport Info.
- Admin kéo thả một hoặc nhiều PDF; tên file là mã sân (UHMP.pdf). Tải nhiều file cùng lúc, có thanh tiến độ, file lỗi báo riêng và tải lại được.
- Khi tải lên, web tự tách từng trang: loại trang (Briefing / Noise / Sân / SID / STAR / Approach / Khác), mã trang, ngày hiệu lực.
- Dispatcher chỉ xem; Admin tải lên, thay thế, xóa.
- Thẻ sân ở Flight Planning và Airport Info có nút **Tài liệu**, mở danh sách trang theo nhóm và tìm chữ trong tài liệu của sân đó.
- Tải bản mới của một sân: giữ bản cũ đến khi bản mới đọc xong, sau đó mới thay.
- File lớn (ví dụ file 256 MB của bạn): tải theo từng đoạn nhỏ, rớt mạng thì tải tiếp từ chỗ dừng, không phải làm lại từ đầu. Giới hạn mỗi file 500 MB.
- Một PDF chứa nhiều sân: web đọc mã sân in trên từng trang (ví dụ "YMML/MEL") để tự chia trang về đúng sân; trang không nhận ra mã sân được liệt kê riêng để Admin gán tay.
- File ZIP chứa nhiều PDF: web tự mở ra và nạp từng PDF bên trong.

### Cách đưa file lên (bạn không phải tự tải)
- **Đã nhận 10 file ZIP** `charts_01` → `charts_10`: 809 PDF, mỗi file một sân, tên file là mã ICAO, tổng khoảng 1,9 GB.
- Mình tự mở từng ZIP và đưa từng PDF vào kho, đồng thời tách trang và chữ. Làm theo từng ZIP, ZIP nào xong báo số sân đã nạp và sân lỗi (nếu có).
- Bắt đầu bằng `charts_10` (nhỏ nhất) để kiểm tra đường nạp, đạt rồi mới chạy 9 ZIP còn lại.
- Các đợt sau bạn cứ gửi ZIP như lần này. Kéo thả trong web vẫn có cho Admin khi cần thay lẻ một sân.

## Phần 2 — Quy tắc và duyệt
- Với các trang chữ, web gợi ý danh sách "điều có thể thành quy tắc", mỗi dòng kèm đoạn trích nguyên văn và số trang.
- Admin duyệt từng dòng: **Bỏ qua**, **Lưu ý** (chỉ hiện chữ), hoặc **Cảnh báo có điều kiện**.
- Điều kiện hỗ trợ ở bản đầu, đều dùng dữ liệu chuyến đã có sẵn:
  - khung giờ địa phương so với ETD/ETA (dùng múi giờ sân đã có);
  - vai trò của sân: DEP / ARR / ALT / ENROUTE ALT;
  - loại tàu hoặc số đăng ký;
  - thời hạn hiệu lực từ ngày – đến ngày.
- Mức độ: **Đỏ** khi chắc chắn vi phạm, **Vàng** khi cần lưu ý hoặc thiếu dữ liệu để kết luận.
- Khi tài liệu được thay bản mới và trang gốc của quy tắc đổi nội dung, quy tắc chuyển sang "Cần duyệt lại" và hiện vàng cho đến khi Admin xác nhận.
- Sân chưa có quy tắc nào được duyệt thì không hiện gì; không ghi "đạt".

## Phần 3 — Hiển thị cảnh báo
Flight Planning (theo sân):
```text
┌ YMML  Melbourne Intl ──────────────────────────┐
│ Elev / RFFS / RWY …            (như hiện tại)  │
│ ── Tài liệu sân bay ─────────────  [Tài liệu] │
│ 🔴 ĐẾN NGOÀI GIỜ HOẠT ĐỘNG      10-1P · 9 OCT │
│ 🟡 Chế độ RWY đêm 2300–0600 LT    20-4 · 19 MAR│
│ 🟡 Thi công TWY A đến 29 JAN 2027 20-8G        │
│ TAF …                          (như hiện tại)  │
└────────────────────────────────────────────────┘
```
- Ô sân DEP/ARR/ALT/ENROUTE ALT đỏ hoặc vàng theo đúng cách đang làm với giới hạn sân và thời tiết; không đổi cảnh báo hiện có.
- Bấm vào một dòng: mở đúng trang PDF, kèm điều kiện và dữ liệu chuyến đã dùng để so.

Flight Supervisor (theo chuyến):
- Bảng Validation thêm mục **AIRPORT DOC**, gộp cảnh báo của mọi sân trong chuyến, có biểu tượng và màu riêng như các mục khác.
- Mục đỏ có nút Verify như các mục hiện tại; Verify xong chuyển xanh kèm "!".

## Thứ tự làm
1. Kho tài liệu + xem trang + nút Tài liệu trên thẻ sân; nạp `charts_10`, kiểm tra, rồi nạp đủ 809 sân.
2. Gợi ý và duyệt quy tắc, cảnh báo trong Flight Planning.
3. Mục AIRPORT DOC trong Validation của Flight Supervisor.

## Chi tiết kỹ thuật
- Lưu file: bucket riêng tư mới (giới hạn 500 MB/file), trình duyệt tải thẳng lên kho theo kiểu nối tiếp từng đoạn (resumable), không đi qua máy chủ để tránh giới hạn bộ nhớ. Xem trang qua đường dẫn ký ngắn hạn; mọi lối đọc đều qua `assertDispatcher`.
- Nạp hàng loạt: script chạy một lần phía mình đọc ZIP, đẩy PDF vào bucket và ghi `airport_docs`/`airport_doc_pages`; chạy lại không tạo bản trùng (so mã băm file).
- Tách chữ theo trang: file nạp hàng loạt thì tách trong script; file kéo thả thì tách trong trình duyệt, gửi về máy chủ theo lô nhỏ.
- Bảng mới (RLS: dispatcher đọc, admin ghi):
  - `airport_docs`: icao, nguồn (Jeppesen/AIP), đường dẫn file, số trang, ngày tải, người tải.
  - `airport_doc_pages`: doc, icao của trang, số trang, loại, mã trang, ngày hiệu lực, chữ, mã băm nội dung.
  - `airport_doc_rules`: icao, tiêu đề, đoạn trích, trang gốc + mã băm, mức độ, điều kiện (JSON), trạng thái (gợi ý / đã duyệt / cần duyệt lại / bỏ qua), người duyệt.
- Phân loại trang và đánh giá điều kiện là hàm thuần trong `port/`, có test: mỗi loại điều kiện một test, lấy giá trị từ 3 file mẫu.
- Gợi ý quy tắc dùng Lovable AI trên chữ của trang Briefing/Noise/Sân; kết quả chỉ ghi ở trạng thái "gợi ý".
- Hover Flight Planning mở rộng `port/khb_airport_hover.ts`; Validation nhận kết quả qua `port/khb_payload.ts` như các verdict khác, không lặp ngưỡng. Sửa `page.html` chỉ qua shim `/tool-page`.
- Giới hạn sân hiện có (`limits`) và Airport Info giữ nguyên, không gộp vào bảng mới.

## Lưu ý
- Tài liệu Jeppesen có bản quyền theo hợp đồng của hãng: file chỉ nằm trong kho riêng tư, chỉ tài khoản Dispatcher đăng nhập mới mở được, không có đường dẫn công khai.
- Trang không có chữ (hình quét) vẫn xem được nhưng không tìm chữ và không gợi ý quy tắc được.
- Khoảng 1,9 GB PDF sẽ làm tăng dung lượng lưu trữ của Lovable Cloud.
- Gợi ý quy tắc cho 809 sân không chạy hàng loạt: chỉ chạy khi Admin mở một sân và bấm gợi ý, để không tốn chi phí cho sân không bay.

## Ý tưởng thêm (không nằm trong bản đầu)
- Báo "tài liệu quá hạn" khi ngày hiệu lực cũ hơn một chu kỳ.
- Đưa lưu ý sân vào Briefing PDF.
