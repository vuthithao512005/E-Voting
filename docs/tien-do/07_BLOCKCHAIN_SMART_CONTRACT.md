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

**Đã tích hợp ở Backend:** adapter ethers.js cho Audit Registry; API tạo neo, đối soát và xác minh commitment; worker định kỳ xử lý anchor PENDING/CONFIRMED; lưu metadata giao dịch và payload snapshot/salt được mã hóa trong PostgreSQL. CI có kiểm thử tích hợp Backend–Hardhat RPC–PostgreSQL và kiểm thử reorg local-chain. `EVoting.sol` vẫn là prototype riêng, không dùng trực tiếp để ghi lựa chọn từng cử tri lên public chain.

**Còn làm:** triển khai Sepolia bằng ví test riêng sau khi có secrets và phê duyệt; kiểm thử timeout/reorg trên testnet; hoàn thiện quản lý khóa bằng KMS/HSM hoặc secret manager; review bảo mật độc lập và đánh giá gas/vận hành. Đã có `scripts/deploy-evoting.ts`, lệnh `npm run deploy:evoting:local` cho mạng mô phỏng và `npm run deploy:evoting` cho Sepolia. Chưa triển khai Sepolia hoặc production.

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


## Thiết kế tích hợp Backend – Blockchain (ADR, bản đề xuất)

### 1. Quyết định kiến trúc

Trong giai đoạn tích hợp đầu tiên, PostgreSQL tiếp tục là nguồn dữ liệu nghiệp vụ chính (system of record). Backend xử lý đăng nhập, quyền tham gia, nhận phiếu, chống bỏ phiếu trùng, khóa dữ liệu và tính kết quả. Blockchain đóng vai trò lớp kiểm toán độc lập: ghi nhận dấu vết bất biến cho trạng thái/cuộc bầu cử và cam kết dữ liệu kết quả sau khi đóng.

Không gửi từng lá phiếu, mã sinh viên, email, JWT, địa chỉ ví gắn với danh tính hoặc danh sách cử tri lên public chain.

### 2. Vì sao chưa nối trực tiếp API bỏ phiếu vào `EVoting.vote()`

Prototype hiện tại nhận `candidateId` trong calldata và lưu địa chỉ ví gửi giao dịch trong lịch sử chain. Dữ liệu giao dịch công khai có thể cho phép quan sát lựa chọn và liên hệ hoạt động của ví; `hasVoted` và `isEligible` cũng là mapping đọc công khai. Việc ẩn số phiếu qua hàm getter trước khi đóng election không che được calldata, transaction hoặc event.

Vì vậy không dùng hàm `vote()` hiện tại để xử lý phiếu của sinh viên trong hệ thống thật và không gọi thiết kế này là bỏ phiếu ẩn danh.

### 3. Luồng tích hợp đề xuất

1. Admin tạo và cấu hình election trong Backend/PostgreSQL; backend khóa danh sách ứng viên, điều kiện và cấu hình trước khi mở.
2. Backend tạo một manifest chuẩn hóa từ metadata không định danh (mã cuộc bầu cử nội bộ ngẫu nhiên, thời gian, phiên bản quy tắc, danh sách mã ứng viên công khai). Không đưa tên/mã sinh viên, email hoặc thông tin cá nhân vào manifest.
3. Khi election đóng và kết quả đã được Rules Engine cho phép công bố, backend tạo snapshot kết quả chuẩn hóa. Tạo salt ngẫu nhiên mật mã đủ mạnh; tính commitment từ snapshot + salt theo định dạng có version/domain separation. Salt và snapshot được lưu ở Backend với quyền truy cập kiểm soát.
4. Tài khoản vận hành riêng gửi giao dịch ghi commitment lên contract audit. Contract chỉ lưu commitment `bytes32`, mã election dạng định danh ngẫu nhiên và thời điểm; không nhận ballot hoặc candidate choice.
5. Backend lưu chain ID, contract address, transaction hash, block number, commitment version và trạng thái xác nhận. Giao dịch phải có idempotency key để retry RPC không tạo bản ghi kiểm toán trùng.
6. Khi cần kiểm chứng, người có quyền nhận snapshot và salt; tự tính lại commitment và đối chiếu với giá trị trên chain. Việc công bố salt chỉ thực hiện sau khi snapshot đã được chốt và theo chính sách công bố kết quả.

