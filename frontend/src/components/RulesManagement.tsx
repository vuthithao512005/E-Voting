import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import "./RulesManagement.css";
import { downloadXlsxTemplate, parseXlsx } from "../utils/spreadsheet";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/+$/, "");
type ElectionOption = { id: string; title: string; status: string };
type Phase = "BEFORE_ELECTION_OPEN" | "BEFORE_RESULT_PUBLICATION";
type RuleItem = {
  id: string; code: string; name: string; description?: string | null; phase: Phase;
  failureMessage: string; isActive: boolean; scope: "GLOBAL" | "GROUP_ONLY"; deletedAt?: string | null; createdAt?: string;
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

const fieldLabels: Record<string, string> = Object.fromEntries(
  Object.values(fields).flat().map(item => [item.value, item.label])
);
const operatorSymbols: Record<string, string> = {
  GREATER_THAN_OR_EQUAL: "≥",
  GREATER_THAN: ">",
  LESS_THAN_OR_EQUAL: "≤",
  LESS_THAN: "<",
  EQUALS: "=",
  NOT_EQUALS: "≠"
};

const fieldInputConfig: Record<string, { label: string; unit: string; step: string; max?: number; help: string }> = {
  "election.candidateCount": { label: "Ngưỡng số lượng ứng viên", unit: "ứng viên", step: "1", help: "Nhập số nguyên, ví dụ 2 nghĩa là tối thiểu 2 ứng viên." },
  "election.eligibleVoterCount": { label: "Ngưỡng số cử tri đủ điều kiện", unit: "cử tri", step: "1", help: "Nhập số nguyên, ví dụ 100 nghĩa là có ít nhất 100 cử tri đủ điều kiện." },
  "election.durationHours": { label: "Ngưỡng thời lượng", unit: "giờ", step: "0.5", help: "Nhập thời lượng theo giờ; có thể dùng số thập phân, ví dụ 1.5 giờ." },
  "election.participationCount": { label: "Ngưỡng số người tham gia", unit: "người", step: "1", help: "Nhập số nguyên, ví dụ 50 nghĩa là có ít nhất 50 người đã tham gia." },
  "election.ballotCount": { label: "Ngưỡng số lá phiếu", unit: "lá phiếu", step: "1", help: "Nhập số nguyên, ví dụ 50 nghĩa là có ít nhất 50 lá phiếu." },
  "election.turnoutPercentage": { label: "Ngưỡng tỷ lệ tham gia", unit: "%", step: "0.01", max: 100, help: "Nhập tỷ lệ từ 0 đến 100; ví dụ 60 nghĩa là 60%, không nhập 0.6." }
};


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
const RULE_CSV_HEADERS = ["Mã quy tắc", "Tên quy tắc", "Phạm vi áp dụng", "Giai đoạn áp dụng", "Dữ liệu cần kiểm tra", "Điều kiện so sánh", "Giá trị so sánh", "Thông báo khi không đạt", "Mô tả"];
const RULE_CSV_KEYS = ["code", "name", "scope", "phase", "field", "operator", "value", "failureMessage", "description"];
const LEGACY_RULE_CSV_HEADERS = ["Mã quy tắc", "Tên quy tắc", "Giai đoạn áp dụng", "Dữ liệu cần kiểm tra", "Điều kiện so sánh", "Giá trị so sánh", "Thông báo khi không đạt", "Mô tả"];
const LEGACY_RULE_CSV_KEYS = ["code", "name", "phase", "field", "operator", "value", "failureMessage", "description"];
const LEGACY_RULE_CSV_ENGLISH_KEYS = ["code", "name", "phase", "field", "operator", "value", "failureMessage", "description"];
const RULE_SCOPE_MAP: Record<string, string> = {
  "Toàn cục": "GLOBAL", "GLOBAL": "GLOBAL",
  "Theo nhóm": "GROUP_ONLY", "GROUP_ONLY": "GROUP_ONLY"
};
const RULE_PHASE_MAP: Record<string, string> = {
  "Trước khi mở cuộc bầu cử": "BEFORE_ELECTION_OPEN",
  "Trước khi công bố kết quả": "BEFORE_RESULT_PUBLICATION",
  "BEFORE_ELECTION_OPEN": "BEFORE_ELECTION_OPEN",
  "BEFORE_RESULT_PUBLICATION": "BEFORE_RESULT_PUBLICATION"
};
const RULE_FIELD_MAP: Record<string, string> = {
  "Số lượng ứng viên": "election.candidateCount",
  "Số cử tri đủ điều kiện": "election.eligibleVoterCount",
  "Số cử tri hợp lệ": "election.eligibleVoterCount",
  "Thời lượng cuộc bầu cử (giờ)": "election.durationHours",
  "Số người đã tham gia": "election.participationCount",
  "Số người tham gia": "election.participationCount",
  "Tổng số lá phiếu": "election.ballotCount",
  "Tổng số phiếu": "election.ballotCount",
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
  const [ruleSearch, setRuleSearch] = useState("");
  const [ruleStatusFilter, setRuleStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE" | "DELETED">("ALL");
  const [ruleScopeFilter, setRuleScopeFilter] = useState<"ALL" | "GLOBAL" | "GROUP_ONLY">("ALL");
  const [ruleSort, setRuleSort] = useState<"NEWEST" | "OLDEST">("NEWEST");
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [phase, setPhase] = useState<Phase>("BEFORE_ELECTION_OPEN");
  const [scope, setScope] = useState<"GLOBAL" | "GROUP_ONLY">("GLOBAL");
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
  const importFileRef = useRef<HTMLInputElement>(null);
  const [importReport, setImportReport] = useState<{ summary: { total: number; imported: number; failed: number }; errors: Array<{ row: number; message: string }> } | null>(null);
  const [activeTab, setActiveTab] = useState<"rules" | "groups" | "test" | "history">("rules");
  const [rulePage, setRulePage] = useState<"list" | "create">("list");
  const [rulePageSize, setRulePageSize] = useState(20);
  const [ruleCurrentPage, setRuleCurrentPage] = useState(1);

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
    if (!selectedElectionId) {
      setOpenGroupId("");
      setResultGroupId("");
      setRulesLocked(false);
      return;
    }
    let active = true;
    setRulesLocked(true);
    setOpenGroupId("");
    setResultGroupId("");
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

  const phaseRules = useMemo(() => rules.filter(rule => rule.phase === groupPhase && rule.scope === "GROUP_ONLY" && rule.isActive && !rule.deletedAt), [rules, groupPhase]);
  const visibleRules = useMemo(() => {
    const normalize = (value: string) => value.toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
    const normalized = normalize(ruleSearch.trim());
    return rules.filter(rule => {
      const deleted = Boolean(rule.deletedAt);
      if (ruleStatusFilter === "DELETED" && !deleted) return false;
      if (ruleStatusFilter === "ACTIVE" && (!rule.isActive || deleted)) return false;
      if (ruleStatusFilter === "INACTIVE" && (rule.isActive || deleted)) return false;
      if (ruleScopeFilter !== "ALL" && rule.scope !== ruleScopeFilter) return false;
      if (normalized) {
        const searchable = [rule.code, rule.name, rule.description || "", ...rule.conditions.map(condition => `${condition.field} ${condition.operator} ${JSON.stringify(condition.value)}`)].join(" ");
        const normalizedSearchable = normalize(searchable);
        if (!normalizedSearchable.includes(normalized)) return false;
      }
      return true;
    }).sort((a, b) => ruleSort === "NEWEST" ? (b.createdAt || "").localeCompare(a.createdAt || "") : (a.createdAt || "").localeCompare(b.createdAt || ""));
  }, [rules, ruleSearch, ruleStatusFilter, ruleScopeFilter, ruleSort]);

  useEffect(() => { setRuleCurrentPage(1); }, [ruleSearch, ruleStatusFilter, ruleScopeFilter, ruleSort, rulePageSize]);
  const rulePageCount = Math.max(1, Math.ceil(visibleRules.length / rulePageSize));
  useEffect(() => { if (ruleCurrentPage > rulePageCount) setRuleCurrentPage(rulePageCount); }, [ruleCurrentPage, rulePageCount]);
  const paginatedRules = visibleRules.slice((ruleCurrentPage - 1) * rulePageSize, ruleCurrentPage * rulePageSize);

  async function createRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const numericValue = Number(value);
    const isCountField = field !== "election.durationHours" && field !== "election.turnoutPercentage";
    if (!Number.isFinite(numericValue) || numericValue < 0 || (isCountField && !Number.isInteger(numericValue))) {
      setError(isCountField ? "Trường này yêu cầu số nguyên không âm." : "Giá trị phải là số không âm hợp lệ.");
      return;
    }
    if (field === "election.turnoutPercentage" && numericValue > 100) {
      setError("Tỷ lệ tham gia phải nằm trong khoảng từ 0 đến 100%.");
      return;
    }
    setBusy(true); setError(""); setMessage("");
    try {
      await request("/api/rules", {
        method: "POST",
        body: JSON.stringify({
          code: code.trim() ? code.trim().toUpperCase() : generateRuleCode(rules.map(rule => rule.code)),
          name: name.trim(),
          description: description.trim(),
          phase,
          scope,
          failureMessage: failureMessage.trim(),
          conditions: [{ field, operator, value: Number(value) }]
        })
      });
      setCode(""); setName(""); setDescription("");
      setMessage("Đã tạo luật động.");
      setRulePage("list");
      setRuleCurrentPage(1);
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
      const isNewVietnameseTemplate = Boolean(headers && headers.join("|") === RULE_CSV_HEADERS.join("|"));
      const isLegacyVietnameseTemplate = Boolean(headers && headers.join("|") === LEGACY_RULE_CSV_HEADERS.join("|"));
      const isLegacyEnglishTemplate = Boolean(headers && headers.join("|") === LEGACY_RULE_CSV_ENGLISH_KEYS.join("|"));
      if (!isNewVietnameseTemplate && !isLegacyVietnameseTemplate && !isLegacyEnglishTemplate) {
        throw new Error("Tên hoặc thứ tự cột chưa đúng. Hãy tải file mẫu mới có cột Phạm vi áp dụng.");
      }
      if (parsedRows.length < 2) throw new Error("File CSV chưa có dòng dữ liệu.");
      const sourceKeys = isNewVietnameseTemplate ? RULE_CSV_KEYS : LEGACY_RULE_CSV_KEYS;
      const hasScopeColumn = isNewVietnameseTemplate;
      const usedCodes = new Set(rules.map(rule => rule.code.toUpperCase()));
      const dataRows = parsedRows.slice(1).map((values, index) => {
        const expectedColumns = hasScopeColumn ? RULE_CSV_HEADERS.length : LEGACY_RULE_CSV_HEADERS.length;
        if (values.length !== expectedColumns) throw new Error(`Dòng ${index + 2}: cần đúng ${expectedColumns} cột.`);
        const item = Object.fromEntries(sourceKeys.map((key, column) => [key, (values[column] || "").trim()]));
        const scopeValue = hasScopeColumn ? String(item.scope || "").trim() : "GROUP_ONLY";
        const phaseValue = String(item.phase || "");
        const fieldValue = String(item.field || "");
        const operatorValue = String(item.operator || "");
        if (!RULE_SCOPE_MAP[scopeValue]) throw new Error(`Dòng ${index + 2}: phạm vi áp dụng phải là "GLOBAL" (Toàn cục) hoặc "GROUP_ONLY" (Theo nhóm).`);
        if (!RULE_PHASE_MAP[phaseValue]) throw new Error(`Dòng ${index + 2}: giai đoạn phải là "Trước khi mở cuộc bầu cử" hoặc "Trước khi công bố kết quả".`);
        if (!RULE_FIELD_MAP[fieldValue]) throw new Error(`Dòng ${index + 2}: dữ liệu cần kiểm tra không hợp lệ. Hãy chọn một giá trị trong hướng dẫn.`);
        if (!CSV_OPERATOR_MAP[operatorValue]) throw new Error(`Dòng ${index + 2}: điều kiện so sánh phải là >=, >, <=, <, = hoặc !=.`);
        if (!String(item.value || "").trim() || !Number.isFinite(Number(item.value))) throw new Error(`Dòng ${index + 2}: giá trị so sánh phải là số.`);
        const ruleCode = String(item.code || "").trim() ? String(item.code).trim().toUpperCase() : generateRuleCode([...usedCodes]);
        usedCodes.add(ruleCode);
        return { ...item, code: ruleCode, scope: RULE_SCOPE_MAP[scopeValue], phase: RULE_PHASE_MAP[phaseValue], field: RULE_FIELD_MAP[fieldValue], operator: CSV_OPERATOR_MAP[operatorValue], value: Number(item.value) };
      });
      if (dataRows.length > 500) throw new Error("Mỗi lần chỉ được nhập tối đa 500 luật.");
      setImportRows(dataRows);
      setMessage(`Đã đọc ${dataRows.length} luật từ file. Nhấn “Nhập danh sách” để lưu.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không đọc được file CSV.");
    }
  }

  function clearRulesImport() {
    if (busy) return;
    setImportRows([]); setImportFileName(""); setImportReport(null); setError(""); setMessage("");
    if (importFileRef.current) importFileRef.current.value = "";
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
      if (importFileRef.current) importFileRef.current.value = "";
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể nhập danh sách luật.");
    } finally { setBusy(false); }
  }

  function downloadRulesTemplate() {
    downloadXlsxTemplate(RULE_CSV_HEADERS,["RULE001","Tối thiểu 2 ứng viên","GLOBAL","Trước khi mở cuộc bầu cử","Số lượng ứng viên",">=","2","Chưa đủ số lượng ứng viên.","Kiểm tra số lượng ứng viên trước khi mở."],"mau-nhap-quy-tac.xlsx");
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
    <div className="panel-heading rules-page-heading">
      <div><h3>{rulePage === "create" ? "Tạo luật mới" : "Quản lý Rules – Hybrid Rule Engine"}</h3><p>{rulePage === "create" ? "Khai báo điều kiện và phạm vi áp dụng cho luật mới." : "Quản lý luật cố định, luật động, nhóm điều kiện và lịch sử thực thi."}</p></div>
      {rulePage === "create" ? <button type="button" className="secondary-button" onClick={() => { setRulePage("list"); setError(""); }}>← Quay lại danh sách</button> : <div className="rules-heading-actions"><span className="rules-version">Fixed + Dynamic</span>{activeTab === "rules" && <button type="button" className="primary-button" onClick={() => { setError(""); setMessage(""); setRulePage("create"); }}>+ Tạo luật mới</button>}</div>}
    </div>
    {message && <div className="alert-success">{message}</div>}
    {error && <div className="alert-error">{error}</div>}
    {rulePage === "list" && <div className="rules-tabs">
      <button className={activeTab === "rules" ? "active" : ""} onClick={() => setActiveTab("rules")}>Danh sách luật</button>
      <button className={activeTab === "groups" ? "active" : ""} onClick={() => setActiveTab("groups")}>Nhóm luật & cuộc bầu cử</button>
      <button className={activeTab === "test" ? "active" : ""} onClick={() => setActiveTab("test")}>Kiểm thử luật</button>
      <button className={activeTab === "history" ? "active" : ""} onClick={() => { setActiveTab("history"); void loadHistory(); }}>Lịch sử thực thi</button>
    </div>}

    {rulePage === "create" ? <div className="rules-create-page">
      <section className="rules-form rules-import rules-import-create">
        <div className="rules-import-heading">
          <h4>Nhập nhiều quy tắc từ file</h4>
          <span>Excel / CSV UTF-8 · Tối đa 500 quy tắc</span>
        </div>
        <div className="rules-import-toolbar">
          <button type="button" className="rules-template-download" title="Tải xuống file Excel mẫu có sẵn một dòng dữ liệu minh họa" aria-label="Tải file mẫu Excel" onClick={() => { downloadRulesTemplate(); setMessage("Đã tạo file mẫu Excel. Kiểm tra thư mục Tải xuống của trình duyệt."); }}> <span aria-hidden="true">↓</span> Tải file mẫu Excel</button>
          <label className="rules-file-picker">
            <input ref={importFileRef} type="file" accept=".xlsx,.csv,text/csv" onChange={event => void readRulesCsv(event.target.files?.[0])} />
            <span>Chọn file</span>
          </label>
          {importFileName && <div className="rules-import-selected">
            <span>{importFileName}{importRows.length > 0 ? ` · ${importRows.length} quy tắc` : ""}</span>
            <button type="button" className="bulk-file-remove" aria-label="Bỏ file đã chọn" title="Bỏ file đã chọn" disabled={busy} onClick={clearRulesImport}>×</button>
          </div>}
          {importFileName && <button type="button" className="primary-button rules-import-submit" disabled={busy || importRows.length === 0} onClick={() => void importRules()}>
            {busy ? "Đang nhập..." : `Nhập ${importRows.length} quy tắc`}
          </button>}
        </div>
        {importReport && <div className="rules-import-report"><strong>Kết quả: {importReport.summary.imported} thành công · {importReport.summary.failed} thất bại · {importReport.summary.total} dòng</strong>{importReport.errors.length > 0 && <ul>{importReport.errors.map(item => <li key={item.row}>Dòng {item.row}: {item.message}</li>)}</ul>}</div>}
      </section>
      <form className="rules-form" onSubmit={createRule}>
        <h4>Tạo Dynamic Rule</h4>
        <div className="rules-form-grid">
          <label>Mã luật (không bắt buộc)<input value={code} onChange={event => setCode(event.target.value.toUpperCase())} placeholder="Để trống để hệ thống tự tạo mã" /></label>
          <label>Tên luật<input required minLength={3} value={name} onChange={event => setName(event.target.value)} placeholder="Số ứng viên tối thiểu" /></label>
          <label>Phạm vi áp dụng<select value={scope} onChange={event => setScope(event.target.value as typeof scope)}><option value="GLOBAL">Toàn cục – tự động áp dụng cho mọi cuộc bầu cử</option><option value="GROUP_ONLY">Theo nhóm – chỉ áp dụng khi được gắn vào nhóm luật</option></select></label>
          <label>Giai đoạn áp dụng<select value={phase} onChange={event => { const next = event.target.value as Phase; setPhase(next); setField(fields[next][0].value); }}><option value="BEFORE_ELECTION_OPEN">Trước khi mở bầu cử</option><option value="BEFORE_RESULT_PUBLICATION">Trước khi công bố kết quả</option></select></label>
          <label>Chỉ tiêu cần kiểm tra<select value={field} onChange={event => { setField(event.target.value); setValue("0"); }}>{fields[phase].map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          <label>Điều kiện so sánh<select value={operator} onChange={event => setOperator(event.target.value)}>{operators.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="rule-value-field"><span>{fieldInputConfig[field].label}</span><div className="rule-value-input"><input required type="number" min="0" max={fieldInputConfig[field].max} step={fieldInputConfig[field].step} value={value} onChange={event => setValue(event.target.value)} /><span>{fieldInputConfig[field].unit}</span></div><small className="rule-value-help">{fieldInputConfig[field].help}</small></label>
        </div>
        <label>Thông báo khi không đạt<input required value={failureMessage} onChange={event => setFailureMessage(event.target.value)} /></label>
        <label>Mô tả (không bắt buộc)<textarea value={description} onChange={event => setDescription(event.target.value)} /></label>
        <div className="form-actions"><button type="button" className="secondary-button" onClick={() => setRulePage("list")}>Hủy</button><button className="primary-button" disabled={busy}>{busy ? "Đang lưu..." : "Lưu luật"}</button></div>
      </form>

    </div> : activeTab === "rules" && <>
      <div className="rules-section-title"><h4>Fixed Rules</h4><span>Được định nghĩa trong Backend, không thể sửa tại giao diện.</span></div>
      <div className="rules-grid">
        {fixedRules.map(rule => <article className="rule-card fixed" key={rule.code}>
          <div><strong>{rule.code} · {rule.name}</strong><span className="rule-type">FIXED</span></div>
          <p>{rule.description}</p><small>Thực thi tại: {rule.enforcement}</small>
        </article>)}
      </div>
      <div className="rules-section-title"><h4>Dynamic Rules</h4><span>Admin cấu hình trong danh sách trường và toán tử được cho phép.</span></div>
      <div className="rules-list-controls"><input aria-label="Tìm kiếm luật" placeholder="Tìm theo mã, tên hoặc điều kiện..." value={ruleSearch} onChange={event => setRuleSearch(event.target.value)} /><select aria-label="Lọc trạng thái luật" value={ruleStatusFilter} onChange={event => setRuleStatusFilter(event.target.value as typeof ruleStatusFilter)}><option value="ALL">Tất cả trạng thái</option><option value="ACTIVE">Đang bật</option><option value="INACTIVE">Đã tắt</option><option value="DELETED">Đã xóa mềm</option></select><select aria-label="Lọc phạm vi luật" value={ruleScopeFilter} onChange={event => setRuleScopeFilter(event.target.value as typeof ruleScopeFilter)}><option value="ALL">Tất cả phạm vi</option><option value="GLOBAL">Toàn hệ thống</option><option value="GROUP_ONLY">Theo nhóm</option></select><select aria-label="Sắp xếp luật" value={ruleSort} onChange={event => setRuleSort(event.target.value as typeof ruleSort)}><option value="NEWEST">Mới nhất trước</option><option value="OLDEST">Cũ nhất trước</option></select></div>
      <div className="rules-table-summary">
        <span>Danh sách quy tắc</span>
        <strong>{visibleRules.length} / {rules.length} luật</strong>
      </div>
      <div className="table-wrap rules-table-wrap">
        <table className="rules-data-table" aria-label="Danh sách Dynamic Rules">
          <thead><tr><th className="rule-code-heading">MÃ LUẬT</th><th>TÊN QUY TẮC</th><th>GIAI ĐOẠN</th><th>ĐIỀU KIỆN ÁP DỤNG</th><th>PHẠM VI</th><th>TRẠNG THÁI</th><th className="rule-actions-heading">QUẢN LÝ</th></tr></thead>
          <tbody>{paginatedRules.map(rule => <tr key={rule.id} className={rule.deletedAt ? "rule-row-deleted" : ""}>
            <td className="rule-code-cell"><span className="rule-code">{rule.code}</span></td>
            <td className="rule-main-cell">
              <strong>{rule.name}</strong>
              {rule.description && <small>{rule.description}</small>}
            </td>
            <td><span className="rule-phase">{phaseLabels[rule.phase]}</span></td>
            <td>
              <div className="rule-condition-list">
                {rule.conditions.map((condition, index) => <div className="rule-condition" key={index}>
                  <span>{fieldLabels[condition.field] || condition.field}</span>
                  <b>{operatorSymbols[condition.operator] || condition.operator}</b>
                  <strong>{String(condition.value)}</strong>
                </div>)}
              </div>
            </td>
            <td><select className="rule-scope-select" aria-label={`Phạm vi của ${rule.code}`} value={rule.scope} disabled={busy || Boolean(rule.deletedAt)} onChange={async event => {
              const nextScope = event.target.value as "GLOBAL" | "GROUP_ONLY";
              try { await request(`/api/rules/${rule.id}`, { method: "PATCH", body: JSON.stringify({ scope: nextScope }) }); setMessage("Đã cập nhật phạm vi áp dụng."); await refresh(); }
              catch (err) { setError(err instanceof Error ? err.message : "Không thể đổi phạm vi luật."); }
            }}><option value="GLOBAL">Toàn hệ thống</option><option value="GROUP_ONLY">Theo nhóm</option></select></td>
            <td><span className={`rule-status ${rule.deletedAt ? "deleted" : rule.isActive ? "active" : "inactive"}`}><i />{rule.deletedAt ? "Đã xóa" : rule.isActive ? "Đang bật" : "Đã tắt"}</span></td>
            <td>
              <div className="rule-actions">
                {rule.deletedAt ? <button className="rule-action-button restore" disabled={busy} onClick={async () => { try { await request(`/api/rules/${rule.id}/restore`, { method: "POST" }); setMessage("Đã khôi phục luật ở trạng thái tắt."); await refresh(); } catch (err) { setError(err instanceof Error ? err.message : "Không thể khôi phục luật."); } }}>Khôi phục</button> : <>
                  <button className="rule-action-button toggle" disabled={busy} onClick={async () => {
                    try { await request(`/api/rules/${rule.id}`, { method: "PATCH", body: JSON.stringify({ isActive: !rule.isActive }) }); await refresh(); }
                    catch (err) { setError(err instanceof Error ? err.message : "Không thể cập nhật luật."); }
                  }}>{rule.isActive ? "Tắt" : "Bật"}</button>
                  <button className="rule-action-button delete" disabled={busy} onClick={async () => { if (!window.confirm(`Xóa mềm luật ${rule.code}? Luật sẽ ngừng áp dụng nhưng lịch sử vẫn được giữ.`)) return; try { await request(`/api/rules/${rule.id}`, { method: "DELETE" }); setMessage("Đã xóa mềm luật. Lịch sử thực thi vẫn được giữ."); await refresh(); } catch (err) { setError(err instanceof Error ? err.message : "Không thể xóa luật."); } }}>Xóa</button>
                </>}
              </div>
            </td>
          </tr>)}</tbody>
        </table>
        {visibleRules.length === 0 && <div className="empty-state">{rules.length === 0 ? "Chưa có luật động. Nhấn “Tạo luật mới” để bắt đầu." : "Không có luật phù hợp với bộ lọc hiện tại."}</div>}
      </div>
      {visibleRules.length > 0 && <div className="rules-pagination">
        <span>Đang xem {(ruleCurrentPage - 1) * rulePageSize + 1}–{Math.min(ruleCurrentPage * rulePageSize, visibleRules.length)} / {visibleRules.length} quy tắc phù hợp</span>
        <div className="rules-pagination-actions"><label>Số dòng<select value={rulePageSize} onChange={event => setRulePageSize(Number(event.target.value))}><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option></select></label><button type="button" disabled={ruleCurrentPage <= 1} onClick={() => setRuleCurrentPage(page => Math.max(1, page - 1))}>Trước</button><strong>Trang {ruleCurrentPage} / {rulePageCount}</strong><button type="button" disabled={ruleCurrentPage >= rulePageCount} onClick={() => setRuleCurrentPage(page => Math.min(rulePageCount, page + 1))}>Sau</button></div>
      </div>}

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
        <label>Cuộc bầu cử<select value={selectedElectionId} onChange={event => setSelectedElectionId(event.target.value)}><option value="">-- Chọn cuộc bầu cử --</option>{elections.map(election => <option key={election.id} value={election.id}>{election.title} ({election.status})</option>)}</select></label>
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
