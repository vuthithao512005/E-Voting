# Triển khai ElectionAuditRegistry

## 1. Chuẩn bị

- Dùng ví test riêng, không dùng ví đang giữ tài sản thật.
- Có RPC endpoint Sepolia và ETH testnet đủ để trả gas.
- Cài dependencies tại thư mục gốc bằng `npm ci`.
- Hardhat config đã khai báo mạng `sepolia` và đọc `SEPOLIA_RPC_URL` / `SEPOLIA_PRIVATE_KEY` qua config variables.

Lưu cấu hình vào Hardhat keystore:

```bash
npx hardhat keystore set SEPOLIA_RPC_URL
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

Không đưa private key vào `.env`, source code, README hoặc GitHub.

## 2. Triển khai

```bash
npm run deploy:audit-registry
```

Script `scripts/deploy-audit-registry.ts` triển khai `ElectionAuditRegistry`, đợi transaction receipt, đọc runtime bytecode và in JSON gồm:

- `chainId`
- `deployer` và `owner`
- `contractAddress`
- `runtimeCodeHash` (Keccak-256 của deployed runtime bytecode)
- `transactionHash`
- `blockNumber`

Có thể kiểm tra script mà không dùng testnet:

```bash
npm run deploy:audit-registry:local
```

Địa chỉ local chỉ có giá trị trong phiên Hardhat mô phỏng.

## 3. Chuyển quyền sang ví publisher chuyên dụng

Ngay sau deploy, owner mặc định là deployer. Với môi trường dùng lâu dài, nên chuyển quyền sang một ví publisher chuyên dụng, không dùng ví cá nhân chứa tài sản.

1. Owner hiện tại gọi `transferOwnership(publisherAddress)`.
2. Publisher wallet được chỉ định gọi `acceptOwnership()`.
3. Đọc lại `owner()` và xác nhận địa chỉ mới đã trở thành owner.

Backend chỉ chấp nhận publisher wallet hiện tại là `owner()`. Nếu owner thay đổi, cập nhật secret `AUDIT_PUBLISHER_PRIVATE_KEY` tương ứng. Không ghi private key vào log.

## 4. Cấu hình Backend

Cấu hình các biến sau trong secret manager của môi trường Backend (không commit giá trị thật):

| Biến | Giá trị |
|---|---|
| `AUDIT_RPC_URL` | RPC endpoint cùng mạng với contract |
| `AUDIT_CHAIN_ID` | Chain ID từ JSON output (Sepolia: 11155111) |
| `AUDIT_CONTRACT_ADDRESS` | `contractAddress` từ JSON output |
| `AUDIT_CONTRACT_CODE_HASH` | `runtimeCodeHash` từ JSON output |
| `AUDIT_PUBLISHER_PRIVATE_KEY` | Private key của owner/publisher hiện tại |
| `AUDIT_ENCRYPTION_KEY` | Khóa AES-256 ngẫu nhiên 32 byte, mã hóa hex 64 ký tự |
| `AUDIT_CONFIRMATIONS` | Số confirmation yêu cầu, mặc định 2 |
| `AUDIT_RECONCILE_INTERVAL_MS` | Chu kỳ worker, mặc định 60000 ms |
| `AUDIT_RECONCILE_BATCH_SIZE` | Số bản ghi PENDING và CONFIRMED được kiểm tra mỗi chu kỳ, mặc định 20 |

Sau khi cấu hình, khởi động lại Backend. Worker chỉ hoạt động khi có đủ RPC URL, chain ID, contract address và runtime code hash; API publish còn yêu cầu publisher key và AES key.

## 5. Kiểm tra sau triển khai

- Xác nhận `eth_chainId` đúng với `AUDIT_CHAIN_ID`.
- Xác nhận bytecode tại `AUDIT_CONTRACT_ADDRESS` có Keccak-256 bằng `AUDIT_CONTRACT_CODE_HASH`.
- Xác nhận `owner()` đúng bằng địa chỉ publisher.
- Tạo một election thử nghiệm đã đóng, bảo đảm số lượt tham gia khớp số phiếu và Rules Engine cho phép công bố.
- Gọi API neo từ trang Báo cáo Admin; đợi worker hoặc dùng nút đối soát.
- Kiểm tra `blockNumber` và `blockHash` của giao dịch đã xác nhận. Worker định kỳ kiểm tra lại receipt/block canonical cho cả anchor PENDING và CONFIRMED; nếu receipt biến mất sau reorg, trạng thái được hạ về PENDING để đối soát lại.
- Worker xác minh transaction phải gọi đúng `AUDIT_CONTRACT_ADDRESS` và receipt phải chứa sự kiện `CommitmentAnchored` từ đúng contract, với `electionRef` và commitment khớp dữ liệu PostgreSQL. Một transaction thành công không liên quan không được dùng để xác nhận anchor.
- Dùng nút xác minh để kiểm tra off-chain commitment và on-chain commitment.

## 6. Giới hạn an toàn

- CI chỉ chạy deploy trên Hardhat mô phỏng; chưa thực hiện deploy Sepolia thật.
- Commitment không chứng minh quy trình kiểm phiếu đúng, không cung cấp ZKP và không làm prototype bỏ phiếu hiện tại trở thành ẩn danh.
- Worker đã có logic kiểm tra canonical block hash và hạ trạng thái khi receipt biến mất, nhưng vẫn cần integration test tạo reorg thực tế trên local chain/testnet, kiểm thử RPC timeout và review threat model trước khi dùng cho môi trường thật.
- Production cần KMS/HSM hoặc secret manager phù hợp để bảo vệ publisher key và AES key; phải có quy trình backup/rotation.


## Cập nhật 22/12/2026 – Kiểm tra cấu hình môi trường
- Backend env schema từ chối CORS wildcard/path; production chỉ chấp nhận HTTPS origins.
- Audit Reader yêu cầu đủ 4 biến RPC/chain/address/code hash; Publisher yêu cầu thêm private key và AES key.
- CI #623 PASS 5/5, bao gồm env schema tests và Audit Integration với cấu hình đầy đủ.

## Cổng an toàn cho workflow Sepolia

- Workflow deploy chỉ chạy job khi được dispatch từ branch `main` và người vận hành nhập chính xác `DEPLOY_AUDIT_REGISTRY_TO_SEPOLIA`.
- Job gắn với GitHub Environment `sepolia`; cần cấu hình environment secrets và reviewer/approval protection trong repository settings trước khi dùng.
- CI kiểm tra tĩnh các điều kiện main-only, confirmation, environment và chain ID 11155111; CI không tự gửi giao dịch lên Sepolia.
- Sau khi deploy, artifact lưu metadata contract, chain ID, địa chỉ, runtime code hash, transaction hash và block number. Không lưu private key hoặc RPC secret vào artifact.
- Đây là cổng giảm rủi ro thao tác nhầm, không thay thế review mã nguồn, kiểm tra địa chỉ/bytecode trên explorer và quy trình phê duyệt triển khai.

## Kiểm tra chain ID đầu vào

- Script triển khai và script xác minh đều yêu cầu `EXPECTED_CHAIN_ID` là số nguyên dương; giá trị rỗng, sai định dạng hoặc bằng 0 đều bị từ chối trước khi tiếp tục.
- Việc kiểm tra này bổ sung cho đối chiếu chain ID thực tế từ RPC và metadata, không thay thế xác minh receipt, địa chỉ contract hoặc runtime bytecode.
