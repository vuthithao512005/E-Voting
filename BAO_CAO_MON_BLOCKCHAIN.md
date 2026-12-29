# BÁO CÁO MÔN BLOCKCHAIN

> **Ghi chú:** Trang bìa và phiếu chấm điểm do sinh viên tự thiết kế, không nằm trong nội dung file này. Khi đưa vào Word, đặt trang bìa và phiếu chấm điểm ở trước phần Mục lục.

# MỤC LỤC

- LỜI MỞ ĐẦU
- CHƯƠNG 1: KHẢO SÁT VÀ THU THẬP YÊU CẦU
  - 1.1. Lý do chọn đề tài
  - 1.2. Mục đích của đề tài
  - 1.3. Đối tượng ứng dụng và phạm vi nghiên cứu
  - 1.4. Khảo sát quy trình và yêu cầu hệ thống
  - 1.5. Lựa chọn công nghệ
  - 1.6. Tổng quan Blockchain và mô hình ứng dụng
  - 1.7. Mô tả dự án
- CHƯƠNG 2: PHÂN TÍCH THIẾT KẾ HỆ THỐNG
  - 2.1. Xác định Actor và nhóm chức năng
  - 2.2. Mô tả các luồng nghiệp vụ chính
  - 2.3. Kiến trúc tổng thể
  - 2.4. Thiết kế quy trình ghi nhận và xác minh Commitment
  - 2.5. Thiết kế dữ liệu và thành phần Blockchain
  - 2.6. Phân biệt môi trường Local EVM và Sepolia
  - 2.7. Yêu cầu an toàn và quyền riêng tư
- CHƯƠNG 3: GIAO DIỆN DEMO WEBSITE VÀ TRIỂN KHAI BLOCKCHAIN
  - 3.1. Giao diện dành cho Quản trị viên
  - 3.2. Giao diện dành cho Sinh viên
  - 3.3. Giao diện báo cáo và kiểm toán Blockchain
  - 3.4. Triển khai hợp đồng ElectionAuditRegistry
  - 3.5. Kiểm tra Commitment trên Sepolia
  - 3.6. Kiểm thử và đánh giá
- CHƯƠNG 4: KẾT LUẬN
  - 4.1. Kết quả đạt được
  - 4.2. Hạn chế của đề tài
  - 4.3. Hướng phát triển trong tương lai
- TÀI LIỆU THAM KHẢO
- PHỤ LỤC

# DANH MỤC HÌNH ẢNH

*Các số trang và số hình sẽ được cập nhật sau khi chèn ảnh thực tế và dàn trang trong Word.*

| STT | Tên hình ảnh dự kiến |
|---:|---|
| Hình 1.1 | Mô hình tổng quan hệ thống E-Voting |
| Hình 2.1 | Sơ đồ Use Case tổng quát |
| Hình 2.2 | Sơ đồ hoạt động quản lý cuộc bầu cử |
| Hình 2.3 | Sơ đồ hoạt động sinh viên thực hiện bỏ phiếu |
| Hình 2.4 | Sơ đồ kiến trúc tổng thể hệ thống |
| Hình 2.5 | Luồng tạo và ghi nhận Commitment lên Blockchain |
| Hình 2.6 | Luồng truy vấn và xác minh Commitment |
| Hình 2.7 | Mô hình kết nối Backend với Ethereum EVM |
| Hình 3.1 | Giao diện đăng nhập hệ thống |
| Hình 3.2 | Giao diện Dashboard quản trị |
| Hình 3.3 | Giao diện quản lý cuộc bầu cử |
| Hình 3.4 | Giao diện quản lý ứng viên |
| Hình 3.5 | Giao diện bỏ phiếu dành cho sinh viên |
| Hình 3.6 | Giao diện kết quả bầu cử |
| Hình 3.7 | Giao diện báo cáo/kiểm toán Blockchain |
| Hình 3.8 | Giao diện lịch sử ghi nhận Commitment |
| Hình 3.9 | Thông tin mạng Sepolia và hợp đồng thông minh |
| Hình 3.10 | Giao dịch Commitment trên Sepolia Explorer |
| Hình 3.11 | Kết quả truy vấn Commitment |
| Hình 3.12 | Giao diện kiểm tra trạng thái Blockchain |

# DANH MỤC BẢNG BIỂU

| STT | Tên bảng |
|---:|---|
| Bảng 1.1 | Công nghệ sử dụng trong đề tài |
| Bảng 1.2 | Yêu cầu chức năng của hệ thống |
| Bảng 1.3 | Yêu cầu phi chức năng |
| Bảng 2.1 | Danh sách Actor |
| Bảng 2.2 | Danh sách nhóm Use Case |
| Bảng 2.3 | Mô tả luồng quản lý cuộc bầu cử |
| Bảng 2.4 | Mô tả luồng bỏ phiếu |
| Bảng 2.5 | Thành phần kiến trúc hệ thống |
| Bảng 2.6 | Thông tin các môi trường Blockchain |
| Bảng 2.7 | Các trường cấu hình tích hợp Blockchain |
| Bảng 3.1 | Thông tin hợp đồng ElectionAuditRegistry |
| Bảng 3.2 | Kết quả kiểm thử Blockchain |
| Bảng 3.3 | Tổng hợp kết quả và giới hạn kiểm thử |