### 4. Điều kiện kỹ thuật trước khi triển khai

- Chốt schema manifest/snapshot có version, quy tắc canonical JSON hoặc encoding nhị phân rõ ràng; thống nhất xử lý Unicode, số, thời gian UTC và thứ tự phần tử.
- Dùng CSPRNG tạo salt; không dùng hash trần của kết quả vì không gian kết quả nhỏ có thể bị dò vét.
- Tách ví vận hành khỏi tài khoản Admin đăng nhập; khóa ký không nằm trong source code, frontend, database plaintext hoặc log. Ưu tiên signer/KMS phù hợp môi trường triển khai.
- Cấu hình allowlist chain ID và contract address; kiểm tra bytecode/deployment trước khi ghi.
- Xử lý pending/reverted transaction, RPC timeout, confirmation depth, reorg và retry idempotent.
- Lưu audit record theo trạng thái (PENDING, CONFIRMED, FAILED) và có tác vụ đối soát; không đánh dấu hoàn tất chỉ vì RPC trả transaction hash.
- Có kiểm thử unit/integration với RPC giả lập, testnet và kiểm thử phục hồi; không dùng dữ liệu thật trên public testnet.
- Đánh giá threat model, quyền đọc snapshot/salt, lưu trữ khóa và quy trình vận hành trước khi triển khai.

### 5. Phạm vi và giới hạn

Thiết kế này tạo bằng chứng rằng snapshot kết quả được cam kết tại một thời điểm và không bị âm thầm thay đổi sau đó. Nó **không chứng minh** backend đã nhận mọi phiếu hợp lệ, không chứng minh phép đếm là đúng nếu đầu vào sai, và không tạo ra bỏ phiếu ẩn danh/ZKP. Muốn chứng minh tính hợp lệ của từng lá phiếu mà vẫn bảo vệ quyền riêng tư cần thiết kế cryptographic voting riêng (ví dụ commitment/nullifier và proof verifier), audit độc lập và bộ test bảo mật.

### 6. Trạng thái

- [x] Rà soát contract và xác định rủi ro công khai calldata/địa chỉ ví.
- [x] Chọn PostgreSQL làm nguồn nghiệp vụ trong giai đoạn tích hợp đầu tiên.
- [x] Đề xuất mô hình neo commitment kết quả có salt, không ghi từng phiếu.
- [x] Chốt schema snapshot phiên bản 1, canonical JSON, salt CSPRNG và commitment có domain separation.
- [x] Thiết kế contract audit commitment, phân quyền publisher và 7 kiểm thử Hardhat.
- [x] Bổ sung Prisma model/migration cho trạng thái neo, mã tham chiếu, commitment, transaction hash/receipt và payload xác minh được mã hóa AES-256-GCM.
- [x] Bổ sung Backend adapter ethers.js, kiểm tra chain ID, runtime bytecode hash theo allowlist, quyền owner, commitment xung đột và số confirmation.
- [x] Bổ sung API đối soát giao dịch và API xác minh commitment off-chain/on-chain snapshot/salt với dữ liệu on-chain.
- [x] Bổ sung worker định kỳ đối soát PENDING/CONFIRMED; kiểm thử RPC timeout, retry fairness và reorg trên Hardhat local.
- [ ] Kiểm thử end-to-end trên Sepolia bằng dữ liệu giả sau khi chủ repository cấu hình RPC, publisher key, contract address và phê duyệt triển khai.
- [ ] Hoàn thiện quản lý/backup/rotation khóa mã hóa và publisher key bằng KMS/HSM hoặc secret manager; thực hiện security review độc lập trước khi tuyên bố sẵn sàng production.


## Hợp đồng neo commitment kiểm toán kết quả

Đã bổ sung `contracts/ElectionAuditRegistry.sol` độc lập với prototype `EVoting.sol`.

