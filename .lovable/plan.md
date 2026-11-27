# Thiết kế lại khối tên thương hiệu trên đầu trang

## Hiện tại
Khối góc trái đang xếp 4 tầng chữ với 4 kiểu khác nhau: logo + "OPERATION CONTROL", gạch vàng, "OMC | DISPATCHER BOARD" + nhãn phiên bản, dòng "A product design by", rồi dòng CONTACT có nhãn vàng và 2 email. Nhiều cỡ chữ, nhiều điểm nhấn vàng nên rối và thiếu trọng tâm.

## Phác thảo đề xuất

```text
┌──────────────────────────────────────────────────────────────┐
│                │                                             │
│  vietjetAir    │  OMC  DISPATCHER BOARD            ( V 8.02 )│
│  ───────────   │  Operation Control Center                   │
│  (logo)        │                                             │
│                │  Design by Hy & Huy  ·  ✉ hyphanthanh@…  ·  │
│                │                         huydoan@vietjetair… │
└──────────────────────────────────────────────────────────────┘
   cột logo        cột tên sản phẩm (trọng tâm)
```

Ý chính:
- Hai cột rõ ràng: logo Vietjet đứng riêng bên trái, ngăn bằng một gạch dọc trắng mảnh; bên phải là tên sản phẩm.
- "OMC" là điểm nhấn duy nhất: chữ to, đậm, trắng. "DISPATCHER BOARD" cùng dòng, mảnh hơn, giãn chữ rộng.
- "Operation Control Center" thành dòng phụ nhỏ ngay dưới tên, thay cho khối "OPERATION / CONTROL" hai dòng cạnh logo.
- Nhãn phiên bản thành viên thuốc viền trắng mờ, nền trong, đặt cuối dòng tên; không còn nền trắng đặc gây chói.
- Dòng tác giả và liên hệ gộp một dòng, chữ nhỏ, trắng mờ 75%: "Design by Hy & Huy · ✉ email · email". Bỏ nhãn vàng "CONTACT", chỉ giữ biểu tượng thư; email vẫn bấm được.
- Màu vàng chỉ dùng một chỗ: gạch ngắn dưới logo. Bỏ gạch vàng ngang dài và gạch "—" đầu dòng.
- Hai dải chéo vàng/trắng bên phải giữ nguyên.

## Giữ nguyên
- Nội dung thương hiệu đã chốt: tên OMC - Dispatcher Board, tác giả Hy & Huy, hai email liên hệ.
- Nhãn phiên bản vẫn tự cập nhật, vẫn có chú thích khi rê chuột.
- Giao diện tối và các nút khác trên đầu trang không đổi.

## Các bước
1. Viết lại bố cục và kiểu chữ của khối tên thương hiệu theo phác thảo.
2. Kiểm tra ở giao diện sáng, tối và khi cửa sổ hẹp (email không bị cắt, tự xuống dòng gọn).
3. Tăng nhãn phiên bản lên V 8.03.

## Chi tiết kỹ thuật
- Khối này được dựng trong `src/routes/tool-page.ts` (đoạn `brand.innerHTML`, các lớp `ops-vj-mark`, `ops-sohee`, `ops-brand-title`, `ops-brand-ver`) cùng CSS kèm theo; chỉ sửa phần trình bày ở đó, không đụng `src/tool/page.html`.
- Cập nhật ghi nhớ thương hiệu: dòng tác giả hiển thị dạng "Design by Hy & Huy" nếu bạn đồng ý rút gọn; nếu không, giữ nguyên "A product design by Hy & Huy".

## Tuỳ chọn
- Giữ nguyên câu "A product design by Hy & Huy" thay vì rút gọn.
- Chỉ hiện một email, email thứ hai hiện khi rê chuột, để khối gọn hơn nữa.