# LỜI MỞ ĐẦU

Trong bối cảnh chuyển đổi số ngày càng phát triển, việc ứng dụng công nghệ thông tin vào hoạt động quản lý và tổ chức bầu cử có thể giúp giảm thao tác thủ công, hỗ trợ tổng hợp kết quả và tăng khả năng tra cứu thông tin. Đối với phạm vi lớp học, Đoàn và Hội sinh viên, một hệ thống bỏ phiếu điện tử cần đáp ứng các yêu cầu như quản lý danh sách cử tri, xác định quyền tham gia, ghi nhận lượt bỏ phiếu và hỗ trợ kiểm tra tính toàn vẹn của dữ liệu.

Tuy nhiên, dữ liệu được lưu trữ trong một hệ thống tập trung vẫn cần cơ chế để đối chiếu khi phát sinh yêu cầu kiểm tra. Blockchain là một hướng tiếp cận có thể hỗ trợ ghi nhận bằng chứng dữ liệu trên mạng phân tán. Khi kết hợp với hợp đồng thông minh, hệ thống có thể lưu và truy vấn các giá trị cam kết (Commitment) mà không cần công khai trực tiếp toàn bộ dữ liệu nghiệp vụ hoặc nội dung lá phiếu.

Xuất phát từ yêu cầu đó, em lựa chọn đề tài **“Hệ thống bỏ phiếu điện tử minh bạch (E-Voting) ứng dụng Blockchain cho bầu cử lớp, Đoàn, Hội sinh viên”**. Đề tài tập trung nghiên cứu cách tích hợp Blockchain vào hệ thống bỏ phiếu điện tử, trong đó ứng dụng quản lý các nghiệp vụ chính còn Blockchain đóng vai trò lưu bằng chứng phục vụ kiểm tra, đối chiếu.

Trong quá trình thực hiện, em vận dụng kiến thức về Blockchain, Ethereum, hợp đồng thông minh, hàm băm, cơ sở dữ liệu và phát triển ứng dụng web. Do giới hạn về thời gian và phạm vi kiểm thử, báo cáo phân biệt rõ những nội dung đã có kết quả kiểm tra với những nội dung cần tiếp tục bổ sung minh chứng.

# CHƯƠNG 1: KHẢO SÁT VÀ THU THẬP YÊU CẦU

## 1.1. Lý do chọn đề tài

Hoạt động bầu cử trong lớp học, tổ chức Đoàn và Hội sinh viên đòi hỏi quy trình quản lý rõ ràng: lập cuộc bầu cử, xác định người đủ điều kiện tham gia, quản lý ứng viên, tổ chức bỏ phiếu và tổng hợp kết quả. Nếu thực hiện hoàn toàn thủ công, việc kiểm tra danh sách, tổng hợp phiếu và lưu trữ lịch sử có thể tốn thời gian, đồng thời gây khó khăn khi cần đối chiếu.

Các ứng dụng trực tuyến có thể hỗ trợ số hóa quy trình, nhưng dữ liệu lưu trong cơ sở dữ liệu ứng dụng vẫn cần cơ chế kiểm tra tính toàn vẹn. Blockchain cung cấp khả năng ghi nhận dữ liệu theo giao dịch và cho phép truy vấn trạng thái đã được xác nhận trên mạng. Vì vậy, việc nghiên cứu kết hợp hệ thống bỏ phiếu điện tử với Blockchain có ý nghĩa thực tiễn và phù hợp với nội dung học phần.

## 1.2. Mục đích của đề tài

- Xây dựng hệ thống hỗ trợ quản lý các cuộc bầu cử trong phạm vi lớp, Đoàn và Hội sinh viên.
- Hỗ trợ quản trị viên quản lý cuộc bầu cử, ứng viên và danh sách người tham gia.
- Hỗ trợ sinh viên đăng nhập, xem cuộc bầu cử đủ điều kiện và thực hiện bỏ phiếu.
- Nghiên cứu sử dụng Blockchain để ghi nhận bằng chứng Commitment/Audit.
- Tìm hiểu cách triển khai và tương tác với hợp đồng thông minh trên mạng EVM.
- Kiểm tra khả năng truy vấn lại Commitment đã ghi nhận và đánh giá giới hạn của giải pháp.

## 1.3. Đối tượng ứng dụng và phạm vi nghiên cứu

### 1.3.1. Đối tượng ứng dụng

- **Quản trị viên (Admin):** quản lý dữ liệu và cấu hình các cuộc bầu cử, theo dõi trạng thái hoạt động và kiểm tra thông tin kiểm toán.
- **Sinh viên (Student):** đăng nhập, xem các cuộc bầu cử được phép tham gia và thực hiện quyền bỏ phiếu theo điều kiện của hệ thống.
- **Thành phần Blockchain:** gồm mạng EVM, hợp đồng thông minh và dịch vụ tích hợp chịu trách nhiệm gửi giao dịch, truy vấn dữ liệu Commitment/Audit.

### 1.3.2. Phạm vi nghiên cứu

Đề tài tập trung vào bầu cử điện tử trong phạm vi lớp, Đoàn và Hội sinh viên. Phần ứng dụng web đảm nhiệm các nghiệp vụ quản lý và bỏ phiếu. Phần Blockchain tập trung vào việc sử dụng Ethereum tương thích EVM, hợp đồng thông minh ElectionAuditRegistry và cơ chế ghi nhận/truy vấn Commitment.

