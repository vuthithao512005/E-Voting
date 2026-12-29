# BÁO CÁO MÔN BLOCKCHAIN

> **Phần trang bìa và phiếu chấm điểm:** Sinh viên tự thiết kế và đặt trước nội dung báo cáo. File này bắt đầu từ phần Mục lục.

# MỤC LỤC

- LỜI MỞ ĐẦU
- CHƯƠNG 1. TỔNG QUAN ĐỀ TÀI
  - 1.1. Đặt vấn đề
  - 1.2. Mục tiêu
  - 1.3. Phạm vi đề tài
  - 1.4. Ý nghĩa đề tài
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
- CHƯƠNG 3. TRIỂN KHAI, GIAO DIỆN VÀ KIỂM THỬ BLOCKCHAIN
  - 3.1. Môi trường triển khai
  - 3.2. Hợp đồng ElectionAuditRegistry
  - 3.3. Cấu hình vận hành
  - 3.4. Giao diện hệ thống E-Voting
  - 3.5. Kiểm tra Commitment trên Sepolia
  - 3.6. Phân biệt Local EVM và Sepolia
  - 3.7. Kiểm thử và đánh giá
- CHƯƠNG 4. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN
  - 4.1. Kết luận
  - 4.2. Kết quả đạt được
  - 4.3. Hạn chế
  - 4.4. Hướng phát triển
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

# TÀI LIỆU THAM KHẢO

[1] Ethereum.org, *Ethereum documentation*, https://ethereum.org/developers/docs/ (truy cập ngày [điền ngày]).

[2] Ethereum.org, *Smart contracts*, https://ethereum.org/developers/docs/smart-contracts/ (truy cập ngày [điền ngày]).

[3] Ethereum.org, *Sepolia testnet*, https://ethereum.org/developers/docs/networks/#sepolia (truy cập ngày [điền ngày]).

[4] Solidity Documentation, https://docs.soliditylang.org/ (truy cập ngày [điền ngày]).

[5] OpenZeppelin Contracts Documentation, https://docs.openzeppelin.com/contracts/ (truy cập ngày [điền ngày]).

[6] Hardhat Documentation, https://hardhat.org/docs (truy cập ngày [điền ngày]).

[7] Tài liệu mã nguồn và cấu hình dự án E-Voting, https://github.com/vuthithao512005/E-Voting (ghi rõ commit/phiên bản đã sử dụng khi hoàn thiện báo cáo).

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
