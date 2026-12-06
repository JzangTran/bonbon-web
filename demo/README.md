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
