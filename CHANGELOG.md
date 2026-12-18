## [Unreleased] – Gắn liên kết vào bảng tổng quan 8 giai đoạn
- Thay bảng theo dõi 9 nhiệm vụ bằng bảng tổng quan 8 giai đoạn theo cấu trúc: trạng thái, tiến độ, nội dung đã có, việc còn cần làm và chi tiết nhiệm vụ.
- Gắn link trực tiếp từ từng giai đoạn đến file Markdown riêng trong `docs/tien-do/`; giai đoạn 8 liên kết tới cả tài liệu giao diện quản trị và kiểm thử/triển khai.
- Ghi rõ giai đoạn 8 gộp hai mảng theo dõi nhưng vẫn giữ hai tài liệu chi tiết độc lập.

## [Unreleased] – Tách tài liệu chi tiết theo từng nhiệm vụ
- Tạo 9 file Markdown độc lập trong `docs/tien-do/`, mỗi file mô tả riêng mục tiêu, chức năng, cách hoạt động, cách thực thi/kiểm tra và phần còn phải hoàn thiện của một nhiệm vụ.
- Sửa cột “Chi tiết nhiệm vụ” trong bảng tiến độ để mỗi dòng dẫn trực tiếp tới đúng file riêng tương ứng; không còn dẫn tất cả nhiệm vụ vào chung một tài liệu.
- Giữ tài liệu tổng hợp hiện có làm bản tham khảo chung; không thay đổi mã nguồn ứng dụng hoặc nghiệp vụ.

## [Unreleased] – Chuẩn hóa tài liệu tiến độ và chi tiết nhiệm vụ
- Tạo `CHI_TIET_NHIEM_VU_VA_CHUC_NANG.md` mô tả mục tiêu, chức năng đã triển khai, cách hoạt động, cách thực thi/kiểm tra và phần còn thiếu cho từng nhiệm vụ.
- Cập nhật `TIEN_DO_NGON_NGU_KICH_BAN.md` với tổng kết trạng thái hiện tại, cập nhật đúng nhánh theo dõi, thêm cột liên kết tới mục chi tiết tương ứng và bổ sung hạng mục giao diện quản trị.
- Làm rõ các giới hạn nghiệm thu: CI/build không thay thế kiểm thử API trên PostgreSQL, kiểm tra trực quan và E2E; ghi nhận file CSV cuộc bầu cử chưa tạo thành công.
- Không thay đổi mã nguồn ứng dụng, API, schema hoặc nghiệp vụ.

## [Unreleased] – Hoàn thiện tiếng Việt trên trang quản trị
- Sửa lời chào dành riêng cho quản trị viên thành “Quản trị viên E-Voting”, không lấy tên tài khoản thiếu dấu để hiển thị.
- Bổ sung bản dịch theo ngôn ngữ đang chọn cho nhãn nền tảng, thống kê, thẻ số liệu, nút thao tác, trạng thái và bảng cuộc bầu cử ở trang tổng quan.

## [Unreleased] – Tăng khả năng đọc toàn bộ giao diện quản trị
- Tăng cỡ chữ và độ đậm cho menu thanh quản trị, nhãn nhóm, thông tin tài khoản và thanh công cụ phía trên.
- Tăng độ tương phản cho chữ phụ, placeholder, tiêu đề, bảng dữ liệu, biểu mẫu và nút thao tác; giữ trạng thái đang chọn nổi bật.
- Bổ sung màu chữ phù hợp cho giao diện tối; chỉ thay đổi CSS, không thay đổi chức năng hoặc API.

## [Unreleased] – Làm rõ thao tác tải file mẫu Dynamic Rules
- Làm nổi bật nút tải file mẫu Excel bằng biểu tượng tải xuống, màu sắc, trạng thái hover/focus và nhãn rõ ràng.
- Khi bấm, hiển thị thông báo hướng dẫn kiểm tra thư mục Tải xuống.
- Tạo và tải file bằng liên kết tạm gắn vào DOM; trì hoãn thu hồi Blob URL để tăng độ ổn định trên trình duyệt.

