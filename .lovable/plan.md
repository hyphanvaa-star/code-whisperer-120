# Thẻ "Airport Info" trong mục Database (nhập từ ForeFlight)

## Kết quả đọc file ZSPD anh gửi
File dán từ ForeFlight đọc được đầy đủ và có cấu trúc ổn định, đủ để web tự chuyển thành dữ liệu:

- Thông tin chung: tên, thành phố/quốc gia, FIR (ZSHA), toạ độ, độ lệch từ, độ cao sân 11 ft, Transition Altitude 9850 ft, ARFF 10, Airport of Entry, Slots, Fuel, Customs, múi giờ.
- 4 đường băng, 8 đầu: 16L/34R, 16R/34L, 17L/35R, 17R/35L — dài × rộng, mặt phủ, hướng từ, PAPI, đèn tiếp cận, đèn lề, độ cao điểm chạm, PCN/PCR, TORA/TODA/LDA/ASDA.
- Operational Info: giờ hoạt động (H24), ghi chú Customs; FBO và số điện thoại.
- Phần Procedures trong file chỉ là biểu tượng, không có chữ → không lấy được. Contacts/Remarks của ZSPD trống.
- NOTAM và METAR/TAF trong file thay đổi từng giờ → không lưu, web đã có nguồn riêng.

## Sẽ làm gì
1. Thêm thẻ **Airport Info** vào mục Database, cạnh CI / Taxi Fuel / PCR / AIP SUP.
2. Trong thẻ có nút **Nhập từ ForeFlight**: dán nội dung Airport Page hoặc chọn một/nhiều file .txt (mỗi file một sân). Web tự đọc, hiện bảng **xem trước** rồi mới Lưu.
3. Danh sách sân đã nhập: ô tìm theo ICAO/tên, mỗi sân một dòng tóm tắt (ICAO, tên, FIR, ARFF, đường băng dài nhất, ngày cập nhật).
4. Bấm vào một sân mở bảng chi tiết: khối thông tin chung + bảng đường băng (mỗi đầu một dòng: hướng, TORA/TODA/LDA/ASDA, PCR, PAPI, đèn) + giờ hoạt động/ghi chú/FBO.
5. Nhập lại một sân đã có thì bản xem trước tô rõ ô nào thay đổi so với bản cũ, rồi ghi đè khi Lưu. Có nút xoá từng sân.
6. Quyền: giống CI/Taxi Fuel/PCR — Admin nhập và sửa, Dispatcher chỉ xem.
7. Tăng nhãn phiên bản lên V 8.65.

## Quy tắc đọc dữ liệu
- Giá trị ForeFlight ghi "Unknown" được lưu là trống, không tự đoán.
- Thiếu mã ICAO ở dòng đầu, hoặc không đọc được đường băng nào → báo lỗi, không lưu.
- Mục nào không có trong file dán (ví dụ chỉ dán Overview) thì giữ nguyên phần cũ của sân đó, không xoá.
- Bảng PCR hiện có và bảng giới hạn sân không bị thay đổi; thẻ mới chỉ để tra cứu.

## Chi tiết kỹ thuật
- Bộ đọc thuần `src/lib/tool/port/airport_info.ts` (browser-safe): tách theo tiêu đề mục (OVERVIEW/CUSTOMS/NOTAMS/RUNWAYS/WEATHER/FBOS/PROCEDURES/OPERATIONAL INFORMATION/CONTACTS/REMARKS), cặp nhãn–giá trị trên hai dòng, khối đường băng bắt đầu ở "Length & Width", đầu băng nhận theo mẫu `\d{2}[LRC]?`. Bỏ qua khối NOTAMS và WEATHER.
- Test trong `port/__tests__/airport_info.test.ts` dùng chính file ZSPD làm mẫu: 4 đường băng/8 đầu, ARFF 10, TA 9850, PCR 980/R/B/W/T cho 16L, 17L/35R 4000 m; thêm test "Unknown → trống", thiếu ICAO bị từ chối, nhập thiếu mục giữ dữ liệu cũ.
- Lưu ở `app_settings` khoá mới `fpl.airport_info` (một bản chung của đội), thêm vào `ADMIN_ONLY_KEYS` trong `store.server.ts`; không cần đổi cấu trúc bảng.
- Giao diện gắn qua shim `/tool-page` như các thẻ Database khác, không sửa trực tiếp `page.html`; popup nhập chỉ đóng bằng ✕/Esc.
- Ghi quy tắc vào AGENTS.md và memory sau khi làm xong.

## Giới hạn cần biết
- ForeFlight không cho xuất hàng loạt, nên mỗi sân phải dán/tải một lần; dữ liệu không tự cập nhật khi ForeFlight đổi — thẻ sẽ hiện ngày nhập để biết bản nào cũ.

## Ý tưởng tuỳ chọn (chưa làm trong lần này)
- Hiện ARFF và đường băng dài nhất trong bảng hover sân bay ở Flight Planning.
- Cảnh báo khi PCR ForeFlight khác bảng PCR đang cấu hình.
- Đối chiếu RWY CLOSED trong NOTAM với đường băng còn lại của sân.
