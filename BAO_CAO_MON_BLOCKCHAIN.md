# BÁO CÁO MÔN BLOCKCHAIN

> **Phần trang bìa và phiếu chấm điểm:** Sinh viên tự thiết kế và đặt trước nội dung báo cáo. File này bắt đầu từ phần Mục lục.

# MỤC LỤC

- LỜI MỞ ĐẦU
- CHƯƠNG 1. TỔNG QUAN ĐỀ TÀI
  - 1.1. Đặt vấn đề
  - 1.2. Mục tiêu
  - 1.3. Phạm vi đề tài
  - 1.4. Ý nghĩa đề tài
  - 1.5. Bối cảnh ứng dụng và yêu cầu đặt ra
  - 1.6. Phương pháp thực hiện
  - 1.7. Bố cục báo cáo
- CHƯƠNG 2. CƠ SỞ LÝ THUYẾT VÀ PHÂN TÍCH THIẾT KẾ
  - 2.1. Tổng quan Blockchain
  - 2.2. Ethereum và EVM
  - 2.3. Hợp đồng thông minh
  - 2.4. Hash và Commitment
  - 2.5. Giao dịch, phí gas và mạng Sepolia
  - 2.6. Kiến trúc tổng thể hệ thống
  - 2.7. Phân chia trách nhiệm các thành phần
  - 2.8. Luồng ghi nhận và xác minh Commitment
  - 2.9. Quyền riêng tư và an toàn dữ liệu
  - 2.10. Cơ chế đồng thuận và tính bất biến
  - 2.11. Tài khoản và chữ ký số
  - 2.12. Giao dịch đọc và ghi
  - 2.13. Cấu trúc dữ liệu và Commitment
  - 2.14. Mô hình dữ liệu phục vụ đối chiếu
  - 2.15. Phân tích lựa chọn kiến trúc
  - 2.16. Rủi ro kiến trúc
- CHƯƠNG 3. TRIỂN KHAI, GIAO DIỆN VÀ KIỂM THỬ BLOCKCHAIN
  - 3.1. Môi trường triển khai
  - 3.2. Hợp đồng ElectionAuditRegistry
  - 3.3. Cấu hình vận hành
  - 3.4. Giao diện hệ thống E-Voting
  - 3.5. Kiểm tra Commitment trên Sepolia
  - 3.6. Phân biệt Local EVM và Sepolia
  - 3.7. Kiểm thử và đánh giá
  - 3.8. Chuẩn bị môi trường triển khai
  - 3.9. Quy trình triển khai hợp đồng
  - 3.10. Theo dõi trạng thái giao dịch
  - 3.11. Xác minh Commitment
  - 3.12. Xử lý lỗi và ngoại lệ
  - 3.13. Vai trò giao diện giám sát
  - 3.14. Thiết kế bộ kiểm thử
  - 3.15. Các trường hợp kiểm thử mở rộng
  - 3.16. Tiêu chí đánh giá
  - 3.17. Chi phí và hiệu năng
  - 3.18. Bảo mật và quyền riêng tư
- CHƯƠNG 4. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN
  - 4.1. Kết luận
  - 4.2. Kết quả đạt được
  - 4.3. Hạn chế
  - 4.4. Hướng phát triển
  - 4.5. Bài học kinh nghiệm
  - 4.6. Khả năng áp dụng thực tế
  - 4.7. Định hướng hoàn thiện
- TÀI LIỆU THAM KHẢO
- PHỤ LỤC

# DANH MỤC HÌNH ẢNH

*Danh mục và số trang được cập nhật sau khi chèn ảnh thực tế, đánh số hình và dàn trang trong Word.*

| STT | Tên hình ảnh |
|---:|---|
| Hình 2.1 | Mô hình tổng quan Blockchain |
| Hình 2.2 | Kiến trúc tổng thể hệ thống E-Voting |
| Hình 2.3 | Luồng ghi nhận Commitment lên Blockchain |
| Hình 2.4 | Luồng truy vấn và xác minh Commitment |
| Hình 3.1 | Giao diện đăng nhập hệ thống |
| Hình 3.2 | Giao diện Dashboard quản trị |
| Hình 3.3 | Giao diện quản lý cuộc bầu cử |
| Hình 3.4 | Giao diện quản lý ứng viên và danh sách sinh viên |
| Hình 3.5 | Giao diện sinh viên thực hiện bỏ phiếu |
| Hình 3.6 | Giao diện kết quả bầu cử |
| Hình 3.7 | Giao diện báo cáo/kiểm toán Blockchain |
| Hình 3.8 | Giao diện lịch sử ghi nhận Commitment |
| Hình 3.9 | Thông tin mạng Sepolia và hợp đồng ElectionAuditRegistry |
| Hình 3.10 | Giao dịch Commitment trên Sepolia Explorer |
| Hình 3.11 | Kết quả truy vấn Commitment |

# DANH MỤC BẢNG BIỂU

| STT | Tên bảng |
|---:|---|
| Bảng 1.1 | Mục tiêu của đề tài |
| Bảng 2.1 | So sánh Local EVM và Ethereum Sepolia |
| Bảng 2.2 | Các thành phần trong kiến trúc hệ thống |
| Bảng 2.3 | Thông tin cần theo dõi khi ghi nhận Blockchain |
| Bảng 3.1 | Thông tin môi trường triển khai |
| Bảng 3.2 | Cấu hình tích hợp Blockchain |
| Bảng 3.3 | Kết quả kiểm thử Blockchain |

# LỜI MỞ ĐẦU

Trong bối cảnh chuyển đổi số ngày càng phát triển, việc ứng dụng công nghệ thông tin vào hoạt động quản lý và tổ chức bầu cử có thể giúp giảm thao tác thủ công, hỗ trợ tổng hợp kết quả và tăng khả năng tra cứu thông tin. Đối với phạm vi lớp học, Đoàn và Hội sinh viên, một hệ thống bỏ phiếu điện tử cần đáp ứng các yêu cầu như quản lý danh sách cử tri, xác định quyền tham gia, ghi nhận lượt bỏ phiếu và hỗ trợ kiểm tra tính toàn vẹn của dữ liệu.

Tuy nhiên, dữ liệu được lưu trữ trong một hệ thống tập trung vẫn cần cơ chế để đối chiếu khi phát sinh yêu cầu kiểm tra. Blockchain là một hướng tiếp cận có thể hỗ trợ ghi nhận bằng chứng dữ liệu trên mạng phân tán. Khi kết hợp với hợp đồng thông minh, hệ thống có thể lưu và truy vấn các giá trị cam kết (Commitment) mà không cần công khai trực tiếp toàn bộ dữ liệu nghiệp vụ hoặc nội dung lá phiếu.

Xuất phát từ yêu cầu đó, em lựa chọn đề tài **“Hệ thống bỏ phiếu điện tử minh bạch (E-Voting) ứng dụng Blockchain cho bầu cử lớp, Đoàn, Hội sinh viên”**. Đề tài tập trung nghiên cứu cách tích hợp Blockchain vào hệ thống bỏ phiếu điện tử, trong đó ứng dụng quản lý các nghiệp vụ chính còn Blockchain đóng vai trò lưu bằng chứng phục vụ kiểm tra, đối chiếu.

Trong quá trình thực hiện, em vận dụng kiến thức về Blockchain, Ethereum, hợp đồng thông minh, hàm băm, cơ sở dữ liệu và phát triển ứng dụng web. Do giới hạn về thời gian và phạm vi kiểm thử, báo cáo phân biệt rõ những nội dung đã có kết quả kiểm tra với những nội dung cần tiếp tục bổ sung minh chứng.

# CHƯƠNG 1. TỔNG QUAN ĐỀ TÀI

## 1.1. Đặt vấn đề

Hoạt động bầu cử trong phạm vi lớp học, Đoàn và Hội sinh viên thường cần tổng hợp danh sách người tham gia, xác định quyền bỏ phiếu, ghi nhận lựa chọn và công bố kết quả. Khi quy trình được thực hiện thủ công hoặc thông qua các công cụ trực tuyến thông thường, việc kiểm tra tính toàn vẹn của dữ liệu và khả năng đối chiếu lịch sử có thể gặp khó khăn.

Blockchain cung cấp mô hình lưu trữ dữ liệu phân tán, trong đó các giao dịch được ghi nhận theo khối và liên kết bằng hàm băm. Khi kết hợp với hợp đồng thông minh, hệ thống có thể ghi nhận bằng chứng dữ liệu trên mạng Blockchain và cho phép kiểm tra trạng thái đã được ghi nhận.

Từ nhu cầu đó, nhóm lựa chọn xây dựng đề tài **“Hệ thống bỏ phiếu điện tử minh bạch (E-Voting) ứng dụng Blockchain cho bầu cử lớp, Đoàn, Hội sinh viên”**. Hệ thống hướng tới hỗ trợ quy trình tổ chức bầu cử điện tử, đồng thời sử dụng Blockchain như một lớp lưu bằng chứng phục vụ kiểm tra và đối chiếu.

## 1.2. Mục tiêu

- Xây dựng hệ thống hỗ trợ quản lý cuộc bầu cử và danh sách người tham gia.
- Hỗ trợ người dùng đủ điều kiện thực hiện bỏ phiếu theo cuộc bầu cử được phân công.
- Tách biệt dữ liệu nghiệp vụ phục vụ vận hành với bằng chứng kiểm tra được ghi nhận trên Blockchain.
- Sử dụng hợp đồng thông minh để tiếp nhận và truy vấn commitment/audit record.
- Hỗ trợ đối chiếu trạng thái ghi nhận trên mạng Blockchain.
- Đánh giá ưu điểm, giới hạn và các vấn đề cần hoàn thiện của giải pháp.

## 1.3. Phạm vi đề tài

Đề tài tập trung vào bầu cử trong phạm vi lớp, Đoàn và Hội sinh viên. Blockchain được sử dụng để lưu bằng chứng kiểm tra, không đồng nghĩa toàn bộ dữ liệu cá nhân hoặc nội dung lá phiếu được công khai trên chuỗi.

Các nội dung như xác thực tài khoản, quản lý cuộc bầu cử, quản lý ứng viên, điều kiện tham gia và giao diện nghiệp vụ thuộc hệ thống ứng dụng. Phần Blockchain tập trung vào mạng Ethereum tương thích EVM, hợp đồng thông minh và cơ chế ghi nhận/đọc commitment.

## 1.4. Ý nghĩa đề tài