## [Unreleased] – Sửa ký tự xuống dòng và rút gọn nhập Dynamic Rules
- Loại bỏ hai chuỗi xuống dòng bị hiển thị nguyên văn `\\n` trong trang tạo Dynamic Rule.
- Gom tải file mẫu, chọn file, tên file/số quy tắc và nút nhập vào một thanh thao tác gọn; trên màn hình nhỏ tự bố trí lại.
- Ẩn dòng hướng dẫn định dạng lặp lại trong khung nhập; giữ nguyên bộ đọc Excel/CSV, kiểm tra dữ liệu và API nhập hàng loạt.

## [Unreleased] – Hoàn thiện bố cục nhập Dynamic Rules từ file\n- Tách nút tải file mẫu và chọn file thành hai thao tác riêng, hiển thị tên file đã chọn và số quy tắc đọc được.\n- Đưa nút nhập xuống thành hành động riêng, dễ nhận biết; tăng khoảng cách, độ tương phản và khả năng hiển thị trên màn hình nhỏ.\n- Loại bỏ ký tự xuống dòng bị hiển thị thừa trong trang tạo luật; giữ nguyên xử lý Excel/CSV và API.\n\n## [Unreleased] – Đưa nhập Dynamic Rules từ file lên đầu trang tạo luật\n- Chuyển khu vực nhập hàng loạt từ file lên phía trên biểu mẫu tạo luật thủ công.\n- Rút gọn giao diện nhập file: tải file mẫu, chọn file, nhập quy tắc và xem kết quả; bỏ bảng hướng dẫn dài khỏi giao diện.\n- Giữ nguyên định dạng file mẫu, kiểm tra dữ liệu, giới hạn 500 quy tắc và API nhập hàng loạt.\n\n## [Unreleased] – Cải thiện độ rõ giao diện Dynamic Rules
- Tăng cỡ chữ và độ tương phản cho tiêu đề phụ, nhãn form, trường nhập, nội dung bảng, hướng dẫn file và phân trang.
- Làm nổi bật nút “Quay lại danh sách” bằng nền tím nhạt, viền rõ, chữ đậm và trạng thái hover/focus.
- Bổ sung màu chữ tương phản phù hợp cho cả giao diện sáng và tối.

## [Unreleased] – Sắp xếp lại trang tạo và nhập Dynamic Rules
- Đưa chức năng nhập hàng loạt từ Excel/CSV vào trang “Tạo luật mới”, đặt ngay dưới form tạo một luật; loại bỏ khối nhập bị đặt cuối danh sách luật.
- Bổ sung bảng hướng dẫn đủ 8 cột, trạng thái bắt buộc, cách điền, ví dụ một dòng và lưu ý định dạng file.
- Đổi nhãn phân trang thành “Đang xem ... / ... quy tắc phù hợp” để tránh hiểu nhầm “1–1 trong 1 luật”.
- Đổi tên cột thao tác thành “Quản lý”, căn giữa và chuẩn hóa kích thước nút bật/tắt, xóa/khôi phục.
- Không thay đổi API nhập hoặc nghiệp vụ Rules Engine.

## [Unreleased] – Làm rõ giá trị so sánh trong form Dynamic Rules
- Thay nhãn “Giá trị” chung bằng nhãn và đơn vị thay đổi theo chỉ tiêu: ứng viên, cử tri, giờ, người tham gia, lá phiếu hoặc phần trăm.
- Bổ sung hướng dẫn ví dụ ngay dưới ô nhập; số lượng yêu cầu số nguyên, thời lượng cho phép số thập phân, tỷ lệ tham gia giới hạn từ 0 đến 100%.
- Bổ sung kiểm tra dữ liệu ở frontend trước khi gửi API; không thay đổi cấu trúc API hoặc dữ liệu đã lưu.

## [Unreleased] – Tách trang tạo luật và danh sách Dynamic Rules
- Tách biểu mẫu tạo luật thành trang riêng; nút “Tạo luật mới” đặt tại khu vực tiêu đề danh sách, không phụ thuộc số lượng bản ghi.
- Bổ sung phân trang danh sách Dynamic Rules với lựa chọn 10, 20 hoặc 50 luật mỗi trang; tìm kiếm, lọc và sắp xếp vẫn áp dụng trên toàn bộ tập dữ liệu trước khi phân trang.
- Giữ nguyên API tạo luật, đổi trạng thái, xóa mềm, khôi phục, nhập Excel/CSV, nhóm luật, kiểm thử và lịch sử thực thi.