Đề tài không đặt mục tiêu triển khai một hệ thống bầu cử quy mô quốc gia. Blockchain không được sử dụng để công khai thông tin định danh hoặc nội dung lá phiếu. Các dữ liệu nghiệp vụ vẫn được xử lý tại lớp ứng dụng và cơ sở dữ liệu.

## 1.4. Khảo sát quy trình và yêu cầu hệ thống

### 1.4.1. Quy trình nghiệp vụ khảo sát

Quy trình bầu cử cơ bản gồm các bước: quản trị viên tạo cuộc bầu cử; thiết lập thời gian và điều kiện tham gia; thêm ứng viên; xác định danh sách sinh viên đủ điều kiện; mở cuộc bầu cử; sinh viên thực hiện bỏ phiếu; hệ thống ghi nhận lượt tham gia và tổng hợp kết quả. Sau khi có dữ liệu cần kiểm tra, hệ thống có thể tạo Commitment và sử dụng Blockchain làm nơi ghi nhận bằng chứng.

### 1.4.2. Yêu cầu chức năng

| STT | Nhóm chức năng | Mô tả |
|---:|---|---|
| 1 | Xác thực | Đăng nhập và kiểm tra quyền truy cập theo vai trò |
| 2 | Quản lý cuộc bầu cử | Tạo, xem, cập nhật và quản lý trạng thái cuộc bầu cử |
| 3 | Quản lý ứng viên | Quản lý thông tin ứng viên theo từng cuộc bầu cử |
| 4 | Quản lý cử tri | Quản lý danh sách và điều kiện tham gia bỏ phiếu |
| 5 | Bỏ phiếu | Cho phép sinh viên đủ điều kiện thực hiện bỏ phiếu |
| 6 | Kết quả | Tổng hợp và hiển thị kết quả theo quyền được cấp |
| 7 | Blockchain/Audit | Ghi nhận và truy vấn Commitment phục vụ đối chiếu |
| 8 | Theo dõi trạng thái | Hiển thị thông tin mạng, giao dịch và trạng thái kiểm tra khi có dữ liệu |

### 1.4.3. Yêu cầu phi chức năng

- **Tính bảo mật:** kiểm soát quyền truy cập và bảo vệ thông tin xác thực.
- **Tính toàn vẹn:** hạn chế sửa đổi dữ liệu trái phép và hỗ trợ đối chiếu bằng chứng.
- **Tính riêng tư:** không công khai thông tin cá nhân hoặc nội dung lá phiếu trên Blockchain.
- **Tính dễ sử dụng:** giao diện rõ ràng, thông báo trạng thái dễ hiểu.
- **Khả năng kiểm tra:** phân biệt trạng thái gửi giao dịch, xác nhận giao dịch và truy vấn dữ liệu hợp đồng.
- **Tính chính xác:** cấu hình đúng Chain ID, RPC URL và địa chỉ hợp đồng theo từng môi trường.

## 1.5. Lựa chọn công nghệ

| STT | Công nghệ/thành phần | Vai trò trong hệ thống |
|---:|---|---|
| 1 | React và Vite | Xây dựng giao diện người dùng |
| 2 | TypeScript | Phát triển mã nguồn có kiểm tra kiểu dữ liệu |
| 3 | Node.js | Môi trường chạy Backend |
| 4 | Express/API | Tiếp nhận và xử lý yêu cầu từ Frontend |
| 5 | PostgreSQL | Lưu trữ dữ liệu nghiệp vụ |
| 6 | Prisma ORM | Làm việc với cơ sở dữ liệu |
| 7 | Ethereum EVM | Môi trường thực thi hợp đồng thông minh |
| 8 | Solidity | Ngôn ngữ xây dựng hợp đồng thông minh |
| 9 | Hardhat | Hỗ trợ phát triển và kiểm thử hợp đồng |
| 10 | Ethereum Sepolia | Mạng thử nghiệm công khai |
| 11 | ElectionAuditRegistry | Hợp đồng ghi nhận và truy vấn Commitment/Audit |

*Bảng công nghệ mô tả các thành phần đã được ghi nhận trong quá trình phát triển dự án; phiên bản cụ thể cần đối chiếu với tệp cấu hình tại thời điểm chốt báo cáo.*

## 1.6. Tổng quan Blockchain và mô hình ứng dụng

### 1.6.1. Khái niệm Blockchain

Blockchain là cấu trúc dữ liệu gồm các khối được liên kết với nhau bằng giá trị băm. Các giao dịch được mạng xử lý theo quy tắc đồng thuận. Khi dữ liệu đã được xác nhận, việc thay đổi lịch sử trở nên khó khăn do phải đáp ứng cơ chế bảo vệ của mạng.

Blockchain hỗ trợ khả năng kiểm chứng dữ liệu, nhưng không tự bảo đảm dữ liệu đầu vào là chính xác. Vì vậy, hệ thống vẫn cần kiểm tra nghiệp vụ, xác thực người dùng và bảo vệ dữ liệu tại Backend.

### 1.6.2. Ethereum và EVM

