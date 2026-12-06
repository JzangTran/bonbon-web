# Kịch bản demo trên web (Playwright)

Trình duyệt tự mở, chạy chậm để người xem theo kịp, mỗi bước có dòng chú thích màu cam ở cuối trang. Video lưu ở `demo/recordings/`.

## Xác nhận đơn (nối tiếp demo đặt món trên điện thoại)
1. Chạy `mobile/demo/dat-mon.yaml` để khách đặt đơn.
2. Chạy phía người bán:
```powershell
$env:SELLER_EMAIL='quan@example.com'; $env:SELLER_PASSWORD='...'; npm run demo:xac-nhan-don
```
- `DEMO_URL`: gốc trang người bán, mặc định `http://localhost:5173/merchant` (bản demo: `https://merchant.<tên miền>`).
- `DEMO_SLOWMO`: số mili giây chờ giữa các thao tác, mặc định 600.

## Duyệt quán (quản trị viên)
Cần ít nhất một hồ sơ mở quán đang chờ duyệt.
```powershell
$env:ADMIN_EMAIL='admin@example.com'; $env:ADMIN_PASSWORD='...'; npm run demo:duyet-quan
```
- `SHOP`: tên quán muốn duyệt; bỏ trống thì duyệt hồ sơ gửi sớm nhất.
- `CONSOLE_URL`: gốc trang quản trị, mặc định `http://localhost:5173/console` (bản demo: `https://console.<tên miền>`).

## Giao đơn (nối tiếp xác nhận đơn)
Quán bấm Bắt đầu chuẩn bị rồi Giao đi. Sau đó chạy `mobile/demo/nhan-hang.yaml` để khách xác nhận đã nhận món.
```powershell
$env:SELLER_EMAIL='quan@example.com'; $env:SELLER_PASSWORD='...'; npm run demo:giao-don
```
- `ORDER`: số đơn, ví dụ `1024`; bỏ trống thì lấy đơn đầu tiên ở mục Đang làm.

## Quán trả lời đánh giá (nối tiếp khách đánh giá)
```powershell
$env:SELLER_EMAIL='quan@example.com'; $env:SELLER_PASSWORD='...'; npm run demo:tra-loi-danh-gia
```
- `ORDER`: số đơn của đánh giá; bỏ trống thì lấy đánh giá chưa phản hồi mới nhất.
- `REPLY`: nội dung phản hồi, có sẵn một câu cảm ơn mặc định.

## Chuỗi demo đầy đủ
1. `npm run demo:duyet-quan` (quản trị duyệt quán)
2. `mobile/demo/dat-mon.yaml` (khách đặt món)
3. `npm run demo:xac-nhan-don` (quán nhận đơn)
4. `npm run demo:giao-don` (quán làm món và giao đi)
5. `mobile/demo/nhan-hang.yaml` (khách xác nhận đã nhận món)
6. `mobile/demo/danh-gia.yaml` (khách đánh giá quán)
7. `npm run demo:tra-loi-danh-gia` (quán trả lời đánh giá)
