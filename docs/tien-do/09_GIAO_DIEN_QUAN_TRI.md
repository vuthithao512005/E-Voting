# 09 – Hoàn thiện giao diện quản trị

> Tài liệu nhiệm vụ độc lập – E-Voting  

### 3.9. Hoàn thiện giao diện quản trị

**Các cập nhật gần nhất (18/12/2026):**
- Chuẩn hóa nhãn và nội dung giao diện quản trị bằng tiếng Việt.
- Tinh chỉnh Sidebar: chiều rộng, logo, menu, trạng thái chọn, responsive và chế độ tối.
- Giảm độ đậm chữ trong danh sách sinh viên để phân cấp thông tin nhẹ và dễ đọc hơn.
- Tinh chỉnh một số phần giao diện Dynamic Rules: bảng danh sách, biểu mẫu, phân trang, nhập file mẫu và hiển thị trạng thái.

**Cách kiểm tra:** đồng bộ đúng nhánh; chạy frontend; đăng nhập bằng tài khoản có quyền Admin; kiểm tra Dashboard, Sidebar, danh sách sinh viên, Dynamic Rules; thử cả sáng/tối và kích thước màn hình nhỏ. Các điều chỉnh CSS chưa được xác nhận trực quan chỉ được coi là đã cập nhật mã nguồn, chưa phải nghiệm thu UI.

## Nhật ký cập nhật
- 23/12/2026: Gỡ nút chuyển ngôn ngữ và nội dung song ngữ khỏi giao diện; tài liệu được cập nhật theo giao diện chỉ sử dụng tiếng Việt.
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.


## Cập nhật 22/12/2026 – Responsive Admin/Student

- Ở màn hình <= 900px, Sidebar chuyển từ cột cố định sang thanh điều hướng nằm trên nội dung; bỏ chiều cao 100vh/sticky để không chiếm toàn màn hình điện thoại.
- Ở màn hình <= 600px, thanh tìm kiếm và cụm thao tác navbar tự xuống dòng; bảng dữ liệu giữ cuộn ngang trong .table-wrap thay vì kéo rộng toàn trang.
- Đã bổ sung Browser smoke test cho Admin và Student ở viewport 390px (điện thoại), 768px (tablet), 1280px (desktop). Test kiểm tra từng mục điều hướng, không tràn ngang, đổi sáng/tối.
- **Trạng thái:** CI #611 PASS 5/5; Browser E2E xác nhận responsive smoke test cho ADMIN/STUDENT ở 390px, 768px và 1280px, kiểm tra không tràn ngang, dark mode. Chưa nghiệm thu trực quan trên thiết bị vật lý.


## Cập nhật 23/12/2026 – Cải thiện khả năng đọc thông báo
- Sửa độ tương phản của bảng thông báo sinh viên: thẻ thông báo dùng nền trắng ở giao diện sáng, chữ tiêu đề tối rõ, nội dung và thời gian có màu xám đậm dễ đọc; không còn phụ thuộc màu nền tím từ các quy tắc CSS dùng chung.
- Tăng nhẹ chiều rộng bảng, khoảng đệm, cỡ chữ và khoảng cách giữa các thẻ; giữ nhãn trạng thái theo màu riêng.
- Bổ sung quy tắc tương ứng cho giao diện tối và màn hình điện thoại; giữ nguyên chức năng bấm thông báo, số lượng thông báo và chu kỳ tự cập nhật 15 giây.
- Hoàn thiện danh sách thông báo cho Admin: lấy trạng thái thực tế từ danh sách cuộc bầu cử, hiển thị các cuộc bầu cử đang diễn ra, sắp diễn ra, chờ mở và đã kết thúc; ưu tiên nội dung cần chú ý.
- Bổ sung thao tác đánh dấu tất cả thông báo đang hiển thị là đã đọc; trạng thái đã đọc được lưu riêng theo tài khoản trên trình duyệt.
- Browser E2E kiểm tra Admin nhìn thấy thông báo của cuộc bầu cử vừa mở và thao tác đánh dấu đã đọc hoạt động.
- **Trạng thái:** PR #105 đã hợp nhất vào `main`; CI trước khi hợp nhất đạt 7/7 job, workflow kiểm tra khởi động thành công. Cần kiểm tra trực quan trên thiết bị thực tế trước khi nghiệm thu UI.
