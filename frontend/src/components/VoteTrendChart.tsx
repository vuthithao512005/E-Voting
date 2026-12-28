import { useState } from "react";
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

type ActiveTooltip = {
  x: number;
  y: number;
  candidateName: string;
  votes: number;
  at: string;
  color: string;
};

const SERIES_COLORS = ["#5B9DF9", "#66C18C", "#F28E56", "#A78BFA", "#D9B64E"];

export default function VoteTrendChart({ candidates, timeline = [], status }: Props) {
  const [hiddenCandidateIds, setHiddenCandidateIds] = useState<string[]>([]);
  const [activeTooltip, setActiveTooltip] = useState<ActiveTooltip | null>(null);
  const sortedCandidates = [...candidates].sort((a, b) => b.votes - a.votes);
  const leader = sortedCandidates[0];
  const totalVotes = candidates.reduce((sum, candidate) => sum + candidate.votes, 0);
  const snapshots = timeline.length ? timeline : [{
    at: new Date().toISOString(),
    votes: Object.fromEntries(candidates.map(candidate => [candidate.id, candidate.votes]))
  }];
  const maxVotes = Math.max(1, ...snapshots.flatMap(point => candidates.map(candidate => point.votes[candidate.id] ?? 0)));
  const chartWidth = 1000;
  const chartHeight = 340;
  const left = 58;
  const right = 18;
  const top = 18;
  const bottom = 48;
  const plotWidth = chartWidth - left - right;
  const plotHeight = chartHeight - top - bottom;
  const x = (index: number) => left + (snapshots.length <= 1 ? plotWidth / 2 : (index / (snapshots.length - 1)) * plotWidth);
  const y = (value: number) => top + plotHeight - (value / maxVotes) * plotHeight;
  const formatTime = (value: string) => new Date(value).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  const gridCount = maxVotes <= 5 ? maxVotes + 1 : 6;
  const gridValues = Array.from({ length: Math.max(2, gridCount) }, (_, index) => Math.round(maxVotes * (index / (Math.max(2, gridCount) - 1))));
  const tickCount = Math.min(7, snapshots.length);
  const tickIndexes = Array.from({ length: tickCount }, (_, index) =>
    tickCount <= 1 ? 0 : Math.round(index * (snapshots.length - 1) / (tickCount - 1))
  );

  const toggleCandidate = (candidateId: string) => {
    setHiddenCandidateIds(current => current.includes(candidateId)
      ? current.filter(id => id !== candidateId)
      : [...current, candidateId]);
    setActiveTooltip(null);
  };

  const showTooltip = (event: React.PointerEvent<SVGCircleElement>, tooltip: ActiveTooltip) => {
    event.preventDefault();
    event.stopPropagation();
    setActiveTooltip(tooltip);
  };

  return (
    <section className="vote-trend" aria-label="Biểu đồ diễn biến phiếu bầu">
      <header className="vote-trend-heading">
        <div className="vote-trend-heading-copy">
          <h3>DIỄN BIẾN PHIẾU BẦU</h3>
          <p>Theo dõi số phiếu tích lũy của từng ứng viên theo thời gian.</p>
        </div>
        <span className={`vote-trend-status ${status === "OPEN" ? "is-live" : "is-closed"}`}>
          {status === "OPEN" ? "LIVE" : "ĐÃ KẾT THÚC"}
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

      <section className="vote-trend-chart-section">
        <div className="vote-trend-chart-heading">
          <strong>Số phiếu theo thời gian</strong>
          <span>Đơn vị: phiếu</span>
        </div>
        {candidates.length === 0 ? (
          <div className="vote-trend-empty">Chưa có dữ liệu ứng viên để hiển thị biểu đồ.</div>
        ) : (
          <>
            <div className="vote-trend-chart-wrap" onPointerDown={() => setActiveTooltip(null)}>
              <svg className="vote-trend-svg" viewBox={`0 0 ${chartWidth} ${chartHeight}`} role="img" aria-label="Đường biểu diễn số phiếu tích lũy của từng ứng viên">
                {gridValues.map((value, index) => {
                  const gy = top + plotHeight - (index / (gridValues.length - 1)) * plotHeight;
                  return (
                    <g key={index}>
                      <line x1={left} x2={chartWidth - right} y1={gy} y2={gy} className="vote-trend-grid" />
                      <text x={left - 13} y={gy + 4} textAnchor="end" className="vote-trend-axis-label">{value}</text>
                    </g>
                  );
                })}
                {tickIndexes.map(index => (
                  <text key={index} x={x(index)} y={chartHeight - 13} textAnchor={index === 0 ? "start" : index === snapshots.length - 1 ? "end" : "middle"} className="vote-trend-axis-label">
                    {formatTime(snapshots[index].at)}
                  </text>
                ))}
                {candidates.map((candidate, candidateIndex) => {
                  if (hiddenCandidateIds.includes(candidate.id)) return null;
                  const color = SERIES_COLORS[candidateIndex % SERIES_COLORS.length];
                  const path = snapshots.map((point, index) => `${index === 0 ? "M" : "L"} ${x(index)} ${y(point.votes[candidate.id] ?? 0)}`).join(" ");
                  const last = snapshots[snapshots.length - 1];
                  return (
                    <g key={candidate.id}>
                      <path d={path} fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" className="vote-trend-line" />
                      {snapshots.map((point, index) => {
                        const pointX = x(index);
                        const pointY = y(point.votes[candidate.id] ?? 0);
                        const isLast = index === snapshots.length - 1;
                        const tooltip = {
                          x: pointX,
                          y: pointY,
                          candidateName: candidate.fullName,
                          votes: point.votes[candidate.id] ?? 0,
                          at: point.at,
                          color
                        };
                        return (
                          <g key={`${candidate.id}-${point.at}-${index}`}>
                            <circle
                              cx={pointX}
                              cy={pointY}
                              r="14"
                              fill="transparent"
                              className="vote-trend-point-hit-area"
                              role="button"
                              tabIndex={0}
                              aria-label={`${candidate.fullName}, ${tooltip.votes} phiếu, lúc ${formatTime(point.at)}`}
                              onPointerDown={event => showTooltip(event, tooltip)}
                              onFocus={() => setActiveTooltip(tooltip)}
                              onKeyDown={event => {
                                if (event.key === "Enter" || event.key === " ") {
                                  event.preventDefault();
                                  setActiveTooltip(tooltip);
                                }
                                if (event.key === "Escape") setActiveTooltip(null);
                              }}
                            />
                            <circle
                              cx={pointX}
                              cy={pointY}
                              r={isLast ? 5 : 3.8}
                              fill={isLast ? color : "#FFFFFF"}
                              stroke={color}
                              strokeWidth="1.6"
                              className="vote-trend-point"
                              pointerEvents="none"
                            />
                          </g>
                        );
                      })}
                      <title>{candidate.fullName}: {last.votes[candidate.id] ?? candidate.votes} phiếu</title>
                    </g>
                  );
                })}
              </svg>
              {activeTooltip && (
                <div
                  className="vote-trend-tooltip"
                  style={{
                    left: `${(activeTooltip.x / chartWidth) * 100}%`,
                    top: `${(activeTooltip.y / chartHeight) * 100}%`,
                    "--tooltip-color": activeTooltip.color
                  } as React.CSSProperties}
                  role="status"
                >
                  <strong>{activeTooltip.candidateName}</strong>
                  <span>{activeTooltip.votes.toLocaleString("vi-VN")} phiếu</span>
                  <small>{new Date(activeTooltip.at).toLocaleString("vi-VN")}</small>
                </div>
              )}
            </div>
            <div className="vote-trend-legend" aria-label="Chú giải ứng viên">
              {candidates.map((candidate, index) => {
                const isHidden = hiddenCandidateIds.includes(candidate.id);
                return (
                  <button
                    type="button"
                    className={`vote-trend-legend-item ${isHidden ? "is-hidden" : ""}`}
                    key={candidate.id}
                    aria-pressed={!isHidden}
                    onClick={() => toggleCandidate(candidate.id)}
                  >
                    <span className="vote-trend-legend-dot" style={{ backgroundColor: SERIES_COLORS[index % SERIES_COLORS.length] }} />
                    <span>{candidate.fullName}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
        {!timeline.length && candidates.length > 0 && (
          <p className="vote-trend-note">Chưa có mốc lịch sử theo thời gian; biểu đồ đang hiển thị số phiếu hiện tại.</p>
        )}
      </section>
    </section>
  );
}
