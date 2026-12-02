# Báo cáo Word về an toàn dữ liệu OMC – Dispatcher Board

## Kết quả bàn giao
Một file Word (.docx) bằng tiếng Việt, khoảng 2 trang A4, trình bày chuyên nghiệp, ngắn gọn nhưng đủ chi tiết để gửi lãnh đạo hoặc bộ phận CNTT.

## Nội dung
1. **Mục đích và phạm vi:** hỗ trợ điều phái; báo cáo là mô tả kỹ thuật, không phải chứng nhận kiểm toán độc lập.
2. **Luồng dữ liệu:** bảng ngắn gồm hệ thống nguồn, dữ liệu xử lý, nơi nhận/lưu và mục đích; phân biệt đọc dữ liệu, lưu trữ và thao tác gửi điện/đính kèm tài liệu do người dùng thực hiện.
3. **Kiểm soát truy cập:** mô tả các kiểm tra đăng nhập và quyền đã xác minh; không khẳng định tất cả đường truy cập đều an toàn khi chưa kiểm thử toàn diện.
4. **Bằng chứng và giới hạn:** nêu phần đã kiểm tra từ mã nguồn; danh sách cần IT xác minh thêm gồm quyền truy cập thực tế, lưu lượng trình duyệt và máy chủ, lưu trữ, nhật ký và nhà cung cấp đám mây. Tệp ghi lưu lượng phải loại bỏ mật khẩu, token và nội dung nhạy cảm trước khi chia sẻ.
5. **Kết luận thận trọng:** không đánh đồng “không công khai dữ liệu” với “không đưa dữ liệu ra hạ tầng bên ngoài”; việc sử dụng đám mây cần được Công ty chấp thuận.

## Điều chỉnh so với bản nháp trước
- Mã nguồn đã đọc có lưu Excel/PDF và file tạo ra trên đám mây, không chỉ ghi chú/cấu hình; bỏ mô tả “chỉ xử lý cục bộ” và “Zero Egress”.
- Trợ lý PC có cơ chế nhận việc và trả kết quả qua máy chủ web; không mô tả toàn bộ giao tiếp là localhost.
- Không dùng các cam kết tuyệt đối như “không rò rỉ”, “100% chỉ GET”, hoặc “không có API công khai” khi chưa có đủ bằng chứng.

## Trình bày và kiểm tra
- Tiêu đề rõ, mục đánh số, một bảng luồng dữ liệu gọn, có ngày lập và số trang.
- Dùng tên OMC – Dispatcher Board; không đưa thông tin đăng nhập hoặc dữ liệu chuyến bay thật vào báo cáo.
- Tạo Word, kiểm tra cấu trúc, chuyển thành ảnh để xem tất cả các trang và sửa lỗi bố cục trước khi bàn giao trong Files.
- Không thay đổi ứng dụng, phiên bản hay trạng thái publish.