## [Unreleased] – Tinh chỉnh form tạo Dynamic Rule
- Xóa dòng hướng dẫn thừa dưới phần thứ tự cột khi nhập danh sách luật.
- Tách rõ kiểu chữ trong form tạo luật: tiêu đề đậm, nhãn trường vừa phải, nội dung nhập/chọn bình thường; tăng cỡ chữ trường nhập lên 13px.
- Điều chỉnh màu chữ và placeholder cho chế độ sáng/tối; không thay đổi dữ liệu, API hoặc logic tạo luật.

## [Unreleased] – Bổ sung cột mã luật và chuẩn hóa kiểu chữ Dynamic Rules
- Tách mã luật thành cột riêng, luôn hiển thị rõ dạng RULE001, RULE002... thay vì đặt chung với tên quy tắc.
- Chuẩn hóa phân cấp chữ: tiêu đề cột nhỏ, viết hoa và nhạt; tên quy tắc đậm; mã luật dùng kiểu chữ đơn cách; mô tả và thông tin phụ giảm độ đậm/màu sắc.
- Nhấn mạnh toán tử và giá trị điều kiện, giữ giai đoạn/phạm vi ở mức chữ trung bình để bảng dễ quét thông tin.
- Điều chỉnh độ rộng bảng, màu nền cột mã luật và chế độ sáng/tối; không thay đổi API hoặc logic nghiệp vụ.

## [Unreleased] – Tái thiết kế bảng Dynamic Rules
- Rút gọn bảng quản lý luật theo các nhóm thông tin: quy tắc, giai đoạn, điều kiện, phạm vi, trạng thái và thao tác.
- Chuyển tên trường và toán tử kỹ thuật thành nhãn tiếng Việt/ký hiệu dễ hiểu; không hiển thị trực tiếp biểu thức như `election.candidateCount GREATER_THAN_OR_EQUAL 2` trong danh sách chính.
- Tinh chỉnh phân cấp mã luật, tên/mô tả, điều kiện dạng nhãn, trạng thái và nút thao tác; bổ sung hiển thị số luật theo bộ lọc.
- Bổ sung kiểu hiển thị tương thích chế độ sáng/tối và cuộn ngang trên màn hình nhỏ; giữ nguyên API, dữ liệu và logic xử lý luật.

## [Unreleased] – Phạm vi áp dụng Dynamic Rules
- Phân loại luật GLOBAL/GROUP_ONLY, kết hợp hai nhóm theo AND và lưu cả hai tập trong snapshot.
- Luật hiện có mặc định GROUP_ONLY; luật tạo mới mặc định GLOBAL; luật nhập hàng loạt mặc định GROUP_ONLY.
- Bổ sung kiểm thử luật toàn cục và lọc luật không hợp lệ khỏi Rule Group.
- GitHub Actions run #50305591151: backend test/build và frontend build đều thành công.

## [Unreleased] – Phạm vi áp dụng Dynamic Rules
- Bổ sung hai phạm vi `GLOBAL` và `GROUP_ONLY`; luật toàn cục tự động áp dụng theo giai đoạn, luật theo nhóm chỉ được đánh giá trong Rule Group được gắn với cuộc bầu cử.
- Kết hợp luật toàn cục và nhóm luật theo phép AND; snapshot lưu chính xác cả hai tập luật tại thời điểm khóa.
- Quy tắc nhập hàng loạt mặc định thuộc phạm vi Theo nhóm để bảo toàn hành vi của file nhập cũ.
- Bổ sung kiểm thử cho luật toàn cục khi cuộc bầu cử chưa có Rule Set.

## [Unreleased] – Xóa mềm Dynamic Rules
- Bổ sung trường `deletedAt` để đánh dấu luật đã xóa mà không xóa bản ghi khỏi cơ sở dữ liệu.
- API DELETE chuyển luật sang trạng thái đã xóa, đồng thời tắt luật; bổ sung API khôi phục luật ở trạng thái tắt.
- Giao diện bổ sung tìm kiếm, lọc trạng thái (tất cả/đang bật/đã tắt/đã xóa mềm), sắp xếp mới nhất/cũ nhất, thao tác xóa có xác nhận và khôi phục.
- Luật đã xóa không được chọn khi tạo nhóm mới; lịch sử thực thi và snapshot hiện có được giữ nguyên.

