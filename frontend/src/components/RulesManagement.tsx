import { useEffect, useMemo, useState, type FormEvent } from "react";
import "./RulesManagement.css";
import { downloadXlsxTemplate, parseXlsx } from "../utils/spreadsheet";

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
function generateRuleCode(existingCodes: string[] = []) {
  const used = new Set(existingCodes.map(code => code.toUpperCase()));
  let number = 1;
  while (used.has(`RULE${String(number).padStart(3, "0")}`)) number++;
  return `RULE${String(number).padStart(3, "0")}`;
}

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
          code: code.trim() ? code.trim().toUpperCase() : generateRuleCode(rules.map(rule => rule.code)),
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
      const parsedRows = file.name.toLowerCase().endsWith(".xlsx") ? await parseXlsx(file) : parseCsv(await file.text());
      const headers = parsedRows[0]?.map(value => value.trim());
      const isVietnameseTemplate = Boolean(headers && headers.join("|") === RULE_CSV_HEADERS.join("|"));
      const isLegacyTemplate = Boolean(headers && headers.join("|") === RULE_CSV_KEYS.join("|"));
      if (!isVietnameseTemplate && !isLegacyTemplate) {
        throw new Error("Tên hoặc thứ tự cột chưa đúng. Hãy tải file mẫu tiếng Việt để sử dụng đúng định dạng.");
      }
      if (parsedRows.length < 2) throw new Error("File CSV chưa có dòng dữ liệu.");
      const sourceKeys = isVietnameseTemplate ? RULE_CSV_KEYS : RULE_CSV_KEYS;
      const usedCodes = new Set(rules.map(rule => rule.code.toUpperCase()));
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
        const ruleCode = String(item.code || "").trim() ? String(item.code).trim().toUpperCase() : generateRuleCode([...usedCodes]);
        usedCodes.add(ruleCode);
        return { ...item, code: ruleCode, phase: RULE_PHASE_MAP[phaseValue], field: RULE_FIELD_MAP[fieldValue], operator: CSV_OPERATOR_MAP[operatorValue], value: Number(item.value) };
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
    downloadXlsxTemplate(RULE_CSV_HEADERS,["RULE001","Tối thiểu 2 ứng viên","Trước khi mở cuộc bầu cử","Số lượng ứng viên",">=","2","Chưa đủ số lượng ứng viên.","Kiểm tra số lượng ứng viên trước khi mở."],"mau-nhap-quy-tac.xlsx");
  }

