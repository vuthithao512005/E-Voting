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

const SERIES_COLORS = ["#5b9bea", "#62bd83", "#f08b59", "#9876d7", "#e2b84e", "#e477a5", "#42aeb0", "#8b9baa"];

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
  const chartHeight = 240;
  const left = 48;
  const right = 18;
  const top = 14;
  const bottom = 34;
  const plotWidth = chartWidth - left - right;
  const plotHeight = chartHeight - top - bottom;
  const x = (index: number) => left + (snapshots.length <= 1 ? plotWidth : (index / (snapshots.length - 1)) * plotWidth);
  const y = (value: number) => top + plotHeight - (value / maxVotes) * plotHeight;
  const formatTime = (value: string) => new Date(value).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  const gridCount = maxVotes <= 6 ? maxVotes + 1 : 5;
  const gridValues = Array.from({ length: gridCount }, (_, index) => Math.round(maxVotes * (index / (gridCount - 1))));
  const tickIndexes = Array.from(new Set([0, Math.floor((snapshots.length - 1) / 4), Math.floor((snapshots.length - 1) / 2), Math.floor((3 * (snapshots.length - 1)) / 4), snapshots.length - 1]));

  return (
    <section className="vote-trend-card" aria-label="Biểu đồ đường diễn biến phiếu bầu">
      <div className="vote-trend-heading">
        <div>
          <h3>DIỄN BIẾN PHIẾU BẦU</h3>
          <p>{status === "OPEN" ? "Theo dõi số phiếu của từng ứng viên theo thời gian" : "Thống kê diễn biến phiếu bầu trong cuộc bầu cử"}</p>
        </div>
        <span className={`vote-trend-status ${status === "OPEN" ? "is-live" : "is-closed"}`}>
          {status === "OPEN" && <i />}
          {status === "OPEN" ? "LIVE" : "ĐÃ KẾT THÚC"}
        </span>
      </div>

      <div className="vote-trend-summary">
        <div className="vote-trend-summary-item">
          <span>Ứng viên dẫn đầu</span>
          <strong className="vote-trend-leader">{leader ? leader.fullName : "Chưa có dữ liệu"}</strong>
          {leader && <small>{leader.votes.toLocaleString("vi-VN")} phiếu bầu</small>}
        </div>
        <div className="vote-trend-summary-item">
          <span>Tổng số phiếu</span>
          <strong>{totalVotes.toLocaleString("vi-VN")}</strong>
          <small>Phiếu hợp lệ</small>
        </div>
      </div>

      <div className="vote-trend-chart-title">Số phiếu theo thời gian</div>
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
                <text key={index} x={x(index)} y={chartHeight - 12} textAnchor={index === 0 ? "start" : index === snapshots.length - 1 ? "end" : "middle"} className="vote-trend-axis-label">
                  {formatTime(snapshots[index].at)}
                </text>
              ))}
              {candidates.map((candidate, candidateIndex) => {
                const color = SERIES_COLORS[candidateIndex % SERIES_COLORS.length];
                const path = snapshots.map((point, index) => `${index === 0 ? "M" : "L"} ${x(index)} ${y(point.votes[candidate.id] ?? 0)}`).join(" ");
                const last = snapshots[snapshots.length - 1];
                return (
                  <g key={candidate.id}>
                    <path key={`${candidate.id}-${candidate.votes}`} d={path} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="vote-trend-line" />
                    {snapshots.map((point, index) => (
                      <circle key={`${candidate.id}-${point.at}-${index}-${index === snapshots.length - 1 ? candidate.votes : ""}`} cx={x(index)} cy={y(point.votes[candidate.id] ?? 0)} r={index === snapshots.length - 1 ? 4.5 : 2.8} fill={color} className={`vote-trend-point ${index === snapshots.length - 1 && status === "OPEN" ? "vote-trend-point-live" : ""}`}>
                        <title>{candidate.fullName}: {point.votes[candidate.id] ?? 0} phiếu · {formatTime(point.at)}</title>
                      </circle>
                    ))}
                    <title>{candidate.fullName}: {last.votes[candidate.id] ?? candidate.votes} phiếu</title>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="vote-trend-legend">
            {candidates.map((candidate, index) => (
              <div className="vote-trend-legend-item" key={candidate.id}>
                <span className="vote-trend-legend-dot" style={{ background: SERIES_COLORS[index % SERIES_COLORS.length] }} />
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