## [Unreleased] – Enforce Dynamic Rules before opening elections
- Khi Admin chuyển cuộc bầu cử sang OPEN, backend tạo snapshot và đánh giá giai đoạn BEFORE_ELECTION_OPEN trong cùng transaction Serializable.
- Ngữ cảnh đánh giá gồm số ứng viên, số cử tri đủ điều kiện và thời lượng cuộc bầu cử.
- Nếu có luật không đạt, API trả HTTP 409 kèm kết quả từng luật và không mở cuộc bầu cử; snapshot mới tạo được gỡ khóa để Admin chỉnh sửa và thử lại, đồng thời giữ lịch sử RuleExecution.
- Bổ sung unit test cho AND/OR/NOT/SEQUENCE, fail-closed, snapshot và lịch sử thực thi; CI chạy test trước bước build backend.

## [Unreleased] – Chỉnh sửa lớp học bằng cửa sổ modal
- Khi bấm Sửa tại một lớp, mở modal ở giữa màn hình với mã lớp và tên lớp; hỗ trợ lưu, hủy, nút đóng và bấm vùng nền để thoát.
- Làm nổi bật nút Sửa của lớp đang được chỉnh sửa; giữ nguyên API cập nhật và chức năng thêm, xóa, nhập Excel.

## [Unreleased] – Giảm độ đậm chữ trong form sửa sinh viên
- Giảm độ đậm và cỡ chữ của nhãn trường trong modal sửa sinh viên; chuẩn hóa chữ nhập liệu về cỡ 13px, font-weight 400.
- Giữ nguyên bố cục, màu sắc, kích thước trường và chức năng cập nhật.

## [Unreleased] – Chỉnh sửa sinh viên bằng cửa sổ modal
- Khi bấm Sửa tại một dòng sinh viên, nút tương ứng đổi màu để nhận biết bản ghi đang chỉnh sửa.
- Mở cửa sổ modal ở giữa màn hình với các trường mã sinh viên, họ tên, email và lớp; hỗ trợ lưu, hủy, nút đóng và bấm vùng nền để thoát.
- Giữ nguyên API cập nhật và các chức năng danh sách sinh viên.

## [Unreleased] – Đưa biểu mẫu sửa sinh viên lên đầu danh sách
- Khi chọn Sửa, biểu mẫu chỉnh sửa xuất hiện ngay phía trên thanh tìm kiếm và bảng sinh viên, không còn nằm cuối danh sách.
- Giữ nguyên các trường chỉnh sửa, thao tác lưu/hủy và chức năng tìm kiếm, lọc, chọn, thêm, xóa sinh viên.

## [Unreleased] – Cải thiện tìm kiếm danh sách sinh viên
- Chuẩn hóa tìm kiếm không phân biệt dấu tiếng Việt, chữ hoa/chữ thường và khoảng trắng thừa.
- Mở rộng phạm vi tìm kiếm sang mã lớp và tên lớp; dọn lựa chọn/chế độ sửa khi xóa sinh viên.

## [Unreleased] – Hoàn thiện quản lý sinh viên
- Bổ sung checkbox chọn từng sinh viên và chọn/bỏ chọn toàn bộ kết quả đang hiển thị; giữ lựa chọn khi thay đổi bộ lọc.
- Bổ sung tìm kiếm theo mã sinh viên, họ tên, email và lọc theo lớp trong danh sách quản lý.
- Bổ sung biểu mẫu sửa mã sinh viên, họ tên, email, lớp; API cập nhật kiểm tra dữ liệu, lớp hợp lệ và trùng mã/email.
- Giữ nguyên chức năng tạo tài khoản, nhập Excel/CSV và xóa sinh viên; cải thiện bố cục bảng và trạng thái các dòng được chọn.