Ethereum là nền tảng Blockchain hỗ trợ hợp đồng thông minh. EVM là môi trường thực thi hợp đồng trên Ethereum và các mạng tương thích. Trong quá trình phát triển, đề tài sử dụng Local EVM để kiểm thử cục bộ và Sepolia để kiểm tra tương tác trên testnet công khai.

### 1.6.3. Hợp đồng thông minh

Hợp đồng thông minh là chương trình được triển khai trên Blockchain. Khi nhận giao dịch hợp lệ, hợp đồng thực thi theo các hàm và điều kiện đã được lập trình. Đề tài sử dụng hợp đồng ElectionAuditRegistry để phục vụ việc ghi nhận và truy vấn dữ liệu Commitment/Audit.

### 1.6.4. Hàm băm và Commitment

Hàm băm chuyển dữ liệu đầu vào thành một giá trị có độ dài cố định. Commitment là giá trị cam kết được tạo theo một quy tắc xác định từ dữ liệu. Khi cần đối chiếu, hệ thống có thể tính toán lại giá trị cam kết và so sánh với giá trị đã ghi nhận.

Việc sử dụng Commitment giúp hạn chế đưa dữ liệu gốc lên Blockchain. Tuy nhiên, quy trình tạo và xác minh phải nhất quán; không được đưa thông tin định danh hoặc nội dung lá phiếu nhạy cảm lên mạng công khai.

## 1.7. Mô tả dự án

Tên đề tài: **Hệ thống bỏ phiếu điện tử minh bạch (E-Voting) ứng dụng Blockchain cho bầu cử lớp, Đoàn, Hội sinh viên**.

Hệ thống gồm giao diện dành cho quản trị viên và sinh viên, Backend xử lý nghiệp vụ, cơ sở dữ liệu PostgreSQL và lớp tích hợp Blockchain. Hợp đồng ElectionAuditRegistry được sử dụng để ghi nhận và truy vấn Commitment/Audit. Hai môi trường Blockchain đã được ghi nhận trong quá trình làm việc là Local EVM (Chain ID 31337) và Ethereum Sepolia (Chain ID 11155111).

# CHƯƠNG 2: PHÂN TÍCH THIẾT KẾ HỆ THỐNG

## 2.1. Xác định Actor và nhóm Use Case

### 2.1.1. Actor

| STT | Actor | Vai trò |
|---:|---|---|
| 1 | Admin | Quản lý hệ thống và các cuộc bầu cử |
| 2 | Student | Tham gia các cuộc bầu cử đủ điều kiện |
| 3 | Blockchain Network | Tiếp nhận giao dịch và lưu trạng thái hợp đồng |
| 4 | Blockchain Service | Kết nối mạng, gửi giao dịch và truy vấn hợp đồng |

### 2.1.2. Danh sách nhóm Use Case

| STT | Actor | Nhóm chức năng |
|---:|---|---|
| 1 | Admin | Đăng nhập và quản lý phiên làm việc |
| 2 | Admin | Quản lý cuộc bầu cử |
| 3 | Admin | Quản lý ứng viên |
| 4 | Admin | Quản lý sinh viên và điều kiện tham gia |
| 5 | Admin | Theo dõi trạng thái và kết quả bầu cử |
| 6 | Admin | Xem báo cáo/kiểm toán Blockchain |
| 7 | Student | Đăng nhập và xem thông tin cá nhân |
| 8 | Student | Xem cuộc bầu cử đủ điều kiện |
| 9 | Student | Thực hiện bỏ phiếu |
| 10 | Student | Xem thông báo và kết quả theo quyền |
| 11 | Blockchain Service | Gửi Commitment và truy vấn trạng thái hợp đồng |

## 2.2. Mô tả các luồng nghiệp vụ chính

### 2.2.1. Luồng quản lý cuộc bầu cử

1. Admin đăng nhập hệ thống.
2. Admin truy cập chức năng quản lý cuộc bầu cử.
3. Admin tạo cuộc bầu cử và nhập các thông tin cần thiết.
4. Admin thiết lập thời gian, ứng viên và điều kiện tham gia.
5. Hệ thống kiểm tra dữ liệu đầu vào và lưu thông tin.
6. Cuộc bầu cử được quản lý theo trạng thái đã cấu hình.

### 2.2.2. Luồng sinh viên thực hiện bỏ phiếu

1. Sinh viên đăng nhập bằng tài khoản được cấp.
2. Hệ thống xác định danh sách cuộc bầu cử mà sinh viên đủ điều kiện tham gia.
3. Sinh viên mở một cuộc bầu cử đang cho phép bỏ phiếu.
4. Hệ thống hiển thị danh sách ứng viên và thông tin liên quan.
5. Sinh viên xác nhận lựa chọn.
6. Backend kiểm tra điều kiện và xử lý yêu cầu bỏ phiếu.
7. Hệ thống ghi nhận trạng thái tham gia theo quy tắc nghiệp vụ.

*Các bước trên mô tả luồng nghiệp vụ ở mức tổng quát; chi tiết xử lý và trạng thái thực tế cần được đối chiếu với phiên bản mã nguồn khi chốt báo cáo.*

### 2.2.3. Luồng ghi nhận bằng chứng Blockchain

1. Thành phần Backend xác định dữ liệu cần tạo bằng chứng.
2. Hệ thống tạo Commitment theo quy tắc đã thiết kế.
3. Blockchain Service chuẩn bị giao dịch gọi hợp đồng.
4. Giao dịch được gửi đến mạng EVM đã cấu hình.
5. Hệ thống theo dõi kết quả giao dịch.
6. Ứng dụng truy vấn hợp đồng để kiểm tra Commitment.

