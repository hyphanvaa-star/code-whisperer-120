# Airport Info — nhập bộ dữ liệu ForeFlight vào Database

## Phương án đề xuất
Thêm mục **Airport Info** trong Database, dùng bộ `airport_profiles.json` anh đã lấy làm dữ liệu ban đầu. Lưu theo từng sân để dễ tìm, sửa và nhập bổ sung; không phải dán lại 136 sân và không phụ thuộc đăng nhập ForeFlight.

File đã kiểm tra: ngày ghi nhận **04/12/2026**, **136 sân** (111 Trung Quốc, 25 Việt Nam), **331 đầu đường băng**; 113 sân có ARFF. Có **22 sân thiếu phần đường băng**: vẫn nhập thông tin chung và đánh dấu thiếu, không loại cả sân.

## 1. Cách tra cứu
- Nút **Airport Info** cạnh các mục Database hiện có.
- Danh sách gọn: **ICAO / IATA · tên sân · quốc gia · RFFS/ARFF · đường băng dài nhất · ngày dữ liệu**.
- Tìm bằng ICAO, IATA hoặc tên; lọc theo quốc gia và sân thiếu dữ liệu.
- Bấm sân mở chi tiết, chia thành:
  - **Overview:** FIR, tọa độ, độ cao, Transition Altitude, RFFS/ARFF, slots, múi giờ.
  - **Runways:** mỗi đường băng có kích thước/mặt phủ; từng đầu có heading, TORA/TODA/LDA/ASDA, PCR/PCN, ngưỡng dịch chuyển, PAPI và đèn. Không coi chiều dài đường băng là LDA của mọi đầu.
  - **Operational Info:** giờ hoạt động, customs, nhiên liệu, ghi chú, FBO/liên hệ.
  - **Procedures:** danh sách tên tài liệu có trong file; không giả lập chart hay nội dung thủ tục.
- Hiện nguồn ForeFlight, ngày ghi nhận và ngày nhập riêng biệt. Ngày ghi nhận không được gọi là ngày hiệu lực AIP.
- Giữ tương phản với theme sáng/night/màu; màn hình nhỏ vẫn tìm và đọc được, bảng đường băng cuộn ngang riêng.

## 2. Nhập và cập nhật
- Dùng file anh gửi để chuẩn bị bản xem trước đầu tiên; **Admin bấm Lưu mới ghi vào dữ liệu chung**, không tự ghi khi mở trang.
- Nút **Nhập JSON** cho lần sau: chọn file → kiểm tra → xem trước → Lưu.
- Bản xem trước phân biệt **sân mới / sân thay đổi / không đổi / thiếu dữ liệu / lỗi**; cho xem giá trị cũ và mới trước khi lưu.
- Khớp sân theo ICAO, không theo tên; nhập lại cùng dữ liệu không tạo sân trùng.
- Cập nhật chỉ những sân và mục được chọn; không xóa sân khác vì không xuất hiện trong file mới.
- Mục vắng hoặc `Unknown` không tự xóa giá trị cũ. Nếu thực sự cần bỏ dữ liệu, Admin xóa giá trị đó bằng thao tác rõ ràng.
- File có ngày ghi nhận cũ hơn không tự đè bản mới; cảnh báo và giữ bản mới mặc định.
- Nếu sân đã đổi trong lúc đang xem trước, dừng lưu sân đó và yêu cầu xem lại; không đè âm thầm.
- Admin có thể sửa các trường tra cứu và ghi chú tại từng sân; đánh dấu giá trị sửa tay, nhập sau không tự ghi đè các giá trị ấy.
- Không thêm xóa hàng loạt trong lần này. Popup nhập/sửa chỉ đóng bằng **✕ hoặc Esc**, không đóng khi bấm ra ngoài.

## 3. An toàn dữ liệu
- **Admin nhập/sửa; Dispatcher chỉ xem**, kiểm tra quyền cả khi lưu, không chỉ ẩn nút.
- Thiếu dữ liệu hiển thị **Chưa có dữ liệu**, không thành 0 hoặc “đạt”.
- Giữ giá trị nguồn `Fuel: None` để đối chiếu, kèm trạng thái cần xác minh; không biến thành kết luận chắc chắn sân không có nhiên liệu.
- NOTAM trong JSON là ảnh chụp tại thời điểm lấy: **không nhập làm NOTAM đang hiệu lực** và không thay nguồn NOTAM/TAF hiện có.
- Không tự đưa dữ liệu này vào tính toán FPL, đánh giá PCR, LIMIT hay cảnh báo khai thác trong lần này. Đây là mục tra cứu; các bảng CI/Taxi Fuel/PCR hiện có giữ nguyên.
- Dữ liệu sân bay là dữ liệu tham chiếu lâu dài, không bị xóa theo dọn file ca trực.
- Không gửi file tới AI hoặc dịch vụ ngoài để phân tích; chuyển đổi trực tiếp trong ứng dụng.

## Chi tiết kỹ thuật
- Trước khi tạo cấu trúc, đối chiếu schema thực tế để tránh trùng với bảng tham chiếu sân bay đã có.
- Đề xuất bảng riêng `public.airport_profiles`: một bản ghi/ICAO; cột tóm tắt phục vụ tìm/lọc, JSON có cấu trúc cho runway/operational/procedures, nội dung nguồn cần đối chiếu (loại NOTAM), nguồn/ngày ghi nhận/người cập nhật/revision và phần sửa tay riêng.
- Không gộp toàn bộ file vào một giá trị `app_settings`: cập nhật từng sân và chỉ tải chi tiết sân được chọn. Danh sách có phân trang và chỉ lấy cột tóm tắt.
- Bộ đọc browser-safe tận dụng `runway_ends` đã tách sẵn, đối chiếu `sections.RUNWAYS` để bổ sung cặp đầu, chiều dài/rộng/mặt phủ; giữ đúng đơn vị và chuỗi PCR/PCN. Không suy đoán khi hai phần mâu thuẫn.
- Giao diện nối qua shim `/tool-page`, không sửa trực tiếp HTML gốc. Đọc/lưu dùng lớp xác thực hiện có; chính sách bảng chỉ cho admin/dispatcher đã đăng nhập đọc, Admin ghi, không cho khách truy cập.
- Migration có GRANT và RLS đầy đủ; lưu theo revision và trả kết quả thực để tránh báo thành công khi ghi lỗi. Không đưa file vào thư mục công khai hay CDN công khai.
- Ghi quyết định cấu trúc vào AGENTS.md; tăng phiên bản **V 8.65**. Không tự publish.

## Kiểm tra trước khi hoàn tất
- Test file thật: đủ 136 ICAO không trùng; 331 đầu đường băng; vẫn nhận 22 sân thiếu runway.
- Test VVTS 07R: TORA **3828 m**, LDA **3059 m**, displaced threshold **769 m**, PCR **790/R/B/X/U** — không trộn với đầu 25L.
- Test dữ liệu Unknown/mục vắng, nhập lặp, giữ sửa tay, bản cũ và lưu xung đột; kiểm tra Admin lưu được, Dispatcher/khách không ghi được.
- Chạy luồng thật: Admin nhập → xem trước → Lưu → mở lại VVTS/ZSPD; tài khoản Dispatcher đọc được cùng bản đã lưu; kiểm tra tìm/lọc và theme trên màn hình lớn/nhỏ.

## Ngoài phạm vi
Tự lấy ForeFlight, chart/PDF, dữ liệu toàn cầu ngoài file, ghép Airport Info vào hover Flight Planning và thay đổi quy tắc khai thác chưa làm trong lần này.