- Chỉ địa chỉ owner được phép công bố commitment.
- Mỗi mã cuộc bầu cử opaque (`bytes32`) chỉ gắn với một commitment (`bytes32`) duy nhất.
- Gửi lại cùng commitment là thao tác idempotent; gửi commitment khác cho cùng mã tham chiếu bị từ chối, không ghi đè dữ liệu cũ.
- Từ chối mã tham chiếu zero và commitment zero.
- Event chỉ chứa mã tham chiếu opaque và commitment. Contract không nhận lá phiếu, candidate ID, mã sinh viên, địa chỉ ví cử tri hoặc salt.
- Có 7 kiểm thử Hardhat cho phân quyền, dữ liệu không hợp lệ, event, idempotency, tính bất biến và cô lập giữa các election.

**Lưu ý:** Contract không thể tự biết Backend đã đóng election hoặc Rules Engine đã cho phép công bố. Đây là trách nhiệm của Backend và quy trình vận hành. Commitment cũng không chứng minh phép kiểm phiếu đúng; salt phải được tạo bằng CSPRNG và được bảo vệ ngoài blockchain.


## Backend – neo commitment kết quả (đã tích hợp và kiểm thử local; chờ testnet)

- Endpoint quản trị `POST /api/elections/:id/audit-anchor` chỉ hoạt động khi cuộc bầu cử đã CLOSED, số lượt tham gia khớp số lá phiếu và Rules Engine cho phép công bố kết quả.
- Snapshot phiên bản 1 chỉ gồm số liệu tổng hợp và mã tham chiếu ứng viên được băm; không đưa mã sinh viên, lựa chọn từng cử tri, tên ứng viên, mã ứng viên hoặc địa chỉ ví lên Blockchain.
- Salt 32 byte được tạo bằng CSPRNG; commitment dùng Keccak-256 với domain separation. Snapshot và salt được mã hóa AES-256-GCM trước khi lưu trong PostgreSQL; không lưu salt dạng rõ.
- Backend kiểm tra chain ID, sự tồn tại và keccak256 runtime bytecode theo hash allowlist, cùng quyền owner trước khi gửi giao dịch. Chỉ chuyển trạng thái CONFIRMED sau khi transaction receipt thành công và đủ số confirmation cấu hình.
- Bản ghi lưu trạng thái PENDING/CONFIRMED/FAILED, transaction hash, block number, chain ID, contract address và runtime bytecode hash. Gửi lại cùng commitment là idempotent; không ghi đè commitment khác.
- Cấu hình RPC, publisher private key và AES key chỉ qua biến môi trường/secret manager; không commit khóa thật. Không bật publish nếu thiếu cấu hình.
- CI run #50792831213 đã pass: Backend 47/47 tests, Prisma generate/migrate/build; Frontend build; Blockchain build/test/deploy mô phỏng.
- Đã merge Backend adapter vào `main` qua PR #36. Giới hạn hiện tại: chưa chạy testnet thật; giao dịch PENDING cần bước đối soát tiếp theo; khóa AES trong biến môi trường chỉ phù hợp giai đoạn phát triển, production cần KMS/HSM hoặc cơ chế quản lý bí mật tương đương.


## Đối soát và xác minh commitment

- Admin có thể gọi `POST /api/elections/:id/audit-anchor/reconcile` để đối soát transaction hash đã lưu; worker cũng tự động chạy định kỳ trên các bản ghi PENDING và CONFIRMED khi Audit Reader được cấu hình.
- Chỉ đánh dấu CONFIRMED khi receipt thành công, registry trả đúng commitment và số confirmation đạt cấu hình.
- Receipt chưa xuất hiện hoặc chưa đủ confirmation giữ trạng thái PENDING; giao dịch revert hoặc commitment sai được đánh dấu FAILED.
- Admin có thể gọi `GET /api/elections/:id/audit-anchor/verify` để kiểm tra lại commitment từ payload snapshot + salt được mã hóa trong PostgreSQL và đối chiếu với commitment trên chain.
- API không trả snapshot hoặc salt; chỉ trả `offChainValid`, `onChainMatches` và `verified`. `verified` chỉ true khi trạng thái bản ghi là CONFIRMED và cả hai phép đối chiếu đều đúng.
- Mọi thao tác đọc chain đều kiểm tra chain ID, contract address và runtime bytecode hash theo allowlist đã lưu; không xác minh trên chain/contract khác.
- Các API trên hỗ trợ thao tác chủ động của Admin; worker định kỳ đã được tích hợp riêng. RPC timeout, retry fairness và reorg đã có unit/integration test trên Hardhat local. Vẫn cần kiểm thử Sepolia và security review trước khi dùng môi trường thật.