## [Unreleased] – Thiết kế lại các danh sách theo bảng dữ liệu chuyên nghiệp
- Chuẩn hóa cách hiển thị danh sách cuộc bầu cử, ứng viên và cử tri theo dạng hàng dữ liệu có phân cấp thông tin, trạng thái và thao tác rõ ràng.
- Đồng bộ kiểu bảng dữ liệu của danh sách sinh viên: tiêu đề cột nổi bật, đường phân cách, khoảng cách ô và hiệu ứng rê chuột dễ theo dõi.
- Cải thiện thanh tìm kiếm/lọc, khung cuộn ngang trên màn hình nhỏ và màu sắc tương thích chế độ tối.
- Chỉ thay đổi cách trình bày frontend; giữ nguyên dữ liệu, API, quyền thao tác và quy tắc khóa hiện có.

## [Unreleased] – Cải thiện bố cục tạo cuộc bầu cử và bộ lọc lớp
- Đưa biểu mẫu tạo cuộc bầu cử lên ngay dưới khu vực nhập dữ liệu, phía trên hướng dẫn và danh sách cuộc bầu cử; nút trên cùng chuyển thành Đóng biểu mẫu khi đang mở.
- Tách trạng thái bộ lọc lớp của ứng viên và cử tri để mỗi danh sách lọc độc lập, không ảnh hưởng lẫn nhau.
- Giữ nguyên API tạo cuộc bầu cử, lựa chọn sinh viên, quy tắc chọn tất cả kết quả đang lọc và dữ liệu hiện có.

## [Unreleased] – Chọn ứng viên và cử tri từ danh sách sinh viên
- Thay nhập ứng viên thủ công khi tạo cuộc bầu cử bằng danh sách sinh viên; mã ứng viên và họ tên được lấy trực tiếp từ hồ sơ sinh viên.
- Bổ sung bộ lọc lớp và tìm kiếm độc lập cho danh sách ứng viên và danh sách cử tri.
- Bổ sung chọn/bỏ chọn tất cả kết quả đã lọc; thao tác chỉ tác động đến sinh viên đang hiển thị và giữ nguyên lựa chọn ngoài bộ lọc.
- Tách riêng trạng thái lựa chọn ứng viên và cử tri; một sinh viên có thể xuất hiện trong cả hai danh sách.

## [Unreleased] – Sắp xếp lại trang quản lý cuộc bầu cử
- Đưa danh sách cuộc bầu cử, tìm kiếm và lọc trạng thái lên ngay sau khu vực nhập dữ liệu để quản trị viên dễ theo dõi.
- Tách rõ trình tự giao diện: theo dõi cuộc bầu cử, tạo cuộc bầu cử và quản lý quyền cử tri; giữ nguyên API, kiểm tra dữ liệu và quy tắc khóa hiện có.
- Bổ sung hướng dẫn quy trình và tinh chỉnh hiển thị trên màn hình nhỏ.

## [Unreleased] – Sửa lỗi ô tiêu đề Excel dạng sparse
- Chuẩn hóa hàng tiêu đề bằng Array.from để chuyển cả các ô trống dạng sparse (lỗ mảng) thành chuỗi rỗng trước khi loại bỏ cột trống ở cuối.
- Giữ nguyên kiểm tra chính xác tên và thứ tự các cột bắt buộc; không bỏ qua ô trống nằm giữa các cột.

## [Unreleased] – Bỏ qua ô tiêu đề trống ở cuối file nhập sinh viên
- Khi đối chiếu tiêu đề Excel/CSV, bỏ các ô trống liên tiếp ở cuối hàng tiêu đề; vẫn giữ nguyên kiểm tra tên và thứ tự các cột bắt buộc.
- Hỗ trợ workbook có vùng định dạng hoặc ô trống thừa sau cột Mã lớp.

## [Unreleased] – Hiển thị tiêu đề Excel thực tế khi nhập sinh viên
- Bổ sung nội dung tiêu đề mà bộ đọc XLSX thực tế nhận được vào thông báo lỗi, giúp xác định chính xác sai khác thay vì chỉ hiển thị tiêu đề mẫu.
- Không thay đổi dữ liệu sinh viên hoặc tự động bỏ qua kiểm tra tiêu đề.

