## [Unreleased] – Rà soát và sửa thao tác giao diện
- Đối chiếu 106 phần tử nút trong giao diện chính và các module Lớp học, Rules, Kiểm toán Blockchain, Biên nhận với handler và API tương ứng; các nút thao tác đều có xử lý trực tiếp hoặc là nút gửi form.
- Khóa biểu mẫu thêm/sửa ứng viên khi cuộc bầu cử đã mở; đồng bộ thông báo khóa với quy tắc Backend.
- Chỉ cho phép chuyển sang trạng thái Đã đóng từ cuộc bầu cử đang mở; thêm xác nhận vì thao tác đóng không thể đảo ngược.
- Ngăn gửi lặp biểu mẫu tạo cuộc bầu cử trong lúc đang xử lý.
- Khi sửa lớp, chỉ hiển thị một biểu mẫu modal; đóng modal chỉnh sửa nếu lớp đang sửa bị xóa.
- Đây là rà soát mã nguồn và đối chiếu API, không thay thế thao tác nhấn thử trên trình duyệt thật.

## [Unreleased] – Chuẩn hóa tài liệu tiến độ Ngôn ngữ kịch bản
- Bổ sung cột liên kết chi tiết cho cả 8 giai đoạn trong bảng tiến độ chính.
- Tách tài liệu nhiệm vụ theo từng mảng tại `docs/tien-do/`; giai đoạn 8 liên kết riêng phần kiểm thử/triển khai và giao diện quản trị.
- Giữ một bảng tiến độ tổng hợp làm đầu mối; không tạo thêm bảng tổng hợp trùng lặp.

## [Unreleased] – Nhật ký request và sao lưu PostgreSQL
- Bổ sung middleware ghi nhật ký request dạng JSON Lines: thời điểm, mã request, phương thức, đường dẫn không kèm query string, HTTP status và thời gian xử lý; không ghi token, mật khẩu hoặc request body.
- Chia log theo ngày, chuyển file khi đạt 5 MB và phát sự kiện `request.logged` sau khi ghi thành công.
- Bổ sung lệnh sao lưu PostgreSQL bằng `pg_dump` định dạng custom, lấy thông tin kết nối từ `DATABASE_URL` qua các biến môi trường PG*; xóa file dở dang nếu sao lưu lỗi.
- Backup được chạy chủ động bằng lệnh, không tự tạo lịch chạy nền.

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

## [Unreleased] – Tích hợp Backend với Blockchain Audit Registry
- Thêm model và migration lưu trạng thái neo commitment kết quả bầu cử trong PostgreSQL.
- Thêm canonical snapshot phiên bản 1, salt CSPRNG, commitment Keccak-256 có domain separation và mã hóa AES-256-GCM cho dữ liệu xác minh off-chain.
- Thêm ethers.js publisher adapter với kiểm tra chain ID, contract bytecode, quyền owner, commitment xung đột và confirmation.
- Thêm API quản trị để neo commitment và xem trạng thái giao dịch; chỉ cho phép sau khi cuộc bầu cử đóng, số lượt tham gia khớp số phiếu và Rules Engine cho phép công bố.
- Không đưa thông tin định danh cử tri hoặc lựa chọn từng lá phiếu lên Blockchain.
- Chưa bật publisher nếu thiếu cấu hình AUDIT_*; chưa triển khai testnet thật hoặc KMS/HSM.


## [Unreleased] – Đối soát và xác minh Blockchain Audit
- Thêm API Admin đối soát transaction receipt, số confirmation và commitment trong ElectionAuditRegistry.
- Thêm API Admin xác minh lại commitment từ snapshot + salt đã mã hóa và so sánh với giá trị đọc từ Blockchain.
- Không trả snapshot hoặc salt trong response; chỉ trả kết quả xác minh và metadata.
- Khóa thao tác xác minh/đối soát vào đúng chain ID, contract address và runtime bytecode hash đã lưu.


## [Unreleased] – Giao diện Admin kiểm toán Blockchain
- Thêm panel kiểm toán vào trang Báo cáo cho các cuộc bầu cử đã đóng.
- Hỗ trợ tạo/neo commitment, xem trạng thái, đối soát giao dịch PENDING và xác minh off-chain/on-chain.
- Hiển thị metadata giao dịch nhưng không hiển thị snapshot giải mã hoặc salt.
- Hỗ trợ tiếng Việt/tiếng Anh và theme sáng/tối.


## [Unreleased] – Worker tự động đối soát Blockchain Audit
- Thêm worker Backend định kỳ quét các transaction audit đang PENDING.
- Kiểm tra chain ID, contract address, runtime code hash, transaction receipt, commitment và confirmations trước khi cập nhật trạng thái.
- Giữ PENDING khi RPC chưa có receipt/chưa đủ confirmations; đánh dấu FAILED khi transaction revert hoặc commitment sai.
- Thêm cấu hình chu kỳ/batch và unit tests cho các kết quả đối soát.


