import { useEffect, useMemo, useState, type FormEvent } from "react";
import "./RulesManagement.css";

const API_URL = "http://localhost:3000";
type ElectionOption = { id: string; title: string; status: string };
type Phase = "BEFORE_ELECTION_OPEN" | "BEFORE_RESULT_PUBLICATION";
type RuleItem = {
  id: string; code: string; name: string; description?: string | null; phase: Phase;
  failureMessage: string; isActive: boolean;
  conditions: Array<{ field: string; operator: string; value: unknown }>;
};
type GroupItem = { id: string; name: string; phase: Phase; operator: string; items: Array<{ rule?: { id: string; code: string; name: string } | null }> };

const phaseLabels: Record<Phase, string> = {
  BEFORE_ELECTION_OPEN: "Trước khi mở cuộc bầu cử",
  BEFORE_RESULT_PUBLICATION: "Trước khi công bố kết quả"
};
const fields: Record<Phase, Array<{ value: string; label: string }>> = {
  BEFORE_ELECTION_OPEN: [
    { value: "election.candidateCount", label: "Số lượng ứng viên" },
    { value: "election.eligibleVoterCount", label: "Số cử tri đủ điều kiện" },
    { value: "election.durationHours", label: "Thời lượng cuộc bầu cử (giờ)" }
  ],
  BEFORE_RESULT_PUBLICATION: [
    { value: "election.participationCount", label: "Số người đã tham gia" },
    { value: "election.eligibleVoterCount", label: "Số cử tri đủ điều kiện" },
    { value: "election.ballotCount", label: "Tổng số lá phiếu" },
    { value: "election.turnoutPercentage", label: "Tỷ lệ tham gia (%)" }
  ]
};
const operators = [
  ["GREATER_THAN_OR_EQUAL", "Lớn hơn hoặc bằng (≥)"],
  ["GREATER_THAN", "Lớn hơn (>)"],
  ["LESS_THAN_OR_EQUAL", "Nhỏ hơn hoặc bằng (≤)"],
  ["LESS_THAN", "Nhỏ hơn (<)"],
  ["EQUALS", "Bằng (=)"],
  ["NOT_EQUALS", "Khác (≠)"]
];


function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell.length === 0) quoted = true;
    else if (char === ",") { row.push(cell); cell = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some(value => value.trim() !== "")) rows.push(row);
      row = []; cell = "";
    } else cell += char;
  }
  if (quoted) throw new Error("File CSV có dấu ngoặc kép chưa được đóng.");
  row.push(cell);
  if (row.some(value => value.trim() !== "")) rows.push(row);
  return rows;
}
const RULE_CSV_HEADERS = ["Mã quy tắc", "Tên quy tắc", "Giai đoạn áp dụng", "Dữ liệu cần kiểm tra", "Điều kiện so sánh", "Giá trị so sánh", "Thông báo khi không đạt", "Mô tả"];
const RULE_CSV_KEYS = ["code", "name", "phase", "field", "operator", "value", "failureMessage", "description"];
const RULE_PHASE_MAP: Record<string, string> = {
  "Trước khi mở cuộc bầu cử": "BEFORE_ELECTION_OPEN",
  "Trước khi công bố kết quả": "BEFORE_RESULT_PUBLICATION",
  "BEFORE_ELECTION_OPEN": "BEFORE_ELECTION_OPEN",
  "BEFORE_RESULT_PUBLICATION": "BEFORE_RESULT_PUBLICATION"
};
const RULE_FIELD_MAP: Record<string, string> = {
  "Số lượng ứng viên": "election.candidateCount",
  "Số cử tri đủ điều kiện": "election.eligibleVoterCount",
  "Thời lượng cuộc bầu cử (giờ)": "election.durationHours",
  "Số người đã tham gia": "election.participationCount",
  "Tổng số lá phiếu": "election.ballotCount",
  "Tỷ lệ tham gia (%)": "election.turnoutPercentage",
  "election.candidateCount": "election.candidateCount",
  "election.eligibleVoterCount": "election.eligibleVoterCount",
  "election.durationHours": "election.durationHours",
  "election.participationCount": "election.participationCount",
  "election.ballotCount": "election.ballotCount",
  "election.turnoutPercentage": "election.turnoutPercentage"
};
const CSV_OPERATOR_MAP: Record<string, string> = {
  ">=": "GREATER_THAN_OR_EQUAL", ">": "GREATER_THAN",
  "<=": "LESS_THAN_OR_EQUAL", "<": "LESS_THAN",
  "=": "EQUALS", "!=": "NOT_EQUALS"
};

