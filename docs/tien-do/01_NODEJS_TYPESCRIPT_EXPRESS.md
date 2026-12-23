# 01 – Node.js, NPM, TypeScript, Express

> Tài liệu nhiệm vụ độc lập – E-Voting  

### 3.1. Node.js, NPM, TypeScript, Express

**Mục tiêu:** xây dựng backend JavaScript/TypeScript có cấu trúc module, quản lý phụ thuộc bằng NPM và cung cấp HTTP API bằng Express.

**Đã triển khai/đang sử dụng:**
- Node.js và NPM làm môi trường chạy, cài đặt và quản lý package.
- TypeScript để kiểm tra kiểu dữ liệu và biên dịch backend.
- Express để khai báo route, middleware và xử lý request/response.
- Tổ chức mã nguồn theo các phần chức năng thay vì gom toàn bộ xử lý vào một tệp.

**Cách hoạt động:** request từ frontend đi vào Express app; middleware xử lý các bước dùng chung; router chuyển request tới controller/service; tầng nghiệp vụ thao tác dữ liệu qua Prisma; response trả về theo HTTP status và JSON.

**Cách thực thi/kiểm tra:**
1. Cài Node.js phiên bản tương thích dự án.
2. Mở terminal tại thư mục backend và chạy `npm install`.
3. Dùng script trong `package.json` để chạy development/build.
4. Xác nhận TypeScript build không có lỗi và server khởi động đúng cổng cấu hình.

**Còn làm:** rà soát hướng dẫn cài đặt, biến môi trường, log và cách khởi động trên máy triển khai.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.


## Cấu hình reverse proxy được tin cậy

- Biến môi trường `TRUST_PROXY_HOPS` mặc định bằng `0`, nghĩa là Express không tin header chuyển tiếp IP khi chưa có cấu hình.
- Khi chạy sau reverse proxy, người vận hành phải khai báo đúng số lớp proxy tin cậy (0–10) và bảo đảm Backend không thể bị truy cập trực tiếp từ mạng không tin cậy.
- Env schema có unit test cho mặc định, giá trị hợp lệ và các giá trị âm/vượt giới hạn/không phải số; Backend build/test chạy trên Node.js 22 và 24 trong CI.