- PR #37 đã merge vào `main`; CI run #50793861281 thành công với Backend 48/48 tests, Frontend build và Blockchain build/test/deploy mô phỏng.


## Giao diện quản trị kiểm toán

- Trang Báo cáo hiển thị panel kiểm toán khi Admin chọn một cuộc bầu cử đã đóng.
- Admin có thể tạo/neo commitment, xem trạng thái giao dịch, đối soát PENDING và xác minh commitment off-chain/on-chain.
- Panel hiển thị metadata công khai: electionRef, commitment, chain ID, contract address, runtime code hash, transaction hash, block number và thời điểm xác nhận.
- Không hiển thị snapshot giải mã hoặc salt; không hiển thị dữ liệu lựa chọn của từng cử tri.
- Panel hỗ trợ ngôn ngữ Việt/Anh và theme sáng/tối. Nếu chưa cấu hình publisher hoặc RPC, Backend trả lỗi cấu hình và UI hiển thị thông báo.
- PR #38 đã merge vào `main`; CI run #50794563501 thành công, Backend 48/48 tests và Frontend build pass.


## Worker tự động đối soát PENDING

- Backend khởi động worker theo chu kỳ khi cấu hình đầy đủ RPC URL, chain ID, contract address và runtime bytecode hash.
- Worker đọc theo batch các anchor PENDING có transaction hash; kiểm tra chain/contract/code hash trước khi đọc receipt.
- Chỉ chuyển CONFIRMED khi receipt thành công, commitment registry khớp và đủ confirmations; giao dịch revert/commitment sai chuyển FAILED; receipt chưa có hoặc chưa đủ confirmation giữ PENDING.
- RPC lỗi và cấu hình không khớp không làm thay đổi trạng thái; worker ghi log và thử lại ở chu kỳ tiếp theo.
- Có thể cấu hình chu kỳ và batch size bằng `AUDIT_RECONCILE_INTERVAL_MS` và `AUDIT_RECONCILE_BATCH_SIZE`. Worker tự tắt nếu chưa cấu hình reader.


- PR #39 đã merge worker tự động vào `main`; CI run #50795121902 thành công với Backend 52/52 tests, Frontend build và Blockchain build/test/deploy mô phỏng.


## Script triển khai Registry

- Có script `scripts/deploy-audit-registry.ts` và lệnh deploy Sepolia/local riêng cho `ElectionAuditRegistry`.
- Script in chain ID, contract address, runtime bytecode hash, owner, transaction hash và block number để cấu hình Backend.
- CI kiểm tra deploy trên Hardhat mô phỏng; không dùng RPC hoặc private key thật.
- PR #40 đã merge vào `main`; CI run #50795630752 thành công, Backend 52/52 tests và Hardhat local deployment cho cả hai contract đều pass.
- Xem hướng dẫn từng bước tại [08_AUDIT_REGISTRY_DEPLOYMENT.md](08_AUDIT_REGISTRY_DEPLOYMENT.md).


## Theo dõi reorg và block hash canonical

- `ElectionAuditAnchor` lưu thêm `blockHash` để ghi nhận block cụ thể chứa transaction neo commitment.
- Reconciler kiểm tra `getTransactionReceipt`, sau đó lấy block theo số block và so sánh hash với `receipt.blockHash`; block không còn canonical được coi là PENDING để chờ đối soát lại.
- Worker định kỳ kiểm tra cả PENDING và CONFIRMED. Nếu receipt của một bản ghi CONFIRMED biến mất, worker hạ trạng thái về PENDING, xóa block number/hash cũ và xóa thời điểm xác nhận.
- Nếu transaction được đưa lại vào block khác, worker cập nhật block hash/number và làm mới thời điểm xác nhận sau khi đạt confirmations.
- API reconcile cho phép Admin kiểm tra lại cả bản ghi CONFIRMED; UI hiển thị block hash.
- Đã bổ sung unit tests cho tình huống receipt biến mất sau reorg và transaction được đưa lại vào block mới; hiện có integration test dùng Hardhat snapshot/revert để mô phỏng receipt biến mất, chạy worker với Prisma/PostgreSQL thật và xác minh anchor hạ về PENDING. CI #601 PASS 5/5.
- Khi chạy nhiều Backend replicas, cần distributed lock/claim để tránh các worker cùng xử lý một batch; hiện việc cập nhật trùng lặp là idempotent nhưng chưa tối ưu.