Giải pháp minh họa cách ứng dụng Blockchain vào một nghiệp vụ cụ thể: thay vì chỉ dựa vào dữ liệu trong cơ sở dữ liệu tập trung, hệ thống có thể đối chiếu thêm bằng chứng đã được ghi nhận trên mạng Blockchain. Điều này hỗ trợ khả năng kiểm tra tính toàn vẹn và tăng tính minh bạch của quy trình.

# CHƯƠNG 2. CƠ SỞ LÝ THUYẾT VÀ PHÂN TÍCH THIẾT KẾ

## 2.1. Tổng quan Blockchain

Blockchain là cấu trúc dữ liệu gồm các khối được liên kết với nhau bằng giá trị băm. Mỗi khối thường chứa dữ liệu giao dịch, thông tin thời gian, mã băm của khối trước và dữ liệu phục vụ cơ chế đồng thuận.

Các đặc điểm quan trọng:

- **Tính liên kết:** mỗi khối tham chiếu đến khối trước thông qua giá trị băm.
- **Khả năng kiểm chứng:** dữ liệu và giao dịch có thể được truy vấn, xác minh theo quy tắc của mạng.
- **Khó thay đổi dữ liệu đã xác nhận:** việc sửa đổi dữ liệu cũ đòi hỏi phải vượt qua cơ chế bảo vệ và đồng thuận của mạng.
- **Tính phân tán:** dữ liệu được duy trì bởi nhiều nút trong mạng.

Blockchain không tự động bảo đảm mọi dữ liệu đầu vào đều đúng. Tính chính xác của dữ liệu đầu vào, thiết kế hợp đồng thông minh và quy trình vận hành vẫn rất quan trọng.

## 2.2. Ethereum và EVM

Ethereum là nền tảng Blockchain hỗ trợ thực thi hợp đồng thông minh. EVM (Ethereum Virtual Machine) là môi trường thực thi mã hợp đồng thông minh trên các mạng tương thích Ethereum.

Trong đề tài, nhóm sử dụng môi trường EVM để triển khai và kiểm tra hợp đồng. Hai môi trường được phân biệt:

| Môi trường | Chain ID | Mục đích |
|---|---:|---|
| Local EVM | 31337 | Phát triển và kiểm thử cục bộ |
| Ethereum Sepolia | 11155111 | Kiểm thử trên testnet công khai |

Chain ID giúp ứng dụng xác định mạng đang kết nối. Không được nhầm lẫn địa chỉ hợp đồng trên các mạng khác nhau; cần kiểm tra đúng mạng và đúng địa chỉ khi truy vấn giao dịch.

## 2.3. Hợp đồng thông minh

Hợp đồng thông minh là chương trình được triển khai trên Blockchain và thực thi theo các điều kiện đã lập trình. Người dùng hoặc ứng dụng tương tác với hợp đồng thông qua các hàm được công khai.

Trong đề tài, hợp đồng có tên **ElectionAuditRegistry**, phục vụ việc ghi nhận và truy vấn dữ liệu commitment/audit. Hợp đồng là thành phần tiếp nhận dữ liệu bằng giao dịch trên mạng EVM.

## 2.4. Hash và Commitment

Hàm băm nhận dữ liệu đầu vào có độ dài tùy ý và tạo ra giá trị đầu ra có độ dài cố định. Một thay đổi nhỏ ở dữ liệu đầu vào thường dẫn đến giá trị băm khác biệt rõ rệt.

Commitment là giá trị cam kết được tạo từ dữ liệu theo một quy tắc xác định. Hệ thống có thể lưu commitment lên Blockchain thay vì công khai trực tiếp dữ liệu gốc. Khi cần đối chiếu, bên kiểm tra tính toán lại commitment từ dữ liệu tương ứng và so sánh với giá trị đã ghi nhận.

Commitment chỉ có ý nghĩa khi quy trình tạo, lưu giữ và kiểm tra dữ liệu được thiết kế nhất quán. Không nên đưa thông tin định danh hoặc nội dung lá phiếu nhạy cảm lên Blockchain công khai.

## 2.5. Giao dịch, phí gas và mạng Sepolia

Một giao dịch làm thay đổi trạng thái hợp đồng cần được gửi lên mạng và được xác nhận. Giao dịch trên Ethereum sử dụng gas để đo lường tài nguyên tính toán. Trên testnet, ETH thử nghiệm được sử dụng để trả phí giao dịch, không phải ETH có giá trị sử dụng như tài sản trên mainnet.

Sepolia là mạng thử nghiệm Ethereum dùng để phát triển và kiểm thử ứng dụng. Việc triển khai trên Sepolia giúp kiểm tra quy trình tương tác với một mạng công khai mà không sử dụng tài sản thật trên Ethereum Mainnet. Kết quả trên Sepolia chỉ là kết quả thử nghiệm, không được diễn giải thành hệ thống đã triển khai chính thức trên Mainnet.

## 2.6. Kiến trúc tổng thể hệ thống

Hệ thống được tổ chức theo các lớp chính:

1. **Giao diện người dùng:** cung cấp màn hình quản trị và màn hình dành cho sinh viên.
2. **Backend/API:** tiếp nhận yêu cầu, kiểm tra quyền và xử lý nghiệp vụ.
3. **Cơ sở dữ liệu:** lưu dữ liệu nghiệp vụ của hệ thống.
4. **Lớp tích hợp Blockchain:** kết nối mạng EVM, tạo giao dịch và truy vấn trạng thái hợp đồng.
5. **Hợp đồng thông minh:** tiếp nhận và cung cấp khả năng truy vấn commitment/audit record.

Luồng tổng quát:

```text
Người dùng
    |
    v
Frontend
    |
    v
Backend / API
    |----------------------|
    v                      v
Cơ sở dữ liệu         Blockchain service
                           |
                           v
                    Ethereum EVM network
                           |
                           v
                  ElectionAuditRegistry
```

## 2.7. Phân chia trách nhiệm các thành phần

- Cơ sở dữ liệu ứng dụng quản lý thông tin phục vụ hoạt động thường ngày.
- Backend thực hiện xác thực, phân quyền và kiểm tra điều kiện nghiệp vụ.
- Blockchain service đảm nhiệm kết nối mạng, gửi giao dịch và đọc dữ liệu hợp đồng.
- Hợp đồng thông minh ghi nhận dữ liệu theo giao diện và quy tắc đã triển khai.
- Giao diện hiển thị trạng thái để người quản trị có thể theo dõi và kiểm tra.

## 2.8. Luồng ghi nhận và xác minh Commitment

Luồng khái quát:

1. Backend xác định dữ liệu cần tạo bằng chứng theo quy tắc của hệ thống.
2. Hệ thống tạo commitment từ dữ liệu đầu vào.
3. Thành phần tích hợp Blockchain chuẩn bị giao dịch gọi hợp đồng.
4. Giao dịch được gửi đến mạng EVM đã cấu hình.
5. Hệ thống theo dõi kết quả giao dịch và trạng thái xác nhận.
6. Khi cần kiểm tra, ứng dụng truy vấn hợp đồng để xác định commitment có tồn tại hay không.

Cần phân biệt ba trạng thái: giao dịch đã được gửi, giao dịch đã được xác nhận trên mạng và dữ liệu được truy vấn lại thành công. Chỉ khi có minh chứng tương ứng mới kết luận từng bước đã hoàn tất.

## 2.9. Quyền riêng tư và an toàn dữ liệu

Blockchain công khai không phù hợp để lưu trực tiếp thông tin cá nhân hoặc nội dung lá phiếu. Đề tài cần giới hạn dữ liệu ghi lên chuỗi ở mức bằng chứng cần thiết. Dữ liệu nghiệp vụ và thông tin định danh cần được bảo vệ ở lớp ứng dụng.

Các rủi ro cần xem xét:

- Lộ dữ liệu do ghi thông tin nhạy cảm lên chuỗi.
- Lộ khóa riêng hoặc thông tin cấu hình kết nối.
- Gửi giao dịch đến sai mạng hoặc sai địa chỉ hợp đồng.
- Commitment được tạo không nhất quán giữa lúc ghi và lúc kiểm tra.
- Lỗi hợp đồng thông minh hoặc lỗi xử lý giao dịch.
- Nhầm lẫn giữa giao dịch gửi thành công và giao dịch đã được xác nhận.

# CHƯƠNG 3. TRIỂN KHAI, GIAO DIỆN VÀ KIỂM THỬ BLOCKCHAIN

## 3.1. Môi trường triển khai

Thông tin môi trường đã được ghi nhận trong quá trình làm việc:

| Thành phần | Giá trị |
|---|---|
| Mạng EVM cục bộ | Chain ID 31337 |
| Mạng Ethereum Sepolia | Chain ID 11155111 |
| Hợp đồng | ElectionAuditRegistry |
| Địa chỉ hợp đồng Sepolia đã ghi nhận | 0xaf291ea976a8db7c8ea9d3942adbea52d57f48de |

Địa chỉ trên cần được đối chiếu với cấu hình triển khai và trang explorer tại thời điểm nộp báo cáo. Không sử dụng địa chỉ này để truy vấn trên Local EVM hoặc một mạng khác.

## 3.2. Hợp đồng ElectionAuditRegistry

Hợp đồng ElectionAuditRegistry là điểm tiếp nhận và truy vấn dữ liệu audit/commitment của đề tài. Ứng dụng cần cấu hình đúng:

- RPC URL của mạng mục tiêu.
- Chain ID.
- Địa chỉ hợp đồng.
- ABI tương ứng với phiên bản hợp đồng đã triển khai.
- Tài khoản ký giao dịch và khóa ký được quản lý an toàn.

Các giá trị bí mật như private key, mnemonic hoặc API key không được đưa vào báo cáo, mã nguồn công khai hay ảnh chụp màn hình.

## 3.3. Cấu hình vận hành

Các cấu hình Blockchain phải được đặt trong biến môi trường hoặc hệ thống quản lý bí mật phù hợp. Các tên biến cấu hình đã được sử dụng trong quá trình vận hành:

- AUDIT_RPC_URL
- CHAIN_ID
- CONTRACT_ADDRESS
- CODE_HASH

Không đưa giá trị bí mật hoặc URL có chứa token truy cập vào tài liệu công khai. Cần kiểm tra đầy đủ cấu hình trước khi bật worker đồng bộ/đối chiếu audit. Nếu thiếu cấu hình, worker có thể bị vô hiệu hóa; khi đó không được kết luận chức năng đối chiếu tự động đang hoạt động.

## 3.4. Giao diện hệ thống E-Voting

*Phần này sử dụng ảnh chụp thực tế từ hệ thống E-Voting. Không dùng ảnh minh họa trên mạng hoặc ảnh dựng để thay thế kết quả chạy thật.*

