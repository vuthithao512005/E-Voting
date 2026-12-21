import type { CSSProperties } from "react";

export type VoteReceiptData = {
  electionTitle: string;
  receiptId: string;
  createdAt: string;
  studentCode: string;
  fullName: string;
};

type Props = {
  receipt: VoteReceiptData;
  onClose: () => void;
};

export default function VoteReceipt({ receipt, onClose }: Props) {
  return (
    <div className="vote-receipt-overlay" role="dialog" aria-modal="true" aria-labelledby="vote-receipt-title">
      <section className="vote-receipt-card">
        <div className="vote-receipt-success" aria-hidden="true">✓</div>
        <p className="vote-receipt-eyebrow">E-VOTING · BIÊN NHẬN ĐIỆN TỬ</p>
        <h2 id="vote-receipt-title">Ghi nhận bỏ phiếu thành công</h2>
        <p className="vote-receipt-note">Hệ thống đã ghi nhận lượt tham gia của bạn. Biên nhận này không hiển thị ứng viên được lựa chọn để bảo vệ tính bí mật của lá phiếu.</p>
        <dl className="vote-receipt-details">
          <div><dt>Mã biên nhận</dt><dd>{receipt.receiptId}</dd></div>
          <div><dt>Cuộc bầu cử</dt><dd>{receipt.electionTitle}</dd></div>
          <div><dt>Mã sinh viên</dt><dd>{receipt.studentCode}</dd></div>
          <div><dt>Người tham gia</dt><dd>{receipt.fullName}</dd></div>
          <div><dt>Thời điểm ghi nhận</dt><dd>{new Date(receipt.createdAt).toLocaleString("vi-VN")}</dd></div>
          <div><dt>Trạng thái</dt><dd className="vote-receipt-status">Đã ghi nhận</dd></div>
        </dl>
        <div className="vote-receipt-actions">
          <button type="button" className="secondary-button" onClick={() => window.print()}>In biên nhận</button>
          <button type="button" className="primary-button" onClick={onClose}>Hoàn tất</button>
        </div>
        <p className="vote-receipt-footnote">Lưu ý: Mã biên nhận xác nhận lượt tham gia, không phải mã tra cứu nội dung lá phiếu.</p>
      </section>
    </div>
  );
}