- PR #44 đã merge vào `main` (commit `cacc21b`). CI run #50801894622 thành công: Backend 56/56 tests, Frontend build và Blockchain build/test/deploy mô phỏng đều pass. Migration thêm `blockHash` đã được kiểm tra qua Prisma generate và db:deploy trong CI.


## Mô phỏng reorg trên Hardhat local chain

- Hardhat test tạo snapshot sau khi deploy Registry, gửi transaction neo commitment, xác nhận receipt và state on-chain.
- Sau đó test gọi `evm_revert` để quay lại snapshot trước transaction; receipt không còn tồn tại trên canonical local chain và commitment được khôi phục về zero.
- Đây là mô phỏng local EVM cho trường hợp transaction bị loại khỏi chain; không phải testnet reorg hoặc kiểm thử end-to-end Backend/worker/PostgreSQL.
- PR #45 đã merge vào `main` (commit `b706ef6`). CI run #50803983444 pass cả ba job Backend, Frontend và Blockchain. Đây là mô phỏng local EVM, chưa phải testnet reorg hoặc end-to-end Backend–RPC–PostgreSQL.


## Công bằng batch khi RPC tạm thời lỗi

- Worker truy vấn anchor PENDING/CONFIRMED theo `updatedAt ASC`. Nếu một anchor lỗi RPC mà không được cập nhật, nó có thể liên tục đứng đầu batch và trì hoãn các anchor khác.
- Khi lỗi RPC, worker ghi thông tin retry vào `errorMessage` với tiền tố `AUDIT_RECONCILIATION_RETRY`, không thay đổi trạng thái PENDING/CONFIRMED hoặc block metadata.
- Cập nhật bản ghi làm mới trường `updatedAt` do Prisma quản lý, giúp bản ghi lỗi tạm thời được đưa xuống sau trong batch oldest-first. Chu kỳ sau sẽ thử lại.
- Có unit test cho tình huống RPC timeout, bảo đảm trạng thái anchor được giữ nguyên và lỗi retry được lưu.
- PR #46 đã merge vào `main` (commit `9e2366e`). CI run #50806733933 thành công ở cả Backend, Frontend và Blockchain; Backend build/test, Prisma generate/migration, PostgreSQL backup/restore và request report đều pass.


## Kiểm thử tích hợp Backend – Hardhat RPC – PostgreSQL

- Bài test `backend/tests/audit-blockchain.integration.test.ts` chạy trên PostgreSQL disposable và Hardhat JSON-RPC node riêng.
- Test tạo dữ liệu lớp/sinh viên/cuộc bầu cử tạm, tạo electionRef/commitment, gọi publisher thực để gửi transaction tới `ElectionAuditRegistry`, đồng thời lưu transaction hash vào `ElectionAuditAnchor`.
- Sau khi publish, test đọc commitment trực tiếp từ contract, chạy `reconcilePendingAuditAnchors` với repository adapter dùng Prisma thật, rồi kiểm tra anchor trong PostgreSQL được cập nhật thành CONFIRMED cùng transaction hash, block number, block hash và confirmedAt.
- GitHub Actions có job độc lập `audit-integration`: khởi động PostgreSQL 16, Hardhat JSON-RPC node, deploy Registry, chạy Prisma migrations và bài test xuyên suốt.
- Khóa publisher trong job là private key mặc định công khai của Hardhat, chỉ dùng trên node local dùng một lần; không sử dụng Sepolia hoặc secret triển khai thật.
- Phạm vi hiện tại kiểm tra luồng publish/reconcile thành công. Các kịch bản RPC timeout, reorg, retry fairness vẫn được kiểm tra bằng unit test và Hardhat reorg simulation riêng; chưa thay thế kiểm thử testnet hoặc security review.
- PR #47 đã merge vào `main` (commit `e823a30`). CI run #50811944613 pass cả 4 job Backend, Frontend, Blockchain và audit-integration.