### 3.4.1. Giao diện quản trị

Giao diện quản trị hỗ trợ người quản trị theo dõi và thao tác với các chức năng quản lý của hệ thống. Có thể trình bày các màn hình Dashboard, danh sách cuộc bầu cử, quản lý ứng viên và khu vực báo cáo/kiểm toán.

**[Chèn Hình 3.1: Giao diện Dashboard quản trị]**

**[Chèn Hình 3.2: Giao diện quản lý cuộc bầu cử]**

**[Chèn Hình 3.3: Giao diện quản lý ứng viên]**

### 3.4.2. Giao diện sinh viên

Giao diện sinh viên phục vụ việc xem các cuộc bầu cử đủ điều kiện tham gia và thực hiện bỏ phiếu theo trạng thái, quy tắc của hệ thống.

**[Chèn Hình 3.4: Giao diện danh sách cuộc bầu cử dành cho sinh viên]**

**[Chèn Hình 3.5: Giao diện thực hiện bỏ phiếu]**

### 3.4.3. Giao diện báo cáo và kiểm toán Blockchain

Khu vực báo cáo/kiểm toán Blockchain giúp quản trị viên theo dõi thông tin mạng, hợp đồng và lịch sử ghi nhận Commitment/Audit. Khi chụp ảnh cần thể hiện rõ môi trường đang kiểm tra, tránh nhầm lẫn giữa Local EVM và Sepolia.

**[Chèn Hình 3.6: Giao diện báo cáo/kiểm toán Blockchain]**

**[Chèn Hình 3.7: Giao diện lịch sử ghi nhận Commitment]**

## 3.5. Kiểm tra Commitment trên Sepolia

Trong quá trình kiểm tra đã ghi nhận một commitment thử nghiệm được gửi và truy vấn lại thành công. Kết quả được ghi nhận gồm:

- Mạng kiểm tra: Ethereum Sepolia.
- Chain ID: 11155111.
- Trạng thái truy vấn: **exists: true**.
- Trạng thái xác nhận được ghi nhận: **confirmed: true**.
- Block được ghi nhận: **12424055**.
- Transaction hash trong ghi chú kiểm thử hiện chỉ có dạng rút gọn: **0xff2e4e7a...e41e0a93**.

**Lưu ý minh chứng:** cần bổ sung transaction hash đầy đủ và đường dẫn giao dịch trên Sepolia Explorer trước khi nộp báo cáo. Không dùng hash rút gọn làm minh chứng giao dịch chính thức.

Kết quả trên xác nhận phạm vi kiểm tra commitment thử nghiệm đã gửi và đọc lại được. Kết quả này không tự chứng minh toàn bộ quy trình nghiệp vụ từ giao diện quản trị đến Backend, cơ sở dữ liệu và Sepolia đã được kiểm thử đầu-cuối hoàn chỉnh.

**[Chèn Hình 3.8: Thông tin mạng Sepolia và hợp đồng ElectionAuditRegistry]**

**[Chèn Hình 3.9: Giao dịch Commitment đã xác nhận trên Sepolia Explorer]**

**[Chèn Hình 3.10: Kết quả truy vấn Commitment]**

## 3.6. Phân biệt Local EVM và Sepolia

| Tiêu chí | Local EVM | Sepolia |
|---|---|---|
| Chain ID | 31337 | 11155111 |
| Phạm vi | Kiểm thử cục bộ | Testnet công khai |
| Dữ liệu | Môi trường phát triển | Dữ liệu trên mạng thử nghiệm |
| Explorer công khai | Không mặc định có | Có thể tra cứu bằng Sepolia Explorer |
| Giá trị ETH | ETH thử nghiệm cục bộ | Sepolia ETH thử nghiệm |

Khi trang quản trị hiển thị lịch sử neo hoặc commitment, cần kiểm tra nguồn dữ liệu và mạng tương ứng. Việc có lịch sử ở một môi trường không đồng nghĩa commitment đã tồn tại trên môi trường còn lại.

## 3.7. Kiểm thử và đánh giá

### 3.7.1. Mục tiêu kiểm thử

- Kiểm tra kết nối đúng mạng EVM.
- Kiểm tra khả năng tương tác với hợp đồng.
- Kiểm tra việc gửi commitment.
- Kiểm tra khả năng truy vấn commitment đã ghi nhận.
- Phân biệt trạng thái giao dịch và trạng thái dữ liệu hợp đồng.
- Kiểm tra việc cấu hình sai mạng hoặc thiếu cấu hình.

### 3.7.2. Bảng kiểm thử

| STT | Nội dung | Kết quả ghi nhận | Ghi chú |
|---:|---|---|---|
| 1 | Xác định Local EVM | Đã ghi nhận Chain ID 31337 | Môi trường cục bộ |
| 2 | Xác định Sepolia | Đã ghi nhận Chain ID 11155111 | Testnet |
| 3 | Nhận diện hợp đồng | Đã ghi nhận ElectionAuditRegistry | Cần đối chiếu ABI/địa chỉ khi chạy |
| 4 | Gửi commitment thử nghiệm | Đã ghi nhận có lần gửi thành công | Bổ sung transaction hash đầy đủ |
| 5 | Truy vấn commitment | Đã ghi nhận exists: true | Commitment thử nghiệm |
| 6 | Trạng thái xác nhận | Đã ghi nhận confirmed: true | Block 12424055 |
| 7 | Kiểm thử toàn bộ luồng từ UI đến Sepolia | Chưa đủ minh chứng trong thông tin hiện có | Cần bổ sung video/log/ảnh chụp |
| 8 | Đối chiếu tự động định kỳ | Chưa đủ minh chứng đang hoạt động | Cần xác nhận cấu hình worker |

### 3.7.3. Đánh giá kết quả

Kết quả đã ghi nhận cho thấy đề tài có thể kết nối môi trường Sepolia và thực hiện kiểm tra commitment thử nghiệm thông qua hợp đồng ElectionAuditRegistry. Việc phân biệt Chain ID giữa Local EVM và Sepolia là cần thiết để tránh truy vấn nhầm mạng.

Tuy nhiên, kiểm tra một commitment thử nghiệm không thay thế cho kiểm thử toàn bộ hệ thống. Để đánh giá hoàn chỉnh cần thực hiện thêm kiểm thử đầu-cuối, kiểm thử lỗi RPC, giao dịch thất bại, sai địa chỉ hợp đồng, sai Chain ID, thiếu gas và trường hợp dữ liệu không khớp.

# CHƯƠNG 4. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

## 4.1. Kết luận

Đề tài **“Hệ thống bỏ phiếu điện tử minh bạch (E-Voting) ứng dụng Blockchain cho bầu cử lớp, Đoàn, Hội sinh viên”** nghiên cứu và triển khai hướng tiếp cận kết hợp ứng dụng quản lý bầu cử với Blockchain. Trong kiến trúc này, hệ thống nghiệp vụ đảm nhiệm quản lý và xử lý quy trình; Blockchain được sử dụng để ghi nhận bằng chứng commitment/audit nhằm hỗ trợ kiểm tra tính toàn vẹn.

Các kết quả đã ghi nhận gồm việc phân biệt hai môi trường Local EVM và Ethereum Sepolia, xác định hợp đồng ElectionAuditRegistry và kiểm tra một commitment thử nghiệm có thể truy vấn lại trên Sepolia. Đây là cơ sở thực nghiệm cho hướng tích hợp Blockchain của đề tài.

Cần tiếp tục bổ sung minh chứng giao dịch đầy đủ và kiểm thử đầu-cuối trước khi đưa ra kết luận rộng hơn về mức độ hoàn thiện của toàn hệ thống.

## 4.2. Kết quả đạt được

- Phân tích bài toán bỏ phiếu điện tử trong phạm vi lớp, Đoàn và Hội sinh viên.
- Xây dựng định hướng kiến trúc kết hợp ứng dụng web, Backend, cơ sở dữ liệu và Blockchain.
- Tìm hiểu Ethereum, EVM, hợp đồng thông minh, hàm băm và Commitment.
- Phân biệt Local EVM (Chain ID 31337) và Ethereum Sepolia (Chain ID 11155111).
- Ghi nhận hợp đồng ElectionAuditRegistry được sử dụng cho chức năng Commitment/Audit.
- Có kết quả kiểm tra một Commitment thử nghiệm trên Sepolia với trạng thái truy vấn **exists: true**, trạng thái xác nhận được ghi nhận **confirmed: true** và block **12424055**.

Các kết quả trên phản ánh phạm vi đã có thông tin kiểm tra. Những nội dung chưa đủ minh chứng, đặc biệt là kiểm thử đầu-cuối và đối chiếu tự động định kỳ, không được xem là đã hoàn tất.

## 4.3. Hạn chế

- Kết quả kiểm thử Blockchain cần được bổ sung minh chứng đầy đủ như transaction hash và liên kết explorer.
- Chưa có đủ bằng chứng trong tài liệu hiện tại để xác nhận toàn bộ luồng từ thao tác trên giao diện đến khi dữ liệu được xác nhận trên Sepolia.
- Việc vận hành worker đối chiếu phụ thuộc cấu hình RPC, Chain ID, địa chỉ hợp đồng và mã hash hợp đồng.
- Testnet không bảo đảm các đặc tính vận hành, chi phí và độ ổn định giống Mainnet.
- Blockchain không thay thế các biện pháp bảo mật ở frontend, backend và cơ sở dữ liệu.

## 4.4. Hướng phát triển

- Hoàn thiện kiểm thử đầu-cuối từ giao diện, Backend, cơ sở dữ liệu đến hợp đồng trên Sepolia.
- Bổ sung cơ chế giám sát giao dịch, retry có kiểm soát và xử lý lỗi RPC.
- Hoàn thiện quy trình đối chiếu commitment định kỳ.
- Tăng cường quản lý khóa, phân quyền và bảo vệ dữ liệu cá nhân.
- Bổ sung tài liệu triển khai, quy trình khôi phục và hướng dẫn kiểm tra giao dịch.
- Đánh giá hiệu năng, chi phí gas và khả năng mở rộng trên môi trường thử nghiệm.


 
## 1.5. Bối cảnh ứng dụng và yêu cầu đặt ra

Trong môi trường giáo dục, các cuộc bầu chọn lớp trưởng, lớp phó, đại diện sinh viên hoặc thành viên ban cán sự thường có quy mô vừa và nhỏ. Mặc dù số lượng người tham gia không lớn như một cuộc bầu cử cấp quốc gia, quy trình vẫn cần bảo đảm các nguyên tắc cơ bản: người tham gia phải đúng đối tượng, mỗi người chỉ thực hiện quyền biểu quyết theo quy định, kết quả được tổng hợp chính xác và quá trình có thể được kiểm tra khi cần thiết.

