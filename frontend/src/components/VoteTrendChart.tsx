import "./VoteTrendChart.css";

type VoteCandidate = {
  id: string;
  candidateCode: string;
  fullName: string;
  votes: number;
  percentage: number;
};

type VoteSnapshot = {
  at: string;
  votes: Record<string, number>;
};

type Props = {
  candidates: VoteCandidate[];
  timeline?: VoteSnapshot[];
  status: "OPEN" | "CLOSED" | string;
};

const SERIES_COLORS = ["#3978d4", "#169b72", "#e28a36", "#8b65c8", "#c39a25", "#d45c83", "#249ba5", "#718096"];

export default function VoteTrendChart({ candidates, timeline = [], status }: Props) {
  const sortedCandidates = [...candidates].sort((a, b) => b.votes - a.votes);
  const leader = sortedCandidates[0];
  const totalVotes = candidates.reduce((sum, candidate) => sum + candidate.votes, 0);
  const snapshots = timeline.length ? timeline : [{
    at: new Date().toISOString(),
    votes: Object.fromEntries(candidates.map(candidate => [candidate.id, candidate.votes]))
  }];
  const maxVotes = Math.max(1, ...snapshots.flatMap(point => candidates.map(candidate => point.votes[candidate.id] ?? 0)));
  const chartWidth = 900;
  const chartHeight = 250;
  const left = 54;
  const right = 20;
  const top = 18;
  const bottom = 38;
  const plotWidth = chartWidth - left - right;
  const plotHeight = chartHeight - top - bottom;
  const x = (index: number) => left + (snapshots.length <= 1 ? plotWidth / 2 : (index / (snapshots.length - 1)) * plotWidth);
  const y = (value: number) => top + plotHeight - (value / maxVotes) * plotHeight;
  const formatTime = (value: string) => new Date(value).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  const gridCount = maxVotes <= 5 ? maxVotes + 1 : 5;
  const gridValues = Array.from({ length: Math.max(2, gridCount) }, (_, index) => Math.round(maxVotes * (index / (Math.max(2, gridCount) - 1))));
  const tickCount = Math.min(7, snapshots.length);
  const tickIndexes = Array.from({ length: tickCount }, (_, index) =>
    tickCount <= 1 ? 0 : Math.round(index * (snapshots.length - 1) / (tickCount - 1))
  );

  return (
    <section className="vote-trend-card" aria-label="Biểu đồ đường diễn biến phiếu bầu">
      <header className="vote-trend-heading">
        <div className="vote-trend-heading-copy">
          <span className="vote-trend-eyebrow">BÁO CÁO BẦU CỬ</span>
          <h3>Diễn biến phiếu bầu</h3>
          <p>Theo dõi số phiếu tích lũy của từng ứng viên theo thời gian.</p>
        </div>
        <span className={`vote-trend-status ${status === "OPEN" ? "is-live" : "is-closed"}`}>
          {status === "OPEN" && <i />}
          {status === "OPEN" ? "ĐANG DIỄN RA" : "ĐÃ KẾT THÚC"}
        </span>
      </header>

      <div className="vote-trend-summary">
        <div className="vote-trend-summary-item">
          <span className="vote-trend-summary-label">Ứng viên dẫn đầu</span>
          <strong className="vote-trend-leader">{leader ? leader.fullName : "Chưa có dữ liệu"}</strong>
          <small>{leader ? `${leader.votes.toLocaleString("vi-VN")} phiếu bầu` : "Chưa ghi nhận phiếu"}</small>
        </div>
        <div className="vote-trend-summary-item">
          <span className="vote-trend-summary-label">Tổng số phiếu</span>
          <strong className="vote-trend-total">{totalVotes.toLocaleString("vi-VN")}</strong>
          <small>Phiếu đã ghi nhận</small>
        </div>
      </div>

      <div className="vote-trend-chart-heading">
        <strong>Số phiếu theo thời gian</strong>
        <span>Đơn vị: phiếu</span>
      </div>
      {candidates.length === 0 ? (
        <div className="vote-trend-empty">Chưa có dữ liệu ứng viên để hiển thị biểu đồ.</div>
      ) : (
        <>
          <div className="vote-trend-chart-wrap">
            <svg className="vote-trend-svg" viewBox={`0 0 ${chartWidth} ${chartHeight}`} role="img" aria-label="Đường biểu diễn số phiếu tích lũy của từng ứng viên">
              {gridValues.map((value, index) => {
                const gy = top + plotHeight - (index / (gridValues.length - 1)) * plotHeight;
                return (
                  <g key={index}>
                    <line x1={left} x2={chartWidth - right} y1={gy} y2={gy} className="vote-trend-grid" />
                    <text x={left - 12} y={gy + 4} textAnchor="end" className="vote-trend-axis-label">{value}</text>
                  </g>
                );
              })}
              {tickIndexes.map(index => (
                <text key={index} x={x(index)} y={chartHeight - 11} textAnchor={index === 0 ? "start" : index === snapshots.length - 1 ? "end" : "middle"} className="vote-trend-axis-label">
                  {formatTime(snapshots[index].at)}
                </text>
              ))}
              {candidates.map((candidate, candidateIndex) => {
                const color = SERIES_COLORS[candidateIndex % SERIES_COLORS.length];
                const path = snapshots.map((point, index) => `${index === 0 ? "M" : "L"} ${x(index)} ${y(point.votes[candidate.id] ?? 0)}`).join(" ");
                const last = snapshots[snapshots.length - 1];
                return (
                  <g key={candidate.id}>
                    <path d={path} fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" className="vote-trend-line" />
                    {snapshots.map((point, index) => (
                      <circle key={`${candidate.id}-${point.at}-${index}`} cx={x(index)} cy={y(point.votes[candidate.id] ?? 0)} r={index === snapshots.length - 1 ? 4.8 : 2.7} fill={color} className={`vote-trend-point ${index === snapshots.length - 1 && status === "OPEN" ? "vote-trend-point-live" : ""}`}>
                        <title>{candidate.fullName}: {point.votes[candidate.id] ?? 0} phiếu · {formatTime(point.at)}</title>
                      </circle>
                    ))}
                    <title>{candidate.fullName}: {last.votes[candidate.id] ?? candidate.votes} phiếu</title>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="vote-trend-legend" aria-label="Chú giải ứng viên">
            {candidates.map((candidate, index) => (
              <div className="vote-trend-legend-item" key={candidate.id}>
                <span className="vote-trend-legend-line" style={{ background: SERIES_COLORS[index % SERIES_COLORS.length] }} />
                <span>{candidate.fullName}</span>
              </div>
            ))}
          </div>
        </>
      )}
      {!timeline.length && candidates.length > 0 && <p className="vote-trend-note">Chưa có mốc lịch sử theo thời gian; biểu đồ đang hiển thị số phiếu hiện tại.</p>}
    </section>
  );
}
