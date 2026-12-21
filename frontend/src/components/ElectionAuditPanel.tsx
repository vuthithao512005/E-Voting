import { useCallback, useEffect, useRef, useState } from "react";
import "./ElectionAuditPanel.css";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/+$/, "");

type AuditStatus = "PENDING" | "CONFIRMED" | "FAILED";
type AuditAnchor = {
  status: AuditStatus;
  electionRef: string;
  commitment: string;
  chainId: string;
  contractAddress: string;
  contractCodeHash: string;
  transactionHash: string | null;
  blockNumber: string | null;
  blockHash: string | null;
  lastAttemptFailed?: boolean;
  confirmedAt?: string | null;
};
type AuditVerification = {
  offChainValid: boolean;
  onChainMatches: boolean;
  verified: boolean;
  status: AuditStatus;
  electionRef: string;
  commitment: string;
  onChainCommitment: string;
  transactionHash: string | null;
  blockNumber: string | null;
  blockHash: string | null;
};
type Props = { token: string; electionId: string; electionTitle: string; englishMode?: boolean };

const statusLabels: Record<AuditStatus, { vi: string; en: string }> = {
  PENDING: { vi: "Đang chờ xác nhận", en: "Pending confirmation" },
  CONFIRMED: { vi: "Đã xác nhận trên Blockchain", en: "Confirmed on blockchain" },
  FAILED: { vi: "Giao dịch cần kiểm tra", en: "Transaction needs review" }
};