Khi sử dụng phiếu giấy, ban tổ chức phải chuẩn bị phiếu, phát phiếu, thu phiếu, kiểm đếm và lập biên bản. Quy trình này dễ hiểu nhưng tốn thời gian, phụ thuộc vào thao tác thủ công và khó tra cứu lại nếu hồ sơ không được lưu trữ đầy đủ. Khi sử dụng biểu mẫu trực tuyến hoặc một ứng dụng web thông thường, thao tác phát phiếu và tổng hợp có thể nhanh hơn, nhưng người quản trị vẫn cần tin cậy vào hệ thống lưu trữ tập trung và quyền truy cập của người vận hành.

Đề tài tiếp cận vấn đề theo hướng kết hợp. Ứng dụng web tiếp tục đảm nhiệm những nghiệp vụ cần xử lý linh hoạt như quản lý người dùng, phân quyền, quản lý danh sách cử tri, cuộc bầu cử và ứng viên. Blockchain được bổ sung ở một phạm vi hẹp hơn: lưu bằng chứng kiểm tra nhằm hỗ trợ đối chiếu dữ liệu. Việc phân chia này tránh đưa toàn bộ dữ liệu nghiệp vụ lên chuỗi, giảm chi phí giao dịch và hạn chế việc công khai thông tin không cần thiết.

### 1.5.1. Các bên tham gia hệ thống

Có thể xác định các nhóm tác nhân chính như sau:

| Tác nhân | Vai trò | Nhu cầu chính |
|---|---|---|
| Quản trị viên | Thiết lập và quản lý cuộc bầu cử | Theo dõi trạng thái, quản lý dữ liệu, xem báo cáo |
| Sinh viên/cử tri | Tham gia bỏ phiếu khi đủ điều kiện | Xem cuộc bầu cử được phép tham gia và gửi lựa chọn |
| Backend | Xử lý nghiệp vụ và kiểm tra quyền | Bảo đảm dữ liệu hợp lệ trước khi ghi nhận |
| Blockchain service | Kết nối mạng EVM | Gửi giao dịch, theo dõi và truy vấn commitment |
| Mạng Ethereum | Thực thi giao dịch và duy trì trạng thái | Xác nhận giao dịch theo quy tắc đồng thuận |
| Người kiểm tra | Đối chiếu minh chứng | Kiểm tra transaction, block và dữ liệu commitment |

Bảng trên mô tả vai trò ở mức kiến trúc, không khẳng định mọi vai trò đều là một tài khoản độc lập trong giao diện hiện tại. Việc triển khai chi tiết cần đối chiếu với phiên bản mã nguồn và cấu hình thực tế.

### 1.5.2. Yêu cầu chức năng liên quan đến Blockchain

Từ mục tiêu của đề tài, nhóm yêu cầu phần tích hợp Blockchain cần hỗ trợ các chức năng ở mức tối thiểu:

1. Xác định mạng đang kết nối thông qua Chain ID.
2. Xác định địa chỉ hợp đồng đích và phiên bản ABI phù hợp.
3. Chuẩn bị dữ liệu commitment theo định dạng thống nhất.
4. Gửi giao dịch ghi nhận commitment.
5. Lưu lại mã giao dịch để tra cứu.
6. Theo dõi trạng thái giao dịch, bao gồm trường hợp đang chờ, thành công hoặc thất bại.
7. Truy vấn dữ liệu đã ghi nhận từ hợp đồng.
8. Hiển thị kết quả kiểm tra theo cách phân biệt rõ dữ liệu cục bộ và dữ liệu trên mạng công khai.

### 1.5.3. Yêu cầu phi chức năng

Ngoài chức năng, giải pháp cần xem xét các yêu cầu phi chức năng:

- **Bảo mật:** không để lộ khóa ký giao dịch, thông tin xác thực hoặc dữ liệu cá nhân.
- **Tính toàn vẹn:** dữ liệu đầu vào khi tạo commitment và dữ liệu khi xác minh phải tuân theo cùng một quy tắc.
- **Khả năng kiểm tra:** cần lưu mã giao dịch, Chain ID, địa chỉ hợp đồng và thời điểm thực hiện để hỗ trợ truy vết.
- **Khả năng phục hồi:** lỗi RPC hoặc lỗi mạng không được làm ứng dụng hiểu nhầm rằng giao dịch đã hoàn tất.
- **Tính dễ sử dụng:** giao diện cần giải thích trạng thái theo ngôn ngữ dễ hiểu, tránh chỉ hiển thị mã kỹ thuật.
- **Khả năng bảo trì:** cấu hình mạng và địa chỉ hợp đồng phải được quản lý tập trung, không rải rác trong mã nguồn.

## 1.6. Phương pháp thực hiện

Quá trình thực hiện đề tài được chia thành các giai đoạn. Trước hết, nhóm khảo sát quy trình bỏ phiếu và xác định các yêu cầu có liên quan đến việc kiểm tra tính toàn vẹn. Tiếp theo, nhóm tìm hiểu Blockchain, Ethereum, EVM, hợp đồng thông minh và cơ chế commitment. Trên cơ sở đó, nhóm xây dựng kiến trúc tích hợp, triển khai hợp đồng và kết nối ứng dụng với môi trường EVM.

Sau khi có thành phần tích hợp, nhóm tiến hành kiểm tra trên môi trường cục bộ trước, sau đó mới kiểm tra trên testnet. Cách tiếp cận theo từng giai đoạn giúp tách lỗi do logic ứng dụng khỏi lỗi do cấu hình mạng hoặc giao dịch. Cuối cùng, nhóm tổng hợp kết quả, ghi nhận giới hạn và đề xuất hướng phát triển.

Các phương pháp chính gồm:

- **Nghiên cứu tài liệu:** tham khảo tài liệu chính thức về Ethereum, Solidity, mạng thử nghiệm và bảo mật hợp đồng.
- **Phân tích hệ thống:** phân chia trách nhiệm giữa giao diện, Backend, cơ sở dữ liệu và Blockchain.
- **Thực nghiệm:** triển khai và tương tác với hợp đồng trên môi trường EVM.
- **Kiểm thử:** kiểm tra các tình huống bình thường, dữ liệu không hợp lệ và lỗi kết nối.
- **Đánh giá:** so sánh kết quả thu được với mục tiêu và yêu cầu ban đầu.

## 1.7. Bố cục báo cáo

Báo cáo gồm bốn chương. Chương 1 giới thiệu bối cảnh, mục tiêu, phạm vi và phương pháp thực hiện. Chương 2 trình bày cơ sở lý thuyết về Blockchain, Ethereum, hợp đồng thông minh, hash, commitment và phân tích kiến trúc tích hợp. Chương 3 mô tả môi trường triển khai, hợp đồng, cấu hình, giao diện và kết quả kiểm thử. Chương 4 tổng kết kết quả, nêu hạn chế và định hướng phát triển. Phần cuối gồm tài liệu tham khảo và phụ lục minh chứng.

# BỔ SUNG NỘI DUNG CHƯƠNG 2

## 2.10. Cơ chế đồng thuận và tính bất biến của dữ liệu

Một mạng Blockchain cần cơ chế để các nút thống nhất về trạng thái sổ cái. Ethereum hiện sử dụng Proof of Stake (PoS). Trong mô hình này, validator tham gia xác thực và đề xuất khối dựa trên cơ chế đặt cọc ETH cùng các quy tắc giao thức. Người dùng ứng dụng không cần trực tiếp vận hành validator để gửi giao dịch, nhưng cần hiểu rằng giao dịch chỉ được xem là có hiệu lực sau khi được mạng xử lý và đưa vào khối theo trạng thái xác nhận tương ứng.

Tính bất biến của Blockchain nên được hiểu là dữ liệu đã được mạng xác nhận rất khó bị thay đổi theo cách tùy tiện, chứ không phải mọi dữ liệu đều tuyệt đối không thể bị ảnh hưởng trong mọi tình huống. Tính an toàn còn phụ thuộc vào cơ chế đồng thuận, mức độ phân tán, phần mềm nút mạng và các giả định bảo mật của hệ thống.

Trong phạm vi E-Voting, đặc điểm này có ý nghĩa ở khía cạnh lưu bằng chứng. Khi commitment được ghi nhận và giao dịch đã được xác nhận, hệ thống có thể dùng thông tin trên chuỗi làm mốc đối chiếu. Nếu dữ liệu nguồn thay đổi, commitment tính toán lại có thể khác với giá trị đã ghi nhận. Tuy nhiên, Blockchain không tự xác định dữ liệu nguồn ban đầu có trung thực hay không; hệ thống vẫn phải kiểm soát quá trình tạo dữ liệu và quyền của người thao tác.

## 2.11. Tài khoản, chữ ký số và quyền gửi giao dịch

Ethereum có tài khoản do người dùng kiểm soát bằng khóa riêng và tài khoản hợp đồng được điều khiển bởi mã hợp đồng. Một giao dịch thay đổi trạng thái thường được ký bởi tài khoản gửi. Chữ ký cho phép mạng kiểm tra giao dịch có được tạo bởi chủ thể nắm giữ khóa tương ứng hay không.

Khóa riêng là thông tin đặc biệt nhạy cảm. Người có khóa riêng có thể tạo chữ ký thay mặt tài khoản đó. Vì vậy, khóa không được lưu trong mã nguồn công khai, không đưa lên GitHub và không xuất hiện trong ảnh chụp màn hình báo cáo. Với môi trường phát triển, nên sử dụng tài khoản thử nghiệm riêng và chỉ cấp lượng tài sản thử nghiệm cần thiết.

Trong ứng dụng, cần phân biệt tài khoản người dùng đăng nhập E-Voting với tài khoản ký giao dịch Blockchain. Đây là hai lớp định danh khác nhau. Tài khoản sinh viên được dùng để xác thực quyền tham gia nghiệp vụ; tài khoản ký giao dịch được dùng để gửi thao tác lên mạng EVM. Không nên mặc định rằng mỗi sinh viên phải sở hữu ví Ethereum hoặc trực tiếp trả gas, trừ khi kiến trúc thực tế được thiết kế theo mô hình đó.

## 2.12. Giao dịch ghi trạng thái và truy vấn dữ liệu

Tương tác với hợp đồng thông minh có thể chia thành hai nhóm. Nhóm thứ nhất là thao tác đọc dữ liệu, thường không làm thay đổi trạng thái và không tạo giao dịch ghi lên chuỗi khi được gọi theo cơ chế đọc. Nhóm thứ hai là thao tác ghi dữ liệu, làm thay đổi trạng thái hợp đồng và cần giao dịch được ký, gửi, xác nhận.

