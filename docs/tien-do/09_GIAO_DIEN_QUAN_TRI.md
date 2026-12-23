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
- 23/12/2026: Gỡ nút chuyển ngôn ngữ và toàn bộ nội dung song ngữ khỏi giao diện; tài liệu được cập nhật theo giao diện chỉ sử dụng tiếng Việt. Kiểm thử trình duyệt xác nhận không còn điều khiển chuyển ngôn ngữ.
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.


## Cập nhật 22/12/2026 – Responsive Admin/Student

- Ở màn hình <= 900px, Sidebar chuyển từ cột cố định sang thanh điều hướng nằm trên nội dung; bỏ chiều cao 100vh/sticky để không chiếm toàn màn hình điện thoại.
- Ở màn hình <= 600px, thanh tìm kiếm và cụm thao tác navbar tự xuống dòng; bảng dữ liệu giữ cuộn ngang trong .table-wrap thay vì kéo rộng toàn trang.
- Đã bổ sung Browser smoke test cho Admin và Student ở viewport 390px (điện thoại), 768px (tablet), 1280px (desktop). Test kiểm tra từng mục điều hướng, không tràn ngang, đổi sáng/tối.
- **Trạng thái:** CI #611 PASS 5/5; Browser E2E xác nhận responsive smoke test cho ADMIN/STUDENT ở 390px, 768px và 1280px, kiểm tra không tràn ngang, dark mode. Chưa nghiệm thu trực quan trên thiết bị vật lý.


## Cập nhật 23/12/2026 – Cải thiện khả năng đọc thông báo
- Sửa độ tương phản của bảng thông báo sinh viên: thẻ thông báo dùng nền trắng ở giao diện sáng, chữ tiêu đề tối rõ, nội dung và thời gian có màu xám đậm dễ đọc; không còn phụ thuộc màu nền tím từ các quy tắc CSS dùng chung.
- Tăng nhẹ chiều rộng bảng, khoảng đệm, cỡ chữ và khoảng cách giữa các thẻ; giữ nhãn trạng thái theo màu riêng.
- Bổ sung quy tắc tương ứng cho giao diện tối và màn hình điện thoại; giữ nguyên chức năng bấm thông báo và số lượng thông báo; trạng thái được làm mới theo mốc bắt đầu/kết thúc cuộc bầu cử, không polling 15 giây.
- **Trạng thái:** đã cập nhật CSS trên nhánh sửa lỗi; cần CI và kiểm tra trực quan trên trình duyệt trước khi nghiệm thu.
