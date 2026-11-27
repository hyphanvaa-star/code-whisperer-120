# Export TPL ATC: tự lấy địa chỉ từ JetPlan View ICAO

## Mục tiêu
Khi mở bảng EXPORT TPL ATC, mỗi chuyến đã tick tự được điền sẵn địa chỉ AFTN lấy từ dòng ADDRESSEE(S) trên View ICAO của đúng CFP chuyến đó trên jetplan.com (ví dụ VJ423 HAN-PXU, CFP 7490 → `VVNBZPZX VVHMZQZX VVVVZPZX VVPKZPZX VVPKZTZX VVHNZQZX VVNBZTZX`). Người dùng không phải dán tay nữa, nhưng vẫn sửa được.

## Người dùng sẽ thấy gì
- Mở bảng: từng ô hiện "Đang lấy địa chỉ JetPlan…", sau đó tự điền địa chỉ.
- Dưới mỗi ô có dòng nhỏ: `JetPlan · CFP 7490 · 7 địa chỉ` để biết lấy từ plan nào.
- Chỉ tự điền vào ô đang trống; nếu đã gõ tay thì không ghi đè. Có nút nhỏ "↻ Lấy lại từ JetPlan" cho từng chuyến.
- Không lấy được (chưa có CFP, JetPlan không có plan, plan không đúng callsign): ô để trống, hiện lý do màu đỏ, người dùng dán tay như hiện nay.
- Cảnh báo "không có trong danh bạ AFTN Address" và phần DEFAULT ADDRESS giữ nguyên như cũ; địa chỉ trùng DEFAULT không bị lặp trong file.
- Nút "Xuất TPL" chờ các ô lấy xong rồi mới bật.

## Cách chọn đúng CFP
Dùng lại đúng cách FORM MNL đang làm (đã có sẵn):
1. Số CFP của dòng KHB (plan_no) nếu có.
2. Không có thì tra CFP FliteBrief theo đúng chuyến / ngày / chặng (±6 giờ quanh ETD UTC, phải duy nhất).
3. Cuối cùng mới quét danh sách Dispatch JetPlan theo callsign + chặng + giờ.
Trang View ICAO chỉ được dùng khi ô Aircraft Identification đúng callsign; bổ sung kiểm tra sân đi/đến trên trang khớp chặng của chuyến, sai thì không điền (không lấy nhầm chuyến ngày khác).

## Các bước thực hiện
1. Bước đầu: tải một trang View ICAO thật qua đường FORM MNL hiện có để xác nhận ô ADDRESSEE(S) nằm ở đâu trong trang (ô nhập hay chữ thường) — hiện chưa xác nhận, mới chỉ thấy trên ảnh.
2. Viết bộ đọc địa chỉ: chỉ lấy vùng ADDRESSEE(S) (trước FILING TIME), nhận các mã đúng 8 chữ cái, giữ thứ tự, bỏ trùng; không quét phần route/Field 18.
3. Thêm đường lấy địa chỉ cho một chuyến trả về `{plan, callsign, addressees[], source}` hoặc `{error}`.
4. Sửa bảng EXPORT TPL ATC: tự gọi khi mở bảng, điền ô trống, dòng trạng thái, nút lấy lại, khoá nút Xuất khi đang tải.
5. Kiểm thử và tăng phiên bản lên V 8.00.

## Chi tiết kỹ thuật
- `src/lib/tool/port/jetplan_addressees.ts` (mới, browser-safe): `parseAddressees(html)` + `icaoRouteMatches(html, dep, arr)`; test trong `port/__tests__/` với fixture cắt từ trang thật (VJC423) và ca: thiếu vùng địa chỉ, mã 7/9 ký tự, trùng lặp, sai chặng.
- `src/lib/tool/handlers/jetplan_icao.server.ts`: tách phần tìm plan (resolve + login + verify) thành hàm dùng chung; thêm route `GET /api/jetplan/addr` cùng tham số với `/api/jetplan/icao`, parse trên HTML gốc trước khi strip input. `assertDispatcher` qua router như các route khác; tài khoản JetPlan lấy qua `env()` (theo từng user, fallback team).
- Nhiều chuyến: gọi tuần tự từng chuyến (mỗi lần một phiên đăng nhập JetPlan như FORM MNL), huỷ kết quả cũ nếu bảng đã đóng/mở lại (token theo lần mở).
- Giao diện: không sửa trực tiếp `src/tool/page.html`; thêm patch trong `src/routes/tool-page.ts` cho `khbTplInit` (theo quy tắc shim), dùng `st.date/etd/utc/dep/arr` và `f.plan_no` giống `formmnl.js`.
- Ghi một quy tắc vào `src/lib/tool/AGENTS.md`; lưu memory tính năng "TPL địa chỉ từ JetPlan".

## Giới hạn
- Chỉ đọc JetPlan, không file/không sửa plan.
- Nếu trên JetPlan ô ADDRESSEE(S) của plan đó để trống thì ô vẫn trống và báo rõ.