## Kiểm thử reorg xuyên Backend – Hardhat – PostgreSQL

- Mở rộng `backend/tests/audit-blockchain.integration.test.ts`: tạo snapshot Hardhat trước khi publish commitment, publish và xác nhận anchor trong PostgreSQL, sau đó gọi `evm_revert` để loại transaction khỏi local chain.
- Chạy worker thật với Prisma repository adapter; xác minh receipt biến mất khiến anchor CONFIRMED được hạ về PENDING, đồng thời xóa blockNumber, blockHash và confirmedAt cũ.
- CI audit-integration run #601 PASS; xác nhận test chạy trên PostgreSQL 16 disposable và Hardhat JSON-RPC local.
- Đây là kiểm thử reorg mô phỏng có tích hợp Backend/RPC/DB; chưa chứng minh cách xử lý mọi dạng fork/reorg trên Sepolia hoặc mainnet. Vẫn còn kiểm thử testnet, distributed lock/worker multi-replica, KMS/HSM và security review.

### Kiểm thử reorg với block thay thế trên Hardhat

- Audit integration test publish một commitment, xác nhận receipt và lưu block hash canonical vào PostgreSQL.
- Test revert Hardhat về snapshot trước giao dịch, sau đó mine block thay thế tại cùng chiều cao.
- Test truy vấn lại block canonical và xác nhận hash mới khác hash của block bị orphan; worker phải đưa anchor CONFIRMED về PENDING, xóa blockNumber/blockHash/confirmedAt để chờ đối soát lại.
- Đây là kiểm thử reorg local-chain có Backend + PostgreSQL thật trong CI, không thay thế kiểm thử Sepolia/testnet hoặc đánh giá nhiều node RPC.
## Quy trình deploy Audit Registry lên Sepolia có xác nhận thủ công

Đã thêm workflow `.github/workflows/deploy-audit-registry-sepolia.yml` để triển khai riêng `ElectionAuditRegistry`; workflow không tự chạy khi push và không triển khai prototype `EVoting.sol`.

**Chuẩn bị một lần trong GitHub Repository Settings:**
1. Tạo Environment tên `sepolia`.
2. Bật Required reviewers cho Environment để có bước phê duyệt trước khi deploy.
3. Thêm Environment secrets `SEPOLIA_RPC_URL` và `SEPOLIA_PRIVATE_KEY`. Không commit private key, không đưa key vào chat hoặc log.
4. Vào Actions → Deploy Audit Registry to Sepolia → Run workflow; nhập chính xác `DEPLOY_AUDIT_REGISTRY_TO_SEPOLIA` để xác nhận.

Workflow build contract, đặt `EXPECTED_CHAIN_ID=11155111` và từ chối deploy trước khi gửi transaction nếu RPC không phải Sepolia. Sau deploy, workflow kiểm tra chain ID, contract address và runtime code hash rồi lưu metadata JSON thành artifact. Chỉ deploy Audit Registry commitment; không deploy prototype ballot `EVoting.sol`.

**Trạng thái:** workflow đã được thêm nhưng chưa chạy Sepolia vì cần Environment secrets và phê duyệt từ chủ repository. Không ghi nhận testnet là hoàn thành cho đến khi có transaction hash, block number, contract address và xác minh Backend reader/publisher trên Sepolia.

### Gia cố xác nhận kết quả deploy Audit Registry

- Deployment script yêu cầu deployment transaction tồn tại và receipt phải có trạng thái thành công (status = 1); không chỉ dựa vào việc contract trả về địa chỉ.
- Đối chiếu địa chỉ contract trong receipt với địa chỉ instance, đọc lại chain ID sau deploy, kiểm tra runtime bytecode và xác nhận owner trùng deployer.
- Metadata xuất ra có transaction hash, receipt status và block number; workflow Sepolia kiểm tra định dạng địa chỉ deployer/owner, owner match, receipt thành công và các trường metadata trước khi upload artifact.
- CI triển khai trên Hardhat local và xác minh metadata; đây không phải bằng chứng đã deploy lên Sepolia. Việc chạy Sepolia vẫn cần Environment secrets và phê duyệt thủ công.

