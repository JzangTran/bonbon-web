# Kịch bản demo trên web (Playwright)

Trình duyệt tự mở, chạy chậm để người xem theo kịp, mỗi bước có dòng chú thích màu cam ở cuối trang. Video lưu ở `demo/recordings/`.

Cách dễ nhất: `npm run demo` mở cửa sổ Playwright liệt kê mọi kịch bản, bấm ▶ cạnh kịch bản muốn chạy. Đặt email và mật khẩu vào biến môi trường trong cùng cửa sổ PowerShell trước khi chạy lệnh.

## Xác nhận đơn (nối tiếp demo đặt món trên điện thoại)
1. Chạy `mobile/demo/dat-mon.yaml` để khách đặt đơn.
2. Chạy phía người bán:
```powershell
$env:SELLER_EMAIL='quan@example.com'; $env:SELLER_PASSWORD='...'; npm run demo:xac-nhan-don
```
- `DEMO_URL`: gốc trang người bán, mặc định `http://localhost:5173/merchant` (bản demo: `https://merchant.<tên miền>`).
- `DEMO_SLOWMO`: số mili giây chờ giữa các thao tác, mặc định 600.
- Cửa sổ trình duyệt mở phóng to hết màn hình làm việc. `DEMO_FULLSCREEN=1` thì mở toàn màn hình như bấm F11, không còn thanh địa chỉ và thanh tác vụ.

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

## Quán trả lời chat (cùng lúc với `mobile/demo/chat-voi-quan.yaml`)
Chạy demo trên điện thoại trước; khi khách đã gửi tin và app đang chờ thì chạy:
```powershell
$env:SELLER_EMAIL='quan@example.com'; $env:SELLER_PASSWORD='...'; npm run demo:tra-loi-chat
```
- `MESSAGE`, `REPLY`: câu khách hỏi và câu quán trả lời, mặc định trùng với bản mobile.
- `CUSTOMER`: tên khách để chọn đúng hội thoại; bỏ trống thì mở hội thoại chưa đọc đầu tiên.

## Đăng ký người bán
`SELLER_EMAIL` là một email chưa đăng ký. Trên máy local, thư xác thực được đọc từ Mailpit (`MAILPIT_URL`, mặc định `http://localhost:8025`). reCAPTCHA thật thì người trình bày tự bấm.
```powershell
$env:SELLER_EMAIL='quan-moi@example.com'; $env:SELLER_PASSWORD='...'; npm run demo:dang-ky-nguoi-ban
```

## Mở quán (nối tiếp đăng ký, trước duyệt quán)
Điền 5 bước hồ sơ rồi gửi duyệt. Ảnh giấy tờ là ảnh mẫu trong `demo/fixtures/`. Số giấy tờ, mã số thuế và số tài khoản chỉ lấy từ biến môi trường:
```powershell
$env:OWNER_ID_NUMBER='...'; $env:TAX_CODE='...'; $env:BANK_ACCOUNT='...'; npm run demo:mo-quan
```
- Tuỳ chọn: `SHOP_NAME`, `OWNER_NAME`, `SHOP_PHONE`, `PROVINCE`, `WARD`, `ADDRESS`, `BUSINESS_ADDRESS`, `BANK` (mã ngân hàng, mặc định VCB).
- `TAX_CODE` gồm 10 số, hoặc 12 số trùng số CCCD.
- Có ảnh CCCD gắn chip thì đặt `CCCD_IMAGE` thay cho `OWNER_ID_NUMBER`: kịch bản tải ảnh lên và số, họ tên tự điền từ mã QR. Khi đó `OWNER_NAME` phải trùng họ tên trên thẻ vì nó cũng là tên chủ tài khoản ở bước 3.

## Thêm món (quán đã được duyệt)
```powershell
npm run demo:them-mon
```
- `DISH_NAME`, `DISH_PRICE`, `DISH_DESC`, `CATEGORY` (tên ngành hàng lá); bỏ trống thì dùng món mẫu và ngành hàng đầu tiên.

## Thống kê quán
```powershell
npm run demo:thong-ke-quan
```

## Thống kê nền tảng (quản trị viên)
```powershell
$env:ADMIN_EMAIL='admin@example.com'; $env:ADMIN_PASSWORD='...'; npm run demo:thong-ke-nen-tang
```

## Chuỗi demo đầy đủ
1. `npm run demo:dang-ky-nguoi-ban` (người bán đăng ký)
2. `npm run demo:mo-quan` (người bán gửi hồ sơ mở quán)
3. `npm run demo:duyet-quan` (quản trị duyệt quán)
4. `npm run demo:them-mon` (quán thêm món)
5. `mobile/demo/dang-ky-khach.yaml` rồi `mobile/demo/dang-nhap-khach.yaml` (khách đăng ký và đăng nhập)
6. `mobile/demo/dat-mon.yaml` (khách đặt món)
7. `npm run demo:xac-nhan-don` (quán nhận đơn)
8. `npm run demo:giao-don` (quán làm món và giao đi)
9. `mobile/demo/nhan-hang.yaml` (khách xác nhận đã nhận món)
10. `mobile/demo/danh-gia.yaml` (khách đánh giá quán)
11. `npm run demo:tra-loi-danh-gia` (quán trả lời đánh giá)
12. `mobile/demo/chat-voi-quan.yaml` cùng lúc với `npm run demo:tra-loi-chat` (khách chat với quán)
13. `mobile/demo/huy-don.yaml` (khách huỷ đơn khi quán chưa chuẩn bị)
14. `npm run demo:thong-ke-quan` (quán xem thống kê)
15. `npm run demo:thong-ke-nen-tang` (quản trị xem thống kê nền tảng)