Sự khác biệt này ảnh hưởng trực tiếp đến thiết kế giao diện. Khi người quản trị yêu cầu xem một commitment đã tồn tại hay chưa, hệ thống có thể thực hiện truy vấn đọc. Khi hệ thống yêu cầu ghi một commitment mới, cần tạo giao dịch và theo dõi trạng thái của giao dịch đó. Không nên hiển thị cùng một thông báo “Thành công” cho cả hai thao tác nếu chưa phân biệt được kết quả.

| Tiêu chí | Đọc dữ liệu | Ghi dữ liệu |
|---|---|---|
| Thay đổi trạng thái hợp đồng | Không | Có |
| Tạo giao dịch ghi lên chuỗi | Không | Có |
| Cần chữ ký tài khoản gửi | Thông thường không | Có |
| Phát sinh gas cho thao tác on-chain | Không đối với lời gọi đọc thông thường | Có |
| Ví dụ trong đề tài | Kiểm tra commitment tồn tại | Ghi commitment mới |

## 2.13. Cấu trúc dữ liệu và nguyên tắc tạo Commitment

Commitment là giá trị được tạo ra từ dữ liệu theo một quy tắc đã xác định. Để việc đối chiếu có ý nghĩa, hai phía phải thống nhất cách biểu diễn dữ liệu trước khi băm. Ví dụ, cùng một nội dung nhưng khác thứ tự trường, khác cách mã hóa ký tự, khác định dạng ngày giờ hoặc khác quy tắc xử lý khoảng trắng có thể tạo ra đầu vào khác nhau và dẫn đến commitment khác nhau.

Một quy trình tạo commitment cần quy định tối thiểu:

1. Những trường dữ liệu nào được đưa vào đầu vào.
2. Thứ tự sắp xếp các trường.
3. Kiểu dữ liệu và cách chuyển đổi sang byte.
4. Quy tắc chuẩn hóa chuỗi và ký tự Unicode.
5. Cách biểu diễn số, ngày giờ và giá trị rỗng.
6. Thuật toán băm được sử dụng.
7. Cách lưu phiên bản quy tắc để có thể xác minh về sau.

Ví dụ minh họa ở mức khái niệm:

```text
record = normalize(fieldA, fieldB, fieldC)
commitment = HASH(encode(record))
```

Đây là mô hình minh họa nguyên tắc, không phải đoạn mã khẳng định hệ thống hiện tại đang sử dụng chính xác các trường hoặc thuật toán như trên. Khi hoàn thiện báo cáo, cần đối chiếu hàm tạo commitment trong mã nguồn để ghi đúng thuật toán, định dạng và dữ liệu đầu vào thực tế.

### 2.13.1. Vai trò của giá trị ngẫu nhiên (salt)

Trong một số thiết kế commitment, hệ thống bổ sung một giá trị ngẫu nhiên bí mật (salt) trước khi băm nhằm hạn chế việc đoán dữ liệu bằng cách thử các giá trị phổ biến. Salt cần được tạo đủ ngẫu nhiên và lưu giữ phù hợp để phục vụ xác minh. Nếu mất salt, việc tái tạo commitment có thể không thực hiện được; nếu salt bị lộ trong bối cảnh dữ liệu có ít khả năng, lợi ích bảo vệ có thể giảm.

Không được tự kết luận đề tài đã sử dụng salt nếu mã nguồn chưa xác nhận. Nội dung này được trình bày như một nguyên tắc thiết kế cần xem xét khi phát triển cơ chế commitment.

### 2.13.2. Giới hạn của hash

Hàm băm không phải là mã hóa hai chiều. Từ giá trị băm, người kiểm tra không thể giải mã trực tiếp để thu lại dữ liệu ban đầu. Tuy nhiên, với dữ liệu đầu vào có không gian giá trị nhỏ hoặc dễ đoán, đối tượng khác có thể thử nhiều khả năng rồi so sánh kết quả băm. Vì vậy, chỉ băm dữ liệu không đồng nghĩa dữ liệu đã được ẩn danh an toàn.

## 2.14. Mô hình dữ liệu phục vụ đối chiếu

Để có thể kiểm tra một bản ghi đã được ghi nhận trên Blockchain, ứng dụng nên quản lý các thông tin định danh kỹ thuật đi kèm. Tùy thiết kế thực tế, bộ thông tin có thể gồm:

| Trường thông tin | Ý nghĩa | Mục đích |
|---|---|---|
| Commitment | Giá trị cam kết | Đối chiếu dữ liệu |
| Chain ID | Mã mạng | Xác định mạng thực hiện |
| Contract address | Địa chỉ hợp đồng | Xác định hợp đồng đích |
| Transaction hash | Mã giao dịch | Tra cứu giao dịch |
| Block number | Số khối | Xác định vị trí ghi nhận |
| Transaction status | Trạng thái giao dịch | Theo dõi quá trình gửi |
| Confirmation status | Trạng thái xác nhận | Đánh giá mức độ hoàn tất |
| Created/updated time | Thời điểm ứng dụng ghi nhận | Hỗ trợ truy vết nội bộ |

Bảng này là danh sách thông tin nên quản lý khi tích hợp; không có nghĩa mọi trường đã được xác nhận tồn tại trong schema hiện tại. Khi mô tả cấu trúc triển khai chính thức cần đối chiếu model Prisma và mã nguồn Backend.

## 2.15. Phân tích lựa chọn kiến trúc kết hợp

Có ba hướng tiếp cận phổ biến khi thiết kế hệ thống có sử dụng Blockchain:

- Lưu toàn bộ dữ liệu nghiệp vụ trên Blockchain.
- Lưu toàn bộ dữ liệu trong cơ sở dữ liệu tập trung, không dùng Blockchain.
- Lưu dữ liệu nghiệp vụ ngoài chuỗi và lưu bằng chứng cần thiết trên Blockchain.

Đề tài lựa chọn hướng thứ ba. Hướng này phù hợp hơn với dữ liệu bầu cử có thông tin cá nhân và yêu cầu xử lý linh hoạt. Cơ sở dữ liệu tập trung vẫn đảm nhiệm truy vấn nghiệp vụ, còn Blockchain đóng vai trò bổ sung một lớp bằng chứng. Cách tiếp cận này giảm lượng dữ liệu phải ghi lên chuỗi và tránh công khai trực tiếp nội dung lá phiếu.

| Tiêu chí | Toàn bộ on-chain | Chỉ cơ sở dữ liệu | Kết hợp off-chain/on-chain |
|---|---|---|---|
| Chi phí ghi dữ liệu | Có thể cao | Thấp hơn | Giới hạn theo dữ liệu bằng chứng |
| Quyền riêng tư | Khó kiểm soát với mạng công khai | Phụ thuộc bảo mật máy chủ | Có thể hạn chế dữ liệu đưa lên chuỗi |
| Tốc độ xử lý nghiệp vụ | Phụ thuộc mạng và giao dịch | Chủ động tối ưu | Nghiệp vụ xử lý ngoài chuỗi |
| Khả năng đối chiếu độc lập | Có nếu thiết kế đúng | Phụ thuộc đơn vị vận hành | Có thêm bằng chứng on-chain |
| Độ phức tạp | Cao | Thấp hơn | Cao hơn hệ thống thuần tập trung |

## 2.16. Các rủi ro kiến trúc và biện pháp giảm thiểu

### 2.16.1. Rủi ro sai mạng

Ứng dụng có thể gửi giao dịch đến một mạng khác với mạng dự kiến nếu cấu hình RPC và Chain ID không đồng bộ. Biện pháp giảm thiểu là kiểm tra Chain ID khi khởi tạo kết nối, hiển thị mạng hiện tại trên trang quản trị và từ chối thao tác ghi nếu mạng không khớp cấu hình.

### 2.16.2. Rủi ro sai địa chỉ hợp đồng

Địa chỉ hợp đồng có thể bị nhập sai hoặc trỏ đến hợp đồng không tương thích ABI. Ứng dụng cần quản lý địa chỉ theo từng mạng, kiểm tra mã bytecode tại địa chỉ cấu hình và lưu thông tin phiên bản triển khai. Không dùng chung một địa chỉ cho Local EVM và Sepolia nếu chưa có căn cứ xác nhận.

### 2.16.3. Rủi ro giao dịch bị treo hoặc thất bại

RPC có thể mất kết nối, giao dịch có thể chờ lâu, hết gas hoặc bị từ chối. Giao diện cần phân biệt trạng thái chưa gửi, đang chờ, đã xác nhận và thất bại. Cơ chế thử lại phải tránh tạo nhiều bản ghi trùng lặp ngoài ý muốn.

### 2.16.4. Rủi ro lộ khóa

Khóa riêng đặt trong mã nguồn hoặc log có thể bị lộ khi đẩy repository công khai. Cần sử dụng biến môi trường, secret manager hoặc ví phần cứng trong môi trường phù hợp; giới hạn quyền truy cập; thay khóa khi có dấu hiệu lộ lọt; không gửi khóa qua tin nhắn hoặc đưa vào báo cáo.

### 2.16.5. Rủi ro dữ liệu nguồn sai

Blockchain chỉ ghi nhận dữ liệu mà ứng dụng gửi lên. Nếu dữ liệu nguồn đã sai, commitment vẫn có thể được ghi nhận bình thường. Vì vậy cần kiểm tra dữ liệu, quyền người thao tác, quy trình phê duyệt và lưu vết thay đổi trước khi tạo commitment.

# BỔ SUNG NỘI DUNG CHƯƠNG 3

## 3.8. Quy trình chuẩn bị môi trường triển khai

Việc triển khai một ứng dụng có tích hợp Blockchain cần chuẩn bị đồng thời môi trường ứng dụng và môi trường mạng. Trước khi kiểm tra, cần xác định rõ đang chạy Backend, Frontend, cơ sở dữ liệu và RPC nào. Nếu một thành phần trỏ đến Local EVM trong khi thành phần khác trỏ đến Sepolia, kết quả hiển thị có thể không thống nhất.

Quy trình chuẩn bị tổng quát:

