# Khung tên thương hiệu đầu trang — dựng 4 bản nháp thật để chọn

Mục tiêu: hàng 2 (OPERATION MANAGEMENT CENTER) và hàng 3 (Design by Hy & Huy + 2 email) to, dễ đọc hơn; tổng thể hiện đại nhưng tự nhiên như bảng hiệu của một trung tâm điều hành thật, bỏ các chi tiết "làm màu" (chữ ánh kim, viền phát sáng, vạch thước, sọc chéo, chữ giãn quá rộng kiểu máy móc).

Giữ nguyên ở mọi bản: logo Vietjet, tên OMC, DISPATCHER BOARD, số phiên bản, đúng nội dung chữ, vị trí hàng bộ lọc bên dưới, ảnh máy bay bên phải.

Cỡ chữ hiện tại: hàng 2 khoảng 11, hàng 3 khoảng 10–11.

## Bản A — Bảng hiệu hãng bay (gọn, phẳng)

```text
+--------------------------------------------------------\
| vietjetAir.com | OMC  Dispatcher Board         V 8.05   \
|                | Operation Management Center             >
|----------------------------------------------------     /
| Design by Hy & Huy   hyphanthanh@…   huydoan@…         /
+-------------------------------------------------------/
```

- Tấm đỏ một màu, mép phải chỉ còn một đường vát thẳng với một sọc vàng mảnh; bỏ viền phát sáng, vạch thước, sọc chéo.
- OMC chữ trắng đặc (không ánh kim). "Dispatcher Board" chữ trắng thường đặt cạnh, không còn nhãn vàng vát góc.
- Hàng 2: cỡ 15, chữ đậm vừa, giãn nhẹ, viết hoa chữ đầu.
- Hàng 3: cỡ 13.5, chữ trắng rõ trên nền đỏ, ngăn với phần trên bằng một đường kẻ mảnh; bỏ dải nền tối.

## Bản B — Biển phòng điều hành (đậm, chắc)

```text
+-----------------------------------------------------+
| vietjetAir.com |  OMC                       V 8.05  |
|                |  OPERATION MANAGEMENT CENTER       |
|=====================================================| <- dải vàng
| DISPATCHER BOARD · Design by Hy & Huy · 2 email     |
+-----------------------------------------------------+
```

- Tấm đỏ chữ nhật, góc bo nhẹ, không mũi nhọn; dưới cùng là một dải vàng Vietjet đặc chạy ngang.
- Hàng 2 thành dòng chính đi cùng OMC: cỡ 17, in hoa, đậm, giãn vừa phải.
- Hàng 3 nằm trên dải vàng, chữ đỏ sẫm cỡ 13.5, đậm — tương phản cao nhất trong 4 bản.

## Bản C — Giữ dáng mũi nhọn, làm sạch (thay đổi ít nhất)

```text
+------------------------------------------------\
| vietjetAir.com / OMC [DISPATCHER BOARD] V 8.05  \
|                  OPERATION MANAGEMENT CENTER     >
| Design by Hy & Huy | hyphanthanh@… · huydoan@…  /
+------------------------------------------------/
```

- Giữ tấm đỏ có mũi nhọn và viền kép vàng – trắng đã duyệt, giữ nhãn vàng DISPATCHER BOARD.
- Bỏ phần "AI": ánh phát sáng quanh viền, vạch thước trên mép, sọc chéo mờ, chữ OMC ánh kim (thành trắng đặc), vạch vàng trước hàng 2, kiểu chữ máy đánh.
- Hàng 2: cỡ 14.5, cùng kiểu chữ với tên, giãn ít hơn.
- Hàng 3: cỡ 13, dải tối cao hơn một chút để chữ không bị chật.

## Bản D — Hai tầng màu (đỏ trên, xanh đêm dưới)

```text
+--------------------------------------------------\
| vietjetAir.com | OMC  DISPATCHER BOARD   V 8.05   \   đỏ
|                | Operation Management Center       \
+-----------------------------------------------------\
| Design by Hy & Huy    hyphanthanh@…    huydoan@…     \  xanh đêm
+-------------------------------------------------------\
```

- Tầng trên đỏ Vietjet chứa tên; tầng dưới xanh đêm đậm chứa hàng 3, hai tầng cùng vát một góc chéo ở mép phải, ngăn bằng một đường vàng mảnh.
- Hàng 2: cỡ 15, trắng, đậm vừa.
- Hàng 3: cỡ 13.5, chữ trắng trên nền xanh đêm, email in đậm hơn tên tác giả.

## Các bước thực hiện

1. Dựng thật cả 4 bản A–D thành 4 ảnh xem trước, vẽ đúng trên khung đầu trang của app (cùng logo, ảnh máy bay, hàng bộ lọc), ở màn hình rộng 1900. Giao diện đang dùng chưa bị thay đổi ở bước này.
2. Gửi 4 ảnh vào chat để bạn so sánh và chọn một bản (hoặc ghép ý giữa các bản).
3. Áp dụng bản được chọn lên app, cả giao diện ngày và đêm.
4. Kiểm tra ở màn hình rộng 1900 và 1366: chữ không tràn, không đè lên hàng bộ lọc.
5. Tăng số phiên bản hiển thị (V 8.06) và cập nhật ghi nhớ về khung thương hiệu.

## Chi tiết kỹ thuật

- Bước 1 dựng 4 biến thể CSS trong một trang mẫu tạm ngoài app (lấy khung đầu trang thật từ `/tool-page`), chụp bằng trình duyệt và lưu ảnh vào Files; không commit biến thể nào vào app trước khi chọn.
- Chỉ sửa khối `.ops-header-brand` / `.ops-hud` / `.ops-brand-*` trong `src/routes/tool-page.ts` (shim của trang tool); không đụng `src/tool/page.html`.
- Ràng buộc bố cục hiện có: header cao 172px, hàng bộ lọc bắt đầu ở 58% chiều cao; phần chữ phải kết thúc phía trên mốc đó. Nếu cỡ chữ mới không đủ chỗ, giảm khoảng đệm trên và chiều cao logo trước khi giảm cỡ chữ.
- Bản B và D đổi hình khối nên phải bỏ `clip-path` mũi nhọn và các lớp `ops-hud-l2/l3/fin`.
- Cập nhật `mem://preferences/brand` (mô tả "Aero HUD" hiện tại sẽ lỗi thời nếu chọn A, B hoặc D).
