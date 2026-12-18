# Tổng hợp tiến độ hiện tại – 18/12/2026

> Nhánh cập nhật: `integration/rules-engine-enforcement`  
> Tài liệu chi tiết từng nhiệm vụ, chức năng, cách hoạt động và cách kiểm thử: [CHI_TIET_NHIEM_VU_VA_CHUC_NANG.md](CHI_TIET_NHIEM_VA_CHUC_NANG.md).

## Kết luận tiến độ
- Các thay đổi giao diện quản trị và các chức năng Rules Engine đã được cập nhật trên nhánh tính năng.
- PR #30 đang mở, hướng tới `integration/latest-github`; chưa merge vào `main`.
- CI và kiểm thử gần nhất có kết quả đạt theo ghi nhận bên dưới; vẫn cần kiểm thử API thực tế trên PostgreSQL, kiểm tra trực quan giao diện và E2E trước nghiệm thu.
- File CSV mẫu cuộc bầu cử được yêu cầu tạo trong cuộc trò chuyện chưa được tạo thành công; không tính là hoàn thành.
- Tỷ lệ phần trăm là ước lượng quản lý, không phải test coverage hay kết quả nghiệm thu.

## Hoàn thiện lời chào và tiếng Việt trang quản trị – 18/12/2026
- Lời chào quản trị viên dùng danh xưng có dấu “Quản trị viên E-Voting”, không phụ thuộc dữ liệu fullName trong tài khoản.
- Chuẩn hóa các nhãn còn sót tiếng Anh/tiếng Việt trên trang tổng quan bằng hàm chuyển ngôn ngữ hiện có; đồng bộ tiêu đề bảng, trạng thái và thông báo trống dữ liệu.
- Đã cập nhật mã nguồn và tài liệu GitHub; chưa xác nhận build hoặc kiểm tra trực quan trên trình duyệt.

## Cải thiện cỡ chữ và độ tương phản toàn bộ giao diện quản trị – 18/12/2026
- Tăng chữ menu bên trái lên 15px, nhãn nhóm lên 12px; tăng độ đậm và độ tương phản cho trạng thái thường/đang chọn.
- Làm rõ tên tài khoản, vai trò, thanh tìm kiếm, nút đăng xuất và biểu tượng thao tác trên thanh quản trị phía trên.
- Tăng khả năng đọc của tiêu đề trang, mô tả, bảng, biểu mẫu và chữ phụ; bổ sung màu chữ sáng rõ cho chế độ tối.
- Tách stylesheet typography để các quy tắc mới được nạp sau CSS hiện tại; chưa xác nhận build và kiểm tra trực quan trên trình duyệt.

## Làm rõ nút tải file mẫu Excel – 18/12/2026
- Đổi nhãn thành “Tải file mẫu Excel”, thêm biểu tượng tải xuống và kiểu nút nổi bật.
- Khi bấm nút, hiển thị thông báo file mẫu đã được tạo và hướng dẫn kiểm tra thư mục Tải xuống.
- Cải thiện thao tác tải: gắn liên kết tạm vào DOM và chỉ thu hồi Blob URL sau 1,5 giây.
- Chưa xác nhận build hoặc tải thử trực tiếp trên trình duyệt.

