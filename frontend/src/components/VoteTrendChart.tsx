import { useEffect, useRef } from "react";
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

const SERIES_COLORS = ["#6366f1", "#06b6d4", "#f59e0b", "#ec4899", "#22c55e", "#f97316", "#8b5cf6", "#14b8a6"];

export default function VoteTrendChart({ candidates, timeline = [], status }: Props) {
  const previousLastVotes = useRef<Record<string, number>>({});
  const snapshots = timeline.length ? timeline : [{
    at: new Date().toISOString(),
    votes: Object.fromEntries(candidates.map(candidate => [candidate.id, candidate.votes]))
  }];
  const maxVotes = Math.max(1, ...snapshots.flatMap(point => candidates.map(candidate => point.votes[candidate.id] ?? 0)));
  const chartWidth = 760;
  const chartHeight = 280;
  const left = 54;
  const right = 18;
  const top = 18;
  const bottom = 42;
  const plotWidth = chartWidth - left - right;
  const plotHeight = chartHeight - top - bottom;
  const x = (index: number) => left + (snapshots.length <= 1 ? plotWidth : (index / (snapshots.length - 1)) * plotWidth);
  const y = (value: number) => top + plotHeight - (value / maxVotes) * plotHeight;
  const formatTime = (value: string) => new Date(value).toLocaleString("vi-VN", {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"
  });
  const gridValues = Array.from({ length: 5 }, (_, index) => Math.ceil(maxVotes * (index / 4)));
  const latestVotes = Object.fromEntries(candidates.map(candidate => [candidate.id, candidate.votes]));
  useEffect(() => {
    previousLastVotes.current = latestVotes;
  }, [timeline, candidates]);

  return (
    <section className="vote-trend-card" aria-label="Biểu đồ đường diễn biến phiếu bầu">
      <div className="vote-trend-heading">
        <div>
          <h3>Diễn biến phiếu bầu theo thời gian</h3>
          <p>{status === "OPEN" ? "Cập nhật trực tiếp mỗi 5 giây · Mỗi đường biểu diễn một ứng viên" : "Lịch sử phiếu bầu được tổng hợp từ thời điểm ghi nhận từng lá phiếu"}</p>
        </div>
        <span className={`vote-trend-status ${status === "OPEN" ? "is-live" : "is-closed"}`}>
          <i />{status === "OPEN" ? "ĐANG TRỰC TIẾP" : "ĐÃ KẾT THÚC"}
        </span>
      </div>

      <div className="vote-trend-chart-wrap">
        <svg className="vote-trend-svg" viewBox={`0 0 ${chartWidth} ${chartHeight}`} role="img" aria-label="Đường biểu diễn số phiếu tích lũy của từng ứng viên">
          {gridValues.map((value, index) => {
            const gy = top + plotHeight - (index / 4) * plotHeight;
            return (
              <g key={index}>
                <line x1={left} x2={chartWidth - right} y1={gy} y2={gy} className="vote-trend-grid" />
                <text x={left - 12} y={gy + 4} textAnchor="end" className="vote-trend-axis-label">{value}</text>
              </g>
            );
          })}
          <line x1={left} x2={left} y1={top} y2={top + plotHeight} className="vote-trend-axis" />
          <line x1={left} x2={chartWidth - right} y1={top + plotHeight} y2={top + plotHeight} className="vote-trend-axis" />
          {snapshots.filter((_, index) => index === 0 || index === snapshots.length - 1 || index === Math.floor((snapshots.length - 1) / 2)).map((point, index) => {
            const originalIndex = snapshots.indexOf(point);
            return <text key={`${point.at}-${index}`} x={x(originalIndex)} y={chartHeight - 12} textAnchor={originalIndex === 0 ? "start" : originalIndex === snapshots.length - 1 ? "end" : "middle"} className="vote-trend-axis-label">{formatTime(point.at)}</text>;
          })}
          {candidates.map((candidate, candidateIndex) => {
            const color = SERIES_COLORS[candidateIndex % SERIES_COLORS.length];
            const path = snapshots.map((point, index) => `${index === 0 ? "M" : "L"} ${x(index)} ${y(point.votes[candidate.id] ?? 0)}`).join(" ");
            const last = snapshots[snapshots.length - 1];
            return (
              <g key={candidate.id}>
                <path key={`${candidate.id}-${candidate.votes}`} d={path} fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="vote-trend-line" />
                {snapshots.map((point, index) => (
                  <circle key={`${candidate.id}-${point.at}-${index}`} cx={x(index)} cy={y(point.votes[candidate.id] ?? 0)} r={index === snapshots.length - 1 ? 6 : 2.5} fill={color} className={`vote-trend-point ${index === snapshots.length - 1 && status === "OPEN" ? "vote-trend-point-live" : ""}`}>
                    {index === snapshots.length - 1 && status === "OPEN" && (previousLastVotes.current[candidate.id] ?? candidate.votes) !== candidate.votes && <animate attributeName="cy" from={y(previousLastVotes.current[candidate.id] ?? candidate.votes)} to={y(candidate.votes)} dur="700ms" fill="freeze" />}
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
            <span className="vote-trend-candidate-name">{candidate.fullName}<small>{candidate.candidateCode}</small></span>
            <strong className="vote-trend-vote-count">{candidate.votes.toLocaleString("vi-VN")} <small>phiếu</small></strong>
            <em>{candidate.percentage}%</em>
          </div>
        ))}
      </div>
      {!timeline.length && <p className="vote-trend-note">Chưa có dữ liệu lịch sử theo thời gian; biểu đồ đang hiển thị mốc số liệu hiện tại.</p>}
    </section>
  );
}
