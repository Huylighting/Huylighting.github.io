# Cold Spark Lab — Huylighting

Ứng dụng mô phỏng hình ảnh tia lửa sân khấu. Phần mềm chỉ nhận ArtDMX qua UDP và hiển thị dữ liệu; không có chức năng phát DMX.

## Chạy thử trực tiếp

Mở GitHub Pages: https://huylighting.github.io/spark-sim/

Nhấn **Chạy TEST** để xem hiệu ứng mà không cần bàn đèn hoặc Node.js.

## Chạy Node.js trên Windows

Cài Node.js LTS, mở CMD tại thư mục này rồi chạy:

```bat
npm install
npm start
```

Mở http://127.0.0.1:8080 và nhấn **Kết nối WebSocket**. Cầu nối nhận ArtDMX ở UDP 6454, chuyển dữ liệu đến trình duyệt qua WebSocket. Cho phép UDP 6454 qua Windows Firewall nếu cần nhận từ mạng LAN.

## Quy ước kênh

- CH1: 0–15 tắt; 16–255 chia 10 mức, mỗi mức 24 giá trị.
- CH2: 0–10 tắt; 20–40 dừng khẩn; 60–80 xả hạt; 240–255 đang sấy.
- Chỉ mô phỏng phun khi CH2 đang ở vùng sấy và CH1 lớn hơn 0.
- Dừng khẩn luôn ưu tiên tắt hiệu ứng.

## An toàn / giới hạn

- Chỉ xử lý gói ArtDMX nhận vào; bỏ qua các opcode khác.
- Không tạo gói ArtDMX gửi đi, không có đầu ra DMX.
- GitHub Pages chỉ chạy giao diện tĩnh và chế độ TEST. Muốn nhận Art-Net cần chạy Node.js trên máy trong mạng có bàn đèn.
- Đây là hiệu ứng đồ họa, không phải mô phỏng vật lý hoặc thiết bị sân khấu thật.