## Sửa lỗi hiển thị \`\\n\` và thu gọn nhập Dynamic Rules – 18/12/2026
- Xóa ký tự xuống dòng dạng văn bản bị chèn giữa các phần tử JSX, tránh hiển thị \`\\n\` trên trang.
- Gom tải file mẫu, chọn file, trạng thái tên file/số quy tắc và nút nhập thành một hàng trên màn hình rộng; tự bố trí lại trên màn hình nhỏ.
- Bỏ dòng hướng dẫn định dạng lặp lại trong khung nhập để giảm chiều cao.
- Giữ nguyên xử lý Excel/CSV và API; chưa xác nhận frontend build hoặc kiểm tra trực quan trên trình duyệt.

## Hoàn thiện bố cục nhập Dynamic Rules từ file – 18/12/2026\n- Tách riêng thao tác tải file mẫu, chọn file và nhập quy tắc; hiển thị tên file cùng số quy tắc đã đọc.\n- Tăng khoảng cách, cỡ chữ, độ tương phản và tối ưu các nút trên màn hình nhỏ.\n- Loại bỏ ký tự xuống dòng thừa trong JSX; giữ nguyên xử lý Excel/CSV và API.\n- Chưa xác nhận build frontend và kiểm tra trực quan.\n\n## Sắp xếp lại khu vực nhập Dynamic Rules từ file – 18/12/2026\n- Đưa nhập hàng loạt từ file lên đầu trang tạo luật, trước biểu mẫu tạo thủ công.\n- Rút gọn giao diện còn tải file mẫu, chọn file, nhập và xem kết quả; bỏ bảng hướng dẫn dài khỏi trang.\n- Giữ nguyên bộ đọc Excel/CSV, kiểm tra dữ liệu và API; chưa xác nhận build hoặc kiểm tra trực quan.\n\n## Cải thiện khả năng đọc giao diện Dynamic Rules – 18/12/2026
- Tăng cỡ chữ các nhãn, trường nhập, nội dung bảng, hướng dẫn file và phân trang.
- Tăng độ tương phản chữ ở giao diện sáng/tối.
- Làm rõ nút “Quay lại danh sách”: nền, viền, chữ đậm, hover và focus.
- Chưa xác nhận build frontend và kiểm tra trực quan trên trình duyệt.

## Cập nhật giao diện tạo và nhập Dynamic Rules – 18/12/2026
- Chuyển chức năng thêm hàng loạt từ file vào trang “Tạo luật mới”, ngay bên dưới form tạo thủ công.
- Bổ sung hướng dẫn từng cột của file Excel/CSV: tên cột, bắt buộc hay không, cách điền, ký hiệu toán tử và ví dụ.
- Làm rõ nội dung phân trang theo dạng “Đang xem 1–1 / 1 quy tắc phù hợp”; đổi cột thao tác thành “Quản lý” và căn chỉnh các nút.
- Giữ nguyên API và nghiệp vụ hiện tại; chưa xác nhận frontend build và kiểm tra trực quan.

## Cập nhật form tạo Dynamic Rule – Giá trị so sánh theo chỉ tiêu – 18/12/2026
- Thay nhãn “Giá trị” chung bằng nhãn ngưỡng cụ thể theo trường dữ liệu đang chọn.
- Hiển thị đơn vị và ví dụ ngay dưới ô nhập để phân biệt số lượng, thời lượng (giờ) và tỷ lệ (%).
- Số lượng ứng viên/cử tri/người tham gia/lá phiếu chỉ nhận số nguyên không âm; thời lượng cho phép số thập phân; tỷ lệ tham gia giới hạn 0–100%.
- Giữ nguyên một điều kiện số cho mỗi Dynamic Rule và không thay đổi API/backend.
- Chưa xác nhận frontend build và kiểm tra trực quan sau cập nhật.

## Cập nhật giao diện Dynamic Rules – Tách trang và phân trang – 18/12/2026
- Tách biểu mẫu tạo Dynamic Rule khỏi trang danh sách; nút “Tạo luật mới” luôn nằm ở khu vực đầu trang danh sách.
- Bổ sung trang tạo luật riêng với thao tác quay lại danh sách; sau khi tạo thành công tự quay về danh sách.
- Bổ sung phân trang 10/20/50 luật mỗi trang; tìm kiếm, lọc trạng thái và sắp xếp được áp dụng trước phân trang.
- Giữ nguyên API và nghiệp vụ hiện tại. Chưa xác nhận frontend build và kiểm tra trực quan sau cập nhật.

# Tiến độ học phần Ngôn ngữ kịch bản – E-Voting

## Cập nhật form tạo Dynamic Rule – 18/12/2026
- Xóa dòng hướng dẫn “Mỗi dòng là một quy tắc...” khỏi khu vực nhập danh sách vì nội dung này không cần hiển thị lặp tại đây.
- Phân cấp kiểu chữ trong form: tiêu đề 16px/đậm, nhãn trường 12px/độ đậm trung bình, nội dung input/select/textarea 13px/độ đậm thường.
- Tinh chỉnh màu chữ, placeholder và chế độ tối; chỉ thay đổi giao diện, không thay đổi API hoặc nghiệp vụ.
- Chưa xác nhận build và kiểm tra trực quan sau cập nhật.

> Cập nhật: 18/12/2026  
> Nhánh theo dõi: `integration/rules-engine-enforcement`  
> Lưu ý: trạng thái mã nguồn không đồng nghĩa đã kiểm thử thành công trên môi trường thực tế.

## Tổng quan tiến độ

**Tiến độ tổng thể ước tính: khoảng 58%** (trung bình tỷ lệ ước tính của 8 giai đoạn). Đây là con số đánh giá theo phạm vi công việc đã có và còn thiếu, không phải kết quả đo tự động hoặc tỷ lệ test pass.

| **STT** | **Giai đoạn** | **Trạng thái** | **📊 TIẾN ĐỘ HOÀN THÀNH** | **Nội dung đã có** | **Việc còn cần làm** | **Chi tiết nhiệm vụ** |
|---:|---|---|---:|---|---|---|
| 1 | Nền tảng Node.js | Đã triển khai | 🟩 **85%** | Node.js, NPM, ES Modules, TypeScript, Express 5, cấu hình môi trường và kết nối PostgreSQL qua Prisma Adapter. | Rà soát tài liệu phiên bản môi trường và xác minh quy trình khởi động trên máy triển khai. | [Xem chi tiết giai đoạn 1](docs/tien-do/01_NODEJS_TYPESCRIPT_EXPRESS.md) |
| 2 | RESTful API | Đã triển khai phần nghiệp vụ chính | 🟩 **80%** | API đăng nhập, sinh viên, lớp học, cuộc bầu cử, ứng viên, quyền tham gia, bỏ phiếu và Rules; có routing, Zod validation và HTTP status phù hợp ở nhiều luồng. | Rà soát ma trận endpoint, phương thức HTTP, validation, lỗi biên và tính nhất quán response. | [Xem chi tiết giai đoạn 2](docs/tien-do/02_RESTFUL_API.md) |
| 3 | Middleware và xác thực | Đã triển khai một phần | 🟨 **55%** | JWT Authentication, middleware `authenticate`, `requireAdmin`, phân quyền ADMIN/STUDENT và bcryptjs. | Hoàn thiện xử lý lỗi tập trung, logging, kiểm tra hết hạn/thu hồi token và ma trận quyền theo từng endpoint. | [Xem chi tiết giai đoạn 3](docs/tien-do/03_MIDDLEWARE_JWT_PHAN_QUYEN.md) |
| 4 | PostgreSQL và Prisma | Đã tích hợp; cần kiểm thử vận hành | 🟩 **85%** | PostgreSQL, Prisma ORM/Adapter, schema và migration; sử dụng transaction cho các luồng nghiệp vụ cần tính nhất quán. | Kiểm thử migration, rollback, xử lý đồng thời, backup/restore và quy trình triển khai database. | [Xem chi tiết giai đoạn 4](docs/tien-do/04_POSTGRESQL_PRISMA_TRANSACTION.md) |
| 5 | Dynamic Rules Engine | Đã triển khai nhiều chức năng; cần kiểm thử thực tế | 🟩 **85%** | Quản lý luật, nhóm luật, phạm vi GLOBAL/GROUP_ONLY, snapshot, đánh giá điều kiện và lịch sử thực thi; có unit test và CI. | Kiểm thử API mở bầu cử, snapshot, rollback và công bố kết quả trên PostgreSQL thực tế; rà soát các trường hợp biên. | [Xem chi tiết giai đoạn 5](docs/tien-do/05_DYNAMIC_RULES_ENGINE.md) |
| 6 | File System và Automation | Đã triển khai một phần | 🟨 **40%** | Có các chức năng xử lý file và nhập dữ liệu phục vụ nghiệp vụ; một số thao tác tự động đã có nền tảng. | Hoàn thiện và kiểm thử backup/restore, xuất báo cáo, xử lý file lỗi và lịch tác vụ tự động. | [Xem chi tiết giai đoạn 6](docs/tien-do/06_FILE_SYSTEM_AUTOMATION.md) |
| 7 | Blockchain và Smart Contract | Mới ở mức định hướng/bộ khung | 🟥 **10%** | Đã xác định Blockchain là hướng mở rộng để tăng khả năng minh bạch, kiểm chứng kết quả bầu cử. | Chốt kiến trúc, dữ liệu on-chain/off-chain, cơ chế xác minh và triển khai smart contract thử nghiệm. | [Xem chi tiết giai đoạn 7](docs/tien-do/07_BLOCKCHAIN_SMART_CONTRACT.md) |
| 8 | Giao diện quản trị, kiểm thử và triển khai | Đã cập nhật nhiều khu vực; chưa nghiệm thu tổng thể | 🟨 **55%** | Dashboard, Sidebar, danh sách sinh viên và Dynamic Rules đã được cải thiện; có unit test, CI build và tài liệu tiến độ/changelog. | Kiểm tra trực quan toàn bộ giao diện sáng/tối và responsive; hoàn thiện E2E, API docs, hướng dẫn cài đặt, triển khai thử và video demo. | [Giao diện quản trị](docs/tien-do/09_GIAO_DIEN_QUAN_TRI.md) · [Kiểm thử, triển khai và tài liệu](docs/tien-do/08_KIEM_THU_TRIEN_KHAI_TAI_LIEU.md) |

> Ghi chú: Giai đoạn 8 gộp hai mảng công việc trước đây được theo dõi riêng (giao diện quản trị và kiểm thử/triển khai/tài liệu), vì vậy vẫn giữ hai file chi tiết độc lập. Tỷ lệ tổng thể 58% là ước tính quản lý; không đại diện cho test coverage hoặc tỷ lệ kiểm thử thành công.

## Cập nhật giao diện Dynamic Rules – 18/12/2026 (bổ sung)
- Tách Mã luật thành cột độc lập, căn giữa và dùng kiểu chữ đơn cách để dễ nhận diện, đối chiếu.
- Chuẩn hóa phân cấp typography: tên luật và giá trị điều kiện đậm; mã luật nổi bật; tiêu đề cột, mô tả và dữ liệu phụ nhẹ hơn; giai đoạn và điều kiện dùng độ đậm trung bình.
- Điều chỉnh độ rộng cột, màu nền cột mã luật và tương thích chế độ sáng/tối.
- Chỉ cập nhật giao diện frontend; không thay đổi API, dữ liệu hoặc quy tắc xử lý.
- Chưa xác nhận build và kiểm tra giao diện trên máy cục bộ; cần đồng bộ nhánh và kiểm thử sau cập nhật.

## Cập nhật giao diện Dynamic Rules – 18/12/2026
- Tái thiết kế bảng quản lý theo hướng gọn, phân cấp thông tin rõ ràng: quy tắc, giai đoạn, điều kiện, phạm vi, trạng thái và thao tác.
- Hiển thị tên trường bằng tiếng Việt và toán tử bằng ký hiệu (≥, >, ≤, <, =, ≠), không đưa chuỗi biểu thức kỹ thuật lên cột điều kiện.
- Giữ nguyên API và logic nghiệp vụ; thay đổi chỉ nằm ở cách trình bày Frontend.
- Đã cập nhật mã nguồn trên nhánh `integration/rules-engine-enforcement`; cần chạy lại frontend build và kiểm tra giao diện thực tế sau khi đồng bộ về máy.

## Cập nhật Rules Engine – 18/12/2026
- Phân loại Dynamic Rules thành `GLOBAL` (tự động áp dụng cho mọi cuộc bầu cử ở đúng giai đoạn) và `GROUP_ONLY` (chỉ chạy khi thuộc nhóm được gắn vào cuộc bầu cử). Luật cũ được mặc định `GROUP_ONLY` để không làm thay đổi hành vi hiện tại.
- Snapshot khóa cả danh sách luật toàn cục và cây nhóm luật; khi đánh giá, hai loại được kết hợp theo AND. Nếu không đạt luật toàn cục, cuộc bầu cử vẫn bị chặn.
- Sửa luồng mở bầu cử thất bại để gỡ khóa snapshot cả trong trường hợp Rule Set được tạo tự động lần đầu.
- Bổ sung hướng triển khai xóa mềm Dynamic Rules: đánh dấu thời điểm xóa, ngừng áp dụng, giữ nguyên RuleExecution/snapshot và hỗ trợ khôi phục ở trạng thái tắt. Cần chạy migration và kiểm thử API/UI trước khi xác nhận hoàn thành.
- Khi Admin chuyển cuộc bầu cử sang OPEN, backend khóa bộ luật, tạo snapshot và đánh giá giai đoạn `BEFORE_ELECTION_OPEN` trong cùng transaction Serializable.
- Dữ liệu đánh giá gồm số ứng viên, số cử tri đủ điều kiện và thời lượng cuộc bầu cử.
- Nếu luật không đạt, API trả HTTP 409 kèm kết quả từng luật; cuộc bầu cử không được mở. Snapshot mới tạo được gỡ khóa để Admin có thể chỉnh sửa và thử lại; lịch sử thực thi luật được giữ lại.
- Giai đoạn `BEFORE_RESULT_PUBLICATION` tiếp tục sử dụng snapshot đã khóa.
- Unit test bao phủ AND, OR, NOT, SEQUENCE, dữ liệu thiếu, nhóm rỗng, snapshot và lịch sử thực thi.
- GitHub Actions run #50305591151 đã chạy thành công: backend Prisma Client generate, unit test và TypeScript build; frontend TypeScript/Vite build đều đạt. Vẫn cần chạy migration và kiểm thử API thực tế với PostgreSQL trên máy triển khai.

## Quy ước cập nhật
1. Mỗi thay đổi mã nguồn phải cập nhật tài liệu này và `CHANGELOG.md`.
2. Chỉ tăng tỷ lệ khi có bằng chứng từ test, build, API hoặc demo.
3. Không ghi mật khẩu, JWT secret, private key hoặc chuỗi kết nối thật vào tài liệu.

## Sửa lời chào Dashboard – 18/12/2026
- Lời chào hiện lấy tên từ `user.fullName` của tài khoản đang đăng nhập cho cả Admin và sinh viên; không gán cứng tên Quản trị viên E-Voting.
- Câu chào thay đổi theo ngôn ngữ giao diện Việt/Anh.
- Đã cập nhật mã nguồn và tài liệu trên nhánh `integration/rules-engine-enforcement`; cần đồng bộ về máy và kiểm tra hiển thị thực tế.

## Tinh chỉnh sidebar và nút ngôn ngữ – 18/12/2026
- Giảm kích thước nút VI/EN để không lấn át các tiện ích trên thanh điều hướng.
- Làm mới sidebar theo phong cách quản trị hiện đại: logo/nhãn thương hiệu, tiêu đề nhóm, biểu tượng menu, trạng thái active/hover và thẻ tài khoản.
- Bổ sung trạng thái màu cho giao diện sáng/tối và responsive cho màn hình nhỏ.
- Chỉ thay đổi CSS; giữ nguyên các mục menu, điều hướng và nghiệp vụ. Chưa xác nhận build hoặc kiểm tra trực quan trên trình duyệt.

- Tinh chỉnh lại độ đậm chữ menu sidebar: mục thông thường giảm xuống 450, mục đang chọn 650; giữ nguyên kích thước, màu sắc và chức năng.

- Điều chỉnh bảng danh sách sinh viên: giảm độ đậm của mã sinh viên, họ tên, lớp và dữ liệu trong các hàng; giữ nguyên cấu trúc bảng, thao tác và tiêu đề cột.

- Thu gọn nút chuyển đổi ngôn ngữ VI/EN trên thanh quản trị; không thay đổi chức năng chuyển ngôn ngữ.