Cần phân biệt giao dịch đã gửi, giao dịch đã được xác nhận và dữ liệu truy vấn lại thành công. Đây là các trạng thái khác nhau và cần minh chứng riêng.

## 2.3. Kiến trúc tổng thể

Hệ thống được tổ chức thành các thành phần chính:

- **Frontend:** giao diện dành cho Admin và Student.
- **Backend/API:** xác thực, phân quyền, kiểm tra điều kiện và xử lý nghiệp vụ.
- **PostgreSQL:** lưu trữ dữ liệu nghiệp vụ.
- **Blockchain Service:** kết nối RPC, gửi giao dịch và truy vấn hợp đồng.
- **Ethereum EVM:** mạng thực thi giao dịch.
- **ElectionAuditRegistry:** hợp đồng tiếp nhận và truy vấn Commitment/Audit.

Sơ đồ kiến trúc khái quát:

```text
             Admin / Student
                    |
                    v
                Frontend
                    |
                    v
                Backend/API
                 /       \
                v         v
          PostgreSQL   Blockchain Service
                            |
                            v
                        EVM Network
                            |
                            v
                  ElectionAuditRegistry
```

## 2.4. Thiết kế quy trình ghi nhận và xác minh Commitment

### 2.4.1. Tạo Commitment

Commitment được tạo từ dữ liệu đầu vào theo một quy tắc thống nhất. Dữ liệu gốc không nhất thiết phải được công khai trên Blockchain. Hệ thống cần bảo đảm cùng một dữ liệu và cùng quy tắc xử lý sẽ tạo ra giá trị có thể đối chiếu.

### 2.4.2. Gửi giao dịch

Blockchain Service sử dụng cấu hình RPC, Chain ID, địa chỉ hợp đồng và ABI tương ứng để tạo giao dịch. Giao dịch làm thay đổi trạng thái hợp đồng cần được ký và gửi đến đúng mạng.

### 2.4.3. Xác minh Commitment

Sau khi giao dịch được xử lý, hệ thống truy vấn hợp đồng để kiểm tra Commitment. Kết quả truy vấn cần được đối chiếu với mạng và địa chỉ hợp đồng tương ứng. Không được lấy kết quả trên Local EVM để kết luận dữ liệu đã tồn tại trên Sepolia hoặc ngược lại.

## 2.5. Thiết kế dữ liệu và thành phần Blockchain

### 2.5.1. Phân tách dữ liệu nghiệp vụ và dữ liệu Blockchain

Dữ liệu nghiệp vụ như thông tin cuộc bầu cử, ứng viên, sinh viên và trạng thái tham gia được quản lý ở lớp ứng dụng. Blockchain được sử dụng để lưu bằng chứng cần thiết phục vụ đối chiếu. Cách phân tách này nhằm hạn chế công khai dữ liệu cá nhân và nội dung lá phiếu.

### 2.5.2. Các thông tin cần theo dõi khi ghi nhận Blockchain

| Trường thông tin | Ý nghĩa |
|---|---|
| Network/Chain ID | Xác định mạng Blockchain |
| Contract Address | Địa chỉ hợp đồng được tương tác |
| Commitment | Giá trị cam kết cần ghi nhận hoặc kiểm tra |
| Transaction Hash | Mã định danh giao dịch |
| Block Number | Khối ghi nhận giao dịch |
| Confirmation Status | Trạng thái xác nhận được hệ thống theo dõi |
| Existence Status | Kết quả truy vấn Commitment trong hợp đồng |

Bảng trên mô tả các thông tin cần theo dõi trong quy trình; không khẳng định mọi trường đều được lưu theo cùng một cấu trúc dữ liệu trong cơ sở dữ liệu của dự án.

## 2.6. Phân biệt môi trường Local EVM và Sepolia

| Tiêu chí | Local EVM | Ethereum Sepolia |
|---|---|---|
| Chain ID | 31337 | 11155111 |
| Mục đích | Phát triển, kiểm thử cục bộ | Kiểm thử trên testnet công khai |
| Phạm vi dữ liệu | Môi trường local | Mạng thử nghiệm công khai |
| Explorer | Không mặc định có explorer công khai | Có thể tra cứu qua Sepolia Explorer |
| ETH sử dụng | ETH thử nghiệm cục bộ | Sepolia ETH thử nghiệm |

Địa chỉ hợp đồng phải được xác định theo đúng mạng. Không sử dụng địa chỉ hợp đồng của Sepolia để truy vấn trên Local EVM.

## 2.7. Yêu cầu an toàn và quyền riêng tư

- Không lưu private key, mnemonic hoặc token truy cập trong mã nguồn công khai.
- Không đưa dữ liệu định danh hoặc nội dung lá phiếu lên Blockchain công khai.
- Kiểm tra Chain ID và địa chỉ hợp đồng trước khi gửi giao dịch.
- Bảo vệ RPC URL và thông tin cấu hình có chứa thông tin truy cập.
- Phân quyền người dùng ở Backend, không chỉ dựa vào giao diện.
- Có cơ chế xử lý giao dịch thất bại, lỗi RPC và trạng thái chưa xác nhận.
- Không coi việc tạo Commitment là bằng chứng tuyệt đối rằng dữ liệu đầu vào đúng.