export default function ElectionAuditPanel({ token, electionId, electionTitle, englishMode = false }: Props) {
  const [anchor, setAnchor] = useState<AuditAnchor | null>(null);
  const refreshRequestId = useRef(0);
  const currentElectionId = useRef(electionId);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<"anchor" | "reconcile" | "verify" | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [verification, setVerification] = useState<AuditVerification | null>(null);
  const t = (vi: string, en: string) => englishMode ? en : vi;

  const refresh = useCallback(async () => {
    if (!token || !electionId) return;
    const requestId = ++refreshRequestId.current;
    const requestedElectionId = electionId;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(API_URL + "/api/elections/" + electionId + "/audit-anchor", {
        headers: { Authorization: "Bearer " + token }
      });
      if (requestId !== refreshRequestId.current || currentElectionId.current !== requestedElectionId) return;
      if (response.status === 404) {
        setAnchor(null);
        return;
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Không thể tải trạng thái kiểm toán.");
      if (requestId === refreshRequestId.current && currentElectionId.current === requestedElectionId) setAnchor(data.data as AuditAnchor);
    } catch (err) {
      if (requestId === refreshRequestId.current && currentElectionId.current === requestedElectionId) {
        setError(err instanceof Error ? err.message : "Không thể tải trạng thái kiểm toán.");
      }
    } finally {
      if (requestId === refreshRequestId.current && currentElectionId.current === requestedElectionId) setLoading(false);
    }
  }, [token, electionId]);

  useEffect(() => {
    currentElectionId.current = electionId;
    refreshRequestId.current += 1;
    setAnchor(null);
    setVerification(null);
    setMessage("");
    void refresh();
  }, [refresh, electionId]);

  async function runAction(action: "anchor" | "reconcile" | "verify") {
    if (!token || !electionId) return;
    if (action === "anchor" && !window.confirm(t(
      "Thao tác này sẽ gửi commitment lên Blockchain và không thể xóa giao dịch đã xác nhận. Bạn có muốn tiếp tục?",
      "This submits a commitment to the blockchain. A confirmed transaction cannot be deleted. Continue?"
    ))) return;
    setBusy(action);
    setError("");
    setMessage("");
    try {
      const suffix = action === "verify" ? "/verify" : action === "reconcile" ? "/reconcile" : "";
      const path = API_URL + "/api/elections/" + electionId + "/audit-anchor" + suffix;
      const response = await fetch(path, {
        method: action === "verify" ? "GET" : "POST",
        headers: { Authorization: "Bearer " + token }
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok && action === "verify" && data.data && data.data.verified === false) {
        setVerification(data.data as AuditVerification);
        setMessage(data.message || t("Dữ liệu xác minh không khớp.", "Verification data does not match."));
        return;
      }
      if (!response.ok && !(action === "reconcile" && data.data?.status === "FAILED")) {
        throw new Error(data.message || "Thao tác kiểm toán không thành công.");
      }
      if (action === "verify") {
        setVerification(data.data as AuditVerification);
        setMessage(data.data?.verified
          ? t("Commitment hợp lệ và đã được xác nhận trên Blockchain.", "The commitment is valid and confirmed on blockchain.")
          : t("Đã hoàn tất đối chiếu. Hãy kiểm tra trạng thái off-chain và on-chain bên dưới.", "Verification completed. Review the off-chain and on-chain checks below."));
      } else {
        setVerification(null);
        setMessage(data.message || t("Đã cập nhật trạng thái kiểm toán.", "Audit status updated."));
        await refresh();
      }
    } catch (err) {
      if (action !== "verify") await refresh();
      setError(err instanceof Error ? err.message : "Thao tác kiểm toán không thành công.");
    } finally {
      setBusy(null);
    }
  }

  const status = anchor?.status;
  const statusLabel = status ? statusLabels[status][englishMode ? "en" : "vi"] : "";

  return <section className="panel-card election-audit-panel">
    <div className="panel-heading">
      <div>
        <h3>{t("Kiểm toán Blockchain", "Blockchain audit")}</h3>
        <p>{t("Neo mã xác thực kết quả đã chốt và đối chiếu với dữ liệu trên Blockchain.", "Anchor the finalized result commitment and compare it with blockchain data.")}</p>
      </div>
      {status && <span className={"audit-status-pill audit-status-" + status.toLowerCase()}>{statusLabel}</span>}
    </div>
    <div className="audit-election-name">{electionTitle}</div>
    {message && <div className="alert-success audit-alert">{message}</div>}
    {error && <div className="alert-error audit-alert">{error}</div>}

    {loading ? <div className="empty-state">{t("Đang tải trạng thái kiểm toán...", "Loading audit status...")}</div> : !anchor ? <>
      <p className="audit-empty-copy">{t("Chưa có commitment nào được neo cho cuộc bầu cử này.", "No commitment has been anchored for this election yet.")}</p>
      <button type="button" className="primary-button" disabled={busy !== null} onClick={() => void runAction("anchor")}>
        {busy === "anchor" ? t("Đang gửi giao dịch...", "Submitting transaction...") : t("Tạo và neo commitment", "Create and anchor commitment")}
      </button>
    </> : <>
      <div className="audit-metadata-grid">
        <div><span>{t("Mã tham chiếu", "Election reference")}</span><code>{anchor.electionRef}</code></div>
        <div><span>Commitment</span><code>{anchor.commitment}</code></div>
        <div><span>Chain ID</span><strong>{anchor.chainId}</strong></div>
        <div><span>{t("Địa chỉ Smart Contract", "Smart contract address")}</span><code>{anchor.contractAddress}</code></div>
        <div><span>{t("Hash mã chạy contract", "Runtime contract code hash")}</span><code>{anchor.contractCodeHash}</code></div>
        <div><span>Transaction hash</span><code>{anchor.transactionHash || "—"}</code></div>
        <div><span>Block number</span><strong>{anchor.blockNumber || "—"}</strong></div>
        <div><span>Block hash</span><code>{anchor.blockHash || "—"}</code></div>
        <div><span>{t("Thời điểm xác nhận", "Confirmed at")}</span><strong>{anchor.confirmedAt ? new Date(anchor.confirmedAt).toLocaleString(englishMode ? "en-US" : "vi-VN") : "—"}</strong></div>
      </div>
      <div className="audit-actions">
        {(status === "FAILED" || (status === "PENDING" && !anchor.transactionHash)) && <button type="button" className="primary-button" disabled={busy !== null} onClick={() => void runAction("anchor")}>
          {busy === "anchor" ? t("Đang gửi...", "Submitting...") : status === "FAILED" ? t("Thử neo lại", "Retry anchoring") : t("Gửi commitment", "Submit commitment")}
        </button>}
        {status === "PENDING" && anchor.transactionHash && <button type="button" className="secondary-button" disabled={busy !== null} onClick={() => void runAction("reconcile")}>
          {busy === "reconcile" ? t("Đang đối soát...", "Reconciling...") : t("Đối soát giao dịch", "Reconcile transaction")}
        </button>}
        <button type="button" className="secondary-button" disabled={busy !== null} onClick={() => void runAction("verify")}>
          {busy === "verify" ? t("Đang xác minh...", "Verifying...") : t("Xác minh commitment", "Verify commitment")}
        </button>
        <button type="button" className="secondary-button" disabled={busy !== null || loading} onClick={() => void refresh()}>{t("Làm mới", "Refresh")}</button>
      </div>
      {verification && <div className="audit-verification-result">
        <strong>{t("Kết quả đối chiếu", "Verification result")}</strong>
        <div className="audit-check-row">
          <span>{t("Snapshot + salt khớp commitment đã lưu", "Snapshot + salt match stored commitment")}</span>
          <b className={verification.offChainValid ? "audit-check-pass" : "audit-check-fail"}>{verification.offChainValid ? t("Đạt", "Pass") : t("Không đạt", "Fail")}</b>
        </div>
        <div className="audit-check-row">
          <span>{t("Commitment trên Blockchain khớp", "On-chain commitment matches")}</span>
          <b className={verification.onChainMatches ? "audit-check-pass" : "audit-check-fail"}>{verification.onChainMatches ? t("Đạt", "Pass") : t("Không đạt", "Fail")}</b>
        </div>
        <div className="audit-check-row">
          <span>{t("Đã xác nhận đủ điều kiện", "Confirmation status")}</span>
          <b className={verification.verified ? "audit-check-pass" : "audit-check-fail"}>{verification.verified ? t("Đã xác minh", "Verified") : t("Chưa xác minh", "Not verified")}</b>
        </div>
        <small>{t("Snapshot và salt không được hiển thị trên giao diện. Kết quả này chỉ xác nhận tính nhất quán của commitment, không chứng minh toàn bộ quá trình kiểm phiếu chính xác hoặc ẩn danh.", "The snapshot and salt are not displayed. This check confirms commitment consistency; it does not prove the entire tally process is correct or anonymous.")}</small>
      </div>}
    </>}
    <p className="muted-note audit-privacy-note">{t("Không lưu lá phiếu, mã sinh viên hoặc lựa chọn từng cử tri lên Blockchain. Không hiển thị salt hoặc dữ liệu giải mã trong giao diện.", "Individual ballots, student IDs and voter choices are not written to the blockchain. Salt and decrypted verification data are never shown in this interface.")}</p>
  </section>;
}