## [Unreleased] – Khắc phục kiểm tra tiêu đề khi nhập sinh viên
- Chuẩn hóa tiêu đề Excel/CSV trước khi đối chiếu: Unicode NFKC, BOM/ký tự zero-width và khoảng trắng đặc biệt.
- Vẫn yêu cầu đúng tên cột và đúng thứ tự; giữ tương thích tiêu đề tiếng Anh cũ.
- Không thay đổi dữ liệu từng dòng, quy tắc kiểm tra email/mật khẩu hoặc API nhập sinh viên.

## [Unreleased] – Nhập hàng loạt danh sách lớp bằng Excel
- Bổ sung tải file mẫu Excel (.xlsx), xem trước và kiểm tra dữ liệu lớp học trước khi nhập.
- Bổ sung API nhập tối đa 500 lớp mỗi lần; phát hiện mã lớp trùng và trả lỗi theo số dòng.
- Cập nhật trang Quản lý lớp học với chức năng nhập Excel bên cạnh thêm, sửa, xóa thủ công.

## [Unreleased] – Sửa lỗi build frontend cho quản lý lớp học
- Loại bỏ biến headers không được sử dụng trong giao diện nhập dữ liệu.
- Chuẩn hóa các phần dữ liệu Uint8Array thành ArrayBuffer khi tạo Blob để tương thích kiểu dữ liệu TypeScript.

## [Unreleased] – Quản lý lớp học và phân lớp sinh viên
- Bổ sung mô hình lớp học, mã lớp duy nhất và quan hệ lớp–sinh viên; sinh viên chưa phân lớp vẫn được giữ nguyên.
- Bổ sung API quản lý lớp học (xem, thêm, sửa, xóa); khi xóa lớp, sinh viên được chuyển về trạng thái chưa phân lớp.
- Bổ sung trang quản lý lớp học, hiển thị số sinh viên từng lớp và thông tin lớp trong danh sách sinh viên.
- Cho phép gán lớp khi tạo tài khoản sinh viên, lọc danh sách sinh viên và lọc cử tri theo lớp khi tạo cuộc bầu cử.
- Bổ sung cột Mã lớp trong mẫu Excel/CSV nhập sinh viên; hệ thống tự gán theo mã lớp đã tạo, có thể để trống nếu chưa phân lớp.
- Bổ sung migration PostgreSQL để tạo bảng lớp và liên kết khóa ngoại; không xóa dữ liệu hiện có.

## [Unreleased] – Hỗ trợ nhập Excel và làm mới hướng dẫn
- Bổ sung nhập trực tiếp tệp Excel .xlsx cho sinh viên, cuộc bầu cử, ứng viên và Dynamic Rules; tiếp tục hỗ trợ CSV UTF-8.
- Bổ sung file mẫu Excel tiếng Việt cho cả bốn loại dữ liệu.
- Thiết kế lại hướng dẫn nhập liệu thành các khối trực quan, nêu thứ tự cột, ý nghĩa trường, giới hạn và định dạng tệp.
- Giữ nguyên API nhập hàng loạt và cơ chế kiểm tra, báo lỗi theo từng dòng.

## [Unreleased] – Chuẩn hóa mã Dynamic Rule
- Đổi mã tự động sang dạng RULE001, RULE002...; tự chọn số thứ tự tiếp theo chưa được sử dụng khi tạo thủ công hoặc nhập CSV.

## [Unreleased] – Tự động tạo mã Dynamic Rule
- Cho phép bỏ trống mã luật khi tạo thủ công hoặc nhập CSV; hệ thống tự sinh mã duy nhất dạng RULE_XXXXXXXX.

## [Unreleased] – Rút gọn hướng dẫn nhập CSV
- Rút gọn hướng dẫn tại các trang nhập sinh viên, cuộc bầu cử, ứng viên và Dynamic Rules; chỉ giữ thứ tự cột, ví dụ dữ liệu và thông tin định dạng/giới hạn cần thiết.

# Nhật ký thay đổi

## [Unreleased]
- Bổ sung nhập hàng loạt Dynamic Rules bằng CSV, tải file mẫu, kiểm tra từng dòng và báo lỗi theo số dòng.
- Thông báo kết quả nhập hiển thị 10 giây; hướng dẫn từng cột được rút gọn còn một dòng.


## [Unreleased]

