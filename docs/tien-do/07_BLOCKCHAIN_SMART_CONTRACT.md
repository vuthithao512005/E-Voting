# 07 – Blockchain và Smart Contract

> Tài liệu nhiệm vụ độc lập – E-Voting  

### 3.7. Blockchain và Smart Contract

**Mục tiêu:** nghiên cứu khả năng ghi nhận bằng chứng kiểm toán của cuộc bầu cử trên blockchain; không thay thế cơ sở dữ liệu nghiệp vụ nếu chưa có thiết kế rõ ràng.

**Các việc cần làm:** xác định dữ liệu nào được ghi on-chain (ưu tiên hash/bằng chứng, không đưa dữ liệu cá nhân hoặc lá phiếu định danh lên public chain); thiết kế contract; kiểm thử trạng thái và quyền gọi; tích hợp backend; mô tả giới hạn chi phí, quyền riêng tư và khả năng khôi phục.

**Đã triển khai prototype `contracts/EVoting.sol`:**
- Deployer là owner; chỉ owner được tạo election, thêm ứng viên, cấp quyền và mở/đóng election.
- Election có trạng thái DRAFT → OPEN → CLOSED, kiểm tra thời gian bắt đầu/kết thúc.
- Chỉ voter trong danh sách đủ điều kiện được bỏ phiếu; mỗi địa chỉ chỉ bỏ một phiếu cho mỗi election.
- Candidate và tổng số phiếu được ghi on-chain; `getResults` chỉ trả kết quả khi election đã CLOSED.
- CI chạy `npx hardhat build`, `npm test` và deploy script trên mạng Hardhat mô phỏng; kết quả 21/12/2026: compile 4 Solidity files với solc 0.8.39, 3 Solidity tests + 10 Mocha tests pass.

**Giới hạn bảo mật cần nêu rõ:** đây là prototype minh bạch, **không ẩn danh**. Địa chỉ gửi transaction và `candidateId` trong calldata có thể được quan sát trên public blockchain; mapping `hasVoted`/`isEligible` cũng cho biết trạng thái tham gia/đủ điều kiện. Việc chỉ ẩn số phiếu qua hàm đọc `getCandidate` trước khi đóng không che được dữ liệu transaction/event trên chain. Không dùng contract này cho bầu cử thật hoặc dữ liệu nhạy cảm khi chưa có thiết kế commit-reveal/ZK, đánh giá bảo mật độc lập và kiểm soát khóa.

**Còn làm:** tích hợp Backend bằng ethers.js; đồng bộ định danh sinh viên với ví theo mô hình an toàn; ghi nhận contract address/transaction hash/receipt; triển khai Sepolia bằng ví test riêng sau khi có phê duyệt; kiểm thử lỗi RPC, gas và đồng bộ trạng thái. Đã có `scripts/deploy-evoting.ts`, lệnh `npm run deploy:evoting:local` cho mạng mô phỏng và `npm run deploy:evoting` cho Sepolia. CI xác nhận deployment script trên mạng mô phỏng. Chưa triển khai Sepolia hoặc tích hợp Backend được xác nhận.

## Nhật ký cập nhật
- 18/12/2026: Tách thành tài liệu riêng để liên kết trực tiếp từ bảng tiến độ.


## Chạy kiểm thử Smart Contract

Tại thư mục gốc repository:

```bash
npm ci
npx hardhat build
npm test
```

CI hiện chạy các lệnh trên với cấu hình RPC/private key giả dành riêng cho việc load cấu hình; không triển khai lên Sepolia và không sử dụng khóa thật.

## Nhật ký cập nhật

- 21/12/2026: Bổ sung kiểm thử bất biến danh sách đủ điều kiện: từ chối zero address/election không tồn tại; xác nhận cấp quyền, thu hồi và thao tác lặp lại giữ `eligibleVoterCount` chính xác. Đây là kiểm thử trên Hardhat mô phỏng, chưa phải tích hợp ví người dùng hoặc kiểm thử testnet.

- 21/12/2026: Thêm prototype `EVoting.sol`, 8 kiểm thử Mocha cho lifecycle/quyền/điều kiện bỏ phiếu và CI Hardhat; kết quả 3 Solidity + 10 Mocha tests pass. Ghi rõ giới hạn không ẩn danh và chưa tích hợp Backend.


**Lệnh triển khai:**

```bash
npm run deploy:evoting:local
```

Để triển khai Sepolia, cấu hình `SEPOLIA_RPC_URL` và `SEPOLIA_PRIVATE_KEY` trong biến môi trường của máy chạy rồi thực hiện:

```bash
npm run deploy:evoting
```

Chỉ dùng ví testnet. Ghi lại chain ID và contract address do script in ra; không đưa private key vào repository hoặc chat.
