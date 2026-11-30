# Socia trên iPhone

Ứng dụng React Native dùng Expo Go SDK 58. Giữ thư mục `mobile/` cạnh `frontend/` vì Metro dùng chung kiểu dữ liệu, dịch vụ API và bộ quản lý hội thoại của web. Có thể chạy ứng dụng khi Vite đã tắt.

## Chạy bằng Expo Go

1. Chạy backend và MySQL theo [hướng dẫn dự án](../README.md). Khi chạy Spring Boot trực tiếp, cổng mặc định là 8080.
2. Kết nối máy tính và iPhone vào cùng Wi-Fi. Dùng Node.js 22.13 trở lên trong dòng 22 hoặc Node.js 24.3 trở lên trong dòng 24.
3. Từ thư mục gốc chạy các lệnh sau trong PowerShell.

```powershell
cd mobile
npm ci
npx expo login
npm start
```

4. Mở Expo Go hỗ trợ SDK 58 trên iPhone và đăng nhập cùng tài khoản Expo với CLI. Dùng Camera quét mã QR trong terminal, mở Socia bằng Expo Go và cho phép truy cập mạng cục bộ nếu iOS hỏi. Đăng nhập Socia bằng tài khoản đang dùng trên web. [Expo Go cho iOS](https://expo.dev/go?device=true&platform=ios&sdkVersion=58)

## Địa chỉ API và WebSocket

Khi chạy bằng LAN, ứng dụng lấy địa chỉ máy tính từ Metro và gọi `http://<IP-máy-tính>:8080/socia/v1`. Kiểm tra kết nối bằng cách mở `http://<IP-máy-tính>:8080/socia/v1/auth/csrf` trong Safari trên iPhone. Nếu Safari không nhận JSON, kiểm tra backend, IP Wi-Fi và quyền kết nối mạng riêng của Windows.

Nếu chạy bằng Docker Compose của dự án, tạo `mobile/.env.local` như ví dụ bên dưới và thay IP bằng IPv4 của máy tính (xem bằng `ipconfig`).

```dotenv
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.25:10000/socia/v1
EXPO_PUBLIC_FRONTEND_ORIGIN=http://localhost:10000
```

Khi dùng API đã triển khai, đặt `EXPO_PUBLIC_API_BASE_URL` thành địa chỉ HTTPS của API, gồm cả `/socia/v1`. Giá trị `EXPO_PUBLIC_FRONTEND_ORIGIN` phải khớp với `FRONTEND_ORIGIN` hiện tại của backend. Khi chạy Spring Boot trực tiếp, giá trị mặc định là `http://localhost:5173`. Khởi động lại Expo sau khi đổi cấu hình.

## Kiểm tra

```powershell
npm run typecheck
npx expo export --platform ios
```

Để kiểm tra realtime, đăng nhập bằng hai tài khoản bạn bè trên web và iPhone. Gửi một tin từ web, mở hội thoại trên điện thoại và gửi ảnh trả lời. Web sẽ hiển thị trạng thái đã xem khi tin nhắn được đọc. Chuyển Socia xuống nền rồi mở lại để kiểm tra đồng bộ lại hội thoại.