# CHƯƠNG 3: GIAO DIỆN DEMO WEBSITE VÀ TRIỂN KHAI BLOCKCHAIN

> **Lưu ý chèn ảnh:** Các vị trí dưới đây là chú thích để bổ sung ảnh chụp trực tiếp từ hệ thống. Không sử dụng ảnh minh họa trên mạng hoặc ảnh dựng thay cho kết quả chạy thực tế. Sau khi chèn ảnh, cập nhật lại số thứ tự và danh mục hình ảnh.

## 3.1. Giao diện dành cho Quản trị viên

### 3.1.1. Giao diện đăng nhập

Giao diện đăng nhập là nơi người quản trị truy cập hệ thống bằng tài khoản được cấp. Hệ thống cần xác thực thông tin đăng nhập và xác định quyền tương ứng trước khi cho phép truy cập các chức năng quản trị.

**[Chèn Hình 3.1: Giao diện đăng nhập hệ thống]**

### 3.1.2. Giao diện Dashboard

Dashboard cung cấp cái nhìn tổng quan về tình trạng hệ thống thông qua các thông tin thống kê và khu vực điều hướng đến các chức năng quản trị.

**[Chèn Hình 3.2: Giao diện Dashboard quản trị]**

### 3.1.3. Giao diện quản lý cuộc bầu cử

Đây là khu vực quản trị viên theo dõi và thao tác với danh sách cuộc bầu cử. Khi trình bày ảnh, cần thể hiện rõ các thông tin thực tế đang có trên giao diện, trạng thái cuộc bầu cử và các thao tác được hỗ trợ.

**[Chèn Hình 3.3: Giao diện quản lý cuộc bầu cử]**

### 3.1.4. Giao diện quản lý ứng viên và người tham gia

Khu vực này phục vụ việc quản lý thông tin ứng viên và danh sách sinh viên đủ điều kiện tham gia từng cuộc bầu cử. Cần sử dụng ảnh chụp từ phiên bản hệ thống đã kiểm thử.

**[Chèn Hình 3.4: Giao diện quản lý ứng viên]**

## 3.2. Giao diện dành cho Sinh viên

### 3.2.1. Giao diện trang chủ sinh viên

Giao diện dành cho sinh viên cung cấp các thông tin và chức năng phù hợp với vai trò người tham gia bầu cử.

**[Chèn Hình 3.5: Giao diện trang chủ sinh viên]**

### 3.2.2. Giao diện danh sách cuộc bầu cử

Sinh viên xem các cuộc bầu cử được hệ thống xác định đủ điều kiện tham gia. Nội dung ảnh cần thể hiện dữ liệu thực tế và trạng thái cuộc bầu cử tại thời điểm chụp.

**[Chèn Hình 3.6: Giao diện danh sách cuộc bầu cử]**

### 3.2.3. Giao diện thực hiện bỏ phiếu

Giao diện bỏ phiếu hiển thị thông tin cuộc bầu cử và các lựa chọn ứng viên. Người dùng thực hiện lựa chọn và xác nhận theo quy trình của hệ thống.

**[Chèn Hình 3.7: Giao diện sinh viên thực hiện bỏ phiếu]**

### 3.2.4. Giao diện kết quả bầu cử

Giao diện kết quả cung cấp thông tin tổng hợp theo quyền truy cập và quy tắc công bố kết quả của hệ thống.

**[Chèn Hình 3.8: Giao diện kết quả bầu cử]**

## 3.3. Giao diện báo cáo và kiểm toán Blockchain

### 3.3.1. Giao diện tổng quan Blockchain

Khu vực báo cáo/kiểm toán Blockchain hỗ trợ quản trị viên theo dõi các thông tin liên quan đến mạng, hợp đồng và dữ liệu kiểm toán. Khi chèn ảnh, cần thể hiện rõ môi trường đang được chọn để tránh nhầm lẫn giữa Local EVM và Sepolia.

**[Chèn Hình 3.9: Giao diện báo cáo/kiểm toán Blockchain]**

### 3.3.2. Giao diện lịch sử ghi nhận

Lịch sử ghi nhận giúp theo dõi các bản ghi Commitment/Audit mà hệ thống hiển thị. Cần phân biệt dữ liệu lịch sử trong ứng dụng với dữ liệu đã được xác minh trực tiếp trên Blockchain.

**[Chèn Hình 3.10: Giao diện lịch sử ghi nhận Commitment]**

### 3.3.3. Giao diện trạng thái mạng và hợp đồng

Thông tin mạng cần thể hiện Chain ID và địa chỉ hợp đồng đang được sử dụng. Đối với Sepolia, địa chỉ hợp đồng đã được ghi nhận trong quá trình làm việc là:

- Tên hợp đồng: ElectionAuditRegistry.
- Chain ID: 11155111.
- Địa chỉ đã ghi nhận: `0xaf291ea976a8db7c8ea9d3942adbea52d57f48de`.

Địa chỉ này cần được đối chiếu lại với cấu hình triển khai và explorer tại thời điểm hoàn thiện báo cáo.

**[Chèn Hình 3.11: Thông tin mạng Sepolia và hợp đồng]**