type Props = { token: string; elections: ElectionOption[] };

export default function RulesManagement({ token, elections }: Props) {
  const [fixedRules, setFixedRules] = useState<Array<{ code: string; name: string; description: string; enforcement: string }>>([]);
  const [rules, setRules] = useState<RuleItem[]>([]);
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [phase, setPhase] = useState<Phase>("BEFORE_ELECTION_OPEN");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [field, setField] = useState(fields.BEFORE_ELECTION_OPEN[0].value);
  const [operator, setOperator] = useState("GREATER_THAN_OR_EQUAL");
  const [value, setValue] = useState("2");
  const [failureMessage, setFailureMessage] = useState("Cuộc bầu cử chưa đáp ứng điều kiện cấu hình.");
  const [groupName, setGroupName] = useState("");
  const [groupPhase, setGroupPhase] = useState<Phase>("BEFORE_ELECTION_OPEN");
  const [groupOperator, setGroupOperator] = useState("AND");
  const [selectedRuleIds, setSelectedRuleIds] = useState<string[]>([]);
  const [selectedElectionId, setSelectedElectionId] = useState("");
  const [openGroupId, setOpenGroupId] = useState("");
  const [resultGroupId, setResultGroupId] = useState("");
  const [rulesLocked, setRulesLocked] = useState(false);
  const [testGroupId, setTestGroupId] = useState("");
  const [testContext, setTestContext] = useState(`{"election":{"candidateCount":3,"eligibleVoterCount":20,"durationHours":24,"participationCount":10,"ballotCount":10,"turnoutPercentage":50}}`);
  const [testResult, setTestResult] = useState<any>(null);
  const [executions, setExecutions] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [importRows, setImportRows] = useState<Array<Record<string, unknown>>>([]);
  const [importFileName, setImportFileName] = useState("");
  const [importReport, setImportReport] = useState<{ summary: { total: number; imported: number; failed: number }; errors: Array<{ row: number; message: string }> } | null>(null);
  const [activeTab, setActiveTab] = useState<"rules" | "groups" | "test" | "history">("rules");

  useEffect(() => {
    if (!message && !error) return;
    const timeout = window.setTimeout(() => { setMessage(""); setError(""); }, 10000);
    return () => window.clearTimeout(timeout);
  }, [message, error]);

  async function request(path: string, init: RequestInit = {}) {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(init.headers || {})
      }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Yêu cầu không thành công.");
    return data;
  }

  async function refresh() {
    const [catalog, groupData] = await Promise.all([request("/api/rules/catalog"), request("/api/rules/groups")]);
    setFixedRules(catalog.fixedRules || []);
    setRules(catalog.dynamicRules || []);
    setGroups(groupData.data || []);
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [catalog, groupData] = await Promise.all([
          fetch(`${API_URL}/api/rules/catalog`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${API_URL}/api/rules/groups`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        const [catalogData, groupsData] = await Promise.all([catalog.json(), groupData.json()]);
        if (!catalog.ok) throw new Error(catalogData.message || "Không tải được danh sách luật.");
        if (!groupData.ok) throw new Error(groupsData.message || "Không tải được nhóm luật.");
        if (active) {
          setFixedRules(catalogData.fixedRules || []);
          setRules(catalogData.dynamicRules || []);
          setGroups(groupsData.data || []);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Không tải được dữ liệu Rules.");
      }
    })();
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (!selectedElectionId && elections.length > 0) setSelectedElectionId(elections[0].id);
  }, [selectedElectionId, elections]);

  useEffect(() => {
    if (!selectedElectionId) return;
    let active = true;
    (async () => {
      try {
        const data = await request(`/api/rules/elections/${selectedElectionId}`);
        if (active) {
          setOpenGroupId(data.data?.openGroupId || "");
          setResultGroupId(data.data?.resultGroupId || "");
          setRulesLocked(Boolean(data.data?.isLocked));
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Không tải được bộ luật.");
      }
    })();
    return () => { active = false; };
  }, [selectedElectionId]);

  const phaseRules = useMemo(() => rules.filter(rule => rule.phase === groupPhase && rule.isActive), [rules, groupPhase]);

  async function createRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      await request("/api/rules", {
        method: "POST",
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          description: description.trim(),
          phase,
          failureMessage: failureMessage.trim(),
          conditions: [{ field, operator, value: Number(value) }]
        })
      });
      setCode(""); setName(""); setDescription("");
      setMessage("Đã tạo luật động.");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo luật.");
    } finally { setBusy(false); }
  }


  async function readRulesCsv(file?: File) {
    setError(""); setMessage(""); setImportReport(null); setImportRows([]);
    if (!file) { setImportFileName(""); return; }
    setImportFileName(file.name);
    try {
      const parsedRows = parseCsv(await file.text());
      const headers = parsedRows[0]?.map(value => value.trim());
      const isVietnameseTemplate = Boolean(headers && headers.join("|") === RULE_CSV_HEADERS.join("|"));
      const isLegacyTemplate = Boolean(headers && headers.join("|") === RULE_CSV_KEYS.join("|"));
      if (!isVietnameseTemplate && !isLegacyTemplate) {
        throw new Error("Tên hoặc thứ tự cột chưa đúng. Hãy tải file mẫu tiếng Việt để sử dụng đúng định dạng.");
      }
      if (parsedRows.length < 2) throw new Error("File CSV chưa có dòng dữ liệu.");
      const sourceKeys = isVietnameseTemplate ? RULE_CSV_KEYS : RULE_CSV_KEYS;
      const dataRows = parsedRows.slice(1).map((values, index) => {
        if (values.length !== RULE_CSV_HEADERS.length) throw new Error(`Dòng ${index + 2}: cần đúng 8 cột.`);
        const item = Object.fromEntries(sourceKeys.map((key, column) => [key, values[column].trim()]));
        const phaseValue = String(item.phase || "");
        const fieldValue = String(item.field || "");
        const operatorValue = String(item.operator || "");
        if (!RULE_PHASE_MAP[phaseValue]) throw new Error(`Dòng ${index + 2}: giai đoạn phải là "Trước khi mở cuộc bầu cử" hoặc "Trước khi công bố kết quả".`);
        if (!RULE_FIELD_MAP[fieldValue]) throw new Error(`Dòng ${index + 2}: dữ liệu cần kiểm tra không hợp lệ. Hãy chọn một giá trị trong hướng dẫn.`);
        if (!CSV_OPERATOR_MAP[operatorValue]) throw new Error(`Dòng ${index + 2}: điều kiện so sánh phải là >=, >, <=, <, = hoặc !=.`);
        if (!String(item.value || "").trim() || !Number.isFinite(Number(item.value))) throw new Error(`Dòng ${index + 2}: giá trị so sánh phải là số.`);
        return { ...item, phase: RULE_PHASE_MAP[phaseValue], field: RULE_FIELD_MAP[fieldValue], operator: CSV_OPERATOR_MAP[operatorValue], value: Number(item.value) };
      });
      if (dataRows.length > 500) throw new Error("Mỗi lần chỉ được nhập tối đa 500 luật.");
      setImportRows(dataRows);
      setMessage(`Đã đọc ${dataRows.length} luật từ file. Nhấn “Nhập danh sách” để lưu.`);
    } catch (err) {
      setImportFileName("");
      setError(err instanceof Error ? err.message : "Không đọc được file CSV.");
    }
  }

  async function importRules() {
    if (!importRows.length) { setError("Hãy chọn file CSV hợp lệ trước."); return; }
    setBusy(true); setError(""); setMessage(""); setImportReport(null);
    try {
      const result = await request("/api/rules/bulk", { method: "POST", body: JSON.stringify({ rows: importRows }) });
      const report = result as { summary: { total: number; imported: number; failed: number }; errors: Array<{ row: number; message: string }> };
      setImportReport(report);
      if (report.summary.failed > 0) setError(`Đã nhập ${report.summary.imported} luật, có ${report.summary.failed} dòng thất bại. Xem chi tiết bên dưới.`);
      else setMessage(`Nhập thành công ${report.summary.imported} luật.`);
      setImportRows([]); setImportFileName("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể nhập danh sách luật.");
    } finally { setBusy(false); }
  }

  function downloadRulesTemplate() {
    const sample = [
      RULE_CSV_HEADERS.join(","),
      '"RULE02","Tối thiểu 2 ứng viên","Trước khi mở cuộc bầu cử","Số lượng ứng viên",">=",2,"Cuộc bầu cử phải có ít nhất 2 ứng viên.","Kiểm tra số ứng viên trước khi mở bầu cử."'
    ].join("\r\n");
    const blob = new Blob(["\uFEFF", sample], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "mau-danh-sach-luat.csv"; link.click();
    window.URL.revokeObjectURL(url);
  }

  async function createGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selectedRuleIds.length === 0) { setError("Hãy chọn ít nhất một luật để tạo nhóm."); return; }
    if (groupOperator === "NOT" && selectedRuleIds.length !== 1) { setError("Nhóm NOT chỉ được chọn đúng một luật."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const created = await request("/api/rules/groups", {
        method: "POST",
        body: JSON.stringify({ name: groupName.trim(), phase: groupPhase, operator: groupOperator })
      });
      await request(`/api/rules/groups/${created.data.id}/items`, {
        method: "PUT",
        body: JSON.stringify({ items: selectedRuleIds.map(ruleId => ({ ruleId })) })
      });
      setGroupName(""); setSelectedRuleIds([]);
      setMessage("Đã tạo nhóm luật và sắp xếp các mục.");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo nhóm luật.");
    } finally { setBusy(false); }
  }

  async function saveElectionRules(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedElectionId) { setError("Hãy chọn cuộc bầu cử."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      await request(`/api/rules/elections/${selectedElectionId}`, {
        method: "PUT",
        body: JSON.stringify({ openGroupId: openGroupId || null, resultGroupId: resultGroupId || null })
      });
      setMessage("Đã lưu bộ luật cho cuộc bầu cử.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu bộ luật.");
    } finally { setBusy(false); }
  }

  async function runRuleTest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setMessage(""); setTestResult(null);
    try {
      const context = JSON.parse(testContext) as Record<string, unknown>;
      const result = await request("/api/rules/test", {
        method: "POST",
        body: JSON.stringify({ groupId: testGroupId, context })
      });
      setTestResult(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể kiểm thử luật. Hãy kiểm tra JSON đầu vào.");
    }
  }

  async function loadHistory() {
    setError("");
    try {
      const data = await request(`/api/rules/executions${selectedElectionId ? `?electionId=${selectedElectionId}` : ""}`);
      setExecutions(data.data || []);
    } catch (err) { setError(err instanceof Error ? err.message : "Không tải được lịch sử."); }
  }

  function toggleRule(id: string) {
    setSelectedRuleIds(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
  }

  const availableGroups = groups.filter(group => group.phase === "BEFORE_ELECTION_OPEN" || group.phase === "BEFORE_RESULT_PUBLICATION");

  return <section className="panel-card rules-management">
    <div className="panel-heading">
      <div><h3>Quản lý Rules – Hybrid Rule Engine</h3><p>Quản lý luật cố định, luật động, nhóm điều kiện và lịch sử thực thi.</p></div>
      <span className="rules-version">Fixed + Dynamic</span>
    </div>
    {message && <div className="alert-success">{message}</div>}
    {error && <div className="alert-error">{error}</div>}
    <div className="rules-tabs">
      <button className={activeTab === "rules" ? "active" : ""} onClick={() => setActiveTab("rules")}>Danh sách luật</button>
      <button className={activeTab === "groups" ? "active" : ""} onClick={() => setActiveTab("groups")}>Nhóm luật & cuộc bầu cử</button>
      <button className={activeTab === "test" ? "active" : ""} onClick={() => setActiveTab("test")}>Kiểm thử luật</button>
      <button className={activeTab === "history" ? "active" : ""} onClick={() => { setActiveTab("history"); void loadHistory(); }}>Lịch sử thực thi</button>
    </div>

    {activeTab === "rules" && <>
      <div className="rules-section-title"><h4>Fixed Rules</h4><span>Được định nghĩa trong Backend, không thể sửa tại giao diện.</span></div>
      <div className="rules-grid">
        {fixedRules.map(rule => <article className="rule-card fixed" key={rule.code}>
          <div><strong>{rule.code} · {rule.name}</strong><span className="rule-type">FIXED</span></div>
          <p>{rule.description}</p><small>Thực thi tại: {rule.enforcement}</small>
        </article>)}
      </div>
      <div className="rules-section-title"><h4>Dynamic Rules</h4><span>Admin cấu hình trong danh sách trường và toán tử được cho phép.</span></div>
      <div className="table-wrap"><table><thead><tr><th>MÃ LUẬT</th><th>TÊN LUẬT</th><th>GIAI ĐOẠN</th><th>ĐIỀU KIỆN</th><th>TRẠNG THÁI</th><th>THAO TÁC</th></tr></thead>
        <tbody>{rules.map(rule => <tr key={rule.id}>
          <td><strong>{rule.code}</strong></td><td>{rule.name}<small>{rule.description}</small></td>
          <td>{phaseLabels[rule.phase]}</td>
          <td>{rule.conditions.map((condition, index) => <span key={index}>{condition.field} {condition.operator} {JSON.stringify(condition.value)}</span>)}</td>
          <td><span className={`status-pill ${rule.isActive ? "open" : "closed"}`}>{rule.isActive ? "Đang bật" : "Đã tắt"}</span></td>
          <td><button className="secondary-button" disabled={busy} onClick={async () => {
            try { await request(`/api/rules/${rule.id}`, { method: "PATCH", body: JSON.stringify({ isActive: !rule.isActive }) }); await refresh(); }
            catch (err) { setError(err instanceof Error ? err.message : "Không thể cập nhật luật."); }
          }}>{rule.isActive ? "Tắt luật" : "Bật luật"}</button></td>
        </tr>)}</tbody></table>
        {rules.length === 0 && <div className="empty-state">Chưa có luật động. Hãy tạo luật đầu tiên bên dưới.</div>}
      </div>

      <div className="rules-form rules-import">
        <h4>Nhập danh sách luật</h4>
        <div className="rules-import-actions">
          <button type="button" className="secondary-button" onClick={downloadRulesTemplate}>Tải file mẫu CSV</button>
          <label className="rules-file-picker">Chọn file CSV<input type="file" accept=".csv,text/csv" onChange={event => void readRulesCsv(event.target.files?.[0])} /></label>
          <span>{importFileName || "Chưa chọn file"}</span>
          <button type="button" className="primary-button" disabled={busy || importRows.length === 0} onClick={() => void importRules()}>{busy ? "Đang nhập..." : `Nhập danh sách ${importRows.length ? `(${importRows.length})` : ""}`}</button>
        </div>
        <p className="rules-csv-help">File CSV UTF-8 · Tối đa 500 quy tắc · Mỗi dòng khai báo một quy tắc với một điều kiện kiểm tra.</p>
        <div className="rules-csv-fields">
          <p><strong>Cách nhập:</strong> Tải file mẫu, mở bằng Excel, thay dữ liệu ví dụ, giữ nguyên tên và thứ tự cột, sau đó lưu thành CSV UTF-8.</p>
          <span><b>Mã quy tắc</b>: Mã riêng của quy tắc, viết liền, không dấu; ví dụ RULE02.</span>
          <span><b>Tên quy tắc</b>: Tên ngắn gọn để quản trị viên dễ nhận biết.</span>
          <span><b>Giai đoạn áp dụng</b>: Chọn "Trước khi mở cuộc bầu cử" hoặc "Trước khi công bố kết quả".</span>
          <span><b>Dữ liệu cần kiểm tra</b>: Chọn một nội dung như "Số lượng ứng viên", "Số cử tri đủ điều kiện", "Thời lượng cuộc bầu cử (giờ)", "Số người đã tham gia", "Tổng số lá phiếu" hoặc "Tỷ lệ tham gia (%)".</span>
          <span><b>Điều kiện so sánh</b>: Dùng một trong các ký hiệu &gt;=, &gt;, &lt;=, &lt;, = hoặc !=.</span>
          <span><b>Giá trị so sánh</b>: Nhập một con số, ví dụ 2 hoặc 50.</span>
          <span><b>Thông báo khi không đạt</b>: Nội dung giải thích khi quy tắc không được đáp ứng.</span>
          <span><b>Mô tả</b>: Ghi chú thêm; có thể để trống.</span>
          <p><strong>Ví dụ:</strong> Nếu chọn "Số lượng ứng viên", điều kiện "&gt;=" và giá trị "2", hệ thống yêu cầu cuộc bầu cử có ít nhất 2 ứng viên.</p>
          <p><strong>Lưu ý:</strong> Có thể nhập file mẫu cũ dùng tiêu đề tiếng Anh, nhưng file mẫu mới và hướng dẫn đều sử dụng tiếng Việt.</p>
        </div>
        {importReport && <div className="rules-import-report">
          <strong>Kết quả: {importReport.summary.imported} thành công · {importReport.summary.failed} thất bại · {importReport.summary.total} dòng</strong>
          {importReport.errors.length > 0 && <ul>{importReport.errors.map(item => <li key={item.row}>Dòng {item.row}: {item.message}</li>)}</ul>}
        </div>}
      </div>
      <form className="rules-form" onSubmit={createRule}>
        <h4>Tạo Dynamic Rule</h4>
        <div className="rules-form-grid">
          <label>Mã luật<input required value={code} onChange={event => setCode(event.target.value.toUpperCase())} placeholder="VD: D_MIN_CANDIDATES" /></label>
          <label>Tên luật<input required minLength={3} value={name} onChange={event => setName(event.target.value)} placeholder="Số ứng viên tối thiểu" /></label>
          <label>Giai đoạn áp dụng<select value={phase} onChange={event => { const next = event.target.value as Phase; setPhase(next); setField(fields[next][0].value); }}><option value="BEFORE_ELECTION_OPEN">Trước khi mở bầu cử</option><option value="BEFORE_RESULT_PUBLICATION">Trước khi công bố kết quả</option></select></label>
          <label>Trường dữ liệu<select value={field} onChange={event => setField(event.target.value)}>{fields[phase].map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          <label>Toán tử<select value={operator} onChange={event => setOperator(event.target.value)}>{operators.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>Giá trị<input required type="number" min="0" step="any" value={value} onChange={event => setValue(event.target.value)} /></label>
        </div>
        <label>Thông báo khi không đạt<input required value={failureMessage} onChange={event => setFailureMessage(event.target.value)} /></label>
        <label>Mô tả (không bắt buộc)<textarea value={description} onChange={event => setDescription(event.target.value)} /></label>
        <div className="form-actions"><button className="primary-button" disabled={busy}>{busy ? "Đang lưu..." : "Tạo luật"}</button></div>
      </form>
    </>}

    {activeTab === "groups" && <>
      <form className="rules-form" onSubmit={createGroup}>
        <h4>Tạo nhóm luật</h4>
        <div className="rules-form-grid">
          <label>Tên nhóm<input required minLength={3} value={groupName} onChange={event => setGroupName(event.target.value)} placeholder="Điều kiện mở cuộc bầu cử" /></label>
          <label>Giai đoạn<select value={groupPhase} onChange={event => { setGroupPhase(event.target.value as Phase); setSelectedRuleIds([]); }}><option value="BEFORE_ELECTION_OPEN">Trước khi mở bầu cử</option><option value="BEFORE_RESULT_PUBLICATION">Trước khi công bố kết quả</option></select></label>
          <label>Toán tử nhóm<select value={groupOperator} onChange={event => setGroupOperator(event.target.value)}><option value="AND">AND – Tất cả điều kiện đúng</option><option value="OR">OR – Ít nhất một điều kiện đúng</option><option value="NOT">NOT – Phủ định một điều kiện</option><option value="SEQUENCE">SEQUENCE – Theo thứ tự</option></select></label>
        </div>
        <div className="rules-check-list"><strong>Chọn luật thuộc nhóm</strong>
          {phaseRules.map(rule => <label key={rule.id}><input type="checkbox" checked={selectedRuleIds.includes(rule.id)} onChange={() => toggleRule(rule.id)} /> <span>{rule.code} · {rule.name}</span></label>)}
          {phaseRules.length === 0 && <p className="muted-note">Chưa có luật động đang bật ở giai đoạn này.</p>}
        </div>
        <div className="form-actions"><button className="primary-button" disabled={busy || phaseRules.length === 0}>{busy ? "Đang lưu..." : "Tạo nhóm luật"}</button></div>
      </form>

      <div className="rules-section-title"><h4>Gắn bộ luật vào cuộc bầu cử</h4><span>Bộ luật được chốt phiên bản khi cuộc bầu cử chuyển sang trạng thái Đang mở.</span></div>
      <form className="rules-form" onSubmit={saveElectionRules}>
        {rulesLocked && <div className="alert-error">Bộ luật đã được khóa theo snapshot khi cuộc bầu cử bắt đầu. Không thể thay đổi cấu hình của cuộc bầu cử này.</div>}
        <label>Cuộc bầu cử<select disabled={rulesLocked} value={selectedElectionId} onChange={event => setSelectedElectionId(event.target.value)}><option value="">-- Chọn cuộc bầu cử --</option>{elections.map(election => <option key={election.id} value={election.id}>{election.title} ({election.status})</option>)}</select></label>
        <div className="rules-form-grid">
          <label>Nhóm luật trước khi mở<select disabled={rulesLocked} value={openGroupId} onChange={event => setOpenGroupId(event.target.value)}><option value="">Không áp dụng</option>{availableGroups.filter(group => group.phase === "BEFORE_ELECTION_OPEN").map(group => <option key={group.id} value={group.id}>{group.name} · {group.operator}</option>)}</select></label>
          <label>Nhóm luật trước khi công bố kết quả<select disabled={rulesLocked} value={resultGroupId} onChange={event => setResultGroupId(event.target.value)}><option value="">Không áp dụng</option>{availableGroups.filter(group => group.phase === "BEFORE_RESULT_PUBLICATION").map(group => <option key={group.id} value={group.id}>{group.name} · {group.operator}</option>)}</select></label>
        </div>
        <div className="form-actions"><button className="primary-button" disabled={busy || !selectedElectionId || rulesLocked}>{rulesLocked ? "Bộ luật đã khóa" : busy ? "Đang lưu..." : "Lưu bộ luật"}</button></div>
      </form>
      <div className="rules-grid">
        {groups.map(group => <article className="rule-card" key={group.id}><strong>{group.name}</strong><span className="rule-type">{group.operator}</span><small>{phaseLabels[group.phase]}</small><p>{group.items.map(item => item.rule?.code || "Nhóm con").join(" → ") || "Chưa có mục"}</p></article>)}
      </div>
    </>}

    {activeTab === "test" && <>
      <form className="rules-form" onSubmit={runRuleTest}>
        <h4>Kiểm thử nhóm luật trước khi áp dụng</h4>
        <label>Nhóm luật<select required value={testGroupId} onChange={event => setTestGroupId(event.target.value)}>
          <option value="">-- Chọn nhóm luật --</option>
          {groups.map(group => <option key={group.id} value={group.id}>{group.name} · {phaseLabels[group.phase]}</option>)}
        </select></label>
        <label>Dữ liệu mô phỏng (JSON)<textarea rows={8} value={testContext} onChange={event => setTestContext(event.target.value)} /></label>
        <div className="form-actions"><button className="primary-button" disabled={!testGroupId}>Chạy kiểm thử</button></div>
      </form>
      {testResult && <div className="rules-test-result">
        <div className="panel-heading"><strong>Kết quả kiểm thử</strong><span className={`status-pill ${testResult.passed ? "open" : "closed"}`}>{testResult.passed ? "Đạt" : "Không đạt"}</span></div>
        <p>{testResult.message}</p>
        {(testResult.evaluations || []).map((item: any) => <div className="rules-test-row" key={item.ruleId}>
          <strong>{item.code} · {item.name}</strong><span className={`status-pill ${item.passed ? "open" : "closed"}`}>{item.passed ? "Đạt" : "Không đạt"}</span><small>{item.message}</small>
        </div>)}
      </div>}
    </>}

    {activeTab === "history" && <>
      <div className="panel-heading"><div><h4>Lịch sử thực thi Rules</h4><p>100 bản ghi gần nhất, chỉ lưu thông tin điều kiện và kết quả; không lưu lựa chọn lá phiếu.</p></div><button className="secondary-button" onClick={() => void loadHistory()}>Làm mới</button></div>
      <div className="table-wrap"><table><thead><tr><th>THỜI GIAN</th><th>CUỘC BẦU CỬ</th><th>LUẬT</th><th>GIAI ĐOẠN</th><th>KẾT QUẢ</th><th>THÔNG BÁO</th></tr></thead><tbody>
        {executions.map(item => <tr key={item.id}><td>{new Date(item.createdAt).toLocaleString("vi-VN")}</td><td>{item.election?.title || "—"}</td><td>{item.rule?.code || "Rule"}</td><td>{phaseLabels[item.phase as Phase]}</td><td><span className={`status-pill ${item.passed ? "open" : "closed"}`}>{item.passed ? "Đạt" : "Không đạt"}</span></td><td>{item.message}</td></tr>)}
      </tbody></table>{executions.length === 0 && <div className="empty-state">Chưa có lịch sử thực thi.</div>}</div>
    </>}
  </section>;
}
