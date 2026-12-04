# Thông tin sân bay (RWY, ARFF/RFFS…) lấy từ ForeFlight vào mục Database

## Điều đã kiểm tra

- Gói anh gửi không chứa dữ liệu sân bay: chỉ có khung thiết kế và một mẫu ZSPD chưa đầy đủ (một đầu đường băng 16L, ARFF 10, thiếu ASDA/LDA). Bộ kết nối trong gói đang để ở trạng thái khóa, chưa có địa chỉ hay cách đăng nhập nào.
- Tài liệu trong gói ghi rõ: chưa xác minh ForeFlight có cho tải dữ liệu sân bay qua kết nối chính thức; phần đã thấy chỉ có nhóm "Custom Airport". Tôi tra tài liệu công khai của ForeFlight cũng chưa thấy trang nào xác nhận có đường lấy RWY/ARFF.
- Web hiện chưa có kết nối ForeFlight nào và chưa có khóa ForeFlight nào được lưu.
- Mục Database đã có danh mục dạng thẻ (Cost Index, Taxi fuel, PCR, AIP SUP…), nên thêm một thẻ mới là phù hợp.

Vì vậy "lấy sẵn từ ForeFlight" làm được hay không phụ thuộc vào bước 1 dưới đây.

## Bước 1 — Xác minh đường lấy dữ liệu chính thức (làm trước, chưa đụng tới web)

1. Anh (tài khoản Administrator trên ForeFlight Dispatch) vào Tools → API Console → Generate API Key, rồi lưu khóa vào phần Secrets của project (không dán vào chat).
2. Tôi dùng khóa đó gọi thử phần tài liệu kết nối của ForeFlight và một sân mẫu (ZSPD), đối chiếu với ba ảnh anh gửi: có trả RWY, TORA/TODA/ASDA/LDA, PCR, ARFF hay không.
3. Báo lại cho anh kết quả thật: lấy được những trường nào, thiếu trường nào.

Kết quả bước 1 quyết định nhánh:

```text
Kết nối chính thức trả đủ dữ liệu sân bay
        -> Nhánh A: web tự lấy từ ForeFlight
Kết nối chính thức không có dữ liệu sân bay
        -> Nhánh B: Admin dán nội dung Airport Page, web tự tách
```

## Bước 2 — Mục "Airport Info" trong Database (chung cho cả hai nhánh)

- Thêm thẻ "Airport Info" vào danh mục Database, giữ nguyên các thẻ cũ.
- Ô tìm theo ICAO / IATA / tên sân / thành phố.
- Trang một sân gồm:
  - Tổng quan: tên, ICAO/IATA, thành phố, quốc gia, toạ độ, độ cao sân, FIR, múi giờ, Transition Altitude, ARFF/RFFS, Airport of Entry, Slots, Fuel.
  - Đường băng: tên, dài × rộng, bề mặt, PCN/PCR.
  - Từng đầu đường băng: hướng từ, TORA, TODA, ASDA, LDA, PAPI, đèn tiếp cận, đèn lề, độ cao điểm chạm, ngưỡng dịch chuyển.
  - Thông tin khai thác, liên hệ, ghi chú (nếu nguồn có).
  - Dòng nguồn: "ForeFlight · cập nhật lúc … · bởi …".
- Trường nào ForeFlight không có thì hiện "Not available", không điền 0 và không tự suy ra từ đầu băng kia.
- Đơn vị ghi rõ (m, ft, độ).
- Quyền: Dispatcher chỉ xem; Admin mới được nạp/cập nhật (giống Cost Index, Taxi fuel, PCR).

## Bước 3A — Nếu ForeFlight cấp dữ liệu qua kết nối chính thức

- Nút "Lấy từ ForeFlight" trên trang sân: gõ ICAO, web lấy về, cho xem trước phần thay đổi so với bản đang lưu rồi Admin bấm Lưu.
- Nút "Cập nhật các sân trong mạng bay": lấy lần lượt các sân đang có trong Crewlist/bảng PCR, có thanh tiến độ; sân lỗi được liệt kê riêng, không ghi đè bản cũ.
- Không chạy ngầm theo lịch; chỉ chạy khi Admin bấm (giống cách dùng AviWeb hiện nay).

## Bước 3B — Nếu ForeFlight không cấp dữ liệu sân bay qua kết nối

- Admin mở Airport Page trên ForeFlight, chọn toàn bộ trang, copy và dán vào ô "Dán từ ForeFlight"; web tự tách thành các ô ở Bước 2, cho xem trước rồi Lưu.
- Cần anh gửi một bản dán thật của một sân để tôi viết bộ tách cho đúng.
- Tôi không lên kế hoạch cho việc tự động mở và quét trang ForeFlight bằng tài khoản đăng nhập của anh: chính gói anh gửi cấm cách này và nó có thể vi phạm điều khoản sử dụng của ForeFlight. Nếu công ty có văn bản ForeFlight cho phép thì báo tôi để tính lại.

## Kiểm tra

- Thử với ZSPD: số hiển thị phải khớp ba ảnh anh gửi (16L/34R 3.800 × 60 m, PCR 980/R/B/W/T, ARFF 10, Transition Altitude 9.850 ft).
- Kiểm thử tự động cho: trường thiếu giữ trống, không suy ra đầu băng đối diện, Dispatcher không lưu được.
- Xem trên giao diện sáng / Đen / Sakura.

## Chi tiết kỹ thuật

- Lưu trữ: một bảng mới `airport_records` (ICAO làm khóa, IATA, tên, quốc gia, một cột JSON cho đường băng/đầu băng/khai thác, nguồn, thời điểm lấy, người cập nhật) thay cho 14 bảng `gadb_*` trong gói — quy mô vài trăm sân, một bảng đủ và dễ bảo trì. Có GRANT + RLS: dispatcher/admin đọc, chỉ admin ghi, không mở cho khách.
- Không áp dụng quy trình staging/duyệt batch của gói; thay bằng "xem trước thay đổi rồi Lưu" và giữ bản trước đó trong cùng dòng để hoàn tác một bước.
- Khóa ForeFlight chỉ nằm trong Secrets phía máy chủ; mọi lệnh gọi qua handler mới `handlers/airportdb.server.ts` có `assertDispatcher`, ghi thì kiểm tra admin phía máy chủ.
- Giao diện: `src/tool/airport-info-db.js` nạp qua `/tool-page` và thêm một dòng vào danh mục trong `src/tool/database-tab.js`; không sửa trực tiếp `page.html`.
- Phần tách/chuẩn hóa thuần nằm ở `src/lib/tool/port/airport_record.ts` kèm test trong `port/__tests__/`.
- Không đụng tới FliteBrief, OpsCore, AIMS, bảng PCR hay dữ liệu đường băng dùng cho NOTAM.
- Tăng nhãn phiên bản (V 8.65) khi triển khai; chưa publish cho tới khi anh yêu cầu.

## Ý tưởng tuỳ chọn (không làm nếu anh không yêu cầu)

- Hiện ARFF và chiều dài đường băng ngay khi rê chuột vào ô sân bay ở Flight Planning.
- Cảnh báo khi bản ghi sân đã quá 28 ngày (một chu kỳ AIRAC) chưa cập nhật.