## 3.4. Triển khai hợp đồng ElectionAuditRegistry

Hợp đồng ElectionAuditRegistry được sử dụng làm thành phần tiếp nhận và truy vấn dữ liệu Commitment/Audit. Để tương tác chính xác, ứng dụng cần cấu hình đúng RPC URL, Chain ID, địa chỉ hợp đồng, ABI và tài khoản ký giao dịch.

Các thông tin bí mật như private key, mnemonic và token truy cập không được đưa vào báo cáo hoặc ảnh chụp màn hình.

## 3.5. Kiểm tra Commitment trên Sepolia

Trong quá trình kiểm tra đã ghi nhận một Commitment thử nghiệm được gửi và truy vấn lại thành công. Các thông tin được ghi nhận gồm:

| Nội dung | Kết quả ghi nhận |
|---|---|
| Mạng | Ethereum Sepolia |
| Chain ID | 11155111 |
| Hợp đồng | ElectionAuditRegistry |
| Kết quả truy vấn | `exists: true` |
| Trạng thái xác nhận được ghi nhận | `confirmed: true` |
| Block | 12424055 |
| Transaction Hash | Ghi chú hiện có chỉ lưu dạng rút gọn: `0xff2e4e7a...e41e0a93` |

**Lưu ý:** Cần bổ sung transaction hash đầy đủ và liên kết giao dịch trên Sepolia Explorer trước khi nộp. Không sử dụng hash rút gọn làm minh chứng chính thức.

Kết quả này xác nhận phạm vi kiểm tra Commitment thử nghiệm đã gửi và đọc lại được. Kết quả không tự chứng minh toàn bộ luồng từ giao diện Admin qua Backend, cơ sở dữ liệu đến Sepolia đã được kiểm thử đầu-cuối hoàn chỉnh.

**[Chèn Hình 3.12: Giao dịch Commitment đã xác nhận trên Sepolia Explorer]**

**[Chèn Hình 3.13: Kết quả truy vấn Commitment với exists: true]**

## 3.6. Kiểm thử và đánh giá

### 3.6.1. Mục tiêu kiểm thử

- Kiểm tra khả năng xác định đúng mạng EVM.
- Kiểm tra thông tin hợp đồng được cấu hình.
- Kiểm tra việc gửi Commitment thử nghiệm.
- Kiểm tra khả năng truy vấn Commitment.
- Phân biệt trạng thái gửi giao dịch và trạng thái xác nhận.
- Xác định các nội dung cần kiểm thử bổ sung.

### 3.6.2. Bảng kết quả kiểm thử

| STT | Nội dung kiểm thử | Kết quả ghi nhận | Ghi chú |
|---:|---|---|---|
| 1 | Xác định Local EVM | Đã ghi nhận Chain ID 31337 | Môi trường cục bộ |
| 2 | Xác định Sepolia | Đã ghi nhận Chain ID 11155111 | Testnet |
| 3 | Nhận diện hợp đồng | Đã ghi nhận ElectionAuditRegistry | Cần đối chiếu ABI/địa chỉ khi chạy |
| 4 | Gửi Commitment thử nghiệm | Đã ghi nhận có lần gửi thành công | Cần bổ sung transaction hash đầy đủ |
| 5 | Truy vấn Commitment | Đã ghi nhận `exists: true` | Commitment thử nghiệm |
| 6 | Trạng thái xác nhận | Đã ghi nhận `confirmed: true` | Block 12424055 |
| 7 | Kiểm thử toàn bộ luồng UI đến Sepolia | Chưa đủ minh chứng | Cần bổ sung log/ảnh/video |
| 8 | Đối chiếu tự động định kỳ | Chưa đủ minh chứng đang hoạt động | Cần xác nhận cấu hình worker |

### 3.6.3. Đánh giá

Kết quả đã ghi nhận cho thấy đề tài có thể tương tác với môi trường Sepolia và kiểm tra một Commitment thử nghiệm thông qua hợp đồng ElectionAuditRegistry. Việc phân biệt Chain ID giữa Local EVM và Sepolia là cần thiết để tránh truy vấn nhầm mạng.

Tuy nhiên, kiểm tra một Commitment thử nghiệm không thay thế cho kiểm thử toàn bộ hệ thống. Cần bổ sung kiểm thử đầu-cuối, kiểm thử lỗi RPC, giao dịch thất bại, sai địa chỉ hợp đồng, sai Chain ID, thiếu gas và trường hợp dữ liệu không khớp.

# CHƯƠNG 4: KẾT LUẬN

## 4.1. Kết quả đạt được

Sau quá trình tìm hiểu và triển khai đề tài, các kết quả đã ghi nhận gồm:

- Phân tích bài toán bỏ phiếu điện tử trong phạm vi lớp, Đoàn và Hội sinh viên.
- Xây dựng định hướng kiến trúc kết hợp giao diện, Backend, cơ sở dữ liệu và Blockchain.
- Tìm hiểu Ethereum, EVM, hợp đồng thông minh, hàm băm và Commitment.
- Phân biệt môi trường Local EVM với Chain ID 31337 và Ethereum Sepolia với Chain ID 11155111.
- Ghi nhận hợp đồng ElectionAuditRegistry được sử dụng cho chức năng Commitment/Audit.
- Có kết quả kiểm tra một Commitment thử nghiệm trên Sepolia với `exists: true`, `confirmed: true` và block 12424055.