1. Khởi động cơ sở dữ liệu và xác nhận ứng dụng có thể kết nối.
2. Khởi động Backend và kiểm tra API cơ bản.
3. Khởi động Frontend và đăng nhập bằng tài khoản kiểm thử phù hợp.
4. Khởi động hoặc xác định RPC của Local EVM nếu kiểm tra cục bộ.
5. Kiểm tra Chain ID trả về từ RPC.
6. Đối chiếu địa chỉ hợp đồng với mạng đang sử dụng.
7. Kiểm tra ABI và phiên bản hợp đồng.
8. Kiểm tra tài khoản ký giao dịch có đủ ETH thử nghiệm trên mạng tương ứng.
9. Thực hiện một thao tác đọc trước khi thử thao tác ghi.
10. Ghi lại mã giao dịch và kết quả để làm minh chứng.

Các bước trên là quy trình triển khai/kiểm tra khuyến nghị. Khi trình bày kết quả thực hiện, chỉ đánh dấu hoàn thành những bước đã được chạy và có bằng chứng.

## 3.9. Quy trình triển khai hợp đồng thông minh

Triển khai hợp đồng thông minh cần được thực hiện cẩn thận vì địa chỉ hợp đồng phụ thuộc mạng và giao dịch triển khai. Một quy trình thông thường gồm:

- Chuẩn bị mã nguồn hợp đồng và cấu hình compiler.
- Cài đặt các thư viện phụ thuộc đúng phiên bản.
- Biên dịch và kiểm tra cảnh báo.
- Chạy unit test trên mạng cục bộ.
- Kiểm tra các điều kiện truy cập và trường hợp dữ liệu không hợp lệ.
- Chuẩn bị RPC, tài khoản triển khai và số dư test ETH.
- Thực hiện giao dịch triển khai lên testnet.
- Lưu transaction hash triển khai, địa chỉ hợp đồng và Chain ID.
- Xác minh mã nguồn hợp đồng nếu quy trình và công cụ hỗ trợ.
- Cập nhật cấu hình ứng dụng để trỏ đến đúng địa chỉ trên đúng mạng.

Địa chỉ hợp đồng Sepolia được ghi nhận trong quá trình thực hiện đề tài là `0xaf291ea976a8db7c8ea9d3942adbea52d57f48de`. Trước khi nộp, cần mở explorer và đối chiếu địa chỉ, mã hợp đồng, giao dịch triển khai và mạng. Nếu hợp đồng được triển khai lại, phải cập nhật địa chỉ mới và không trộn minh chứng giữa hai phiên bản.

## 3.10. Quy trình gửi giao dịch và theo dõi trạng thái

Một thao tác ghi commitment không nên được xem là hoàn tất ngay sau khi Backend nhận được yêu cầu. Có nhiều giai đoạn khác nhau:

| Giai đoạn | Diễn giải | Thông tin nên lưu |
|---|---|---|
| Khởi tạo | Ứng dụng chuẩn bị dữ liệu và tham số | Mã nghiệp vụ, thời điểm |
| Ký/gửi | Giao dịch được ký và phát tới RPC | Transaction hash nếu đã có |
| Chờ xử lý | Giao dịch đang chờ được đưa vào khối | Trạng thái pending |
| Được đưa vào khối | Giao dịch có block chứa nó | Block number |
| Xác nhận | Mạng đạt mức xác nhận theo tiêu chí ứng dụng | Confirmation status |
| Đối chiếu | Ứng dụng đọc lại dữ liệu từ hợp đồng | Kết quả exists và dữ liệu trả về |

Nếu RPC trả về lỗi sau khi giao dịch có thể đã được phát đi, ứng dụng cần kiểm tra transaction hash hoặc trạng thái trước khi gửi lại. Gửi lặp một thao tác ghi có thể tạo ra bản ghi trùng nếu hợp đồng không có cơ chế chống trùng. Do đó, thiết kế idempotency ở lớp ứng dụng và kiểm tra trạng thái on-chain là những vấn đề cần được xem xét.

## 3.11. Quy trình truy vấn và xác minh commitment

Khi cần xác minh, hệ thống cần xác định đúng mạng và hợp đồng trước khi truy vấn. Sau đó, ứng dụng sử dụng giá trị định danh hoặc commitment để gọi hàm đọc tương ứng. Kết quả cần được so sánh với dữ liệu ứng dụng đang quản lý.

Quy trình khái quát:

1. Lấy thông tin mạng và hợp đồng đã dùng khi ghi.
2. Kiểm tra Chain ID hiện tại có khớp hay không.
3. Chuẩn hóa dữ liệu đầu vào theo đúng phiên bản quy tắc tạo commitment.
4. Tính lại commitment nếu quy trình xác minh yêu cầu.
5. Gọi hàm đọc của hợp đồng.
6. Kiểm tra bản ghi có tồn tại hay không.
7. So sánh giá trị trả về với giá trị tính toán.
8. Ghi lại kết quả, thời điểm và nguồn truy vấn.

Có thể phân loại kết quả xác minh thành ba trường hợp:

- **Khớp:** commitment truy vấn được và trùng với giá trị tính toán lại.
- **Không khớp:** bản ghi có tồn tại nhưng giá trị không khớp với dữ liệu đang kiểm tra.
- **Không đủ dữ liệu để kết luận:** không truy vấn được mạng, sai cấu hình, thiếu dữ liệu đầu vào hoặc không xác định được phiên bản quy tắc.

Không nên gộp trường hợp lỗi kết nối vào trạng thái “không tồn tại”. Một lỗi RPC không chứng minh rằng commitment không có trên Blockchain.

## 3.12. Xử lý lỗi và tình huống ngoại lệ

Trong thực tế, kết nối Blockchain có thể gặp nhiều tình huống không mong muốn. Báo cáo cần phân tích cách hệ thống nên phản ứng với các tình huống này để tránh thông báo sai cho người dùng.

| Tình huống | Nguyên nhân có thể | Cách xử lý đề xuất |
|---|---|---|
| Không kết nối được RPC | RPC lỗi, mất mạng, sai URL | Báo không thể kết nối, cho phép kiểm tra lại |
| Sai Chain ID | Cấu hình nhầm mạng | Chặn thao tác ghi và yêu cầu kiểm tra cấu hình |
| Sai địa chỉ hợp đồng | Cấu hình sai hoặc triển khai lại | Kiểm tra địa chỉ và bytecode |
| ABI không tương thích | ABI không đúng phiên bản | Đồng bộ ABI với hợp đồng đã triển khai |
| Thiếu gas | Tài khoản không đủ ETH testnet | Kiểm tra số dư và nạp test ETH |
| Giao dịch revert | Điều kiện hợp đồng không thỏa mãn | Hiển thị lỗi phù hợp, lưu thông tin giao dịch |
| Giao dịch pending lâu | Mạng hoặc phí giao dịch | Theo dõi trạng thái, không gửi lặp tùy tiện |
| Đọc dữ liệu thất bại | RPC hoặc lời gọi hợp đồng lỗi | Phân biệt lỗi truy vấn với kết quả không tồn tại |
| Commitment không khớp | Dữ liệu hoặc quy tắc chuẩn hóa khác nhau | Kiểm tra phiên bản dữ liệu và thuật toán |
| Worker bị tắt | Thiếu biến môi trường hoặc cấu hình | Hiển thị trạng thái cấu hình, không báo đã đối chiếu |

Trong quá trình vận hành dự án, đã có ghi nhận worker đối chiếu không được kích hoạt nếu thiếu các biến cấu hình như AUDIT_RPC_URL, CHAIN_ID, CONTRACT_ADDRESS và CODE_HASH. Vì vậy, khi chụp ảnh hoặc ghi nhận kết quả, cần kiểm tra worker thực sự đang hoạt động thay vì suy luận từ việc trang quản trị có hiển thị lịch sử.

## 3.13. Phân tích vai trò của giao diện trong giám sát Blockchain

Giao diện không trực tiếp tạo ra tính bất biến của Blockchain, nhưng đóng vai trò quan trọng trong việc giúp người quản trị hiểu đúng trạng thái. Nếu giao diện chỉ hiển thị một nhãn “Thành công” mà không cho biết giao dịch đã được gửi hay đã được xác nhận, người sử dụng có thể hiểu sai mức độ hoàn tất.

Một giao diện giám sát phù hợp nên cung cấp tối thiểu:

- Tên mạng và Chain ID.
- Địa chỉ hợp đồng đang được sử dụng.
- Trạng thái kết nối RPC.
- Trạng thái worker nếu có cơ chế đồng bộ nền.
- Danh sách commitment/audit record.
- Transaction hash và liên kết explorer khi có.
- Block number và trạng thái xác nhận.
- Thông báo rõ ràng khi dữ liệu chưa đủ để kết luận.

Thông tin kỹ thuật nên được trình bày theo mức độ ưu tiên. Người quản trị cần nhìn thấy kết quả tổng quát trước; các trường như transaction hash, block number và địa chỉ hợp đồng có thể được mở rộng khi cần kiểm tra sâu. Không nên hiển thị lỗi kỹ thuật dài hoặc thông tin bí mật trên màn hình thông thường.

## 3.14. Thiết kế bộ kiểm thử

Bộ kiểm thử Blockchain nên bao gồm kiểm thử đơn vị, kiểm thử tích hợp và kiểm thử trên testnet. Mỗi loại kiểm thử trả lời một câu hỏi khác nhau:

- Unit test kiểm tra logic của hợp đồng hoặc hàm xử lý độc lập.
- Integration test kiểm tra sự phối hợp giữa Backend, Blockchain service và hợp đồng.
- Testnet test kiểm tra hành vi khi tương tác với mạng công khai.
- End-to-end test kiểm tra quy trình từ thao tác giao diện đến kết quả có thể truy vấn trên mạng.

Một bộ kiểm thử chỉ chạy trên Local EVM chưa đủ để kết luận ứng dụng hoạt động ổn định trên Sepolia. Ngược lại, một giao dịch thành công trên Sepolia cũng không thay thế cho kiểm thử các nhánh lỗi và điều kiện biên.

## 3.15. Các trường hợp kiểm thử đề xuất mở rộng