### Cải thiện giao diện nhập CSV
- Bổ sung hướng dẫn tiếng Việt giải thích ý nghĩa từng cột khi nhập danh sách cuộc bầu cử, sinh viên và ứng viên.
- Hiển thị riêng tên cột bắt buộc trong file CSV để người dùng đặt đúng tiêu đề.
- Bổ sung ví dụ dữ liệu tương ứng với từng loại file.
- Làm rõ yêu cầu CSV UTF-8, dòng tiêu đề và định dạng ngày giờ ISO 8601 có múi giờ đối với cuộc bầu cử.

- Cải thiện API nhập CSV: xử lý từng dòng độc lập, trả về tổng số dòng, số dòng nhập thành công, số dòng lỗi và thông báo lỗi theo số dòng.
- Áp dụng cho nhập sinh viên, cuộc bầu cử và ứng viên; mật khẩu sinh viên tiếp tục được băm bằng bcrypt trước khi lưu.
- Kiểm tra trùng mã sinh viên/email/ứng viên, bao gồm so sánh không phân biệt chữ hoa chữ thường ở các trường định danh.
- Giao diện hiển thị kết quả tổng hợp và lỗi theo từng dòng sau khi nhập.

> Trạng thái kiểm thử: thay đổi backend/frontend đã được đẩy lên `main`; GitHub Actions run #52 đã xác nhận frontend build, Prisma Client generate và backend TypeScript build đều thành công.


## [Unreleased] – Cải thiện trải nghiệm nhập dữ liệu
- Chuyển tiêu đề cột và ví dụ trong file mẫu CSV của sinh viên, cuộc bầu cử, ứng viên và quy tắc sang tiếng Việt dễ hiểu.
- Viết lại hướng dẫn nhập theo từng bước, giải thích ý nghĩa từng cột, định dạng ngày giờ và giới hạn số dòng.
- Bổ sung file mẫu CSV tải xuống cho các trang nhập sinh viên, cuộc bầu cử và ứng viên.
- Tiếp tục hỗ trợ tiêu đề tiếng Anh cũ để tương thích với các file CSV đã chuẩn bị trước đó.

## [Unreleased] – Căn chỉnh hướng dẫn CSV Dynamic Rules
- Xếp tiêu đề và thứ tự cột theo chiều dọc, loại bỏ khoảng cách ngang quá lớn trong khung hướng dẫn.

## [Unreleased] – Đồng bộ Prisma Client và quản lý lớp học
- Đồng bộ mã Prisma Client được sinh từ schema hiện tại, bổ sung các model còn thiếu, bao gồm Class và các model liên quan.
- Cập nhật hỗ trợ quản lý lớp học, gán lớp cho sinh viên và lọc sinh viên theo lớp.
## [Unreleased] – Hiển thị tên tài khoản tại lời chào Dashboard
- Sửa lời chào Dashboard để luôn lấy `user.fullName` của tài khoản đang đăng nhập, bao gồm cả quản trị viên; không hardcode tên hoặc chức danh quản trị.
- Đồng bộ câu chào theo ngôn ngữ giao diện Việt/Anh.

## [Unreleased] – Tinh chỉnh thanh điều hướng
- Thu gọn nút chuyển ngôn ngữ VI/EN, giảm cỡ chữ và đưa về dạng nút vuông bo góc.
- Thiết kế lại sidebar: phân cấp thương hiệu/nhóm menu rõ hơn, biểu tượng dạng ô, trạng thái đang chọn nổi bật, hover nhẹ và khu vực tài khoản gọn gàng.
- Bổ sung màu tương ứng cho chế độ tối và điều chỉnh kích thước trên màn hình nhỏ; không thay đổi chức năng điều hướng.

- Điều chỉnh độ đậm chữ các mục menu sidebar: mục thường dùng weight 450, mục đang chọn 650 để danh sách nhẹ mắt và dễ phân cấp hơn.

- Giảm độ đậm chữ trong bảng danh sách sinh viên: mã sinh viên, họ tên, lớp và dữ liệu hàng về kiểu chữ thường; giữ tiêu đề cột và nhãn trạng thái rõ ràng.

- Thu gọn nút chuyển đổi ngôn ngữ VI/EN trên thanh quản trị xuống 24×24px, giảm cỡ chữ để cân đối với các nút tiện ích khác.