Các kết quả trên phản ánh phạm vi đã có thông tin kiểm tra. Những nội dung chưa đủ minh chứng, đặc biệt là kiểm thử đầu-cuối và đối chiếu tự động định kỳ, không được xem là đã hoàn tất.

## 4.2. Hạn chế của đề tài

- Cần bổ sung transaction hash đầy đủ và liên kết explorer cho giao dịch Commitment thử nghiệm.
- Chưa có đủ minh chứng trong tài liệu hiện tại để xác nhận toàn bộ luồng từ giao diện đến giao dịch được xác nhận trên Sepolia.
- Việc đối chiếu tự động phụ thuộc cấu hình RPC, Chain ID, địa chỉ hợp đồng và mã hash hợp đồng.
- Testnet không phản ánh đầy đủ chi phí, độ ổn định và điều kiện vận hành của Mainnet.
- Blockchain không thay thế các yêu cầu bảo mật ở Frontend, Backend và cơ sở dữ liệu.
- Cần bổ sung ảnh chụp giao diện thực tế và minh chứng kiểm thử để báo cáo có thể đối chiếu trực quan.

## 4.3. Hướng phát triển trong tương lai

- Hoàn thiện kiểm thử đầu-cuối từ thao tác trên giao diện đến khi giao dịch được xác nhận trên Sepolia.
- Bổ sung cơ chế giám sát giao dịch, retry có kiểm soát và xử lý lỗi RPC.
- Hoàn thiện quy trình đối chiếu Commitment định kỳ.
- Tăng cường quản lý khóa, phân quyền và bảo vệ dữ liệu cá nhân.
- Bổ sung tài liệu triển khai, quy trình khôi phục và hướng dẫn tra cứu giao dịch.
- Đánh giá hiệu năng, chi phí gas và khả năng mở rộng trên môi trường thử nghiệm.
- Hoàn thiện bộ ảnh minh chứng và quy trình kiểm thử để hỗ trợ việc đánh giá hệ thống.

# TÀI LIỆU THAM KHẢO

[1] Ethereum.org, “Ethereum Documentation,” https://ethereum.org/developers/docs/.

[2] Ethereum.org, “Smart Contracts,” https://ethereum.org/developers/docs/smart-contracts/.

[3] Ethereum.org, “Networks and Testnets,” https://ethereum.org/developers/docs/networks/.

[4] Solidity, “Solidity Documentation,” https://docs.soliditylang.org/.

[5] OpenZeppelin, “OpenZeppelin Contracts Documentation,” https://docs.openzeppelin.com/contracts/.

[6] Hardhat, “Hardhat Documentation,” https://hardhat.org/docs.

[7] PostgreSQL, “PostgreSQL Documentation,” https://www.postgresql.org/docs/.

[8] Prisma, “Prisma Documentation,” https://www.prisma.io/docs/.

[9] Tài liệu mã nguồn và cấu hình dự án E-Voting, https://github.com/vuthithao512005/E-Voting. Cần ghi rõ commit/phiên bản đã sử dụng khi hoàn thiện báo cáo.

# PHỤ LỤC

## PHỤ LỤC A. DANH SÁCH MINH CHỨNG CẦN BỔ SUNG

1. Ảnh giao diện đăng nhập hệ thống.
2. Ảnh Dashboard quản trị.
3. Ảnh quản lý cuộc bầu cử.
4. Ảnh giao diện sinh viên thực hiện bỏ phiếu.
5. Ảnh kết quả bầu cử.
6. Ảnh giao diện báo cáo/kiểm toán Blockchain.
7. Ảnh cấu hình mạng Sepolia, không để lộ thông tin bí mật.
8. Ảnh hoặc liên kết explorer thể hiện hợp đồng ElectionAuditRegistry.
9. Transaction hash đầy đủ của giao dịch Commitment thử nghiệm.
10. Ảnh explorer thể hiện giao dịch đã được xác nhận và block tương ứng.
11. Ảnh kết quả truy vấn Commitment với `exists: true`.
12. Ảnh cấu hình Local EVM thể hiện Chain ID 31337.

Ảnh minh chứng phải được chụp từ lần chạy thực tế, hiển thị rõ nội dung cần kiểm tra và không chứa private key, mnemonic, token hoặc thông tin bí mật.

## PHỤ LỤC B. THÔNG TIN SINH VIÊN

| STT | Họ và tên | Mã sinh viên |
|---:|---|---|
| 1 | Vũ Thị Thảo | 23810310277 |

## GHI CHÚ HOÀN THIỆN TRƯỚC KHI NỘP

- Tự thiết kế và đặt trang bìa, phiếu chấm điểm ở đầu báo cáo.
- Bổ sung ảnh giao diện thực tế tại các vị trí đã đánh dấu.
- Bổ sung transaction hash đầy đủ và liên kết Sepolia Explorer.
- Kiểm tra lại địa chỉ hợp đồng, Chain ID và phiên bản mã nguồn tại thời điểm kiểm thử.
- Cập nhật mục lục, số trang, danh mục hình ảnh và danh mục bảng biểu sau khi dàn trang trong Word.
- Chỉ mô tả chức năng là đã hoàn thành khi có kết quả kiểm thử hoặc minh chứng phù hợp.