| Mã | Tiền điều kiện | Thao tác | Kết quả mong đợi |
|---|---|---|---|
| TC-01 | RPC đúng mạng | Đọc Chain ID | Trả về đúng Chain ID cấu hình |
| TC-02 | RPC không hoạt động | Gọi kiểm tra kết nối | Báo lỗi kết nối, không báo dữ liệu rỗng |
| TC-03 | Địa chỉ hợp đồng hợp lệ | Đọc thông tin hợp đồng | Truy vấn được theo ABI |
| TC-04 | Địa chỉ không có bytecode | Thử gọi hợp đồng | Báo cấu hình hợp đồng không hợp lệ |
| TC-05 | Tài khoản đủ gas | Gửi commitment hợp lệ | Có transaction hash |
| TC-06 | Tài khoản thiếu gas | Gửi commitment | Báo giao dịch không thể thực hiện |
| TC-07 | Commitment đã ghi | Truy vấn lại | Trả về bản ghi tương ứng |
| TC-08 | Commitment chưa ghi | Truy vấn | Trả về không tồn tại theo kết quả hợp đồng |
| TC-09 | Dữ liệu đầu vào thay đổi | Tính lại commitment | Giá trị khác nếu đầu vào khác |
| TC-10 | Sai Chain ID | Thực hiện ghi | Bị chặn trước khi gửi giao dịch |
| TC-11 | Giao dịch pending | Làm mới trang | Không tạo giao dịch mới ngoài ý muốn |
| TC-12 | RPC tạm thời lỗi | Thử truy vấn lại | Trạng thái lỗi được phân biệt với không tồn tại |
| TC-13 | ABI sai phiên bản | Gọi hàm đọc | Báo lỗi tương thích |
| TC-14 | Worker thiếu cấu hình | Khởi động dịch vụ | Worker không chạy và có cảnh báo rõ |
| TC-15 | Giao dịch đã xác nhận | Mở explorer | Thông tin mạng, hash và block có thể đối chiếu |

Bảng này là bộ trường hợp kiểm thử đề xuất để hoàn thiện phạm vi đánh giá. Chỉ những trường hợp đã thực sự chạy mới được chuyển sang trạng thái “Đạt” trong bảng kết quả chính thức.

## 3.16. Tiêu chí đánh giá kết quả

Để đánh giá khách quan, nhóm sử dụng các tiêu chí:

1. **Đúng mạng:** ứng dụng nhận diện chính xác Chain ID.
2. **Đúng hợp đồng:** địa chỉ và ABI tương ứng với bản triển khai.
3. **Gửi giao dịch:** có transaction hash và giao dịch được mạng xử lý.
4. **Đọc dữ liệu:** có thể truy vấn lại dữ liệu đã ghi.
5. **Đối chiếu:** giá trị được truy vấn khớp với giá trị cần kiểm tra.
6. **Xử lý lỗi:** lỗi cấu hình, RPC và giao dịch được phân loại đúng.
7. **Bảo mật:** không lộ khóa và không đưa dữ liệu nhạy cảm lên chuỗi.
8. **Khả năng truy vết:** có đủ thông tin để người khác kiểm tra độc lập.

Theo thông tin kiểm thử hiện có, đề tài đã ghi nhận được việc xác định Local EVM và Sepolia, nhận diện hợp đồng ElectionAuditRegistry, gửi một commitment thử nghiệm và truy vấn lại với kết quả exists: true, confirmed: true tại block 12424055. Những tiêu chí khác cần được kiểm tra và bổ sung minh chứng trước khi đánh giá là đạt.

## 3.17. Phân tích chi phí và hiệu năng

Giao dịch ghi dữ liệu trên Blockchain tiêu tốn gas. Lượng gas phụ thuộc vào độ phức tạp của lệnh EVM, số lượng dữ liệu lưu trữ và trạng thái hiện tại của mạng. Vì vậy, không nên ghi mọi thay đổi nhỏ của ứng dụng lên chuỗi. Cần lựa chọn những sự kiện hoặc bằng chứng thực sự có giá trị kiểm tra.

Trong kiến trúc kết hợp, dữ liệu nghiệp vụ vẫn được xử lý ở cơ sở dữ liệu. Chỉ commitment hoặc dữ liệu kiểm tra cần thiết mới được gửi lên hợp đồng. Cách làm này giúp hạn chế số lượng giao dịch và giảm chi phí so với lưu toàn bộ dữ liệu trên chuỗi. Tuy nhiên, hệ thống vẫn phải tính đến độ trễ xác nhận giao dịch, giới hạn RPC và khả năng truy vấn khi mạng không ổn định.

Đề tài hiện chưa có bộ số liệu đo gas và thời gian xử lý được xác nhận trong tài liệu. Do đó, báo cáo không đưa ra con số hiệu năng giả định. Khi thực nghiệm bổ sung, nên đo ít nhất: gas used của giao dịch ghi, thời gian từ lúc gửi đến lúc được xác nhận, thời gian truy vấn đọc, số lần lỗi RPC và tỷ lệ giao dịch thành công trong một tập kiểm thử xác định.

## 3.18. Đánh giá bảo mật và quyền riêng tư

Bảo mật của một ứng dụng bỏ phiếu điện tử không thể chỉ dựa vào Blockchain. Cần bảo vệ toàn bộ chuỗi xử lý từ tài khoản đăng nhập, phân quyền, API, cơ sở dữ liệu, máy chủ, khóa ký giao dịch đến hợp đồng thông minh.

Các nguyên tắc cần áp dụng:

- Chỉ cấp quyền cần thiết cho từng vai trò.
- Kiểm tra quyền ở Backend, không chỉ ẩn nút trên giao diện.
- Xác thực dữ liệu đầu vào trước khi tạo commitment.
- Không ghi nội dung lá phiếu hoặc thông tin định danh trực tiếp lên chuỗi công khai.
- Không ghi khóa riêng, mnemonic hoặc token vào log.
- Quản lý biến môi trường riêng cho từng môi trường triển khai.
- Kiểm tra mã nguồn hợp đồng và thư viện phụ thuộc.
- Kiểm thử các hàm có quyền quản trị và các trường hợp gọi trái phép.
- Sao lưu dữ liệu nghiệp vụ và có quy trình phục hồi.
- Lưu vết thao tác quản trị để phục vụ điều tra khi cần.

Một điểm cần nhấn mạnh là commitment không tự động bảo đảm tính bí mật tuyệt đối. Nếu dữ liệu gốc có thể đoán được hoặc quy tắc tạo commitment không có biện pháp chống dò đoán, người khác có thể thử các đầu vào khả dĩ. Do đó, thiết kế dữ liệu đưa lên chuỗi phải được đánh giá riêng về quyền riêng tư.

# BỔ SUNG NỘI DUNG CHƯƠNG 4

## 4.5. Bài học kinh nghiệm

Qua quá trình nghiên cứu và triển khai, có thể rút ra một số kinh nghiệm. Thứ nhất, cần xác định rõ mục đích sử dụng Blockchain ngay từ đầu. Không nên đưa Blockchain vào hệ thống chỉ vì đây là công nghệ mới; cần chỉ ra vấn đề cụ thể mà Blockchain hỗ trợ giải quyết. Trong đề tài này, mục đích được giới hạn ở việc ghi nhận bằng chứng và hỗ trợ đối chiếu.

Thứ hai, cần phân biệt môi trường phát triển với testnet công khai. Local EVM thuận tiện cho việc thử nghiệm nhanh và kiểm soát dữ liệu, trong khi Sepolia giúp kiểm tra tương tác trên mạng công khai. Hai môi trường có Chain ID, dữ liệu và lịch sử giao dịch riêng biệt. Mọi kết quả kiểm tra phải gắn với mạng tương ứng.

Thứ ba, cần theo dõi trạng thái giao dịch theo từng giai đoạn. Việc gửi được yêu cầu đến RPC không đồng nghĩa giao dịch đã được xác nhận. Việc giao dịch được xác nhận cũng chưa tự động chứng minh dữ liệu ứng dụng đã được đối chiếu chính xác. Mỗi kết luận cần có bằng chứng tương ứng.

Thứ tư, tài liệu kỹ thuật và minh chứng phải được chuẩn bị song song với quá trình triển khai. Nếu chỉ đến cuối kỳ mới thu thập transaction hash, ảnh explorer hoặc thông tin cấu hình, nhóm có thể gặp khó khăn khi truy xuất lại đúng phiên bản và đúng mạng đã kiểm thử.

## 4.6. Khả năng áp dụng thực tế

Với phạm vi phù hợp, mô hình kết hợp ứng dụng web và Blockchain có thể được nghiên cứu cho các quy trình cần lưu vết hoặc kiểm tra tính toàn vẹn. Tuy nhiên, trước khi áp dụng thực tế trong một tổ chức, cần đánh giá quy mô người dùng, yêu cầu pháp lý, quy trình quản trị, khả năng vận hành hạ tầng và phương án bảo vệ dữ liệu cá nhân.

Đối với bầu cử có yêu cầu cao về bí mật lá phiếu, chống cưỡng ép, xác minh tư cách cử tri và kiểm toán độc lập, việc sử dụng commitment chỉ giải quyết một phần bài toán. Cần có thiết kế chuyên sâu hơn về mật mã, quản trị khóa, kiểm toán quy trình và đánh giá độc lập. Vì vậy, kết quả của đề tài nên được xem là mô hình nghiên cứu/ứng dụng trong phạm vi học tập, không phải chứng nhận rằng hệ thống đáp ứng mọi tiêu chuẩn của một cuộc bầu cử quy mô lớn.

## 4.7. Định hướng hoàn thiện theo thứ tự ưu tiên

Các công việc tiếp theo có thể sắp xếp theo thứ tự:

| Mức ưu tiên | Công việc | Mục đích |
|---|---|---|
| Cao | Xác minh transaction hash và địa chỉ hợp đồng trên Sepolia | Hoàn thiện minh chứng hiện có |
| Cao | Kiểm thử lại luồng ghi và đọc commitment | Xác nhận chức năng cốt lõi |
| Cao | Kiểm tra worker và các biến cấu hình | Tránh hiển thị trạng thái không đúng |
| Cao | Kiểm tra quyền và bảo vệ khóa ký | Giảm rủi ro bảo mật |
| Trung bình | Bổ sung xử lý retry và giao dịch trùng | Tăng độ ổn định |
| Trung bình | Bổ sung kiểm thử lỗi RPC, sai mạng và thiếu gas | Bao phủ tình huống ngoại lệ |
| Trung bình | Đo gas và độ trễ | Có số liệu đánh giá định lượng |
| Dài hạn | Đánh giá độc lập về bảo mật hợp đồng | Tăng độ tin cậy |
| Dài hạn | Nghiên cứu giải pháp bảo vệ bí mật lá phiếu nâng cao | Mở rộng khả năng ứng dụng |

# PHỤ LỤC BỔ SUNG

## PHỤ LỤC C. CHECKLIST THU THẬP MINH CHỨNG