## [Unreleased] – Script triển khai ElectionAuditRegistry
- Thêm script deploy audit registry lên Sepolia hoặc Hardhat local.
- Xuất chain ID, contract address, runtime code hash, transaction hash và block number.
- Bổ sung lệnh npm, CI local deployment check và tài liệu cấu hình Backend/owner publisher.


## [Unreleased] – Global/Group Rules và soft delete
- Bổ sung phạm vi GLOBAL tự áp dụng theo phase và GROUP_ONLY chỉ áp dụng qua nhóm luật.
- Rules Engine đánh giá luật toàn cục và cây luật theo nhóm, đồng thời snapshot riêng hai phần và tương thích snapshot cũ.
- Bổ sung xóa mềm bằng deletedAt, ngừng áp dụng luật đã xóa, giữ nguyên dữ liệu/lịch sử và API khôi phục ở trạng thái tắt.
- Bổ sung giao diện chọn scope, lọc trạng thái và khôi phục luật.
- Gia cố thao tác mở bầu cử bằng transaction Serializable và kiểm thử rollback snapshot.


## [Unreleased] – Global/Group Rules merge
- Merge Global/Group scope, soft delete/restore, snapshot tương thích và mở election bằng transaction Serializable qua PR #41.
- Đóng PR #29 và #30 cũ vì thay đổi đã được port vào PR #41.
- CI run #50798006933 pass: Backend 54/54 tests, Frontend build và Blockchain checks.


## [Unreleased] – Audit panel action safety
- Không cho phép UI gửi lại commitment đang PENDING đã có transaction hash; yêu cầu đối soát trước.
- Thêm xác nhận Admin trước khi broadcast giao dịch Blockchain.


## [Unreleased] – Canonical block hash and reorg monitoring
- Lưu block hash canonical cùng transaction hash/block number của audit anchor.
- Reconciler kiểm tra block hash canonical sau khi đọc transaction receipt.
- Worker giám sát cả anchor PENDING và CONFIRMED; khi receipt biến mất sau reorg, hạ trạng thái về PENDING và xóa metadata xác nhận cũ.
- Cập nhật block hash/number và thời điểm xác nhận nếu transaction được đưa lại vào block mới.
- Cho phép Admin reconcile cả anchor đã CONFIRMED; hiển thị block hash trong panel kiểm toán.
- Bổ sung unit tests cho reorg rollback và transaction re-inclusion.


## [Unreleased] – Canonical block hash and reorg monitoring
- Merge PR #44 (commit `cacc21b`): lưu block hash canonical, theo dõi cả anchor PENDING/CONFIRMED, hạ trạng thái khi receipt biến mất sau reorg và cập nhật block metadata khi transaction được đưa lại vào block mới.
- CI run #50801894622 pass: Backend 56/56 tests, Frontend build và Blockchain build/test/deploy mô phỏng.


## [Unreleased] – Hardhat local-chain reorg simulation
- Thêm Mocha test dùng `evm_snapshot`/`evm_revert` để mô phỏng transaction neo commitment bị loại khỏi canonical local chain; xác nhận receipt biến mất và state Registry quay về trước transaction.
- Merge PR #45 (commit `b706ef6`).
- CI run #50803983444 pass: Backend, Frontend và Blockchain build/test/deploy local.
- Đây chưa phải testnet reorg hoặc kiểm thử end-to-end Backend–RPC–PostgreSQL.


## [Unreleased] – Audit worker retry fairness
- Khi RPC reconciliation lỗi tạm thời, lưu thông tin retry vào errorMessage nhưng giữ nguyên trạng thái và block metadata của anchor.
- Làm mới updatedAt để tránh các bản ghi lỗi cũ chiếm liên tục đầu batch oldest-first và trì hoãn các anchor khác.
- Bổ sung unit test cho RPC timeout và bảo toàn trạng thái.
- Merge PR #46 (commit `9e2366e`). CI run #50806733933 pass cả Backend, Frontend và Blockchain.


## [Unreleased] – Backend/Hardhat/PostgreSQL audit integration
- Thêm integration test gửi commitment từ Backend tới `ElectionAuditRegistry` trên Hardhat JSON-RPC node và lưu transaction vào PostgreSQL.
- Kiểm tra publisher owner, chain ID, runtime bytecode hash, commitment on-chain và reconciliation worker cập nhật block metadata/trạng thái CONFIRMED.
- Thêm job CI độc lập với PostgreSQL 16 và Hardhat local node; dùng khóa test mặc định của Hardhat, không dùng khóa triển khai thật.
- Merge PR #47 (commit `e823a30`). CI run #50811944613 pass cả 4 job Backend, Frontend, Blockchain và audit-integration.