### Đối chiếu độc lập deployment metadata với RPC

- Bổ sung `scripts/verify-audit-registry-deployment.ts` để đọc metadata sau deploy và tự truy vấn RPC lần nữa, không chỉ tin kết quả in ra từ script triển khai.
- Verifier kiểm tra chain ID thực tế, định danh contract, transaction receipt và trạng thái thành công, contract address, block number, transaction sender, loại transaction tạo contract, runtime bytecode hash và owner on-chain.
- CI dùng một Hardhat JSON-RPC node dùng một lần để deploy rồi xác minh ở tiến trình riêng; workflow Sepolia chạy cùng verifier sau bước deploy và trước khi lưu artifact.
- Lần chạy CI đầu tiên phát hiện sai khác do Hardhat simulated network bị tạo mới giữa hai tiến trình; đã chuyển kiểm thử local sang RPC node dùng chung để tránh xác minh nhầm một chain rỗng. Chờ CI trên commit sửa lỗi xác nhận lại.
- Kiểm thử Sepolia thực tế vẫn chưa được thực hiện; cần Environment secrets và phê duyệt thủ công.
- Bổ sung test cho luồng xoay vòng publisher: chỉ owner hiện tại được đề cử, đề cử mới thay thế đề cử cũ và nominee cũ không thể nhận quyền sau khi bị thay thế.
- Workflow build được chỉnh để deployment EVoting và ElectionAuditRegistry dùng cùng Hardhat JSON-RPC node; verifier yêu cầu metadata ghi nhận receipt thành công và tự đối chiếu receipt, sender, contract address, block, runtime code hash và owner qua RPC.
- CI PR #721 ngày 23/12/2026 PASS 7/7 job: Blockchain, Frontend Node 22/24, Backend Node 22/24, Audit Integration và Browser E2E. Job Blockchain xác minh deployment trên RPC dùng chung; Audit Integration và Browser E2E đều chạy với Hardhat local/PostgreSQL dùng một lần. Đây là bằng chứng CI local, không phải triển khai Sepolia/testnet.


## Kiểm tra chain ID của Audit Registry

- Script deploy và verifier yêu cầu `EXPECTED_CHAIN_ID` là số nguyên dương; từ chối giá trị rỗng, sai định dạng hoặc bằng 0.
- Trước khi xác nhận deployment metadata, verifier tiếp tục đối chiếu chain ID cấu hình với chain ID thực tế đọc từ RPC.
- CI local Hardhat kiểm tra các trường hợp chain ID sai/0 và xác minh receipt, địa chỉ contract, runtime code hash, owner. Đây không phải bằng chứng deploy Sepolia.


## Cập nhật 24/12/2026 – Gia cố xác minh giao dịch neo (PR #120)

- Reconciler không chỉ kiểm tra commitment đang tồn tại trên Registry; nó còn truy vấn transaction theo hash đã lưu và bắt buộc transaction phải gọi đúng địa chỉ Audit Registry đang được allowlist.
- Receipt phải chứa event `CommitmentAnchored` phát ra từ đúng contract, với `electionRef` và commitment khớp dữ liệu PostgreSQL. Transaction thành công nhưng gửi đến địa chỉ khác hoặc thiếu event hợp lệ bị đánh dấu FAILED.
- Bổ sung integration test Backend + Hardhat RPC + PostgreSQL cho trường hợp transaction thành công nhưng không gọi Registry; trường hợp này không được xác nhận anchor dù commitment tương ứng đang tồn tại trên Registry.
- PR #120 đã merge vào `main` (merge commit `730776d07279c8c5f9e9f2b6c4c9f75cde1296bb`). Hai workflow CI trên commit PR đều hoàn tất thành công.
- Phạm vi xác minh giao dịch local đã được gia cố; không đồng nghĩa đã deploy Sepolia. Các cổng còn lại là testnet thật, quản lý khóa vận hành và security review độc lập.