| STT | Minh chứng | Nội dung cần nhìn thấy | Đã có/chưa |
|---:|---|---|---|
| 1 | Màn hình Dashboard | Tên hệ thống và khu vực quản trị | Cần chèn ảnh thực tế |
| 2 | Danh sách cuộc bầu cử | Trạng thái cuộc bầu cử | Cần chèn ảnh thực tế |
| 3 | Màn hình sinh viên | Danh sách cuộc bầu cử đủ điều kiện | Cần chèn ảnh thực tế |
| 4 | Màn hình bỏ phiếu | Giao diện thực hiện lựa chọn | Cần chèn ảnh thực tế |
| 5 | Màn hình Blockchain Audit | Mạng và trạng thái tích hợp | Cần chèn ảnh thực tế |
| 6 | Lịch sử commitment | Bản ghi và trạng thái | Cần chèn ảnh thực tế |
| 7 | Sepolia Explorer | Địa chỉ hợp đồng | Cần bổ sung liên kết |
| 8 | Giao dịch Sepolia | Hash đầy đủ và trạng thái | Cần bổ sung hash đầy đủ |
| 9 | Chi tiết block | Block number và thời điểm | Cần đối chiếu |
| 10 | Kết quả đọc hợp đồng | Commitment tồn tại | Đã có ghi nhận exists: true |
| 11 | Cấu hình Chain ID | 31337 hoặc 11155111 | Cần chụp theo từng môi trường |
| 12 | Log worker | Worker có khởi chạy hay không | Cần xác minh tại lần chạy |

## PHỤ LỤC D. MẪU NHẬT KÝ KIỂM THỬ

Khi thực hiện kiểm thử bổ sung, có thể sử dụng mẫu ghi nhận sau:

| Trường | Nội dung điền |
|---|---|
| Mã kiểm thử | [TC-xx] |
| Ngày và giờ | [dd/mm/yyyy hh:mm] |
| Người thực hiện | [Họ tên] |
| Môi trường | [Local EVM/Sepolia] |
| Chain ID | [Giá trị thực tế] |
| Contract address | [Địa chỉ thực tế] |
| Dữ liệu kiểm tra | [Mã định danh không nhạy cảm] |
| Transaction hash | [Hash đầy đủ hoặc không áp dụng] |
| Block number | [Giá trị thực tế] |
| Kết quả mong đợi | [Mô tả] |
| Kết quả thực tế | [Mô tả] |
| Kết luận | [Đạt/Không đạt/Chưa đủ dữ liệu] |
| Minh chứng | [Tên ảnh hoặc URL explorer] |

Không điền kết quả “Đạt” nếu chưa thực hiện kiểm thử. Nếu không có transaction hash do thao tác chỉ đọc, ghi rõ “Không áp dụng” thay vì để trống gây hiểu nhầm.

## PHỤ LỤC E. THUẬT NGỮ

| Thuật ngữ | Giải thích |
|---|---|
| Blockchain | Sổ cái phân tán lưu trữ dữ liệu theo các khối liên kết |
| Ethereum | Nền tảng Blockchain hỗ trợ hợp đồng thông minh |
| EVM | Môi trường thực thi mã hợp đồng tương thích Ethereum |
| Smart Contract | Chương trình được triển khai và thực thi trên Blockchain |
| Hash | Giá trị đầu ra của hàm băm |
| Commitment | Giá trị cam kết được tạo từ dữ liệu theo quy tắc xác định |
| Transaction | Giao dịch được ký và gửi lên mạng |
| Transaction hash | Mã định danh giao dịch |
| Block | Khối chứa các giao dịch đã được mạng xử lý |
| Gas | Đơn vị đo tài nguyên tính toán của giao dịch |
| RPC | Giao thức để ứng dụng gửi yêu cầu đến nút mạng |
| Chain ID | Mã định danh mạng Blockchain |
| ABI | Giao diện nhị phân ứng dụng mô tả cách tương tác với hợp đồng |
| Sepolia | Mạng thử nghiệm Ethereum dành cho phát triển ứng dụng |
| Local EVM | Mạng EVM chạy cục bộ phục vụ phát triển và kiểm thử |
| Validator | Thành phần tham gia xác thực và duy trì đồng thuận |
| Private key | Khóa riêng dùng để tạo chữ ký số |
| Explorer | Công cụ tra cứu giao dịch, khối và hợp đồng trên Blockchain |
| Off-chain | Dữ liệu hoặc xử lý diễn ra ngoài Blockchain |
| On-chain | Dữ liệu hoặc thao tác được ghi nhận trên Blockchain |

## PHỤ LỤC F. HƯỚNG DẪN ĐỌC MINH CHỨNG TRÊN EXPLORER

Khi mở trang giao dịch trên Sepolia Explorer, cần kiểm tra tối thiểu các thông tin sau:

1. Mạng đang truy cập phải là Sepolia, không phải Ethereum Mainnet hoặc một testnet khác.
2. Transaction hash phải trùng với hash được ứng dụng ghi nhận.
3. Trạng thái giao dịch phải thể hiện giao dịch thành công nếu báo cáo kết luận đã ghi nhận thành công.
4. Block number phải trùng với thông tin ghi nhận trong kết quả kiểm thử.
5. Địa chỉ To phải là địa chỉ hợp đồng dự kiến, nếu giao dịch gọi trực tiếp hợp đồng.
6. Thời điểm giao dịch cần phù hợp với nhật ký kiểm thử.
7. Nếu cần kiểm tra dữ liệu sự kiện, xem phần Logs hoặc dữ liệu giao dịch theo khả năng hiển thị của explorer.

Một ảnh explorer chỉ chứng minh thông tin được hiển thị cho giao dịch cụ thể. Để chứng minh dữ liệu commitment được lưu và truy vấn đúng, cần kết hợp ảnh giao dịch với kết quả đọc từ hợp đồng hoặc công cụ kiểm tra tương ứng.

## PHỤ LỤC G. QUY TẮC TRÌNH BÀY BẢN WORD

Để chuyển báo cáo Markdown thành tài liệu Word có độ dài khoảng 30 trang, đề xuất sử dụng các thiết lập thống nhất:

- Khổ giấy A4.
- Font Times New Roman, cỡ chữ 13.
- Giãn dòng 1,5 lines.
- Căn đều hai lề đối với nội dung đoạn văn.
- Lề trái khoảng 3–3,5 cm; lề phải khoảng 2 cm; lề trên và dưới khoảng 2–2,5 cm, điều chỉnh theo quy định của giảng viên.
- Tiêu đề chương dùng Heading 1; mục cấp hai dùng Heading 2; mục cấp ba dùng Heading 3.
- Bảng có tiêu đề phía trên và đánh số theo chương.
- Hình có chú thích phía dưới và đánh số theo chương.
- Mỗi chương nên bắt đầu ở trang mới.
- Tạo mục lục tự động và cập nhật danh mục hình, bảng sau khi hoàn tất.
- Không kéo giãn khoảng cách hoặc chèn trang trắng chỉ để đạt số trang.

Số trang cuối cùng phụ thuộc vào quy định định dạng, kích thước ảnh chụp giao diện, số bảng và cách ngắt trang. Mục tiêu khoảng 30 trang nên được xác nhận sau khi chuyển nội dung sang Word và dàn trang thực tế.

# TÀI LIỆU THAM KHẢO

[1] Ethereum.org, *Ethereum documentation*, https://ethereum.org/developers/docs/ (truy cập ngày [điền ngày]).

[2] Ethereum.org, *Smart contracts*, https://ethereum.org/developers/docs/smart-contracts/ (truy cập ngày [điền ngày]).

[3] Ethereum.org, *Sepolia testnet*, https://ethereum.org/developers/docs/networks/#sepolia (truy cập ngày [điền ngày]).

[4] Solidity Documentation, https://docs.soliditylang.org/ (truy cập ngày [điền ngày]).

[5] OpenZeppelin Contracts Documentation, https://docs.openzeppelin.com/contracts/ (truy cập ngày [điền ngày]).

[6] Hardhat Documentation, https://hardhat.org/docs (truy cập ngày [điền ngày]).

[7] Tài liệu mã nguồn và cấu hình dự án E-Voting, https://github.com/vuthithao512005/E-Voting (ghi rõ commit/phiên bản đã sử dụng khi hoàn thiện báo cáo).

[8] Ethereum.org, *Ethereum proof-of-stake*, https://ethereum.org/developers/docs/consensus-mechanisms/pos/.

[9] Ethereum.org, *Transactions*, https://ethereum.org/developers/docs/transactions/.

[10] Ethereum.org, *Networks*, https://ethereum.org/developers/docs/networks/.

[11] Ethereum.org, *Smart contract security*, https://ethereum.org/developers/docs/smart-contracts/security/.

[12] Ethereum.org, *Testing smart contracts*, https://ethereum.org/developers/docs/smart-contracts/testing/.

[13] OpenZeppelin, *Connecting to public test networks*, https://docs.openzeppelin.com/contracts/5.x/learn/connecting-to-public-test-networks.

# PHỤ LỤC

## PHỤ LỤC A. MINH CHỨNG CẦN BỔ SUNG

1. Ảnh cấu hình mạng Sepolia, trong đó không để lộ private key, mnemonic hoặc token.
2. Ảnh hoặc trang explorer thể hiện địa chỉ hợp đồng ElectionAuditRegistry trên Sepolia.
3. Transaction hash đầy đủ của giao dịch Commitment thử nghiệm.
4. Ảnh trang explorer thể hiện giao dịch đã được xác nhận, block và trạng thái.
5. Ảnh kết quả truy vấn Commitment với exists: true.
6. Ảnh cấu hình Local EVM thể hiện Chain ID 31337.
7. Ảnh giao diện E-Voting thể hiện phần trạng thái Blockchain/Audit.
8. Nếu có kiểm thử đầu-cuối, bổ sung log hoặc video thể hiện luồng từ thao tác nghiệp vụ đến giao dịch được xác nhận.

**Nguyên tắc:** ảnh minh chứng phải lấy từ lần chạy thực tế, có thể đọc được thông tin cần kiểm tra và không chứa dữ liệu bí mật.

## PHỤ LỤC B. THÔNG TIN SINH VIÊN

| STT | Họ và tên | Mã sinh viên |
|---:|---|---|
| 1 | Vũ Thị Thảo | 23810310277 |

## GHI CHÚ HOÀN THIỆN TRƯỚC KHI NỘP

- Tự thiết kế và đặt trang bìa, phiếu chấm điểm ở trước phần Mục lục.
- Bổ sung ảnh giao diện thực tế tại các vị trí đã đánh dấu.
- Bổ sung transaction hash đầy đủ và liên kết Sepolia Explorer.
- Đối chiếu lại địa chỉ hợp đồng, Chain ID và phiên bản mã nguồn tại thời điểm kiểm thử.
- Không ghi các chức năng chưa kiểm thử thành chức năng đã hoàn thành.
- Trong Word, áp dụng Heading 1/2/3, tạo mục lục tự động, đánh số trang và cập nhật danh mục hình/bảng.
