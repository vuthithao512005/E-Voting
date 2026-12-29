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
  at: string;
  items: Array<{ candidateName: string; votes: number; color: string }>;
};

const SERIES_COLORS = ["#2563EB", "#16A34A", "#EA580C", "#9333EA", "#0891B2", "#DB2777", "#A16207", "#4F46E5", "#0F766E", "#BE123C", "#64748B", "#65A30D"];

export default function VoteTrendChart({ candidates, timeline = [], status }: Props) {
  const [hiddenCandidateIds, setHiddenCandidateIds] = useState<string[]>([]);
  const [activeTooltip, setActiveTooltip] = useState<ActiveTooltip | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [candidateFilter, setCandidateFilter] = useState<"ALL" | "TOP3">("ALL");
  const sortedCandidates = [...candidates].sort((a, b) => b.votes - a.votes);
  const leaderVotes = sortedCandidates[0]?.votes ?? 0;
  const leaders = leaderVotes > 0 ? sortedCandidates.filter(candidate => candidate.votes === leaderVotes) : [];
  const chartCandidates = candidateFilter === "TOP3" ? sortedCandidates.slice(0, 3) : candidates;
  const totalVotes = candidates.reduce((sum, candidate) => sum + candidate.votes, 0);
  const allSnapshots = timeline.length ? timeline : [{
    at: new Date().toISOString(),
    votes: Object.fromEntries(candidates.map(candidate => [candidate.id, candidate.votes]))
  }];
  // Tập trung vào 5 phút gần nhất để các phiếu mới không bị dồn sát mép phải
  // khi cuộc bầu cử đã diễn ra nhiều giờ.
  // Hiển thị toàn bộ lịch sử từ lúc bắt đầu đến mốc dữ liệu mới nhất,
  // không cắt bỏ các phiếu cũ theo một cửa sổ thời gian cố định.
  const rawSnapshots = [...allSnapshots].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()
  );
  const firstTimestamp = new Date(rawSnapshots[0].at).getTime();
  const lastTimestamp = new Date(rawSnapshots[rawSnapshots.length - 1].at).getTime();
  const timeRange = Math.max(1, lastTimestamp - firstTimestamp);

  // Chỉ giữ mốc đầu tiên và các mốc thực sự phát sinh thay đổi phiếu.
  // Nhờ đó không vẽ đoạn nằm ngang trong những khoảng thời gian không có lượt bầu mới.
  const snapshots = rawSnapshots.filter((point, index) =>
    index === 0 || candidates.some(candidate =>
      (point.votes[candidate.id] ?? 0) !==
      (rawSnapshots[index - 1].votes[candidate.id] ?? 0)
    )
  );
  const maxVotes = Math.max(1, ...snapshots.flatMap(point => candidates.map(candidate => point.votes[candidate.id] ?? 0)));
  const chartWidth = 1000;
  const chartHeight = 340;
  const left = 58;
  const right = 18;
  const top = 18;
  const bottom = 48;
  const plotWidth = chartWidth - left - right;
  const plotHeight = chartHeight - top - bottom;

  // Các khoảng có phiếu mới được giữ theo thời gian thực; khoảng chờ sau mốc phiếu
  // cuối cùng được nén mạnh để vùng có hoạt động chiếm phần lớn biểu đồ.
  const compressedPositions = [0];
  for (let index = 1; index < snapshots.length; index += 1) {
    const elapsed = Math.max(0,
      new Date(snapshots[index].at).getTime() - new Date(snapshots[index - 1].at).getTime()
    );
    // Nen thoi gian theo ham log: khoang cho cang dai thi cang bi thu hep,
    // de cac khu vuc co tan suat bau cao chiem nhieu dien tich hon.
    const weightedElapsed = Math.max(24, Math.log1p(elapsed / 1_000) * 1_200);
    compressedPositions.push(compressedPositions[index - 1] + weightedElapsed);
  }
  const lastEventTimestamp = new Date(snapshots[snapshots.length - 1].at).getTime();
  const trailingElapsed = Math.max(0, lastTimestamp - lastEventTimestamp);
  const trailingWidth = trailingElapsed > 0
    ? Math.max(30, Math.min(trailingElapsed * 0.025, 1_500))
    : 0;
  const compressedRange = Math.max(1,
    compressedPositions[compressedPositions.length - 1] + trailingWidth
  );
  const x = (index: number) => left + (compressedPositions[index] / compressedRange) * plotWidth;
  const xAtTime = (timestamp: number) => {
    if (snapshots.length === 1 && trailingElapsed === 0) return left + plotWidth / 2;
    if (timestamp <= new Date(snapshots[0].at).getTime()) return x(0);
    if (timestamp >= lastEventTimestamp) {
      const ratio = trailingElapsed === 0 ? 0 : (timestamp - lastEventTimestamp) / trailingElapsed;
      const weighted = compressedPositions[compressedPositions.length - 1] + trailingWidth * ratio;
      return left + (weighted / compressedRange) * plotWidth;
    }
    const index = snapshots.findIndex(point => new Date(point.at).getTime() >= timestamp);
    if (index <= 0) return x(0);
    const previousTime = new Date(snapshots[index - 1].at).getTime();
    const currentTime = new Date(snapshots[index].at).getTime();
    const ratio = currentTime === previousTime ? 0 : (timestamp - previousTime) / (currentTime - previousTime);
    const weighted = compressedPositions[index - 1] +
      (compressedPositions[index] - compressedPositions[index - 1]) * ratio;
    return left + (weighted / compressedRange) * plotWidth;
  };
  const y = (value: number) => top + plotHeight - (value / maxVotes) * plotHeight;
  const formatTime = (value: number) => {
    const date = new Date(value);
    if (timeRange >= 24 * 60 * 60_000) {
      return date.toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    }
    if (timeRange < 60 * 60_000) {
      return date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    }
    return date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  };
  // Giảm số đường lưới ngang khi số phiếu lớn để làm nổi bật đường biểu diễn.
  const gridCount = maxVotes <= 5 ? maxVotes + 1 : 4;
  const gridValues = Array.from({ length: Math.max(2, gridCount) }, (_, index) => Math.round(maxVotes * (index / (Math.max(2, gridCount) - 1))));
  // Chon nhan theo vi tri sau khi nen truc X, khong chia deu theo thoi gian thuc.
  // Moi nhan cach nhau toi thieu 125 don vi SVG de tranh chen lan.
  const tickCandidates = [...new Set([
    firstTimestamp,
    ...snapshots.map(point => new Date(point.at).getTime()),
    lastTimestamp
  ])].sort((a, b) => a - b);
  const tickTimes: number[] = [];
  const minTickGap = 125;
  for (const timestamp of tickCandidates) {
    const position = xAtTime(timestamp);
    const previousPosition = tickTimes.length
      ? xAtTime(tickTimes[tickTimes.length - 1])
      : Number.NEGATIVE_INFINITY;
    if (!tickTimes.length || position - previousPosition >= minTickGap) {
      tickTimes.push(timestamp);
    }
  }
  // Giu nhan cuoi neu co the; neu qua gan nhan truoc thi thay nhan truoc bang nhan cuoi.
  if (tickCandidates.length > 1 && tickTimes[tickTimes.length - 1] !== lastTimestamp) {
    const lastPosition = xAtTime(lastTimestamp);
    const previousPosition = tickTimes.length > 1
      ? xAtTime(tickTimes[tickTimes.length - 2])
      : Number.NEGATIVE_INFINITY;
    if (lastPosition - previousPosition >= minTickGap) tickTimes.push(lastTimestamp);
    else if (tickTimes.length > 1) tickTimes[tickTimes.length - 1] = lastTimestamp;
  }

  const toggleCandidate = (candidateId: string) => {
    setHiddenCandidateIds(current => current.includes(candidateId)
      ? current.filter(id => id !== candidateId)
      : [...current, candidateId]);
    setActiveIndex(null);
    setActiveTooltip(null);
  };

  const updateTooltip = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const chartX = ((event.clientX - rect.left) / rect.width) * chartWidth;
    const index = snapshots.reduce((nearest, _point, candidateIndex) =>
      Math.abs(x(candidateIndex) - chartX) < Math.abs(x(nearest) - chartX) ? candidateIndex : nearest, 0);
    const point = snapshots[index];
    const visibleCandidates = chartCandidates.filter(candidate => !hiddenCandidateIds.includes(candidate.id));
    if (!point || visibleCandidates.length === 0) {
      setActiveIndex(null);
      setActiveTooltip(null);
      return;
    }
    setActiveIndex(index);
    const items = visibleCandidates.map(candidate => ({ candidateName: candidate.fullName, votes: point.votes[candidate.id] ?? 0, color: SERIES_COLORS[candidates.indexOf(candidate) % SERIES_COLORS.length] }));
    const maxY = Math.min(...visibleCandidates.map(candidate => y(point.votes[candidate.id] ?? 0)));
    setActiveTooltip({ x: Math.max(8, Math.min(92, (x(index) / chartWidth) * 100)), y: Math.max(10, (maxY / chartHeight) * 100), at: point.at, items });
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
          <strong className="vote-trend-leader">{leaders.length ? leaders.map(candidate => candidate.fullName).join(", ") : "Chưa có ứng viên dẫn đầu"}</strong>
          <small>{leaders.length ? `${leaderVotes.toLocaleString("vi-VN")} phiếu bầu${leaders.length > 1 ? " · Đồng hạng" : ""}` : "Chưa ghi nhận phiếu"}</small>
        </div>
        <div className="vote-trend-summary-item">
          <span className="vote-trend-summary-label">Tổng số phiếu</span>
          <strong className="vote-trend-total">{totalVotes.toLocaleString("vi-VN")}</strong>
        </div>
      </div>

      <section className="vote-trend-chart-section">
        <div className="vote-trend-chart-heading">
          <strong>Số phiếu theo thời gian</strong>
          <div className="vote-trend-chart-controls" role="group" aria-label="Lọc ứng viên trên biểu đồ">
            <button type="button" className={`vote-trend-filter-button ${candidateFilter === "ALL" ? "is-active" : ""}`} aria-pressed={candidateFilter === "ALL"} onClick={() => { setCandidateFilter("ALL"); setActiveIndex(null); setActiveTooltip(null); }}>
              Tất cả ứng viên
            </button>
            <button type="button" className={`vote-trend-filter-button ${candidateFilter === "TOP3" ? "is-active" : ""}`} aria-pressed={candidateFilter === "TOP3"} onClick={() => { setCandidateFilter("TOP3"); setActiveIndex(null); setActiveTooltip(null); }}>
              Top 3 ứng viên
            </button>
          </div>
        </div>
        {candidates.length === 0 ? (
          <div className="vote-trend-empty">Chưa có dữ liệu ứng viên để hiển thị biểu đồ.</div>
        ) : (
          <>
            <div className="vote-trend-chart-wrap"
              onPointerMove={updateTooltip}
              onPointerDown={event => { if (event.pointerType !== "mouse") updateTooltip(event); }}
              onPointerLeave={event => {
                if (event.pointerType === "mouse") {
                  setActiveIndex(null);
                  setActiveTooltip(null);
                }
              }}
              onPointerCancel={() => {
                setActiveIndex(null);
                setActiveTooltip(null);
              }}
            >
              <svg className="vote-trend-svg" viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="none" role="img" aria-label="Đường biểu diễn số phiếu tích lũy của từng ứng viên">
                {gridValues.map((value, index) => {
                  const gy = top + plotHeight - (index / (gridValues.length - 1)) * plotHeight;
                  return (
                    <g key={index}>
                      <line x1={left} x2={chartWidth - right} y1={gy} y2={gy} className="vote-trend-grid" />
                      <text x={left - 13} y={gy + 4} textAnchor="end" className="vote-trend-axis-label">{value}</text>
                    </g>
                  );
                })}
                {tickTimes.map((time, index) => (
                  <text key={index} x={xAtTime(time)} y={chartHeight - 13}
                    textAnchor={tickCount === 1 ? "middle" : index === 0 ? "start" : index === tickCount - 1 ? "end" : "middle"} className="vote-trend-axis-label">
                    {formatTime(time)}
                  </text>
                ))}
                {chartCandidates.map(candidate => {
                  const candidateIndex = candidates.indexOf(candidate);
                  if (hiddenCandidateIds.includes(candidate.id)) return null;
                  const color = SERIES_COLORS[candidateIndex % SERIES_COLORS.length];
                  // Moi ung vien chi noi cac moc ma chinh ung vien do nhan them phieu.
                  // Bo qua cac moc phieu cua ung vien khac de han che duong nam ngang.
                  const candidateSnapshots = snapshots.filter((point, index) =>
                    index === 0 ||
                    (point.votes[candidate.id] ?? 0) !==
                    (snapshots[index - 1].votes[candidate.id] ?? 0)
                  );
                  const candidateX = (point: VoteSnapshot) => xAtTime(new Date(point.at).getTime());
                  const path = candidateSnapshots
                    .map((point, index) => `${index === 0 ? "M" : "L"} ${candidateX(point)} ${y(point.votes[candidate.id] ?? 0)}`)
                    .join(" ");
                  const last = snapshots[snapshots.length - 1];
                  return (
                    <g key={candidate.id}>
                      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="vote-trend-line" />
                      {candidateSnapshots.length > 1 && (
                        <path
                          key={`${candidate.id}-${candidateSnapshots[candidateSnapshots.length - 1].at}`}
                          d={`M ${candidateX(candidateSnapshots[candidateSnapshots.length - 2])} ${y(candidateSnapshots[candidateSnapshots.length - 2].votes[candidate.id] ?? 0)} L ${candidateX(candidateSnapshots[candidateSnapshots.length - 1])} ${y(candidateSnapshots[candidateSnapshots.length - 1].votes[candidate.id] ?? 0)}`}
                          fill="none"
                          stroke={color}
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          className="vote-trend-live-segment"
                          pathLength="1"
                        />
                      )}
                      {candidateSnapshots.map(point => {
                        const pointIndex = snapshots.indexOf(point);
                        const isLast = pointIndex === snapshots.length - 1 ||
                          point === candidateSnapshots[candidateSnapshots.length - 1];
                        const isActive = activeIndex === pointIndex;
                        if (!isLast && !isActive) return null;
                        return (
                          <circle
                            key={`${candidate.id}-${point.at}-${pointIndex}`}
                            cx={candidateX(point)}
                            cy={y(point.votes[candidate.id] ?? 0)}
                            r={isActive ? 5.5 : 5}
                            fill={color}
                            stroke="#FFFFFF"
                            strokeWidth="1.5"
                            className={`vote-trend-point ${isActive ? "is-active" : ""}`}
                            pointerEvents="none"
                          />
                        );
                      })}
                      <title>{candidate.fullName}: {last.votes[candidate.id] ?? candidate.votes} phiếu</title>
                    </g>
                  );
                })}
              </svg>
              {activeTooltip && (
                <div className="vote-trend-tooltip" style={{ left: activeTooltip.x + "%", top: activeTooltip.y + "%" }} role="status">
                  <strong>{new Date(activeTooltip.at).toLocaleString("vi-VN")}</strong>
                  {activeTooltip.items.map(item => (
                    <div className="vote-trend-tooltip-row" key={item.candidateName}>
                      <i style={{ backgroundColor: item.color }} />
                      <span>{item.candidateName}</span>
                      <b>{item.votes.toLocaleString("vi-VN")}</b>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="vote-trend-legend" aria-label="Chú giải ứng viên">
              {chartCandidates.map(candidate => {
                const index = candidates.indexOf(candidate);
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
