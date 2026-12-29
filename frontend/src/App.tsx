import { useEffect, useRef, useState, type FormEvent } from "react";
import "./App.css";
import RulesManagement from "./components/RulesManagement";
import ClassesManagement from "./components/ClassesManagement";
import VoteReceipt, { type VoteReceiptData } from "./components/VoteReceipt";
import VoteTrendChart from "./components/VoteTrendChart";
import ElectionAuditPanel from "./components/ElectionAuditPanel";
import { downloadXlsxTemplate, parseXlsx } from "./utils/spreadsheet";
import logo from "./assets/logo.svg";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/+$/, "");

type User = {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  role: "ADMIN" | "STUDENT";
};

type LoginResponse = {
  message: string;
  token: string;
  user: User;
};

function App() {
  const [studentCode, setStudentCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");
  const [apiStatus, setApiStatus] = useState("Đang kiểm tra...");
  const [elections, setElections] = useState<any[]>([]);
  const electionListRequestId = useRef(0);
  const electionListInFlight = useRef(false);
  const electionListRefreshRequested = useRef(false);
  const electionListAbortController = useRef<AbortController | null>(null);
  const electionListLoaded = useRef(false);
  const voteHistoryRequestId = useRef(0);
  const [students, setStudents] = useState<any[]>([]);
  const [schoolClasses, setSchoolClasses] = useState<any[]>([]);
  const [studentClassFilter, setStudentClassFilter] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentPage, setStudentPage] = useState(1);
  const [studentColumns, setStudentColumns] = useState({ code:true, name:true, email:true, className:true, role:true });
  const [showStudentColumns, setShowStudentColumns] = useState(false);
  const [studentDetail, setStudentDetail] = useState<any>(null);
  const [editingStudentId, setEditingStudentId] = useState("");
  const [editingStudentForm, setEditingStudentForm] = useState({ studentCode: "", fullName: "", email: "", classId: "" });
  const [eligibleClassFilter, setEligibleClassFilter] = useState("");
  const [dashboardRefreshing, setDashboardRefreshing] = useState(false);
  const [backendOnline, setBackendOnline] = useState(false);
  const [sessionOnline, setSessionOnline] = useState(false);
  const [databaseOnline, setDatabaseOnline] = useState(false);
  const [electionLoading, setElectionLoading] = useState(false);
  const [electionSaving, setElectionSaving] = useState(false);
  const [showElectionForm, setShowElectionForm] = useState(false);
  const [electionTitle, setElectionTitle] = useState("");
  const [electionDescription, setElectionDescription] = useState("");
  const [electionType, setElectionType] = useState("OTHER");
  const [electionTypeFilter, setElectionTypeFilter] = useState("ALL");
  const [electionPage, setElectionPage] = useState(1);
  const [selectedElectionIds, setSelectedElectionIds] = useState<string[]>([]);
  const [electionInfoSaving, setElectionInfoSaving] = useState(false);
  const [electionInfoSaved, setElectionInfoSaved] = useState(false);
  const [electionStart, setElectionStart] = useState("");
  const [electionEnd, setElectionEnd] = useState("");
  const [newCandidateStudentIds, setNewCandidateStudentIds] = useState<string[]>([]);
  const [candidateClassFilter, setCandidateClassFilter] = useState("");
  const [candidateStudentSearch, setCandidateStudentSearch] = useState("");
  const [eligibleStudentSearch, setEligibleStudentSearch] = useState("");
  const [newEligibleStudentIds, setNewEligibleStudentIds] = useState<string[]>([]);
  const [activeSection, setActiveSection] = useState(() => sessionStorage.getItem("evoting_active_section") || "Tổng quan");
  const [clockNow, setClockNow] = useState(() => Date.now());
  const [actionMessage, setActionMessage] = useState("");
  const [statusChangeToast, setStatusChangeToast] = useState("");
  useEffect(() => {
    if (!statusChangeToast) return;
    const timeoutId = window.setTimeout(() => setStatusChangeToast(""), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [statusChangeToast]);
  const [actionError, setActionError] = useState("");
  const [selectedElectionId, setSelectedElectionId] = useState("");
  const [eligibleStudents, setEligibleStudents] = useState<any[]>([]);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);
  const eligibilityRequestId = useRef(0);
  const [candidateCode, setCandidateCode] = useState("");
  const [candidateName, setCandidateName] = useState("");
  const [candidateManifesto, setCandidateManifesto] = useState("");
  const [editingCandidateId, setEditingCandidateId] = useState("");
  const [studentForm, setStudentForm] = useState({ studentCode: "", fullName: "", email: "", password: "", classId: "" });
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [readNotificationKeys, setReadNotificationKeys] = useState<string[]>([]);
  const [ruleExecutions, setRuleExecutions] = useState<any[]>([]);
  const [scheduleRuleCheckNotices, setScheduleRuleCheckNotices] = useState<Array<{ electionId: string; result: any }>>([]);
  const [voteStatuses, setVoteStatuses] = useState<Record<string, { eligible: boolean; hasVoted: boolean }>>({});
  const [profileForm, setProfileForm] = useState({ fullName: "", email: "" });
  const [profileSaving, setProfileSaving] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [observationElectionId, setObservationElectionId] = useState("");
  const [observationEndsAt, setObservationEndsAt] = useState<number | null>(null);
  const [observationNow, setObservationNow] = useState(() => Date.now());
  const [observationCompleted, setObservationCompleted] = useState(false);
  const [simulationData, setSimulationData] = useState<{ candidates: any[]; timeline: Array<{ at: string; votes: Record<string, number> }>; remainingEligible: number; initialEligible: number; remainingStudents: Array<{ id: string; studentCode: string; fullName: string }>; activity: Array<{ studentCode: string; fullName: string; candidateName: string; at: string }> } | null>(null);

  useEffect(() => {
    if (!observationEndsAt) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setObservationNow(now);
      if (now >= observationEndsAt) {
        setObservationEndsAt(null);
        setObservationCompleted(true);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [observationEndsAt]);

  useEffect(() => {
    if (!observationEndsAt || !simulationData || simulationData.candidates.length === 0 || simulationData.remainingEligible <= 0) return;
    const simulationTimer = window.setInterval(() => {
      setSimulationData(current => {
        if (!current || Date.now() >= observationEndsAt || current.remainingEligible <= 0) return current;
        const nextVotes = { ...current.timeline[current.timeline.length - 1].votes };
        const available = [...current.remainingStudents];
        const generatedVotes = Math.min(available.length, 2 + Math.floor(Math.random() * 2));
        const newActivity = [];
        for (let index = 0; index < generatedVotes; index += 1) {
          const studentIndex = Math.floor(Math.random() * available.length);
          const [student] = available.splice(studentIndex, 1);
          const candidate = current.candidates[Math.floor(Math.random() * current.candidates.length)];
          nextVotes[candidate.id] = (nextVotes[candidate.id] || 0) + 1;
          newActivity.push({
            studentCode: student.studentCode,
            fullName: student.fullName,
            candidateName: candidate.fullName,
            at: new Date().toISOString()
          });
        }
        const total = Object.values(nextVotes).reduce((sum, count) => sum + count, 0);
        return {
          candidates: current.candidates.map(candidate => ({
            ...candidate, votes: nextVotes[candidate.id] || 0,
            percentage: total ? Number((((nextVotes[candidate.id] || 0) / total) * 100).toFixed(2)) : 0
          })),
          timeline: [...current.timeline, { at: new Date().toISOString(), votes: nextVotes }],
          remainingEligible: available.length,
          initialEligible: current.initialEligible,
          remainingStudents: available,
          activity: [...newActivity, ...current.activity].slice(0, 20)
        };
      });
    }, 60000);
    return () => window.clearInterval(simulationTimer);
  }, [observationEndsAt, simulationData?.remainingEligible, Boolean(simulationData)]);

  async function startFiveMinuteObservation() {
    const selected = elections.find(item => item.id === observationElectionId);
    if (!selected || selected.status !== "OPEN") {
      setActionError("Chỉ có thể bắt đầu theo dõi khi cuộc bầu cử đang ở trạng thái Đang diễn ra.");
      return;
    }
    setActionError("");
    setObservationNow(Date.now());
    setObservationCompleted(false);
    const startedAt = Date.now();
    const token = sessionStorage.getItem("evoting_token");
    if (!token) {
      setActionError("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
      return;
    }
    try {
      const previewResponse = await fetch(`${API_URL}/api/elections/${selected.id}/simulation-preview`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store"
      });
      const previewPayload = await previewResponse.json();
      if (!previewResponse.ok) throw new Error(previewPayload.message || "Không thể kiểm tra danh sách đủ điều kiện mô phỏng.");
      const preview = previewPayload.data;
      const baseCandidates = Array.isArray(preview?.candidates) ? preview.candidates : [];
      const availableStudents = Array.isArray(preview?.eligibleStudents) ? preview.eligibleStudents : [];
      const eligibleCount = Number(preview?.eligibleUnvotedCount || availableStudents.length);
      if (!baseCandidates.length) throw new Error("Cuộc bầu cử chưa có ứng viên. Chưa bắt đầu phiên mô phỏng.");
      if (eligibleCount <= 0) throw new Error("Không còn sinh viên đủ điều kiện chưa bỏ phiếu để mô phỏng.");
      const simulationCandidates = baseCandidates.map((candidate: any) => ({ ...candidate, votes: 0, percentage: 0 }));
      setResultElectionId(selected.id);
      setSimulationData({
        candidates: simulationCandidates,
        timeline: [{ at: new Date(startedAt).toISOString(), votes: Object.fromEntries(simulationCandidates.map((candidate: any) => [candidate.id, 0])) }],
        remainingEligible: eligibleCount,
        initialEligible: eligibleCount,
        remainingStudents: availableStudents,
        activity: []
      });
      const loadedResults = await loadElectionResults(selected.id, true);
      if (!loadedResults) throw new Error("Không tải được dữ liệu cuộc bầu cử.");
      setObservationEndsAt(startedAt + 5 * 60 * 1000);
      setActiveSection("Báo cáo");
    } catch (error) {
      setSimulationData(null);
      setObservationEndsAt(null);
      setActionError(error instanceof Error ? error.message : "Không thể bắt đầu phiên mô phỏng.");
    }
  }

  const [voteHistory, setVoteHistory] = useState<any[]>([]);
  const [voteHistoryLoading, setVoteHistoryLoading] = useState(false);
  const [voteHistoryError, setVoteHistoryError] = useState("");
  const voteHistoryLoadedForUser = useRef("");
  const [selectedVoteElectionId, setSelectedVoteElectionId] = useState("");
  const [selectedCandidateId, setSelectedCandidateId] = useState("");
  const [voteSubmitting, setVoteSubmitting] = useState(false);
  const voteSubmissionLock = useRef(false);
  const [voteReceipt, setVoteReceipt] = useState<VoteReceiptData | null>(null);
  const [resultElectionId, setResultElectionId] = useState("");
  const [electionResults, setElectionResults] = useState<any>(null);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [electionSearch, setElectionSearch] = useState("");
  const [electionStatusFilter, setElectionStatusFilter] = useState("ALL");
  const [candidateSearch, setCandidateSearch] = useState("");
  const [managedCandidateStudentIds, setManagedCandidateStudentIds] = useState<string[]>([]);
  const [managedCandidateClassFilter, setManagedCandidateClassFilter] = useState("");
  const [managedCandidateSearch, setManagedCandidateSearch] = useState("");
  const [selectedEligibilityStudentIds, setSelectedEligibilityStudentIds] = useState<string[]>([]);
  const [eligibilityRosterClassFilter, setEligibilityRosterClassFilter] = useState("");
  const [eligibilityRosterSearch, setEligibilityRosterSearch] = useState("");
  const [detailElectionId, setDetailElectionId] = useState("");
  const [editingElectionForm, setEditingElectionForm] = useState({ title: "", description: "", electionType: "OTHER", startAt: "", endAt: "" });
  const [electionDetailTab, setElectionDetailTab] = useState<"info" | "candidates" | "voters">("info");
  const [bulkRows, setBulkRows] = useState<string[][]>([]);
  const [bulkErrors, setBulkErrors] = useState<string[]>([]);
  const [bulkFileName, setBulkFileName] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);
  const bulkFileInputRef = useRef<HTMLInputElement>(null);



  useEffect(() => { if (user) setProfileForm({ fullName: user.fullName, email: user.email }); }, [user?.id, user?.fullName, user?.email]);

  useEffect(() => {
    if (!user) {
      setReadNotificationKeys([]);
      return;
    }
    try {
      const saved = localStorage.getItem(`evoting_read_notifications_${user.id}`);
      const parsed = saved ? JSON.parse(saved) : [];
      setReadNotificationKeys(Array.isArray(parsed) ? parsed.filter((key): key is string => typeof key === "string") : []);
    } catch {
      setReadNotificationKeys([]);
    }
  }, [user?.id]);

  // RuleExecution được lưu trong CSDL nên thông báo vẫn còn sau khi tải lại trang.
  useEffect(() => {
    if (user?.role !== "ADMIN") {
      setRuleExecutions([]);
      return;
    }
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    let active = true;
    fetch(`${API_URL}/api/rules/executions`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store"
    }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không tải được lịch sử kiểm tra Rules.");
      if (active) {
        const rows = Array.isArray(data.data) ? data.data : [];
        setRuleExecutions(rows);
        const latest = new Map<string, any>();
        for (const execution of rows) {
          if (execution.phase !== "BEFORE_ELECTION_OPEN" || !execution.ruleId) continue;
          const key = `${execution.electionId}:${execution.ruleId}`;
          if (!latest.has(key)) latest.set(key, execution);
        }
        const failed = new Map<string, any[]>();
        for (const execution of latest.values()) {
          if (execution.passed) continue;
          const election = elections.find(item => item.id === execution.electionId);
          if (!election || election.status !== "SCHEDULED") continue;
          const items = failed.get(execution.electionId) || [];
          items.push(execution);
          failed.set(execution.electionId, items);
        }
        setScheduleRuleCheckNotices(Array.from(failed.entries()).map(([electionId, evaluations]) => ({
          electionId,
          result: {
            passed: false,
            evaluations: evaluations.map(item => ({
              passed: false,
              ruleCode: item.rule?.code,
              ruleName: item.rule?.name,
              message: item.message
            }))
          }
        })));
      }
    }).catch(() => {
      // Không làm gián đoạn trang quản trị nếu lịch sử Rules tạm thời không tải được.
    });
    return () => { active = false; };
  }, [user?.id, elections]);

  // Cập nhật giao diện tại các mốc bắt đầu/kết thúc; mỗi mốc chỉ đồng bộ dữ liệu một lần.
  const handledElectionBoundaries = useRef(new Set<string>());

  useEffect(() => {
    const now = Date.now();
    const boundaries = elections.flatMap((election: any) => [
      { key: `${election.id}:start`, time: new Date(election.startAt).getTime() },
      { key: `${election.id}:end`, time: new Date(election.endAt).getTime() }
    ]);
    const nextBoundary = boundaries
      .filter(({ key, time }) =>
        Number.isFinite(time) && time > now && !handledElectionBoundaries.current.has(key)
      )
      .sort((a, b) => a.time - b.time)[0];

    if (!nextBoundary) return;
    const timer = window.setTimeout(() => {
      const currentTime = Date.now();
      boundaries
        .filter(({ time }) => Number.isFinite(time) && time <= currentTime)
        .forEach(({ key }) => handledElectionBoundaries.current.add(key));

      setClockNow(currentTime);
      // Backend worker tự mở/đóng theo lịch; tải lại một lần để nhận trạng thái mới.
      const token = sessionStorage.getItem("evoting_token");
      if (user?.role === "STUDENT" && token) void loadElections(token);
    }, Math.max(0, nextBoundary.time - now) + 250);

    return () => window.clearTimeout(timer);
  }, [elections, user?.role]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (activeSection !== "Sinh viên" || user?.role !== "ADMIN") return;
      const target = event.target as HTMLElement | null;
      const isTyping = !!target && (target.isContentEditable || ["INPUT","TEXTAREA","SELECT"].includes(target.tagName));
      if (isTyping) return;
      if (event.altKey && event.shiftKey && event.key.toLowerCase() === "n") { event.preventDefault(); setShowStudentForm(true); }
      if (event.altKey && event.shiftKey && event.key.toLowerCase() === "f") { event.preventDefault(); document.querySelector<HTMLInputElement>(".student-directory-toolbar input")?.focus(); }
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "e") { event.preventDefault(); exportStudentData("json"); }
      if (event.altKey && event.shiftKey && event.key.toLowerCase() === "u") {
        event.preventDefault();
        const selected = students.find((student:any) => selectedStudentIds.includes(student.id));
        if (selected) startEditStudent(selected); else setActionError("Chọn một sinh viên trước khi dùng phím tắt sửa.");
      }
      if (event.altKey && event.shiftKey && event.key.toLowerCase() === "d") {
        event.preventDefault();
        if (selectedStudentIds.length) bulkDeleteStudents(); else setActionError("Chọn ít nhất một sinh viên trước khi dùng phím tắt xóa.");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [activeSection, user, students, selectedStudentIds, exportStudentData]);

  function exportStudentData(format: "json" | "csv") {
    const rows = students.map((s:any) => ({ studentCode:s.studentCode, fullName:s.fullName, email:s.email, classCode:s.class?.code || "", className:s.class?.name || "", role:s.role }));
    const csv = ["Mã sinh viên,Họ và tên,Email,Mã lớp,Tên lớp,Vai trò", ...rows.map((r:any) => [r.studentCode,r.fullName,r.email,r.classCode,r.className,r.role].map((v:any) => '"' + String(v ?? "").replace(/"/g,'""') + '"').join(","))].join("\r\n");
    const blob = new Blob([format === "json" ? JSON.stringify(rows,null,2) : "\uFEFF" + csv], {type:format === "json" ? "application/json;charset=utf-8" : "text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href=url; a.download="danh-sach-sinh-vien." + format; a.click(); URL.revokeObjectURL(url);
  }

  async function copySelectedStudentRows() {
    const rows = students.filter((s:any) => selectedStudentIds.includes(s.id)).map((s:any) => ({studentCode:s.studentCode,fullName:s.fullName,email:s.email,classCode:s.class?.code || ""}));
    try { await navigator.clipboard.writeText(JSON.stringify(rows,null,2)); setActionMessage("Đã sao chép " + rows.length + " bản ghi."); }
    catch { setActionError("Không thể truy cập clipboard. Hãy cấp quyền sao chép cho trình duyệt."); }
  }

  async function bulkDeleteStudents() {
    const rows = students.filter((s:any) => selectedStudentIds.includes(s.id));
    if (!rows.length || !window.confirm("Xóa " + rows.length + " sinh viên đã chọn? Lịch sử tham gia bầu cử sẽ được bảo toàn.")) return;
    const token = sessionStorage.getItem("evoting_token"); if (!token) return;
    let deleted = 0; const errors:string[] = [];
    for (const s of rows) {
      try { const response = await fetch(API_URL + "/api/students/" + s.id,{method:"DELETE",headers:{Authorization:"Bearer " + token}}); const data = await response.json(); if (!response.ok) throw new Error(data.message || "Không thể xóa"); deleted++; }
      catch (error) { errors.push(s.studentCode + ": " + (error instanceof Error ? error.message : "Lỗi")); }
    }
    setSelectedStudentIds([]); setActionMessage("Đã xóa " + deleted + "/" + rows.length + " sinh viên.");
    if (errors.length) setActionError(errors.join(" | ")); await loadStudents();
  }

  function copyStudent(student:any) {
    setStudentForm({studentCode:student.studentCode + "-COPY",fullName:student.fullName + " (Bản sao)",email:"copy." + student.email,password:"",classId:student.classId || ""});
    setShowStudentForm(true); setActionMessage("Đã sao chép thông tin. Kiểm tra mã và email trước khi tạo tài khoản.");
  }


  async function loadElections(token: string) {
    // Polling, đổi tab và thao tác làm mới dùng chung một khóa; không gửi request
    // mới khi request danh sách trước vẫn đang chờ Backend.
    if (electionListInFlight.current) {
      electionListRefreshRequested.current = true;
      return;
    }
    const requestId = ++electionListRequestId.current;
    const controller = new AbortController();
    electionListAbortController.current = controller;
    electionListInFlight.current = true;
    // Chỉ hiện trạng thái tải khi chưa có dữ liệu; các lần đồng bộ sau chạy nền.
    if (!electionListLoaded.current) setElectionLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/elections`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không tải được danh sách cuộc bầu cử.");
      if (requestId === electionListRequestId.current && !controller.signal.aborted && sessionStorage.getItem("evoting_token") === token) {
        const rows = Array.isArray(data.data) ? data.data : [];
        if (user?.role === "STUDENT") {
          setVoteStatuses(Object.fromEntries(rows.map((election: any) => [
            election.id,
            election.voteStatus || { eligible: false, hasVoted: false }
          ])));
        }
        setElections(rows);
        electionListLoaded.current = true;
      }
    } catch (err) {
      if (!controller.signal.aborted && requestId === electionListRequestId.current) {
        setActionError(err instanceof Error ? err.message : "Không thể tải dữ liệu.");
      }
    } finally {
      if (requestId === electionListRequestId.current) {
        electionListInFlight.current = false;
        electionListAbortController.current = null;
        setElectionLoading(false);
        const refreshAgain = electionListRefreshRequested.current;
        electionListRefreshRequested.current = false;
        if (refreshAgain && !controller.signal.aborted && sessionStorage.getItem("evoting_token") === token) {
          void loadElections(token);
        }
      }
    }
  }

  async function loadMyVoteHistory(token: string) {
    const requestId = ++voteHistoryRequestId.current;
    setVoteHistoryLoading(true);
    setVoteHistoryError("");
    try {
      const response = await fetch(`${API_URL}/api/elections/my/participations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không tải được lịch sử bỏ phiếu.");
      if (requestId === voteHistoryRequestId.current) {
        setVoteHistory(Array.isArray(data.data) ? data.data : []);
        voteHistoryLoadedForUser.current = user?.id || "";
      }
    } catch (err) {
      if (requestId === voteHistoryRequestId.current) {
        setVoteHistoryError(err instanceof Error ? err.message : "Không thể tải lịch sử bỏ phiếu.");
      }
    } finally {
      if (requestId === voteHistoryRequestId.current) setVoteHistoryLoading(false);
    }
  }

  async function createElection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    setActionMessage("");
    setActionError("");
    const startTime = new Date(electionStart).getTime();
    const endTime = new Date(electionEnd).getTime();
    if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) {
      setActionError("Vui lòng nhập thời gian bắt đầu và kết thúc hợp lệ.");
      return;
    }
    if (endTime <= startTime) {
      setActionError("Thời gian kết thúc phải sau thời gian bắt đầu.");
      return;
    }

    const selectedCandidates = newCandidateStudentIds.map(studentId =>
      students.find(student => student.id === studentId)
    );
    if (selectedCandidates.some(student => !student || !student.studentCode || !student.fullName)) {
      setActionError("Danh sách ứng viên có sinh viên không còn hợp lệ. Vui lòng tải lại danh sách và chọn lại ứng viên.");
      return;
    }
    const candidateCodes = selectedCandidates.map(student => student!.studentCode.trim().toLocaleLowerCase("vi-VN"));
    if (new Set(candidateCodes).size !== candidateCodes.length) {
      setActionError("Danh sách ứng viên có mã sinh viên bị trùng. Vui lòng kiểm tra lại.");
      return;
    }

    setElectionSaving(true);
    try {
      const response = await fetch(`${API_URL}/api/elections`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: electionTitle.trim(),
          description: electionDescription.trim(),
          electionType,
          startAt: new Date(electionStart).toISOString(),
          endAt: new Date(electionEnd).toISOString(),
          candidates: selectedCandidates.map(student => ({
            candidateCode: student!.studentCode.trim(),
            fullName: student!.fullName.trim(),
            manifesto: ""
          })),
          eligibleStudentIds: newEligibleStudentIds
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể tạo cuộc bầu cử.");
      setElectionTitle("");
      setElectionDescription("");
      setElectionType("OTHER");
      setElectionStart("");
      setElectionEnd("");
      setNewCandidateStudentIds([]);
      setCandidateClassFilter("");
      setCandidateStudentSearch("");
      setEligibleStudentSearch("");
      setNewEligibleStudentIds([]);
      setShowElectionForm(false);
      setActionMessage("Đã tạo cuộc bầu cử mới.");
      await loadElections(token);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setElectionSaving(false);
    }
  }

  function toDateTimeLocal(value: string) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  }

  function openElectionManagement(item: any) {
    setDetailElectionId(item.id); setSelectedElectionId(item.id); setElectionDetailTab("info");
    setElectionInfoSaved(false);
    setEditingElectionForm({ title:item.title||"", description:item.description||"", electionType:item.electionType||"OTHER", startAt:toDateTimeLocal(item.startAt), endAt:toDateTimeLocal(item.endAt) });
    setSelectedEligibilityStudentIds([]); setManagedCandidateStudentIds([]);
    setEligibilityRosterSearch(""); setManagedCandidateSearch(""); setEligibilityRosterClassFilter(""); setManagedCandidateClassFilter("");
    setEditingCandidateId(""); if (user?.role === "ADMIN") loadEligibleStudents(item.id);
  }

  async function updateElectionInfo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = sessionStorage.getItem("evoting_token");
    if (!token || !detailElectionId || electionInfoSaving) return;
    const startAt = new Date(editingElectionForm.startAt);
    const endAt = new Date(editingElectionForm.endAt);
    if (!Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime()) || endAt <= startAt) {
      setActionError("Thời gian kết thúc phải sau thời gian bắt đầu.");
      return;
    }
    setElectionInfoSaving(true);
    setElectionInfoSaved(false);
    setActionError("");
    setActionMessage("");
    try {
      const response = await fetch(`${API_URL}/api/elections/${detailElectionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: editingElectionForm.title.trim(),
          description: editingElectionForm.description.trim(),
          electionType: editingElectionForm.electionType,
          startAt: startAt.toISOString(),
          endAt: endAt.toISOString()
        })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Không thể cập nhật cuộc bầu cử.");
      }
      await loadElections(token);
      setElectionInfoSaved(true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setElectionInfoSaving(false);
    }
  }

  async function updateElectionStatus(id: string, status: string) {
    if (status === "CLOSED" && !window.confirm("Đóng cuộc bầu cử này? Sau khi đóng, hệ thống không cho phép mở lại.")) return;
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    setActionMessage("");
    setActionError("");
    try {
      const response = await fetch(`${API_URL}/api/elections/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể cập nhật trạng thái.");
      if (status === "SCHEDULED" && data.scheduleRuleCheck) {
        setScheduleRuleCheckNotices(current => [...current.filter(item => item.electionId !== id), { electionId: id, result: data.scheduleRuleCheck }]);
        if (data.scheduleRuleCheck.passed) {
          setActionMessage("Đã lên lịch thành công. Tất cả Rules áp dụng hiện đều đạt.");
          setStatusChangeToast("Đã lên lịch thành công.");
        } else {
          const failures = (data.scheduleRuleCheck.evaluations || [])
            .filter((item: any) => !item.passed)
            .map((item: any) => `${item.code || item.name || item.ruleCode || item.ruleName || "Luật"}: ${item.message}`);
          setActionMessage("Đã lưu trạng thái Đã lên lịch, nhưng cuộc bầu cử chưa đủ điều kiện tự động mở. Xem các Rules chưa đạt bên dưới.");
          setStatusChangeToast("Đã lưu lịch, nhưng cuộc bầu cử chưa đạt điều kiện mở theo Rules.");
          setScheduleRuleCheckNotices(current => [...current.filter(item => item.electionId !== id), { electionId: id, result: { ...data.scheduleRuleCheck, failures } }]);
        }
      } else {
        setScheduleRuleCheckNotices(current => current.filter(item => item.electionId !== id));
        setActionMessage("Đã cập nhật trạng thái cuộc bầu cử.");
        setStatusChangeToast("Đã cập nhật trạng thái cuộc bầu cử.");
      }
      await loadElections(token);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    }
  }

  async function deleteElection(id: string) {
    if (!window.confirm("Bạn có chắc chắn muốn xóa cuộc bầu cử này?")) return;
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    setActionMessage("");
    setActionError("");
    try {
      const response = await fetch(`${API_URL}/api/elections/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể xóa cuộc bầu cử.");
      setActionMessage("Đã xóa cuộc bầu cử.");
      await loadElections(token);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    }
  }


  async function bulkDeleteElections() {
    const rows = elections.filter((item:any) => selectedElectionIds.includes(item.id));
    if (!rows.length || !window.confirm("Bạn có chắc chắn muốn xóa " + rows.length + " cuộc bầu cử đã chọn?")) return;
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    setActionMessage("");
    setActionError("");
    let deleted = 0;
    const errors:string[] = [];
    for (const item of rows) {
      try {
        const response = await fetch(API_URL + "/api/elections/" + item.id, { method:"DELETE", headers:{ Authorization:"Bearer " + token } });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Không thể xóa");
        deleted++;
      } catch (error) {
        errors.push(item.title + ": " + (error instanceof Error ? error.message : "Lỗi"));
      }
    }
    setSelectedElectionIds([]);
    setActionMessage("Đã xóa " + deleted + "/" + rows.length + " cuộc bầu cử.");
    if (errors.length) setActionError(errors.join(" | "));
    await loadElections(token);
  }

  async function loadStudents() {
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    const response = await fetch(`${API_URL}/api/students`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Không tải được danh sách sinh viên.");
    setStudents(data.data || []);
  }


  function parseImportCsv(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [], cell = "", quoted = false;
    const input = text.replace(/^\uFEFF/, "");
    for (let i = 0; i < input.length; i++) {
      const ch = input[i];
      if (ch === '"') {
        if (quoted && input[i + 1] === '"') { cell += '"'; i++; }
        else quoted = !quoted;
      } else if (ch === "," && !quoted) { row.push(cell.trim()); cell = ""; }
      else if ((ch === "\n" || ch === "\r") && !quoted) {
        if (ch === "\r" && input[i + 1] === "\n") i++;
        row.push(cell.trim()); cell = "";
        if (row.some(v => v !== "")) rows.push(row);
        row = [];
      } else cell += ch;
    }
    if (quoted) throw new Error("File CSV không hợp lệ: có trường mở dấu ngoặc kép nhưng chưa được đóng.");
    row.push(cell.trim());
    if (row.some(v => v !== "")) rows.push(row);
    return rows;
  }

  function normalizeSearchText(value: unknown) {
    return String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLocaleLowerCase("vi-VN")
      .trim()
      .replace(/\s+/g, " ");
  }

  function normalizeImportHeader(value: string) {
    return value
      .normalize("NFKC")
      .replace(/[\uFEFF\u200B-\u200D\u2060]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLocaleLowerCase("vi-VN");
  }

  type ImportKind = "students" | "elections" | "candidates";

  async function readBulkRows(file: File, kind: ImportKind) {
    if (!file.name.toLowerCase().endsWith(".xlsx")) return parseImportCsv(await file.text());
    const rows = await parseXlsx(file);
    return kind === "elections" ? rows.map((row,index) => index === 0 ? row : row.map((value,column) =>
      (column === 3 || column === 4) && /^\d+(\.\d+)?$/.test(value) ? new Date(Date.UTC(1899,11,30)+Number(value)*86400000).toISOString() : value
    )) : rows;
  }

  function validateBulkRows(kind: ImportKind, rows: string[][]) {
    const errors: string[] = [];
    const expected = kind === "students" ? 5 : kind === "elections" ? 5 : 3;
    const maxRows = kind === "elections" ? 200 : 500;
    if (rows.length > maxRows) errors.push(`File vượt quá giới hạn ${maxRows} dòng.`);
    const seen = new Set<string>();
    rows.forEach((row, index) => {
      const line = index + 2;
      if (row.length !== expected) errors.push(`Dòng ${line}: cần đúng ${expected} cột, hiện có ${row.length}.`);
      const requiredIndexes = kind === "students" ? [0,1,2,3] : kind === "elections" ? [0,2,3,4] : [0,1];
      if (requiredIndexes.some(column => !row[column]?.trim())) errors.push(`Dòng ${line}: thiếu trường bắt buộc.`);
      if (kind === "students" && row.length === 5) {
        if (row[2] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row[2])) errors.push(`Dòng ${line}: email không hợp lệ.`);
        if (row[3] && row[3].length < 8) errors.push(`Dòng ${line}: mật khẩu phải có ít nhất 8 ký tự.`);
      }
      if (kind === "elections" && row.length === 5) {
        const validTypes = ["Cấp lớp","Đoàn","Hội sinh viên","Cấp trường","Câu lạc bộ","Khác","CLASS","YOUTH_UNION","STUDENT_ASSOCIATION","UNIVERSITY","CLUB","OTHER"];
        const hasTimezone = (value: string) => /(?:Z|[+-](?:0\d|1\d|2[0-3]):[0-5]\d)$/i.test(value.trim());
        const start = new Date(row[3]), end = new Date(row[4]);
        if (!hasTimezone(row[3]) || !hasTimezone(row[4]) || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) errors.push(`Dòng ${line}: ngày giờ phải đúng ISO 8601 có múi giờ và kết thúc sau bắt đầu.`);
        if (!validTypes.some(type => type.toLocaleLowerCase("vi-VN") === row[2].trim().toLocaleLowerCase("vi-VN"))) errors.push(`Dòng ${line}: loại cuộc bầu cử không hợp lệ. Chọn Cấp lớp, Đoàn, Hội sinh viên, Cấp trường, Câu lạc bộ hoặc Khác.`);
      }
      if (kind !== "elections" && row.length === expected) {
        const key = row[0].trim();
        if (key && seen.has(key)) errors.push(`Dòng ${line}: mã ${kind === "students" ? "sinh viên" : "ứng viên"} bị trùng trong file.`);
        seen.add(key);
        if (kind === "students") {
          const email = row[2]?.trim().toLowerCase();
          const emailKey = `email:${email}`;
          if (email && seen.has(emailKey)) errors.push(`Dòng ${line}: email bị trùng trong file.`);
          if (email) seen.add(emailKey);
        }
      }
    });
    if (rows.length === 0) errors.push("File không có dữ liệu.");
    return errors;
  }

  async function confirmBulkImport(kind: ImportKind) {
    const token = sessionStorage.getItem("evoting_token");
    if (!token || bulkErrors.length || !bulkRows.length) return;
    if (kind === "candidates" && !selectedElectionId) { setActionError("Hãy chọn cuộc bầu cử trước khi nhập ứng viên."); return; }
    const keys = kind === "students" ? ["studentCode","fullName","email","password","classCode"] : kind === "elections" ? ["title","description","electionType","startAt","endAt"] : ["candidateCode","fullName","manifesto"];
    const electionTypes: Record<string,string> = {"Cấp lớp":"CLASS","Đoàn":"YOUTH_UNION","Hội sinh viên":"STUDENT_ASSOCIATION","Cấp trường":"UNIVERSITY","Câu lạc bộ":"CLUB","Khác":"OTHER"};
    const rows = bulkRows.map(row => Object.fromEntries(keys.map((key,index)=>[key,kind === "elections" && index === 2 ? (electionTypes[row[index]] || row[index]) : row[index]])));
    const endpoint = kind === "students" ? "/api/students/bulk" : kind === "elections" ? "/api/elections/bulk" : `/api/elections/${selectedElectionId}/candidates/bulk`;
    setBulkBusy(true); setActionError(""); setActionMessage("");
    try {
      const response = await fetch(`${API_URL}${endpoint}`, {method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},body:JSON.stringify({ rows })});
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể nhập dữ liệu.");
      if (data.summary) {
        setActionMessage(`Đã nhập thành công ${data.summary.imported}/${data.summary.total} dòng; ${data.summary.failed} dòng có lỗi.`);
        if (Array.isArray(data.errors) && data.errors.length) {
          setActionError(data.errors.map((item: { row: number; message: string }) => `Dòng ${item.row}: ${item.message}`).join(" | "));
        }
      } else {
        setActionMessage(data.message || "Nhập dữ liệu thành công.");
      }
      setBulkRows([]); setBulkErrors([]); setBulkFileName("");
      if (bulkFileInputRef.current) bulkFileInputRef.current.value = "";
      await loadElections(token); if (kind === "students") await loadStudents();
    } catch (err) { setActionError(err instanceof Error ? err.message : "Có lỗi khi nhập dữ liệu."); }
    finally { setBulkBusy(false); }
  }

  function downloadBulkTemplate(kind: ImportKind) {
    const templates: Record<ImportKind,{headers:string[];sample:string[];fileName:string}> = {
      students:{headers:["Mã sinh viên","Họ và tên","Email","Mật khẩu","Mã lớp"],sample:["SV001","Nguyễn Văn A","sv001@example.com","Matkhau123","D18CNPM4"],fileName:"mau-nhap-sinh-vien.xlsx"},
      elections:{headers:["Tên cuộc bầu cử","Mô tả","Loại cuộc bầu cử","Thời gian bắt đầu","Thời gian kết thúc"],sample:["Bầu ban cán sự lớp","Bầu ban cán sự học kỳ 2","Cấp lớp","2026-12-15T08:00:00.000Z","2026-12-16T08:00:00.000Z"],fileName:"mau-nhap-cuoc-bau-cu.xlsx"},
      candidates:{headers:["Mã ứng viên","Họ và tên ứng viên","Chương trình hành động"],sample:["UV001","Nguyễn Văn A","Phấn đấu vì tập thể"],fileName:"mau-nhap-ung-vien.xlsx"}
    };
    const item=templates[kind];downloadXlsxTemplate(item.headers,item.sample,item.fileName);
  }

  function clearBulkImport() {
    if (bulkBusy) return;
    setBulkRows([]); setBulkErrors([]); setBulkFileName("");
    if (bulkFileInputRef.current) bulkFileInputRef.current.value = "";
  }

  function renderBulkImport(kind: ImportKind) {
    const config = kind === "students" ? {
      headers: ["Mã sinh viên", "Họ và tên", "Email", "Mật khẩu", "Mã lớp"],
      keys: ["studentCode", "fullName", "email", "password", "classCode"],
      descriptions: ["Mã định danh của sinh viên; không được trùng.", "Họ tên đầy đủ của sinh viên.", "Địa chỉ email hợp lệ.", "Mật khẩu ban đầu, tối thiểu 8 ký tự.", "Mã lớp đã tạo trong mục Lớp học; để trống nếu chưa phân lớp."],
      sample: "SV001,Nguyễn Văn A,sv001@example.com,Matkhau123,D18CNPM4",
      limit: "Tối đa 500 sinh viên mỗi lần nhập."
    } : kind === "elections" ? {
      headers: ["Tên cuộc bầu cử", "Mô tả", "Loại cuộc bầu cử", "Thời gian bắt đầu", "Thời gian kết thúc"],
      keys: ["title", "description", "electionType", "startAt", "endAt"],
      descriptions: ["Tên hiển thị của cuộc bầu cử.", "Thông tin giới thiệu; có thể để trống.", "Chọn: Cấp lớp, Đoàn, Hội sinh viên, Cấp trường, Câu lạc bộ hoặc Khác.", "Thời điểm bắt đầu, theo định dạng ISO 8601 và có múi giờ.", "Thời điểm kết thúc, theo định dạng ISO 8601 và có múi giờ; phải sau thời gian bắt đầu."],
      sample: "Bầu ban cán sự lớp,Bầu ban cán sự học kỳ 2,Cấp lớp,2026-12-15T08:00:00.000Z,2026-12-16T08:00:00.000Z",
      limit: "Tối đa 200 cuộc bầu cử mỗi lần nhập."
    } : {
      headers: ["Mã ứng viên", "Họ và tên ứng viên", "Chương trình hành động"],
      keys: ["candidateCode", "fullName", "manifesto"],
      descriptions: ["Mã định danh của ứng viên trong cuộc bầu cử; không được trùng.", "Họ tên đầy đủ của ứng viên.", "Nội dung giới thiệu/chương trình hành động; có thể để trống."],
      sample: "UV001,Nguyễn Văn A,Phấn đấu vì tập thể",
      limit: "Tối đa 500 ứng viên mỗi lần nhập."
    };
    return <div className="bulk-import-panel">
      {kind === "candidates" && <label>Cuộc bầu cử<select value={selectedElectionId} onChange={e=>{setSelectedElectionId(e.target.value);setBulkRows([]);setBulkErrors([]);setBulkFileName("");}}><option value="">-- Chọn cuộc bầu cử --</option>{elections.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select></label>}
      <div className="bulk-import-guide"><small>Thứ tự cột: <strong>{config.headers.join(", ")}</strong>. {config.limit} Hỗ trợ Excel (.xlsx) và CSV UTF-8.</small></div>
      <div className="bulk-import-actions">
        <button type="button" className="secondary-button" onClick={() => downloadBulkTemplate(kind)}>Tải file mẫu Excel</button>
        <label>Chọn file Excel / CSV<input ref={bulkFileInputRef} type="file" accept=".xlsx,.csv,text/csv" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;setBulkFileName(file.name);try{const all=await readBulkRows(file,kind);const expectedHeaders=config.headers;const actualHeaders=Array.from(all[0]||[],value=>normalizeImportHeader(value??""));while(actualHeaders.length>0&&actualHeaders[actualHeaders.length-1]==="")actualHeaders.pop();const legacyHeaders=kind==="students"?["studentCode","fullName","email","password"]:config.keys;const normalizedExpected=expectedHeaders.map(normalizeImportHeader);const normalizedLegacy=legacyHeaders.map(normalizeImportHeader);const isVietnamese=normalizedExpected.join("|")===actualHeaders.join("|");const isLegacy=normalizedLegacy.join("|")===actualHeaders.join("|");const dataRows=all.slice(1).map(row=>kind==="students"&&row.length===4?[...row,""]:row);setBulkRows(dataRows);setBulkErrors([...(isVietnamese||isLegacy?[]:[`Dòng tiêu đề chưa đúng. Tiêu đề hệ thống đọc được: ${JSON.stringify(all[0] || [])}. Tiêu đề yêu cầu: ${expectedHeaders.join(", ")}. Hãy kiểm tra hàng đầu tiên của file Excel.`]),...validateBulkRows(kind,dataRows)]);}catch(err){setBulkRows([]);setBulkErrors([err instanceof Error?err.message:"Không thể đọc file Excel/CSV."]);}}} /></label>
        {bulkFileName && <div className="bulk-file-selected"><span>{bulkFileName}</span><button type="button" className="bulk-file-remove" aria-label="Bỏ file đã chọn" title="Bỏ file đã chọn" disabled={bulkBusy} onClick={clearBulkImport}>×</button></div>}
      </div>
      {bulkFileName && <p className="muted-note">File: {bulkFileName} · {bulkRows.length} dòng dữ liệu</p>}
      {bulkErrors.length>0 && <div className="alert-error"><strong>Phát hiện lỗi:</strong>{bulkErrors.map((err,i)=><p key={i}>{err}</p>)}</div>}
      {bulkRows.length>0 && <><div className="table-wrap"><table><thead><tr>{config.headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{bulkRows.slice(0,10).map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{kind==="students"&&j===3?"••••••••":cell}</td>)}</tr>)}</tbody></table></div><p className="muted-note">Xem trước tối đa 10 dòng.</p></>}
      {bulkFileName && <button type="button" className="primary-button" disabled={!bulkRows.length||!!bulkErrors.length||bulkBusy||(kind==="candidates"&&!selectedElectionId)} onClick={()=>confirmBulkImport(kind)}>{bulkBusy?"Đang nhập...":`Xác nhận nhập ${bulkRows.length} dòng`}</button>}
    </div>;
  }

  async function createStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    setActionError(""); setActionMessage("");
    try {
      const response = await fetch(`${API_URL}/api/students`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(studentForm)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể tạo sinh viên.");
      setStudentForm({ studentCode: "", fullName: "", email: "", password: "", classId: "" });
      setShowStudentForm(false);
      setActionMessage("Đã tạo tài khoản sinh viên.");
      await loadStudents();
    } catch (err) { setActionError(err instanceof Error ? err.message : "Có lỗi xảy ra."); }
  }

  async function updateStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = sessionStorage.getItem("evoting_token");
    if (!token || !editingStudentId) return;
    setActionError(""); setActionMessage("");
    try {
      const response = await fetch(`${API_URL}/api/students/${editingStudentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(editingStudentForm)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể cập nhật sinh viên.");
      setEditingStudentId("");
      setActionMessage("Đã cập nhật thông tin sinh viên.");
      await loadStudents();
    } catch (err) { setActionError(err instanceof Error ? err.message : "Có lỗi xảy ra."); }
  }

  function startEditStudent(student: any) {
    setEditingStudentId(student.id);
    setEditingStudentForm({ studentCode: student.studentCode, fullName: student.fullName, email: student.email, classId: student.classId || "" });
  }

  async function deleteStudent(student: any) {
    const participationCount = Number(student._count?.participations || 0);
    const warning = participationCount > 0
      ? "Sinh viên " + student.studentCode + " đã tham gia " + participationCount + " lượt bầu cử. Nếu xóa tài khoản, thông tin định danh sẽ bị xóa và lịch sử tham gia vẫn được giữ ở dạng ẩn danh để bảo toàn thống kê. Bạn có chắc chắn muốn tiếp tục?"
      : "Bạn có chắc chắn muốn xóa tài khoản sinh viên " + student.studentCode + "?";
    if (!window.confirm(warning)) return;
    const id = student.id;
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    setActionError(""); setActionMessage("");
    try {
      const response = await fetch(`${API_URL}/api/students/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể xóa sinh viên.");
      setActionMessage(data.message || "Đã xóa tài khoản sinh viên.");
      setSelectedStudentIds(current => current.filter(studentId => studentId !== id));
      if (editingStudentId === id) setEditingStudentId("");
      await loadStudents();
    } catch (err) { setActionError(err instanceof Error ? err.message : "Có lỗi xảy ra."); }
  }

  async function updateCandidate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = sessionStorage.getItem("evoting_token");
    if (!token || !selectedElectionId || !editingCandidateId) return;
    const normalizedCode = candidateCode.trim();
    const normalizedName = candidateName.trim().replace(/\s+/g, " ");
    if (!normalizedCode || normalizedName.length < 2) {
      setActionError("Mã ứng viên không được để trống; họ tên tối thiểu 2 ký tự.");
      return;
    }
    setActionError(""); setActionMessage("");
    try {
      const response = await fetch(`${API_URL}/api/elections/${selectedElectionId}/candidates/${editingCandidateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ candidateCode: normalizedCode, fullName: normalizedName, manifesto: candidateManifesto.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể cập nhật ứng viên.");
      setEditingCandidateId(""); setCandidateCode(""); setCandidateName(""); setCandidateManifesto("");
      setActionMessage("Đã cập nhật thông tin ứng viên.");
      await loadElections(token);
    } catch (err) { setActionError(err instanceof Error ? err.message : "Có lỗi xảy ra."); }
  }

  function startEditCandidate(candidate: any) {
    setEditingCandidateId(candidate.id);
    setCandidateCode(candidate.candidateCode);
    setCandidateName(candidate.fullName);
    setCandidateManifesto(candidate.manifesto || "");
  }


  async function loadEligibleStudents(electionId: string) {
    const requestId = ++eligibilityRequestId.current;
    const token = sessionStorage.getItem("evoting_token");
    if (!token || !electionId) {
      setEligibleStudents([]);
      setEligibilityLoading(false);
      return;
    }
    setEligibleStudents([]);
    setEligibilityLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/elections/${electionId}/eligibility`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không tải được danh sách cử tri.");
      if (requestId === eligibilityRequestId.current) setEligibleStudents(data.data || []);
    } catch (err) {
      if (requestId === eligibilityRequestId.current) {
        setEligibleStudents([]);
        setActionError(err instanceof Error ? err.message : "Không tải được danh sách cử tri.");
      }
    } finally {
      if (requestId === eligibilityRequestId.current) setEligibilityLoading(false);
    }
  }

  async function removeEligibility(student: any) {
    const election = elections.find((item) => item.id === selectedElectionId);
    if (!election) return;
    if (!window.confirm("Xóa " + student.fullName + " (" + student.studentCode + ") khỏi danh sách được phép bỏ phiếu của cuộc bầu cử này? Tài khoản và các cuộc bầu cử khác không bị ảnh hưởng.")) return;
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    setActionError(""); setActionMessage("");
    try {
      const response = await fetch(`${API_URL}/api/elections/${selectedElectionId}/eligibility/${student.id}`, {
        method: "DELETE", headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể xóa quyền tham gia.");
      setActionMessage(data.message || "Đã xóa sinh viên khỏi cuộc bầu cử.");
      await loadEligibleStudents(selectedElectionId);
      await loadElections(token);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    }
  }

  async function addSelectedEligibleStudents() {
    const token = sessionStorage.getItem("evoting_token");
    if (!token || !selectedElectionId || !selectedEligibilityStudentIds.length) return;
    setActionError(""); setActionMessage("");
    let added = 0;
    const errors: string[] = [];
    for (const studentId of selectedEligibilityStudentIds) {
      const student = students.find((item) => item.id === studentId);
      if (!student) continue;
      try {
        const response = await fetch(`${API_URL}/api/elections/${selectedElectionId}/eligibility`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ studentCode: student.studentCode })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Không thể cấp quyền.");
        added++;
      } catch (err) {
        errors.push(student.studentCode + ": " + (err instanceof Error ? err.message : "Lỗi"));
      }
    }
    setSelectedEligibilityStudentIds([]);
    if (added) setActionMessage("Đã cấp quyền cho " + added + " sinh viên.");
    if (errors.length) setActionError("Không cấp được " + errors.length + " sinh viên: " + errors.join(" | "));
    await loadEligibleStudents(selectedElectionId);
    await loadElections(token);
  }

  async function addSelectedCandidates() {
    const token = sessionStorage.getItem("evoting_token");
    if (!token || !selectedElectionId || !managedCandidateStudentIds.length) return;
    setActionError(""); setActionMessage("");
    let added = 0;
    const errors: string[] = [];
    for (const studentId of managedCandidateStudentIds) {
      const student = students.find((item) => item.id === studentId);
      if (!student) continue;
      try {
        const response = await fetch(`${API_URL}/api/elections/${selectedElectionId}/candidates`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ candidateCode: student.studentCode, fullName: student.fullName, manifesto: "" })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Không thể thêm ứng viên.");
        added++;
      } catch (err) {
        errors.push(student.studentCode + ": " + (err instanceof Error ? err.message : "Lỗi"));
      }
    }
    setManagedCandidateStudentIds([]);
    if (added) setActionMessage("Đã thêm " + added + " ứng viên từ danh sách sinh viên.");
    if (errors.length) setActionError("Không thêm được " + errors.length + " ứng viên: " + errors.join(" | "));
    await loadElections(token);
  }

  async function deleteCandidate(electionId: string, candidateId: string) {
    if (!window.confirm("Bạn có chắc chắn muốn xóa ứng viên này?")) return;
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    setActionError(""); setActionMessage("");
    if (editingCandidateId === candidateId) { setEditingCandidateId(""); setCandidateCode(""); setCandidateName(""); setCandidateManifesto(""); }
    try {
      const response = await fetch(`${API_URL}/api/elections/${electionId}/candidates/${candidateId}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể xóa ứng viên.");
      setActionMessage("Đã xóa ứng viên.");
      await loadElections(token);
    } catch (err) { setActionError(err instanceof Error ? err.message : "Có lỗi xảy ra."); }
  }

  async function submitVote() {
    if (voteSubmissionLock.current) return;
    if (!selectedVoteElectionId || !selectedCandidateId) {
      setActionError("Vui lòng chọn một ứng viên trước khi bỏ phiếu.");
      return;
    }
    const electionId = selectedVoteElectionId;
    const candidateId = selectedCandidateId;
    const election = elections.find((item) => item.id === electionId);
    const candidate = election?.candidates?.find((item: any) => item.id === candidateId);
    if (!election || !candidate) return;
    if (!window.confirm(`Bạn xác nhận bỏ phiếu cho ứng viên ${candidate.fullName}? Sau khi gửi, bạn không thể thay đổi lựa chọn.`)) return;

    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    voteSubmissionLock.current = true;
    setVoteSubmitting(true);
    setActionError("");
    setActionMessage("");
    try {
      const response = await fetch(`${API_URL}/api/elections/${electionId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ candidateId })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể gửi phiếu bầu.");
      setVoteStatuses((current) => ({
        ...current,
        [electionId]: { eligible: true, hasVoted: true }
      }));
      setSelectedCandidateId((current) => current === candidateId ? "" : current);
      // Lich su chi duoc tai khi nguoi dung mo trang; danh dau cache cu de lan mo tiep theo cap nhat.
      voteHistoryLoadedForUser.current = "";
      if (activeSection === "Lịch sử bỏ phiếu") void loadMyVoteHistory(token);
      setVoteReceipt({
        electionTitle: election.title,
        receiptId: String(data.data?.receiptId || "N/A"),
        createdAt: String(data.data?.createdAt || new Date().toISOString()),
        studentCode: user?.studentCode || "",
        fullName: user?.fullName || ""
      });
      setActionMessage("Bỏ phiếu thành công. Phiếu của bạn đã được ghi nhận.");
    } catch (err) {
      // The vote request may have reached the server even if its response was lost.
      // Reconcile using the participation receipt endpoint; it never reveals the selected candidate.
      try {
        const historyResponse = await fetch(`${API_URL}/api/elections/my/participations`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store"
        });
        const historyData = await historyResponse.json();
        if (!historyResponse.ok) {
          setActionError(historyData.message || "Không thể đối chiếu trạng thái phiếu. Hãy kiểm tra kết nối và tải lại lịch sử tham gia trước khi thử gửi lại.");
          return;
        }

        const confirmedParticipation = (Array.isArray(historyData.data) ? historyData.data : [])
          .find((item: any) => item.election?.id === electionId);

        if (confirmedParticipation) {
          setVoteStatuses((current) => ({
            ...current,
            [electionId]: { eligible: true, hasVoted: true }
          }));
          setSelectedCandidateId((current) => current === candidateId ? "" : current);
          // Da truy van lich su de doi chieu bien nhan; tai su dung ket qua nay, khong goi API lan nua.
          setVoteHistory(Array.isArray(historyData.data) ? historyData.data : []);
          voteHistoryLoadedForUser.current = user?.id || "";
          setVoteReceipt({
            electionTitle: election.title,
            receiptId: String(confirmedParticipation.receiptId || "N/A"),
            createdAt: String(confirmedParticipation.createdAt || new Date().toISOString()),
            studentCode: user?.studentCode || "",
            fullName: user?.fullName || ""
          });
          setActionMessage("Phiếu đã được hệ thống ghi nhận. Phản hồi gửi phiếu trước đó bị gián đoạn, nhưng trạng thái đã được xác minh.");
          setActionError("");
        } else {
          setActionError(`${err instanceof Error ? err.message : "Không nhận được phản hồi khi gửi phiếu."} Chưa tìm thấy biên nhận trong lịch sử. Hãy tải lại trạng thái trước khi thử gửi lại.`);
        }
      } catch {
        setActionError("Không xác minh được trạng thái phiếu do mất kết nối. Hãy kiểm tra lại kết nối và tải lại lịch sử tham gia trước khi thử gửi lại. Hệ thống vẫn ngăn ghi nhận phiếu trùng.");
      }
    } finally {
      voteSubmissionLock.current = false;
      setVoteSubmitting(false);
    }
  }


  async function loadElectionResults(electionId: string, live = false) {
    const token = sessionStorage.getItem("evoting_token");
    if (!token || !electionId) return;
    setResultsLoading(true);
    setElectionResults(null);
    setActionError("");
    try {
      const endpoint = live ? "live-results" : "results";
      const response = await fetch(`${API_URL}/api/elections/${electionId}/${endpoint}`, {
        headers: { Authorization: `Bearer ${token}`, "Cache-Control": "no-cache" },
        cache: "no-store"
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể tải kết quả bầu cử.");
      setElectionResults(data.data);
      return data.data;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Không thể tải kết quả bầu cử.");
      return null;
    } finally {
      setResultsLoading(false);
    }
  }

  async function decideElectionResult(decision: "RECOGNIZED" | "REJECTED") {
    const token = sessionStorage.getItem("evoting_token");
    if (!token || !resultElectionId) return;
    const confirmation = decision === "RECOGNIZED"
      ? "Bạn xác nhận công nhận kết quả cuộc bầu cử này?"
      : "Bạn xác nhận không công nhận kết quả cuộc bầu cử này?";
    if (!window.confirm(confirmation)) return;
    setActionError("");
    try {
      const response = await fetch(`${API_URL}/api/elections/${resultElectionId}/result-decision`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ decision })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể lưu quyết định công nhận kết quả.");
      setElectionResults((current: any) => current ? {
        ...current,
        election: { ...current.election, resultDecision: data.data.resultDecision, resultDecisionAt: data.data.resultDecisionAt, resultDecidedById: data.data.resultDecidedById }
      } : current);
      setElections((current: any[]) => current.map(item => item.id === resultElectionId ? {
        ...item, resultDecision: data.data.resultDecision, resultDecisionAt: data.data.resultDecisionAt, resultDecidedById: data.data.resultDecidedById
      } : item));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Không thể lưu quyết định công nhận kết quả.");
    }
  }


  async function loadDashboardData() {
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    setDashboardRefreshing(true);
    setActionError("");
    const healthCheck = fetch(`${API_URL}/api/health`)
      .then(async (response) => {
        setBackendOnline(response.ok);
        const health = response.ok ? await response.json() : null;
        setDatabaseOnline(health?.database === "ok");
      })
      .catch(() => {
        setBackendOnline(false);
        setDatabaseOnline(false);
      });
    try {
      const [electionResponse, studentResponse, classResponse] = await Promise.all([
        fetch(`${API_URL}/api/elections`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/api/students`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/api/classes`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      const [electionData, studentData, classData] = await Promise.all([
        electionResponse.json(),
        studentResponse.json(),
        classResponse.json()
      ]);
      if (!electionResponse.ok) throw new Error(electionData.message || "Không tải được dữ liệu bầu cử.");
      if (!studentResponse.ok) throw new Error(studentData.message || "Không tải được danh sách sinh viên.");
      if (!classResponse.ok) throw new Error(classData.message || "Không tải được danh sách lớp học.");

      // Commit the dashboard data together so a failed request cannot leave a
      // misleading mixture of fresh and stale sections on the admin screen.
      setElections(electionData.data || []);
      setStudents(studentData.data || []);
      setSchoolClasses(classData.data || []);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Không thể tải dữ liệu tổng quan.");
    } finally {
      await healthCheck;
      setDashboardRefreshing(false);
    }
  }
  useEffect(() => {
    if (user?.role === "ADMIN") {
      loadDashboardData();
      return;
    }
    if (user?.role !== "STUDENT") return;
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    void loadElections(token);
  }, [user?.id]);

  // Đồng bộ trạng thái từ Backend worker; chỉ gọi API khi tab đang hiển thị.
  useEffect(() => {
    if (user?.role !== "ADMIN" && user?.role !== "STUDENT") return;
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;

    const refreshElectionStatuses = () => {
      if (document.visibilityState === "visible") void loadElections(token);
    };
    const interval = window.setInterval(refreshElectionStatuses, 15_000);
    document.addEventListener("visibilitychange", refreshElectionStatuses);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshElectionStatuses);
      // Hủy request của phiên cũ khi đăng xuất hoặc đổi tài khoản.
      electionListRequestId.current += 1;
      electionListAbortController.current?.abort();
      electionListAbortController.current = null;
      electionListInFlight.current = false;
      electionListRefreshRequested.current = false;
    };
  }, [user?.id, user?.role]);

  useEffect(() => {
    const selectedElection = elections.find((item: any) => item.id === resultElectionId);
    if (
      user?.role !== "ADMIN" ||
      activeSection !== "Báo cáo" ||
      !resultElectionId ||
      selectedElection?.status !== "OPEN"
    ) return;

    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    let active = true;
    let inFlight = false;

    const refreshLiveResults = async () => {
      if (!active || inFlight || document.visibilityState !== "visible") return;
      inFlight = true;
      try {
        const response = await fetch(`${API_URL}/api/elections/${resultElectionId}/live-results`, {
          headers: { Authorization: `Bearer ${token}`, "Cache-Control": "no-cache" },
          cache: "no-store"
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Không thể cập nhật thống kê trực tiếp.");
        if (active) {
          setElectionResults(data.data);
          setActionError("");
        }
      } catch {
        // Giữ nguyên số liệu gần nhất khi mạng chập chờn; lần polling sau sẽ thử lại.
      } finally {
        inFlight = false;
      }
    };

    void refreshLiveResults();
    const interval = window.setInterval(() => { void refreshLiveResults(); }, 5_000);
    const handleVisibility = () => { if (document.visibilityState === "visible") void refreshLiveResults(); };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [user?.id, user?.role, activeSection, resultElectionId, elections]);

  useEffect(() => {
    const selectedElection = elections.find((item: any) => item.id === resultElectionId);
    if (
      user?.role === "ADMIN" &&
      activeSection === "Báo cáo" &&
      selectedElection?.status === "CLOSED" &&
      electionResults?.election?.status === "OPEN"
    ) {
      // Khi cuộc bầu cử vừa đóng, chuyển từ số liệu trực tiếp sang bảng kết quả cuối
      // để Admin xem xét và tự quyết định.
      void loadElectionResults(resultElectionId, false);
    }
  }, [user?.id, user?.role, activeSection, resultElectionId, elections, electionResults?.election?.status]);

  useEffect(() => {
    if (user?.role !== "STUDENT" || activeSection !== "Lịch sử bỏ phiếu" || voteHistoryLoadedForUser.current === user?.id) return;
    const token = sessionStorage.getItem("evoting_token");
    if (token) void loadMyVoteHistory(token);
  }, [user?.id, user?.role, activeSection]);

  useEffect(() => {
    if (!user) return;

    const allowedSections = user.role === "ADMIN"
      ? ["Tổng quan", "Cuộc bầu cử", "Ứng viên", "Sinh viên", "Lớp học", "Báo cáo", "Quản lý Rules"]
      : ["Tổng quan", "Cuộc bầu cử", "Lá phiếu", "Lịch sử bỏ phiếu", "Hồ sơ cá nhân"];

    if (!allowedSections.includes(activeSection)) {
      setActiveSection("Tổng quan");
      return;
    }

    sessionStorage.setItem("evoting_active_section", activeSection);
  }, [activeSection, user]);

  useEffect(() => {
    let active = true;

    // Kiểm tra Backend độc lập, không chặn quá trình khôi phục phiên đăng nhập.
    async function checkBackendHealth() {
      try {
        const health = await fetch(`${API_URL}/api/health`);
        const healthData = health.ok ? await health.json() : null;
        if (active) {
          setApiStatus(health.ok ? "Đang hoạt động" : "Không khả dụng");
          setBackendOnline(health.ok);
          setDatabaseOnline(healthData?.database === "ok");
        }
      } catch {
        if (active) {
          setApiStatus("Không kết nối được");
          setBackendOnline(false);
          setDatabaseOnline(false);
        }
      }
    }

    async function checkSession() {
      const token = sessionStorage.getItem("evoting_token");

      if (!token) {
        if (active) {
          setSessionOnline(false);
          setChecking(false);
        }
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
          sessionStorage.removeItem("evoting_token");
          if (active) {
            setUser(null);
            setSessionOnline(false);
          }
          return;
        }

        const data = await response.json();
        if (active) {
          setUser(data.user);
          setSessionOnline(true);
        }
      } catch {
        if (active) {
          setSessionOnline(false);
          setError("Không thể kết nối Backend. Hãy kiểm tra máy chủ.");
        }
      } finally {
        if (active) setChecking(false);
      }
    }

    void checkBackendHealth();
    void checkSession();

    return () => {
      active = false;
    };
  }, []);


  async function saveStudentProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = sessionStorage.getItem("evoting_token");
    if (!token || !user) return;
    setActionMessage("");
    setActionError("");
    setProfileSaving(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/me/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ fullName: profileForm.fullName.trim(), email: profileForm.email.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể cập nhật hồ sơ.");
      setUser(data.user);
      setProfileForm({ fullName: data.user.fullName, email: data.user.email });
      setActionMessage(data.message || "Cập nhật hồ sơ thành công.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Không thể cập nhật hồ sơ.");
    } finally {
      setProfileSaving(false);
    }
  }

  async function changeStudentPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = sessionStorage.getItem("evoting_token");
    if (!token) return;
    setActionMessage("");
    setActionError("");
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setActionError("Mật khẩu xác nhận không khớp.");
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setActionError("Mật khẩu mới phải có ít nhất 8 ký tự.");
      return;
    }
    setPasswordSaving(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/me/password`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Không thể đổi mật khẩu.");
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setActionMessage(data.message || "Đổi mật khẩu thành công.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Không thể đổi mật khẩu.");
    } finally {
      setPasswordSaving(false);
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!studentCode.trim() || !password) {
      setError("Vui lòng nhập đầy đủ mã đăng nhập và mật khẩu.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentCode: studentCode.trim(),
          password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Đăng nhập không thành công.");
      }

      const result = data as LoginResponse;

      sessionStorage.setItem("evoting_token", result.token);
      setUser(result.user);
      setPassword("");
    } catch (err) {
      if (err instanceof TypeError) {
        setError("Không thể kết nối máy chủ. Hãy kiểm tra Backend đang chạy.");
      } else {
        setError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
      }
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    sessionStorage.removeItem("evoting_token");
    sessionStorage.removeItem("evoting_active_section");
    setUser(null);
    setStudentCode("");
    setPassword("");
    setError("");
    setVoteHistory([]);
    setVoteHistoryError("");
    setVoteHistoryLoading(false);
    setVoteReceipt(null);
    setVoteStatuses({});
    setSelectedVoteElectionId("");
    setSelectedCandidateId("");
    setActionMessage("");
    setActionError("");
  }

  if (checking) {
    return (
      <main className="loading-screen">
        <div className="loading-spinner" />
        <p>Đang kiểm tra phiên đăng nhập...</p>
      </main>
    );
  }

  if (user) {
    const isAdmin = user.role === "ADMIN";
    const statusNotificationItems = elections.flatMap((election: any) => {
      // Chỉ gắn nhãn tự động khi Backend ghi rõ nguồn chuyển trạng thái là worker.
      // Không suy luận từ updatedAt vì thao tác sửa mô tả có thể làm mới trường này.
      const startAt = new Date(election.startAt).getTime();
      const endAt = new Date(election.endAt).getTime();
      const statusChangedAt = new Date(election.statusChangedAt || "").getTime();
      const status = voteStatuses[election.id];

      if (isAdmin) {
        const recentScheduledTransition =
          ["SCHEDULE_OPEN", "SCHEDULE_CLOSE", "SCHEDULE_EXPIRED"].includes(election.statusChangeSource) &&
          Number.isFinite(statusChangedAt) &&
          statusChangedAt <= clockNow &&
          clockNow - statusChangedAt <= 24 * 60 * 60 * 1000;
        if (election.status === "OPEN" && election.statusChangeSource === "SCHEDULE_OPEN" && recentScheduledTransition) {
          return [{
            id: election.id, title: election.title,
            message: "Hệ thống đã tự động mở cuộc bầu cử theo lịch.",
            kind: "auto-opened", label: "Đã tự động mở", priority: 0, time: statusChangedAt,
            timeLabel: "Tự động mở lúc " + new Date(statusChangedAt).toLocaleString("vi-VN")
          }];
        }
        if (election.status === "CLOSED" && election.statusChangeSource === "SCHEDULE_CLOSE" && recentScheduledTransition) {
          return [{
            id: election.id, title: election.title,
            message: "Hệ thống đã tự động đóng cuộc bầu cử theo lịch.",
            kind: "auto-closed", label: "Đã tự động đóng", priority: 1, time: statusChangedAt,
            timeLabel: "Tự động đóng lúc " + new Date(statusChangedAt).toLocaleString("vi-VN")
          }];
        }
        if (election.status === "CLOSED" && election.statusChangeSource === "SCHEDULE_EXPIRED" && recentScheduledTransition) {
          return [{
            id: election.id, title: election.title,
            message: "Cuộc bầu cử đã hết thời hạn trước khi được mở; hệ thống đã tự động đóng.",
            kind: "auto-expired", label: "Đã quá hạn", priority: 1, time: statusChangedAt,
            timeLabel: "Tự động đóng lúc " + new Date(statusChangedAt).toLocaleString("vi-VN")
          }];
        }
        return [];
      }

      // Sinh viên không nhận thông báo nhắc lịch; chỉ hiển thị trạng thái cuộc bầu cử đang mở/kết thúc.
      if (election.status === "DRAFT") return [];
      if (election.status === "CLOSED" || endAt <= clockNow) {
        return [{
          id: election.id, title: election.title,
          message: isAdmin ? "Cuộc bầu cử đã kết thúc. Có thể kiểm tra kết quả và báo cáo." : status?.hasVoted ? "Bạn đã bỏ phiếu. Cuộc bầu cử đã kết thúc." : "Cuộc bầu cử đã kết thúc.",
          kind: "closed", label: "Đã kết thúc", priority: 3, time: endAt,
          timeLabel: "Kết thúc lúc " + new Date(endAt).toLocaleString("vi-VN")
        }];
      }
      if (election.status === "OPEN" && startAt <= clockNow && endAt > clockNow) {
        return [{
          id: election.id, title: election.title,
          message: isAdmin ? "Cuộc bầu cử đang diễn ra. Theo dõi trạng thái và thời hạn kết thúc." : status?.hasVoted ? "Lá phiếu của bạn đã được ghi nhận." : "Cuộc bầu cử đang mở. Hãy tham gia trước khi hết hạn.",
          kind: status?.hasVoted && !isAdmin ? "done" : "open",
          label: status?.hasVoted && !isAdmin ? "Đã tham gia" : "Đang mở",
          priority: 0, time: endAt,
          timeLabel: "Hạn cuối " + new Date(endAt).toLocaleString("vi-VN")
        }];
      }
      return [];
    });

    // Lấy lần đánh giá gần nhất của từng luật để không giữ cảnh báo cũ khi luật đã đạt.
    const latestRuleExecutions = new Map<string, any>();
    for (const execution of ruleExecutions) {
      if (execution.phase !== "BEFORE_ELECTION_OPEN" || !execution.ruleId) continue;
      const key = `${execution.electionId}:${execution.ruleId}`;
      if (!latestRuleExecutions.has(key)) latestRuleExecutions.set(key, execution);
    }
    const failedByElection = new Map<string, any[]>();
    for (const execution of latestRuleExecutions.values()) {
      if (execution.passed) continue;
      const currentElection = elections.find(item => item.id === execution.electionId);
      if (!currentElection || currentElection.status !== "SCHEDULED") continue;
      if (new Date(currentElection.startAt).getTime() > clockNow) continue;
      const items = failedByElection.get(execution.electionId) || [];
      items.push(execution);
      failedByElection.set(execution.electionId, items);
    }
    const ruleNotifications = Array.from(failedByElection.entries()).map(([electionId, failures]) => {
      const election = elections.find(item => item.id === electionId);
      const latestTime = Math.max(...failures.map(item => new Date(item.createdAt).getTime()).filter(Number.isFinite));
      return {
        id: electionId,
        title: `${election?.title || failures[0]?.election?.title || "Cuộc bầu cử"} chưa đạt điều kiện mở theo Rules.`,
        message: "",
        kind: "rules-blocked",
        label: "",
        priority: 1,
        time: Number.isFinite(latestTime) ? latestTime : clockNow,
        timeLabel: "Kiểm tra lúc " + (Number.isFinite(latestTime) ? new Date(latestTime).toLocaleString("vi-VN") : "vừa xong")
      };
    });
    const notificationItems = [
      ...statusNotificationItems.filter((item: any) =>
        !(item.kind === "upcoming" && ruleNotifications.some(ruleItem => ruleItem.id === item.id))
      ),
      ...ruleNotifications
    ].sort((a: any, b: any) => b.time - a.time);
    const unreadNotificationCount = notificationItems.filter((item: any) => !readNotificationKeys.includes(`${item.id}:${item.kind}`)).length;

    return (
      <main className={`dashboard ${darkMode ? "theme-dark" : ""}`}>
        {isAdmin && statusChangeToast && (
          <div className="status-change-toast" role="status" aria-live="polite">
            <span aria-hidden="true">✓</span>
            {statusChangeToast}
          </div>
        )}
        <section className="dashboard-shell">
          <aside className="sidebar">
            <a className="sidebar-brand" href="#home"><span className="sidebar-logo"><img src={logo} alt="" /></span><span>E-VOTING</span></a>
            <div className="sidebar-caption">MENU CHÍNH</div>
            <button className={`side-link ${activeSection === "Tổng quan" ? "active" : ""}`} onClick={() => setActiveSection("Tổng quan")}><span>▦</span> Tổng quan</button>
            {isAdmin ? <>
              <div className="sidebar-caption">QUẢN TRỊ HỆ THỐNG</div>
              <button className={`side-link ${activeSection === "Cuộc bầu cử" ? "active" : ""}`} onClick={() => setActiveSection("Cuộc bầu cử")}><span>◉</span> Cuộc bầu cử</button>
              <button className={`side-link ${activeSection === "Ứng viên" ? "active" : ""}`} onClick={() => setActiveSection("Ứng viên")}><span>♙</span> Ứng viên</button>
                            <button className={`side-link ${activeSection === "Sinh viên" ? "active" : ""}`} onClick={() => setActiveSection("Sinh viên")}><span>♧</span> Sinh viên</button>
              <button className={`side-link ${activeSection === "Lớp học" ? "active" : ""}`} onClick={() => setActiveSection("Lớp học")}><span>▦</span> Lớp học</button>
              <button className={`side-link ${activeSection === "Báo cáo" ? "active" : ""}`} onClick={() => setActiveSection("Báo cáo")}><span>▤</span> Báo cáo & thống kê</button>
              <button className={`side-link ${activeSection === "Quản lý Rules" ? "active" : ""}`} onClick={() => setActiveSection("Quản lý Rules")}><span>⚙</span> Quản lý Rules</button>
            </> : <>
              <div className="sidebar-caption">KHÔNG GIAN BẦU CỬ</div>
              <button className={`side-link ${activeSection === "Cuộc bầu cử" ? "active" : ""}`} onClick={() => setActiveSection("Cuộc bầu cử")}><span>◉</span> Cuộc bầu cử</button>
              <button className={`side-link ${activeSection === "Lá phiếu" ? "active" : ""}`} onClick={() => setActiveSection("Lá phiếu")}><span>▣</span> Lá phiếu của tôi</button>
              <button className={`side-link ${activeSection === "Lịch sử bỏ phiếu" ? "active" : ""}`} onClick={() => setActiveSection("Lịch sử bỏ phiếu")}><span>▤</span> Lịch sử bỏ phiếu</button>
              <button className={`side-link ${activeSection === "Hồ sơ cá nhân" ? "active" : ""}`} onClick={() => setActiveSection("Hồ sơ cá nhân")}><span>♙</span> Hồ sơ cá nhân</button>
            </>}
          </aside>

          <div className="dashboard-main">
            <header className="app-navbar">
              <div className="quick-search"><span>⌕</span><input placeholder={isAdmin ? "Tìm trang, cuộc bầu cử, ứng viên, sinh viên..." : "Tìm cuộc bầu cử..."} value={quickSearch} onChange={(e) => { setQuickSearch(e.target.value); if (actionError === "Không tìm thấy kết quả phù hợp.") setActionError(""); }} onKeyDown={(e) => { if (e.key !== "Enter") return; const query = quickSearch.trim().toLocaleLowerCase("vi"); if (!query) return; const pages = isAdmin ? ["Tổng quan", "Cuộc bầu cử", "Ứng viên", "Sinh viên", "Lớp học", "Báo cáo", "Quản lý Rules"] : ["Tổng quan", "Cuộc bầu cử", "Lá phiếu", "Lịch sử bỏ phiếu", "Hồ sơ cá nhân"]; const page = pages.find((item) => item.toLocaleLowerCase("vi").includes(query)); if (page) { setActiveSection(page); setActionError(""); return; } const election = elections.find((item) => String(item.title || "").toLocaleLowerCase("vi").includes(query)); if (election) { setActiveSection("Cuộc bầu cử"); setSelectedElectionId(election.id); setActionError(""); return; } if (isAdmin) { const candidateElection = elections.find((item) => item.candidates?.some((candidate:any) => [candidate.fullName,candidate.candidateCode].some((value) => String(value || "").toLocaleLowerCase("vi").includes(query)))); if (candidateElection) { setActiveSection("Ứng viên"); setSelectedElectionId(candidateElection.id); setActionError(""); return; } const student = students.find((item) => [item.fullName,item.studentCode,item.email].some((value) => String(value || "").toLocaleLowerCase("vi").includes(query))); if (student) { setActiveSection("Sinh viên"); setActionError(""); return; } } setActionError("Không tìm thấy kết quả phù hợp."); }} /></div>
              <div className="navbar-actions">
                <button className="navbar-tool notification-trigger" type="button" aria-label="Thông báo" title="Thông báo" aria-expanded={showNotifications} onClick={() => setShowNotifications(!showNotifications)}>🔔{unreadNotificationCount > 0 && <span className="notification-count">{unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}</span>}</button>
                <button className="navbar-tool" type="button" aria-label="Đổi giao diện sáng tối" title={darkMode ? "Chế độ sáng" : "Chế độ tối"} onClick={() => setDarkMode(!darkMode)}>{darkMode ? "☀" : "☾"}</button>
                <span className="role-badge">{isAdmin ? "QUẢN TRỊ VIÊN" : "SINH VIÊN"}</span>
                <span className="avatar online-avatar" aria-label="Ảnh đại diện tài khoản">👤</span>
                <button className="logout-button" onClick={handleLogout}><span aria-hidden="true">↪</span> Đăng xuất</button>
                {showNotifications && <div className="notification-popover" role="dialog" aria-label="Thông báo">
                  <div className="notification-popover-heading">
                    <div><strong>Thông báo</strong><small>{isAdmin ? "Quản trị hệ thống" : "Cập nhật cuộc bầu cử"}</small></div>
                    <button type="button" onClick={() => setShowNotifications(false)} aria-label="Đóng">×</button>
                  </div>
                  {notificationItems.length === 0 ? <div className="notification-empty"><span>🔔</span><strong>Chưa có thông báo mới</strong><p>{isAdmin ? "Các cuộc bầu cử hiện chưa có thay đổi cần theo dõi." : "Hiện chưa có cập nhật về các cuộc bầu cử bạn được tham gia."}</p></div> : <>
                    <div className="notification-summary">
                      <span>{unreadNotificationCount > 0 ? `${unreadNotificationCount} thông báo chưa đọc` : "Tất cả thông báo đã được đọc"}</span>
                      <button type="button" disabled={unreadNotificationCount === 0} onClick={() => { const next = [...new Set([...readNotificationKeys, ...notificationItems.map((item: any) => `${item.id}:${item.kind}`)])]; setReadNotificationKeys(next); localStorage.setItem(`evoting_read_notifications_${user.id}`, JSON.stringify(next)); }}>Đánh dấu đã đọc</button>
                    </div>
                    <div className="notification-list">{notificationItems.map((item: any) => <button type="button" className={`notification-item notification-item-${item.kind} ${readNotificationKeys.includes(`${item.id}:${item.kind}`) ? "notification-item-read" : "notification-item-unread"}`} key={item.id} onClick={() => { const key = `${item.id}:${item.kind}`; if (!readNotificationKeys.includes(key)) { setReadNotificationKeys(current => { const next = [...new Set([...current, key])]; localStorage.setItem(`evoting_read_notifications_${user.id}`, JSON.stringify(next)); return next; }); } setSelectedElectionId(item.id); setActiveSection("Cuộc bầu cử"); setShowNotifications(false); }}>
                      <span className={`notification-status notification-${item.kind}`}>{item.kind === "open" ? "●" : item.kind === "done" ? "✓" : item.kind === "closed" ? "✓" : "◷"}</span>
                      <span className="notification-item-content"><span className="notification-item-top"><strong>{item.title}</strong><em className={`notification-label notification-label-${item.kind}`}>{item.label}</em></span><small>{item.message}</small><time>{item.timeLabel}</time></span>
                      <span className="notification-chevron" aria-hidden="true">›</span>
                    </button>)}</div>
                  </>}
                  <p className="notification-footnote">{isAdmin ? "Thông báo được tổng hợp từ trạng thái và lịch của các cuộc bầu cử." : "Trạng thái được cập nhật tại thời điểm cuộc bầu cử bắt đầu hoặc kết thúc."}</p>
                </div>}
              </div>
            </header>

            <main className="dashboard-content">
              <div className="page-heading"><div><span className="eyebrow">E-VOTING PLATFORM</span><h1>{activeSection === "Tổng quan" ? (isAdmin ? "Trung tâm quản trị" : "Không gian bầu cử") : activeSection}</h1><p>Xin chào {user.fullName}, {isAdmin ? "chúc bạn một ngày làm việc hiệu quả." : "chúc bạn học tập hiệu quả."}</p></div><div className="heading-tools">{activeSection === "Tổng quan" && isAdmin && <button className="refresh-button" onClick={loadDashboardData} disabled={dashboardRefreshing}>{dashboardRefreshing ? "Đang cập nhật..." : "↻ Làm mới dữ liệu"}</button>}<div className="breadcrumb">Trang chủ <span>/</span> {activeSection}</div></div></div>

              {actionMessage && <div className="alert-success">{actionMessage}</div>}
              {actionError && <div className="alert-error">{actionError}</div>}
              {activeSection === "Cuộc bầu cử" && isAdmin && scheduleRuleCheckNotices.filter(item => !item.result.passed).map(item => (
                <div className="alert-error" role="alert" key={item.electionId}>
                  <strong>{elections.find(election => election.id === item.electionId)?.title || "Cuộc bầu cử"} chưa đạt điều kiện mở theo Rules.</strong>
                </div>
              ))}

              {activeSection === "Tổng quan" && (isAdmin ? <>
                <section className="stats-grid dashboard-stats-grid">
                  <article className="hero-analytics"><div className="hero-dots">● ● ●</div><span className="hero-kicker">{"E‑VOTING ANALYTICS"}</span><h2>{"Minh bạch trong"}<br/>{"từng lá phiếu."}</h2><p>{"Theo dõi hoạt động bầu cử và dữ liệu quản trị được cập nhật trực tiếp từ hệ thống."}</p><div className="hero-pills"><span>🔒 {"Xác thực an toàn"}</span><span>◈ {"Dữ liệu minh bạch"}</span></div><div className="hero-orbit">◉</div></article>
                  <article className="metric-card"><div className="metric-top"><span className="metric-icon violet">▣</span><span className="metric-trend">● {"Dữ liệu thật"}</span></div><strong>{elections.length}</strong><span className="metric-label">{"Cuộc bầu cử"}</span><small>{"Tổng số cuộc bầu cử đã tạo"}</small></article>
                  <article className="metric-card"><div className="metric-top"><span className="metric-icon cyan">◉</span><span className="metric-trend">● {"Đang mở"}</span></div><strong>{elections.filter((item) => item.status === "OPEN").length}</strong><span className="metric-label">{"Đang diễn ra"}</span><small>{"Cuộc bầu cử có trạng thái mở"}</small></article>
                  <article className="metric-card metric-card-wide"><div className="metric-card-copy"><div className="metric-top"><span className="metric-icon violet">♙</span><span className="metric-trend">● Tài khoản</span></div><strong>{isAdmin ? students.length : "—"}</strong><span className="metric-label">{"Sinh viên"}</span><small>{isAdmin ? "Tổng tài khoản sinh viên" : "Chỉ quản trị viên xem được"}</small></div><svg className="metric-sparkline student-sparkline" viewBox="0 0 150 64" role="img" aria-label="Đồ họa trang trí"><path d="M3 51 C18 48 20 34 35 39 S56 48 69 29 S91 38 105 20 S129 25 147 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/><path d="M3 51 C18 48 20 34 35 39 S56 48 69 29 S91 38 105 20 S129 25 147 7 L147 64 L3 64Z" fill="currentColor" opacity=".09"/></svg></article>
                  <article className="metric-card metric-card-wide"><div className="metric-card-copy"><div className="metric-top"><span className="metric-icon cyan">✦</span><span className="metric-trend">● Hồ sơ</span></div><strong>{elections.reduce((sum, item) => sum + (item.candidates?.length || 0), 0)}</strong><span className="metric-label">{"Ứng viên"}</span><small>{"Tổng ứng viên trong các cuộc bầu cử"}</small></div><svg className="metric-sparkline candidate-sparkline" viewBox="0 0 150 64" role="img" aria-label="Đồ họa trang trí"><path d="M3 45 C17 42 23 50 38 32 S58 38 73 25 S95 34 109 17 S130 19 147 9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/><path d="M3 45 C17 42 23 50 38 32 S58 38 73 25 S95 34 109 17 S130 19 147 9 L147 64 L3 64Z" fill="currentColor" opacity=".09"/></svg></article>
                </section>
                <section className="content-grid two-columns">
                  <article className="panel-card">
                    <div className="panel-heading"><div><h3>{"Phân bổ trạng thái bầu cử"}</h3><p>{"Số lượng cuộc bầu cử theo trạng thái hiện tại"}</p></div><button className="text-action" onClick={() => setActiveSection("Cuộc bầu cử")}>Xem danh sách →</button></div>
                    <div className="activity-summary"><div><strong>{elections.length}</strong><span>Tổng cuộc bầu cử</span></div><div><strong>{elections.filter((item) => item.status === "SCHEDULED").length}</strong><span>Sắp diễn ra</span></div><div><strong>{elections.filter((item) => item.status === "CLOSED").length}</strong><span>Đã kết thúc</span></div></div>
                    <div className="status-breakdown">{[{label:"Bản nháp",status:"DRAFT",color:"draft"},{label:"Đã lên lịch",status:"SCHEDULED",color:"scheduled"},{label:"Đang mở",status:"OPEN",color:"open"},{label:"Đã đóng",status:"CLOSED",color:"closed"}].map((entry) => { const count = elections.filter((item) => item.status === entry.status).length; const percent = elections.length ? (count / elections.length) * 100 : 0; return <div className="status-breakdown-row" key={entry.status}><div><span>{entry.label}</span><strong>{count}</strong></div><div className="status-track"><i className={entry.color} style={{width:`${percent}%`}} /></div></div>; })}</div>
                  </article>
                  <article className="panel-card support-panel"><div className="panel-heading"><div><h3>{"Trạng thái hệ thống"}</h3><p>{"Kiểm tra kết nối Backend trực tiếp"}</p></div><span className={`live-badge ${backendOnline ? "" : "offline-badge"}`}>{backendOnline ? "ĐANG HOẠT ĐỘNG" : "CHƯA KẾT NỐI"}</span></div><div className="system-status"><div className={`status-ring ${backendOnline ? "" : "status-offline"}`}>{backendOnline ? "✓" : "!"}</div><div><strong>{backendOnline ? "Backend sẵn sàng" : "Không thể xác nhận Backend"}</strong><p>{backendOnline ? "API phản hồi thành công tại thời điểm kiểm tra." : "Kiểm tra máy chủ API và thử làm mới dữ liệu."}</p></div></div><div className="status-progress"><span className={backendOnline ? "" : "status-disabled"}/><span className={sessionOnline ? "" : "status-disabled"}/><span className={databaseOnline ? "" : "status-disabled"}/></div><div className="status-legend"><span>API</span><span>{"Phiên đăng nhập"}</span><span>{"Kết nối dữ liệu"}</span></div></article>
                </section>
                <section className="panel-card recent-panel"><div className="panel-heading"><div><h3>{"Cuộc bầu cử gần đây"}</h3><p>{"Danh sách các hoạt động mới nhất"}</p></div><button className="text-action" onClick={() => setActiveSection("Cuộc bầu cử")}>Quản lý cuộc bầu cử →</button></div>{elections.length === 0 ? <div className="empty-state">Chưa có dữ liệu bầu cử. Hãy tạo cuộc bầu cử đầu tiên.</div> : <div className="table-wrap"><table><thead><tr><th>TÊN CUỘC BẦU CỬ</th><th>THỜI GIAN</th><th>ỨNG VIÊN</th><th>TRẠNG THÁI</th></tr></thead><tbody>{elections.slice(0,5).map((item) => <tr key={item.id}><td><strong>{item.title}</strong><small>{item.description || "Không có mô tả"}</small></td><td>{new Date(item.startAt).toLocaleDateString("vi-VN")} – {new Date(item.endAt).toLocaleDateString("vi-VN")}</td><td>{item.candidates?.length || 0}</td><td><span className={`status-pill ${String(item.status).toLowerCase()}`}>{({DRAFT:"Bản nháp",SCHEDULED:"Sắp diễn ra",OPEN:"Đang diễn ra",CLOSED:"Đã kết thúc"} as Record<string,string>)[item.status] || item.status}</span></td></tr>)}</tbody></table></div>}</section>
              </> : <>
                {(() => {
                  const eligibleElections = elections.filter((item) => voteStatuses[item.id]?.eligible);
                  const openElections = eligibleElections.filter((item) => item.status === "OPEN" && clockNow >= new Date(item.startAt).getTime() && clockNow < new Date(item.endAt).getTime());
                  const votedCount = eligibleElections.filter((item) => voteStatuses[item.id]?.hasVoted).length;
                  const pendingCount = eligibleElections.filter((item) => {
                    const now = clockNow;
                    return !voteStatuses[item.id]?.hasVoted && item.status === "OPEN" &&
                      now >= new Date(item.startAt).getTime() && now < new Date(item.endAt).getTime();
                  }).length;
                  return <>
                    <section className="student-welcome-card">
                      <div><span className="hero-kicker">KHÔNG GIAN CỬ TRI</span><h2>Tiếng nói của bạn<br/>bắt đầu từ lá phiếu.</h2><p>Theo dõi các cuộc bầu cử bạn được quyền tham gia và thực hiện bỏ phiếu an toàn, minh bạch.</p><button className="primary-button" onClick={() => setActiveSection("Lá phiếu")}>Đến lá phiếu của tôi →</button></div>
                      <div className="student-welcome-mark">✓</div>
                    </section>
                    <section className="stats-grid student-overview-stats">
                      <article className="metric-card"><div className="metric-top"><span className="metric-icon violet">▣</span><span className="metric-trend">Được cấp quyền</span></div><strong>{eligibleElections.length}</strong><span className="metric-label">Cuộc bầu cử tham gia</span><small>Các cuộc bầu cử tài khoản của bạn đủ điều kiện</small></article>
                      <article className="metric-card"><div className="metric-top"><span className="metric-icon cyan">◉</span><span className="metric-trend">Đang nhận phiếu</span></div><strong>{openElections.length}</strong><span className="metric-label">Đang mở</span><small>Cuộc bầu cử hiện đang trong thời gian bỏ phiếu</small></article>
                      <article className="metric-card"><div className="metric-top"><span className="metric-icon violet">✓</span><span className="metric-trend">Đã hoàn thành</span></div><strong>{votedCount}</strong><span className="metric-label">Đã bỏ phiếu</span><small>Lượt tham gia đã được hệ thống ghi nhận</small></article>
                      <article className="metric-card"><div className="metric-top"><span className="metric-icon cyan">◷</span><span className="metric-trend">Cần thực hiện</span></div><strong>{pendingCount}</strong><span className="metric-label">Chưa bỏ phiếu</span><small>Các cuộc bầu cử đủ điều kiện chưa gửi phiếu</small></article>
                    </section>
                    <section className="panel-card student-election-panel">
                      <div className="panel-heading"><div><h3>Cuộc bầu cử dành cho bạn</h3><p>Trạng thái tham gia được cập nhật từ hệ thống.</p></div><button className="text-action" onClick={() => setActiveSection("Cuộc bầu cử")}>Xem tất cả →</button></div>
                      {electionLoading ? <div className="empty-state">Đang tải danh sách cuộc bầu cử...</div> : eligibleElections.length === 0 ? <div className="empty-state">Hiện chưa có cuộc bầu cử nào cấp quyền tham gia cho tài khoản của bạn.</div> : <div className="student-election-cards">
                        {eligibleElections.slice(0,4).map((item) => {
                          const isOpen = item.status === "OPEN" && clockNow >= new Date(item.startAt).getTime() && clockNow < new Date(item.endAt).getTime();
                          const hasVoted = Boolean(voteStatuses[item.id]?.hasVoted);
                          return <article className="student-election-item" key={item.id}><div className="student-election-item-top"><span className={`status-pill ${hasVoted ? "closed" : isOpen ? "open" : "draft"}`}>{hasVoted ? "Đã bỏ phiếu" : isOpen ? "Đang mở" : "Chưa mở / Đã kết thúc"}</span><span>{item.candidates?.length || 0} ứng viên</span></div><h4>{item.title}</h4><p>{item.description || "Không có mô tả."}</p><small>{new Date(item.startAt).toLocaleString("vi-VN")} – {new Date(item.endAt).toLocaleString("vi-VN")}</small><button className={`student-election-action ${isOpen && !hasVoted ? "ready" : ""}`} onClick={() => { if (isOpen && !hasVoted) { setSelectedVoteElectionId(item.id); setSelectedCandidateId(""); } setActiveSection("Lá phiếu"); }}>{isOpen && !hasVoted ? "Tham gia bỏ phiếu →" : "Xem trạng thái →"}</button></article>;
                        })}
                      </div>}
                    </section>
                  </>;
                })()}
              </>)}

              {activeSection === "Cuộc bầu cử" && <section className="panel-card election-manager"><div className="panel-heading"><div><h3>{isAdmin ? "Quản lý cuộc bầu cử" : "Danh sách cuộc bầu cử"}</h3><p>{isAdmin ? "Tạo mới, theo dõi và điều chỉnh trạng thái cuộc bầu cử." : "Theo dõi thời gian, trạng thái và ứng viên của các cuộc bầu cử trong hệ thống."}</p></div>{isAdmin && <button className="primary-button" onClick={() => setShowElectionForm(!showElectionForm)}>{showElectionForm ? "Đóng biểu mẫu" : "＋ Tạo cuộc bầu cử"}</button>}</div>{isAdmin && renderBulkImport("elections")}
                {showElectionForm && <form className="election-form" onSubmit={createElection}>
                  <div className="panel-heading"><div><h3>1. Thông tin cuộc bầu cử</h3><p>Cuộc bầu cử mới sẽ được tạo ở trạng thái Bản nháp.</p></div></div>
                  <label>Tên cuộc bầu cử<input required minLength={3} value={electionTitle} onChange={(e) => setElectionTitle(e.target.value)} placeholder="Ví dụ: Bầu ban cán sự lớp D18CNPM4"/></label>
                  <label>Mô tả<textarea value={electionDescription} onChange={(e) => setElectionDescription(e.target.value)} placeholder="Thông tin và mục đích cuộc bầu cử"/></label>
                  <label>Loại cuộc bầu cử<select value={electionType} onChange={e=>setElectionType(e.target.value)}><option value="CLASS">Bầu cử cấp lớp</option><option value="YOUTH_UNION">Bầu cử Đoàn</option><option value="STUDENT_ASSOCIATION">Bầu cử Hội sinh viên</option><option value="UNIVERSITY">Bầu cử cấp trường</option><option value="CLUB">Bầu cử câu lạc bộ</option><option value="OTHER">Khác</option></select></label>
                  <div className="form-dates"><label>Thời gian bắt đầu<input required type="datetime-local" value={electionStart} onChange={(e) => setElectionStart(e.target.value)}/></label><label>Thời gian kết thúc<input required type="datetime-local" value={electionEnd} onChange={(e) => setElectionEnd(e.target.value)}/></label></div>
                  <div className="panel-heading"><div><h3>2. Chọn ứng viên</h3><p>Chọn sinh viên theo lớp hoặc tìm kiếm. Mã ứng viên và họ tên được lấy từ hồ sơ sinh viên. Đã chọn {newCandidateStudentIds.length} ứng viên.</p></div></div>
                  <div className="student-picker-toolbar"><select value={candidateClassFilter} onChange={e=>setCandidateClassFilter(e.target.value)}><option value="">Tất cả lớp</option><option value="UNASSIGNED">Chưa phân lớp</option>{schoolClasses.map((item:any)=><option key={item.id} value={item.id}>{item.code} - {item.name}</option>)}</select><input value={candidateStudentSearch} onChange={e=>setCandidateStudentSearch(e.target.value)} placeholder="Tìm ứng viên theo mã, họ tên hoặc email..."/></div>
                  {(() => { const visible=students.filter(student=>(!candidateClassFilter?true:candidateClassFilter==="UNASSIGNED"?!student.classId:student.classId===candidateClassFilter)&&[student.studentCode,student.fullName,student.email].join(" ").toLowerCase().includes(candidateStudentSearch.trim().toLowerCase())); const allVisibleSelected=visible.length>0&&visible.every(student=>newCandidateStudentIds.includes(student.id)); return <><div className="student-picker-actions"><span>{visible.length} sinh viên phù hợp · {visible.filter(student=>newCandidateStudentIds.includes(student.id)).length} đã chọn trong kết quả</span><button type="button" className="secondary-button" disabled={!visible.length} onClick={()=>setNewCandidateStudentIds(current=>allVisibleSelected?current.filter(id=>!visible.some(student=>student.id===id)):[...new Set([...current,...visible.map(student=>student.id)])])}>{allVisibleSelected?"Bỏ chọn tất cả kết quả đã lọc":"Chọn tất cả kết quả đã lọc"}</button></div><div className="eligible-roster">{visible.map(student=><label className="election-row" key={student.id}><input type="checkbox" checked={newCandidateStudentIds.includes(student.id)} onChange={e=>setNewCandidateStudentIds(current=>e.target.checked?[...new Set([...current,student.id])]:current.filter(id=>id!==student.id))}/><div className="election-info"><strong>{student.fullName}</strong><p>{student.studentCode}</p><small>{student.email} · {student.class?.code||"Chưa phân lớp"}</small></div></label>)}{!visible.length&&<div className="empty-state">Không có sinh viên phù hợp với lớp và từ khóa đã chọn.</div>}</div></>; })()}
                  <div className="panel-heading"><div><h3>3. Chọn danh sách cử tri</h3><p>Đã chọn {newEligibleStudentIds.length} cử tri. Danh sách này độc lập với danh sách ứng viên.</p></div></div>
                  <div className="student-picker-toolbar"><select value={eligibleClassFilter} onChange={e=>setEligibleClassFilter(e.target.value)}><option value="">Tất cả lớp</option><option value="UNASSIGNED">Chưa phân lớp</option>{schoolClasses.map((item:any)=><option key={item.id} value={item.id}>{item.code} - {item.name}</option>)}</select><input value={eligibleStudentSearch} onChange={e=>setEligibleStudentSearch(e.target.value)} placeholder="Tìm cử tri theo mã, họ tên hoặc email..."/></div>
                  {(() => { const visible=students.filter(student=>(!eligibleClassFilter?true:eligibleClassFilter==="UNASSIGNED"?!student.classId:student.classId===eligibleClassFilter)&&[student.studentCode,student.fullName,student.email].join(" ").toLowerCase().includes(eligibleStudentSearch.trim().toLowerCase())); const allVisibleSelected=visible.length>0&&visible.every(student=>newEligibleStudentIds.includes(student.id)); return <><div className="student-picker-actions"><span>{visible.length} sinh viên phù hợp · {visible.filter(student=>newEligibleStudentIds.includes(student.id)).length} đã chọn trong kết quả</span><button type="button" className="secondary-button" disabled={!visible.length} onClick={()=>setNewEligibleStudentIds(current=>allVisibleSelected?current.filter(id=>!visible.some(student=>student.id===id)):[...new Set([...current,...visible.map(student=>student.id)])])}>{allVisibleSelected?"Bỏ chọn tất cả kết quả đã lọc":"Chọn tất cả kết quả đã lọc"}</button></div><div className="eligible-roster">{visible.map(student=><label className="election-row" key={student.id}><input type="checkbox" checked={newEligibleStudentIds.includes(student.id)} onChange={e=>setNewEligibleStudentIds(current=>e.target.checked?[...new Set([...current,student.id])]:current.filter(id=>id!==student.id))}/><div className="election-info"><strong>{student.fullName}</strong><p>{student.studentCode}</p><small>{student.email} · {student.class?.code||"Chưa phân lớp"}</small></div></label>)}{!visible.length&&<div className="empty-state">Không có sinh viên phù hợp với lớp và từ khóa đã chọn.</div>}</div></>; })()}
                  <div className="form-actions"><button type="button" className="secondary-button" onClick={() => setShowElectionForm(false)}>Hủy</button><button className="primary-button" type="submit" disabled={electionSaving || newCandidateStudentIds.length===0}>{electionSaving ? "Đang tạo..." : "Tạo cuộc bầu cử và lưu danh sách"}</button></div>
                </form>}
                {isAdmin && <div className="election-workflow-note"><strong>Quy trình quản lý</strong><span>1. Theo dõi cuộc bầu cử · 2. Tạo cuộc bầu cử · 3. Quản lý quyền cử tri</span></div>}
                <div className="election-directory-toolbar">
                  <div className="election-directory-search"><span>⌕</span><input aria-label="Tìm cuộc bầu cử" placeholder="Tìm theo tên hoặc mô tả..." value={electionSearch} onChange={e=>setElectionSearch(e.target.value)} /></div>
                  <select aria-label="Lọc trạng thái" value={electionStatusFilter} onChange={e=>setElectionStatusFilter(e.target.value)}><option value="ALL">Tất cả trạng thái</option><option value="DRAFT">Bản nháp</option><option value="SCHEDULED">Sắp diễn ra</option><option value="OPEN">Đang mở</option><option value="CLOSED">Đã đóng</option></select>
                  <span className="election-directory-count">{elections.filter(item=>(electionStatusFilter==="ALL"||item.status===electionStatusFilter)&&(electionTypeFilter==="ALL"||(item.electionType||"OTHER")===electionTypeFilter)&&`${item.title} ${item.description||""}`.toLowerCase().includes(electionSearch.trim().toLowerCase())).length} cuộc bầu cử</span>
                </div>
                <div className="election-type-filter-bar" role="group" aria-label="Lọc theo loại cuộc bầu cử">
                  {[{value:"ALL",label:"Tất cả"},{value:"CLASS",label:"Cấp lớp"},{value:"YOUTH_UNION",label:"Đoàn"},{value:"STUDENT_ASSOCIATION",label:"Hội sinh viên"},{value:"UNIVERSITY",label:"Cấp trường"},{value:"CLUB",label:"Câu lạc bộ"},{value:"OTHER",label:"Khác"}].map(option=><button type="button" key={option.value} className={`election-type-filter ${electionTypeFilter===option.value?"active":""}`} aria-pressed={electionTypeFilter===option.value} onClick={()=>setElectionTypeFilter(option.value)}>{option.label}</button>)}
                </div>
                {electionLoading?<div className="empty-state">Đang tải dữ liệu...</div>:elections.length===0?<div className="empty-state">Chưa có cuộc bầu cử nào được tạo.</div>:(()=>{
                  const filtered=elections.filter(item=>(electionStatusFilter==="ALL"||item.status===electionStatusFilter)&&(electionTypeFilter==="ALL"||(item.electionType||"OTHER")===electionTypeFilter)&&(item.title+" "+(item.description||"")).toLowerCase().includes(electionSearch.trim().toLowerCase()));
                  const pageSize=10;
                  const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
                  const currentPage=Math.min(electionPage,totalPages);
                  const pageItems=filtered.slice((currentPage-1)*pageSize,currentPage*pageSize);
                  const allPageSelected=pageItems.length>0&&pageItems.every((item:any)=>selectedElectionIds.includes(item.id));
                  const togglePageSelection=(checked:boolean)=>{
                    setSelectedElectionIds(current=>checked
                      ?Array.from(new Set([...current,...pageItems.map((item:any)=>item.id)]))
                      :current.filter(id=>!pageItems.some((item:any)=>item.id===id)));
                  };
                  if(!filtered.length)return <div className="empty-state">Không có cuộc bầu cử phù hợp với bộ lọc hiện tại.</div>;
                  return <div className="election-table-section">
                    {isAdmin&&selectedElectionIds.length>0&&<div className="election-table-bulkbar"><span>Đã chọn {selectedElectionIds.length} cuộc bầu cử</span><button type="button" className="danger-action" onClick={bulkDeleteElections}>Xóa mục đã chọn</button><button type="button" className="secondary-button" onClick={()=>setSelectedElectionIds([])}>Bỏ chọn</button></div>}
                    <div className="election-table-scroll"><table className="election-management-table">
                      <thead><tr>
                        {isAdmin&&<th className="election-table-check"><input type="checkbox" aria-label="Chọn tất cả cuộc bầu cử trên trang" checked={allPageSelected} onChange={event=>togglePageSelection(event.target.checked)}/></th>}
                        <th>Cuộc bầu cử</th><th>Loại</th><th>Thời gian</th><th>Ứng viên</th>{isAdmin&&<th className="election-table-counts-header">Đã tham gia / Cử tri</th>}<th>Trạng thái</th><th>Thao tác</th>
                      </tr></thead>
                      <tbody>{pageItems.map((item:any)=>{
                        const hasVotes=(item._count?.ballots||0)>0||(item._count?.participations||0)>0;
                        const locked=item.status==="OPEN"||item.status==="CLOSED"||hasVotes;
                        const label=({DRAFT:"Bản nháp",SCHEDULED:"Sắp diễn ra",OPEN:"Đang diễn ra",CLOSED:"Đã kết thúc"} as Record<string,string>)[item.status]||item.status;
                        const typeLabel=({CLASS:"Cấp lớp",YOUTH_UNION:"Đoàn",STUDENT_ASSOCIATION:"Hội sinh viên",UNIVERSITY:"Cấp trường",CLUB:"Câu lạc bộ",OTHER:"Khác"} as Record<string,string>)[item.electionType||"OTHER"];
                        return <tr key={item.id}>
                          {isAdmin&&<td className="election-table-check"><input type="checkbox" aria-label={"Chọn "+item.title} checked={selectedElectionIds.includes(item.id)} onChange={event=>setSelectedElectionIds(current=>event.target.checked?[...current,item.id]:current.filter(id=>id!==item.id))}/></td>}
                          <td className="election-table-title"><strong>{item.title}</strong><span>{item.description||"Chưa có mô tả."}</span></td>
                          <td><span className="election-table-type">{typeLabel}</span></td>
                          <td className="election-table-dates"><span><small>Bắt đầu</small>{new Date(item.startAt).toLocaleString("vi-VN")}</span><span><small>Kết thúc</small>{new Date(item.endAt).toLocaleString("vi-VN")}</span></td>
                          <td><strong>{item.candidates?.length||0}</strong></td>
                          {isAdmin&&<td className="election-table-counts"><div><strong>{item._count?.participations||0}</strong><span> / {item._count?.eligibilities||0}</span></div></td>}
                          <td><span className={"status-pill "+String(item.status).toLowerCase()}>{label}</span></td>
                          <td><div className="election-table-actions"><button type="button" className="primary-button" onClick={()=>openElectionManagement(item)}>{isAdmin?"Quản lý":"Chi tiết"}</button>{isAdmin&&<><select aria-label={"Trạng thái "+item.title} value={item.status} disabled={item.status==="CLOSED"||(hasVotes&&item.status!=="OPEN")} onChange={event=>updateElectionStatus(item.id,event.target.value)}>{item.status==="OPEN"?<><option value="OPEN">Đang mở</option><option value="CLOSED">Đã đóng</option></>:<><option value="DRAFT">Bản nháp</option><option value="SCHEDULED">Đã lên lịch</option><option value="OPEN">Đang mở</option><option value="CLOSED">Đã đóng</option></>}</select><button type="button" className="danger-action" disabled={locked} onClick={()=>deleteElection(item.id)}>Xóa</button></>}</div></td>
                        </tr>;
                      })}</tbody>
                    </table></div>
                    <div className="election-table-pagination"><span>Hiển thị {(currentPage-1)*pageSize+1}–{Math.min(currentPage*pageSize,filtered.length)} / {filtered.length} cuộc bầu cử</span><div><button type="button" className="secondary-button" disabled={currentPage===1} onClick={()=>setElectionPage(page=>Math.max(1,page-1))}>Trước</button><span>Trang {currentPage}/{totalPages}</span><button type="button" className="secondary-button" disabled={currentPage===totalPages} onClick={()=>setElectionPage(page=>Math.min(totalPages,page+1))}>Sau</button></div></div>
                  </div>;
                })()}

                
                </section>}



              {detailElectionId && (()=>{const item=elections.find(e=>e.id===detailElectionId);if(!item)return null;const locked=item.status==="OPEN"||item.status==="CLOSED"||(item._count?.ballots||0)>0||(item._count?.participations||0)>0;const candidateCodes=new Set((item.candidates||[]).map((c:any)=>String(c.candidateCode).toLowerCase()));const candidateRoster=students.filter((s:any)=>!candidateCodes.has(String(s.studentCode).toLowerCase())&&(!managedCandidateClassFilter?true:managedCandidateClassFilter==="UNASSIGNED"?!s.classId:s.classId===managedCandidateClassFilter)&&normalizeSearchText(`${s.studentCode} ${s.fullName} ${s.email}`).includes(normalizeSearchText(managedCandidateSearch)));const voterIds=new Set(eligibleStudents.map((s:any)=>s.id));const voterRoster=students.filter((s:any)=>!voterIds.has(s.id)&&(!eligibilityRosterClassFilter?true:eligibilityRosterClassFilter==="UNASSIGNED"?!s.classId:s.classId===eligibilityRosterClassFilter)&&normalizeSearchText(`${s.studentCode} ${s.fullName} ${s.email}`).includes(normalizeSearchText(eligibilityRosterSearch)));const allCandidates=candidateRoster.length>0&&candidateRoster.every((s:any)=>managedCandidateStudentIds.includes(s.id));const allVoters=voterRoster.length>0&&voterRoster.every((s:any)=>selectedEligibilityStudentIds.includes(s.id));return <div className="detail-overlay election-management-overlay" role="dialog" aria-modal="true" aria-label="Quản lý cuộc bầu cử"><section className="panel-card election-management-modal">
<div className="election-management-header"><div><span className="hero-kicker">QUẢN TRỊ BẦU CỬ</span><h2>{item.title}</h2><p>Chỉnh sửa thông tin, quản lý ứng viên và cử tri tại cùng một nơi.</p></div><button type="button" className="student-edit-close" aria-label="Đóng" onClick={()=>setDetailElectionId("")}>×</button></div>
<div className="election-management-summary"><div><strong>{item.candidates?.length||0}</strong><span>Ứng viên</span></div>{isAdmin&&<><div><strong>{item._count?.eligibilities||0}</strong><span>Cử tri đủ điều kiện</span></div><div><strong>{item._count?.participations||0}</strong><span>Lượt tham gia</span></div><div><strong>{item._count?.ballots||0}</strong><span>Lá phiếu</span></div></>}</div>
{isAdmin ? <><div className="election-management-tabs"><button type="button" className={electionDetailTab==="info"?"active":""} onClick={()=>setElectionDetailTab("info")}>Thông tin</button><button type="button" className={electionDetailTab==="candidates"?"active":""} onClick={()=>setElectionDetailTab("candidates")}>Ứng viên ({item.candidates?.length||0})</button><button type="button" className={electionDetailTab==="voters"?"active":""} onClick={()=>setElectionDetailTab("voters")}>Cử tri ({eligibleStudents.length})</button></div>
{locked&&isAdmin&&<p className="election-lock-notice">Cuộc bầu cử đã mở/đóng hoặc đã phát sinh phiếu. Thông tin và danh sách được khóa để bảo toàn dữ liệu.</p>}
{electionDetailTab==="info"&&<div className="election-management-section"><form className="election-form election-edit-form" onSubmit={updateElectionInfo}>{electionInfoSaved&&<div className="election-inline-success" role="status">✓ Đã cập nhật thông tin và phân loại cuộc bầu cử thành công.</div>}<div className="panel-heading"><div><h3>Thông tin cuộc bầu cử</h3><p>Chỉnh sửa tên, mô tả và thời gian tại đây.</p></div></div><label>Tên cuộc bầu cử<input required minLength={3} maxLength={200} disabled={locked} value={editingElectionForm.title} onChange={e=>{setEditingElectionForm({...editingElectionForm,title:e.target.value});setElectionInfoSaved(false);}}/></label><label>Mô tả<textarea maxLength={5000} disabled={locked} value={editingElectionForm.description} onChange={e=>{setEditingElectionForm({...editingElectionForm,description:e.target.value});setElectionInfoSaved(false);}}/></label><label>Loại cuộc bầu cử<select disabled={locked} value={editingElectionForm.electionType} onChange={e=>{setEditingElectionForm({...editingElectionForm,electionType:e.target.value});setElectionInfoSaved(false);}}><option value="CLASS">Bầu cử cấp lớp</option><option value="YOUTH_UNION">Bầu cử Đoàn</option><option value="STUDENT_ASSOCIATION">Bầu cử Hội sinh viên</option><option value="UNIVERSITY">Bầu cử cấp trường</option><option value="CLUB">Bầu cử câu lạc bộ</option><option value="OTHER">Khác</option></select></label><div className="form-dates"><label>Thời gian bắt đầu<input required type="datetime-local" disabled={locked} value={editingElectionForm.startAt} onChange={e=>{setEditingElectionForm({...editingElectionForm,startAt:e.target.value});setElectionInfoSaved(false);}}/></label><label>Thời gian kết thúc<input required type="datetime-local" disabled={locked} value={editingElectionForm.endAt} onChange={e=>{setEditingElectionForm({...editingElectionForm,endAt:e.target.value});setElectionInfoSaved(false);}}/></label></div><div className="form-actions"><button className="primary-button election-save-button" disabled={locked||electionInfoSaving}>{electionInfoSaving?"Đang lưu thay đổi...":"Lưu thông tin"}</button></div></form><div className="election-management-meta"><div><span>Trạng thái</span><strong>{({DRAFT:"Bản nháp",SCHEDULED:"Sắp diễn ra",OPEN:"Đang mở",CLOSED:"Đã kết thúc"} as Record<string,string>)[item.status]||item.status}</strong></div><div><span>Ngày tạo</span><strong>{item.createdAt?new Date(item.createdAt).toLocaleString("vi-VN"):"—"}</strong></div></div></div>}
{electionDetailTab==="candidates"&&<div className="election-management-section">{editingCandidateId&&<form className="election-form election-edit-form" onSubmit={updateCandidate}><div className="panel-heading"><div><h3>Chỉnh sửa ứng viên</h3><p>Cập nhật thông tin hồ sơ ứng viên.</p></div></div><div className="form-dates"><label>Mã ứng viên<input required maxLength={30} disabled={locked} value={candidateCode} onChange={e=>setCandidateCode(e.target.value)}/></label><label>Họ và tên<input required minLength={2} maxLength={120} disabled={locked} value={candidateName} onChange={e=>setCandidateName(e.target.value)}/></label></div><label>Chương trình hành động<textarea maxLength={2000} disabled={locked} value={candidateManifesto} onChange={e=>setCandidateManifesto(e.target.value)}/></label><div className="form-actions"><button type="button" className="secondary-button" onClick={()=>{setEditingCandidateId("");setCandidateCode("");setCandidateName("");setCandidateManifesto("");}}>Hủy sửa</button><button className="primary-button" disabled={locked}>Lưu ứng viên</button></div></form>}<div className="panel-heading"><div><h3>Thêm ứng viên từ danh sách sinh viên</h3><p>Tìm kiếm, lọc theo lớp và tích chọn nhiều sinh viên.</p></div><strong className="election-selected-count">{managedCandidateStudentIds.length} đã chọn</strong></div><div className="student-picker-toolbar"><select disabled={locked} value={managedCandidateClassFilter} onChange={e=>setManagedCandidateClassFilter(e.target.value)}><option value="">Tất cả lớp</option><option value="UNASSIGNED">Chưa phân lớp</option>{schoolClasses.map((sc:any)=><option key={sc.id} value={sc.id}>{sc.code} - {sc.name}</option>)}</select><input disabled={locked} value={managedCandidateSearch} onChange={e=>setManagedCandidateSearch(e.target.value)} placeholder="Tìm theo MSV, họ tên hoặc email..."/></div><div className="student-picker-actions"><span>{candidateRoster.length} phù hợp · {candidateRoster.filter((s:any)=>managedCandidateStudentIds.includes(s.id)).length} đã chọn</span><button type="button" className="secondary-button" disabled={locked||!candidateRoster.length} onClick={()=>setManagedCandidateStudentIds(current=>allCandidates?current.filter(id=>!candidateRoster.some((s:any)=>s.id===id)):[...new Set([...current,...candidateRoster.map((s:any)=>s.id)])])}>{allCandidates?"Bỏ chọn kết quả":"Chọn tất cả kết quả"}</button></div><div className="election-roster-grid">{candidateRoster.length?candidateRoster.map((s:any)=><label className="election-roster-option" key={s.id}><input type="checkbox" disabled={locked} checked={managedCandidateStudentIds.includes(s.id)} onChange={e=>setManagedCandidateStudentIds(current=>e.target.checked?[...new Set([...current,s.id])]:current.filter(id=>id!==s.id))}/><span><strong>{s.fullName}</strong><small>{s.studentCode} · {s.class?.code||"Chưa phân lớp"}</small></span></label>):<div className="empty-state">Không còn sinh viên phù hợp để thêm ứng viên.</div>}</div><div className="form-actions"><button type="button" className="primary-button" disabled={locked||!managedCandidateStudentIds.length} onClick={addSelectedCandidates}>＋ Thêm {managedCandidateStudentIds.length} ứng viên</button></div><div className="election-management-divider"><h3>Ứng viên hiện tại</h3><span>{item.candidates?.length||0} người</span></div>{item.candidates?.length?item.candidates.map((c:any)=><article className="election-managed-row" key={c.id}><div className="election-symbol">♙</div><div className="election-info"><strong>{c.fullName}</strong><small>{c.candidateCode}</small><p>{c.manifesto||"Chưa có chương trình hành động."}</p></div><div className="row-actions"><button type="button" className="secondary-button" disabled={locked} onClick={()=>{setSelectedElectionId(item.id);startEditCandidate(c);setElectionDetailTab("candidates");}}>Sửa</button><button type="button" className="danger-action" disabled={locked} onClick={()=>deleteCandidate(item.id,c.id)}>Xóa</button></div></article>):<div className="empty-state">Chưa có ứng viên.</div>}</div>}
{electionDetailTab==="voters"&&<div className="election-management-section"><div className="panel-heading"><div><h3>Cấp quyền bỏ phiếu từ danh sách sinh viên</h3><p>Tích chọn một hoặc nhiều sinh viên, không cần nhập mã thủ công.</p></div><strong className="election-selected-count">{selectedEligibilityStudentIds.length} đã chọn</strong></div><div className="student-picker-toolbar"><select disabled={locked} value={eligibilityRosterClassFilter} onChange={e=>setEligibilityRosterClassFilter(e.target.value)}><option value="">Tất cả lớp</option><option value="UNASSIGNED">Chưa phân lớp</option>{schoolClasses.map((sc:any)=><option key={sc.id} value={sc.id}>{sc.code} - {sc.name}</option>)}</select><input disabled={locked} value={eligibilityRosterSearch} onChange={e=>setEligibilityRosterSearch(e.target.value)} placeholder="Tìm theo MSV, họ tên hoặc email..."/></div><div className="student-picker-actions"><span>{voterRoster.length} chưa có quyền · {voterRoster.filter((s:any)=>selectedEligibilityStudentIds.includes(s.id)).length} đã chọn</span><button type="button" className="secondary-button" disabled={locked||!voterRoster.length} onClick={()=>setSelectedEligibilityStudentIds(current=>allVoters?current.filter(id=>!voterRoster.some((s:any)=>s.id===id)):[...new Set([...current,...voterRoster.map((s:any)=>s.id)])])}>{allVoters?"Bỏ chọn kết quả":"Chọn tất cả kết quả"}</button></div><div className="election-roster-grid">{eligibilityLoading?<div className="empty-state">Đang tải danh sách cử tri...</div>:voterRoster.length?voterRoster.map((s:any)=><label className="election-roster-option" key={s.id}><input type="checkbox" disabled={locked} checked={selectedEligibilityStudentIds.includes(s.id)} onChange={e=>setSelectedEligibilityStudentIds(current=>e.target.checked?[...new Set([...current,s.id])]:current.filter(id=>id!==s.id))}/><span><strong>{s.fullName}</strong><small>{s.studentCode} · {s.class?.code||"Chưa phân lớp"}</small></span></label>):<div className="empty-state">Không còn sinh viên phù hợp để cấp quyền.</div>}</div><div className="form-actions"><button type="button" className="primary-button" disabled={locked||!selectedEligibilityStudentIds.length} onClick={addSelectedEligibleStudents}>＋ Cấp quyền cho {selectedEligibilityStudentIds.length} cử tri</button></div><div className="election-management-divider"><h3>Danh sách cử tri hiện tại</h3><span>{eligibleStudents.length} người</span></div>{eligibilityLoading?<div className="empty-state">Đang tải danh sách...</div>:eligibleStudents.length?eligibleStudents.map((s:any)=><article className="election-managed-row" key={s.id}><div className="election-symbol">♙</div><div className="election-info"><strong>{s.fullName}</strong><small>{s.studentCode} · {s.email}</small></div><button type="button" className="danger-action" disabled={locked} onClick={()=>removeEligibility(s)}>Xóa khỏi danh sách</button></article>):<div className="empty-state">Chưa có cử tri được cấp quyền.</div>}</div>}
</> : <div className="election-management-section">
  <p><strong>Thời gian:</strong> {new Date(item.startAt).toLocaleString("vi-VN")} – {new Date(item.endAt).toLocaleString("vi-VN")}</p>
  <p><strong>Trạng thái:</strong> {({DRAFT:"Bản nháp",SCHEDULED:"Sắp diễn ra",OPEN:"Đang mở",CLOSED:"Đã kết thúc"} as Record<string,string>)[item.status]||item.status}</p>
  {voteStatuses[item.id]?.hasVoted?<p className="voting-success">✓ Bạn đã tham gia cuộc bầu cử này. Có thể xem biên nhận trong mục Lịch sử bỏ phiếu.</p>:item.status==="OPEN"&&clockNow>=new Date(item.startAt).getTime()&&clockNow<new Date(item.endAt).getTime()?<button type="button" className="primary-button" onClick={()=>{setSelectedVoteElectionId(item.id);setSelectedCandidateId("");setActiveSection("Lá phiếu");setDetailElectionId("");}}>Đến trang bỏ phiếu →</button>:<p className="muted-note">Hiện chưa trong thời gian nhận phiếu.</p>}
  <div className="election-management-divider"><h3>Danh sách ứng viên</h3><span>{item.candidates?.length||0} người</span></div>
  {item.candidates?.length?item.candidates.map((c:any)=><article className="election-managed-row" key={c.id}><div className="election-symbol">♙</div><div className="election-info"><strong>{c.fullName}</strong><small>{c.candidateCode}</small><p>{c.manifesto||"Chưa có chương trình hành động."}</p></div></article>):<div className="empty-state">Cuộc bầu cử chưa có ứng viên.</div>}
</div>}<div className="election-management-footer"><button type="button" className="secondary-button" onClick={()=>setDetailElectionId("")}>Đóng</button></div></section></div>;})()}{activeSection === "Ứng viên" && isAdmin && <section className="panel-card">
                <div className="panel-heading"><div><h3>{"Quản lý ứng viên"}</h3><p>{"Thêm, sửa và xóa hồ sơ ứng viên khi cuộc bầu cử chưa mở."}</p></div></div>{renderBulkImport("candidates")}
                <div className="election-form"><label>Chọn cuộc bầu cử<select value={selectedElectionId} onChange={e=>{setSelectedElectionId(e.target.value);setManagedCandidateStudentIds([]);setManagedCandidateSearch("");setSelectedEligibilityStudentIds([]);}}><option value="">-- Chọn cuộc bầu cử --</option>{elections.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select></label><div className="list-toolbar"><input placeholder="Tìm ứng viên theo mã hoặc họ tên..." value={candidateSearch} onChange={e=>setCandidateSearch(e.target.value)} /></div>
                {(() => {
                  const election = elections.find((item:any)=>item.id===selectedElectionId);
                  const existingCodes = new Set((election?.candidates || []).map((item:any)=>String(item.candidateCode).toLowerCase()));
                  const locked = !election || election.status === "OPEN" || election.status === "CLOSED" || (election._count?.ballots || 0) > 0 || (election._count?.participations || 0) > 0;
                  const visible = students.filter((student:any)=>!existingCodes.has(String(student.studentCode).toLowerCase())
                    && (!managedCandidateClassFilter ? true : managedCandidateClassFilter === "UNASSIGNED" ? !student.classId : student.classId === managedCandidateClassFilter)
                    && `${student.studentCode} ${student.fullName} ${student.email}`.toLowerCase().includes(managedCandidateSearch.trim().toLowerCase()));
                  const allSelected = visible.length > 0 && visible.every((student:any)=>managedCandidateStudentIds.includes(student.id));
                  return <div className="student-picker">
                    <div className="panel-heading"><div><h3>Chọn ứng viên từ danh sách sinh viên</h3><p>Thông tin MSV và họ tên sẽ tự động lấy từ hồ sơ sinh viên. Đã chọn {managedCandidateStudentIds.length} ứng viên.</p></div></div>
                    <div className="student-picker-toolbar"><select value={managedCandidateClassFilter} onChange={e=>setManagedCandidateClassFilter(e.target.value)}><option value="">Tất cả lớp</option><option value="UNASSIGNED">Chưa phân lớp</option>{schoolClasses.map((item:any)=><option key={item.id} value={item.id}>{item.code} - {item.name}</option>)}</select><input value={managedCandidateSearch} onChange={e=>setManagedCandidateSearch(e.target.value)} placeholder="Tìm theo MSV, họ tên hoặc email..."/></div>
                    <div className="student-picker-actions"><span>{visible.length} sinh viên chưa là ứng viên · {visible.filter((student:any)=>managedCandidateStudentIds.includes(student.id)).length} đã chọn</span><button type="button" className="secondary-button" disabled={!visible.length || locked} onClick={()=>setManagedCandidateStudentIds(current=>allSelected?current.filter(id=>!visible.some((student:any)=>student.id===id)):[...new Set([...current,...visible.map((student:any)=>student.id)])])}>{allSelected?"Bỏ chọn kết quả":"Chọn tất cả kết quả"}</button></div>
                    <div className="eligible-roster">{visible.length ? visible.map((student:any)=><label className="election-row" key={student.id}><input type="checkbox" disabled={locked} checked={managedCandidateStudentIds.includes(student.id)} onChange={e=>setManagedCandidateStudentIds(current=>e.target.checked?[...new Set([...current,student.id])]:current.filter(id=>id!==student.id))}/><div className="election-info"><strong>{student.fullName}</strong><p>Mã sinh viên: {student.studentCode}</p><small>{student.email} · {student.class?.code || "Chưa phân lớp"}</small></div></label>) : <div className="empty-state">Không còn sinh viên phù hợp để chọn làm ứng viên.</div>}</div>
                    <div className="form-actions"><button type="button" className="primary-button" disabled={locked || !managedCandidateStudentIds.length} onClick={addSelectedCandidates}>＋ Thêm {managedCandidateStudentIds.length} ứng viên đã chọn</button></div>
                    {locked && election && <p className="muted-note">Danh sách ứng viên đã khóa vì cuộc bầu cử đã mở/đóng hoặc đã phát sinh lượt bỏ phiếu.</p>}
                  </div>;
                })()}
                {(() => { const selectedElection = elections.find(e=>e.id===selectedElectionId); const locked = !selectedElection || selectedElection.status === "OPEN" || selectedElection.status === "CLOSED" || (selectedElection._count?.ballots || 0) > 0 || (selectedElection._count?.participations || 0) > 0; return <>{editingCandidateId && <form onSubmit={updateCandidate}><div className="form-dates"><label>Mã ứng viên<input required maxLength={30} value={candidateCode} disabled={locked} onChange={e=>setCandidateCode(e.target.value)} /></label><label>Họ và tên<input required minLength={2} maxLength={120} value={candidateName} disabled={locked} onChange={e=>setCandidateName(e.target.value)} /></label></div><label>Chương trình hành động<textarea maxLength={2000} value={candidateManifesto} disabled={locked} onChange={e=>setCandidateManifesto(e.target.value)} /></label><div className="form-actions"><button className="primary-button" disabled={locked || !candidateCode.trim() || candidateName.trim().length<2}>{editingCandidateId ? "Lưu thay đổi" : "＋ Thêm ứng viên"}</button>{editingCandidateId && <button type="button" className="secondary-button" onClick={()=>{setEditingCandidateId("");setCandidateCode("");setCandidateName("");setCandidateManifesto("");}}>Hủy sửa</button>}</div></form>}{locked && selectedElection && <p className="muted-note">Danh sách ứng viên đã khóa vì cuộc bầu cử đã mở/đóng hoặc đã phát sinh lượt bỏ phiếu. Không thể thêm, sửa hoặc xóa ứng viên.</p>}</>; })()}</div>
                {!selectedElectionId ? <div className="empty-state">Chọn cuộc bầu cử để xem danh sách ứng viên.</div> : (elections.find(e=>e.id===selectedElectionId)?.candidates || []).length===0 ? <div className="empty-state">Cuộc bầu cử này chưa có ứng viên.</div> : (elections.find(e=>e.id===selectedElectionId)?.candidates || []).filter((candidate:any)=>`${candidate.candidateCode} ${candidate.fullName} ${candidate.manifesto||""}`.toLowerCase().includes(candidateSearch.trim().toLowerCase())).length===0 ? <div className="empty-state">Không tìm thấy ứng viên phù hợp với từ khóa.</div> : (elections.find(e=>e.id===selectedElectionId)?.candidates || []).filter((candidate:any)=>`${candidate.candidateCode} ${candidate.fullName} ${candidate.manifesto||""}`.toLowerCase().includes(candidateSearch.trim().toLowerCase())).map((candidate:any)=>{ const selectedElection=elections.find(e=>e.id===selectedElectionId); const locked=selectedElection?.status==="OPEN" || selectedElection?.status==="CLOSED" || (selectedElection?._count?.ballots||0)>0 || (selectedElection?._count?.participations||0)>0; return <article className="election-row" key={candidate.id}><div className="election-symbol">♙</div><div className="election-info"><strong>{candidate.fullName}</strong><p>{candidate.manifesto || "Chưa có chương trình hành động."}</p><small>Mã ứng viên: {candidate.candidateCode}</small></div><div className="row-actions"><button className="secondary-button" disabled={locked} onClick={()=>startEditCandidate(candidate)}>Sửa</button><button className="danger-action" disabled={locked} onClick={()=>deleteCandidate(selectedElectionId,candidate.id)}>Xóa</button></div></article>; })}
              </section>}

              {activeSection === "Sinh viên" && isAdmin && <section className="panel-card">
                <div className="panel-heading"><div><h3>{"Quản lý sinh viên"}</h3><p>{"Tạo tài khoản và quản lý danh sách sinh viên trong hệ thống."}</p></div><button className="primary-button" onClick={()=>setShowStudentForm(!showStudentForm)}>＋ Thêm sinh viên</button></div>{renderBulkImport("students")}
                {showStudentForm && !editingStudentId && <form className="election-form" onSubmit={createStudent}><div className="form-dates"><label>Mã sinh viên<input required minLength={2} value={studentForm.studentCode} onChange={e=>setStudentForm({...studentForm,studentCode:e.target.value})}/></label><label>Họ và tên<input required minLength={2} value={studentForm.fullName} onChange={e=>setStudentForm({...studentForm,fullName:e.target.value})}/></label></div><label>Email<input required type="email" value={studentForm.email} onChange={e=>setStudentForm({...studentForm,email:e.target.value})}/></label><label>Lớp học<select value={studentForm.classId} onChange={e=>setStudentForm({...studentForm,classId:e.target.value})}><option value="">-- Chưa phân lớp --</option>{schoolClasses.map((item:any)=><option key={item.id} value={item.id}>{item.code} - {item.name}</option>)}</select></label><label>Mật khẩu tạm thời<input required minLength={8} type="password" value={studentForm.password} onChange={e=>setStudentForm({...studentForm,password:e.target.value})}/></label><div className="form-actions"><button type="button" className="secondary-button" onClick={()=>setShowStudentForm(false)}>Hủy</button><button className="primary-button">Tạo tài khoản</button></div></form>}
                {editingStudentId && <div className="student-edit-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setEditingStudentId("");}}>
                  <form className="student-edit-modal" role="dialog" aria-modal="true" aria-labelledby="student-edit-title" onSubmit={updateStudent}>
                    <div className="student-edit-modal-heading"><div><h3 id="student-edit-title">Chỉnh sửa thông tin sinh viên</h3><p>Cập nhật thông tin tài khoản đang chọn.</p></div><button type="button" className="student-edit-close" aria-label="Đóng cửa sổ" onClick={()=>setEditingStudentId("")}>×</button></div>
                    <div className="form-dates">
                      <label>Mã sinh viên<input required minLength={2} value={editingStudentForm.studentCode} onChange={e=>setEditingStudentForm({...editingStudentForm,studentCode:e.target.value})}/></label>
                      <label>Họ và tên<input required minLength={2} value={editingStudentForm.fullName} onChange={e=>setEditingStudentForm({...editingStudentForm,fullName:e.target.value})}/></label>
                    </div>
                    <label>Email<input required type="email" value={editingStudentForm.email} onChange={e=>setEditingStudentForm({...editingStudentForm,email:e.target.value})}/></label>
                    <label>Lớp học<select value={editingStudentForm.classId} onChange={e=>setEditingStudentForm({...editingStudentForm,classId:e.target.value})}><option value="">-- Chưa phân lớp --</option>{schoolClasses.map((item:any)=><option key={item.id} value={item.id}>{item.code} - {item.name}</option>)}</select></label>
                    <div className="form-actions"><button type="button" className="secondary-button" onClick={()=>setEditingStudentId("")}>Hủy</button><button className="primary-button">Lưu thay đổi</button></div>
                  </form>
                </div>}
                <div className="student-directory-toolbar">
                  <input aria-label="Tìm sinh viên" placeholder="Tìm theo mã, họ tên hoặc email..." value={studentSearch} onChange={e=>{setStudentSearch(e.target.value);setStudentPage(1);}} />
                  <select aria-label="Lọc theo lớp" value={studentClassFilter} onChange={e=>{setStudentClassFilter(e.target.value);setStudentPage(1);}}><option value="">Tất cả lớp</option><option value="UNASSIGNED">Chưa phân lớp</option>{schoolClasses.map((item:any)=><option key={item.id} value={item.id}>{item.code} - {item.name}</option>)}</select>
                </div>
                {(() => {
                  const filteredStudents = students.filter((item:any) => {
                    const matchesClass = !studentClassFilter ? true : studentClassFilter === "UNASSIGNED" ? !item.classId : item.classId === studentClassFilter;
                    const query = normalizeSearchText(studentSearch);
                    const searchableText = normalizeSearchText([
                      item.studentCode, item.fullName, item.email, item.class?.code, item.class?.name
                    ].filter(Boolean).join(" "));
                    const matchesSearch = !query || searchableText.includes(query);
                    return matchesClass && matchesSearch;
                  });
                  const pageSize = 10;
                  const pageCount = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
                  const currentPage = Math.min(studentPage, pageCount);
                  const pageStudents = filteredStudents.slice((currentPage - 1) * pageSize, currentPage * pageSize);
                  const allVisibleSelected = pageStudents.length > 0 && pageStudents.every((item:any)=>selectedStudentIds.includes(item.id));
                  return <>
                    <div className="student-list-summary">
                      <span><strong>{filteredStudents.length}</strong> / <strong>{students.length}</strong> sinh viên</span>
                      <span>{selectedStudentIds.length} đã chọn</span>
                      <button type="button" className="text-action" onClick={()=>setSelectedStudentIds([])} disabled={!selectedStudentIds.length}>Bỏ chọn</button>
                      <button type="button" className="danger-action" onClick={bulkDeleteStudents} disabled={!selectedStudentIds.length}>Xóa đã chọn</button>
                      <button type="button" className="secondary-button" onClick={copySelectedStudentRows} disabled={!selectedStudentIds.length}>Sao chép đã chọn</button>
                      <button type="button" className="secondary-button" onClick={()=>exportStudentData("csv")}>Xuất CSV</button>
                      <button type="button" className="secondary-button" onClick={()=>exportStudentData("json")}>Xuất JSON</button>
                      <div className="student-column-picker"><button type="button" className="secondary-button" onClick={()=>setShowStudentColumns(!showStudentColumns)}>Ẩn/hiện cột ▾</button>{showStudentColumns && <div className="student-column-menu">{([{key:"code",label:"Mã sinh viên"},{key:"name",label:"Họ và tên"},{key:"email",label:"Email"},{key:"className",label:"Lớp"},{key:"role",label:"Vai trò"}] as const).map(col=><label key={col.key}><input type="checkbox" checked={studentColumns[col.key]} onChange={e=>setStudentColumns(current=>({...current,[col.key]:e.target.checked}))}/>{col.label}</label>)}</div>}</div>
                    </div>
                    <p className="muted-note">Phím tắt: Alt + Shift + N thêm mới · Alt + Shift + F tìm kiếm · Alt + Shift + U sửa bản ghi đã chọn · Alt + Shift + D xóa bản ghi đã chọn · Ctrl + Shift + E xuất JSON. Phím tắt CRUD chỉ hoạt động khi không nhập trong ô biểu mẫu.</p>
                    <div className="table-wrap student-directory-table"><table><thead><tr>
                      <th className="student-check-cell"><input aria-label="Chọn tất cả sinh viên trên trang này" type="checkbox" checked={allVisibleSelected} onChange={e=>setSelectedStudentIds(e.target.checked ? Array.from(new Set([...selectedStudentIds,...pageStudents.map((s:any)=>s.id)])) : selectedStudentIds.filter(id=>!pageStudents.some((s:any)=>s.id===id)))} /></th>
                      {studentColumns.code && <th>MÃ SINH VIÊN</th>}{studentColumns.name && <th>HỌ VÀ TÊN</th>}{studentColumns.email && <th>EMAIL</th>}{studentColumns.className && <th>LỚP</th>}{studentColumns.role && <th>VAI TRÒ</th>}<th>THAO TÁC</th>
                    </tr></thead><tbody>
                      {pageStudents.map((s:any)=><tr key={s.id} className={selectedStudentIds.includes(s.id)?"student-row-selected":""}>
                        <td className="student-check-cell"><input aria-label={`Chọn sinh viên ${s.studentCode}`} type="checkbox" checked={selectedStudentIds.includes(s.id)} onChange={e=>setSelectedStudentIds(current=>e.target.checked?[...current,s.id]:current.filter(id=>id!==s.id))} /></td>
                        {studentColumns.code && <td><strong>{s.studentCode}</strong></td>}{studentColumns.name && <td><strong>{s.fullName}</strong></td>}{studentColumns.email && <td>{s.email}</td>}
                        {studentColumns.className && <td>{s.class ? <><strong>{s.class.code}</strong><small>{s.class.name}</small></> : <span className="muted-note">Chưa phân lớp</span>}</td>}
                        {studentColumns.role && <td><span className="status-pill student-role">Sinh viên</span></td>}
                        <td><div className="row-actions"><button type="button" className="secondary-button" onClick={()=>setStudentDetail(s)}>Chi tiết</button><button type="button" className="secondary-button" onClick={()=>copyStudent(s)}>Sao chép</button><button type="button" className={editingStudentId===s.id?"student-edit-active-button":"secondary-button"} aria-pressed={editingStudentId===s.id} onClick={()=>startEditStudent(s)}>Sửa</button><button type="button" className="danger-action" onClick={()=>deleteStudent(s)}>Xóa</button></div></td>
                      </tr>)}
                    </tbody></table></div>
                    {filteredStudents.length > 0 && <div className="student-pagination"><span>Trang {currentPage}/{pageCount} · {pageStudents.length} / {filteredStudents.length} bản ghi</span><div><button type="button" className="secondary-button" disabled={currentPage<=1} onClick={()=>setStudentPage(p=>Math.max(1,p-1))}>Trước</button><button type="button" className="secondary-button" disabled={currentPage>=pageCount} onClick={()=>setStudentPage(p=>Math.min(pageCount,p+1))}>Sau</button></div></div>}
                    {studentDetail && <div className="student-edit-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setStudentDetail(null);}}><section className="student-edit-modal" role="dialog" aria-modal="true"><div className="student-edit-modal-heading"><div><h3>Chi tiết sinh viên</h3><p>Thông tin bản ghi được chọn.</p></div><button type="button" className="student-edit-close" onClick={()=>setStudentDetail(null)}>×</button></div><p><strong>Mã sinh viên:</strong> {studentDetail.studentCode}</p><p><strong>Họ tên:</strong> {studentDetail.fullName}</p><p><strong>Email:</strong> {studentDetail.email}</p><p><strong>Lớp:</strong> {studentDetail.class ? studentDetail.class.code + " - " + studentDetail.class.name : "Chưa phân lớp"}</p><p><strong>Ngày tạo:</strong> {studentDetail.createdAt ? new Date(studentDetail.createdAt).toLocaleString("vi-VN") : "—"}</p><div className="form-actions"><button type="button" className="secondary-button" onClick={()=>setStudentDetail(null)}>Đóng</button></div></section></div>}
                    {filteredStudents.length===0 && <div className="empty-state">{students.length===0?"Chưa có sinh viên hoặc chưa tải được dữ liệu.":"Không tìm thấy sinh viên phù hợp."}</div>}
                  </>;
                })()}

              </section>}

              {activeSection === "Lớp học" && isAdmin && <ClassesManagement token={sessionStorage.getItem("evoting_token") || ""} />}

              {activeSection === "Quản lý Rules" && isAdmin && <RulesManagement token={sessionStorage.getItem("evoting_token") || ""} elections={elections.map(item => ({ id: item.id, title: item.title, status: item.status }))} />}

              {activeSection === "Báo cáo" && isAdmin && <section className="panel-card">
                <div className="panel-heading"><div><h3>{"Biểu đồ và thống kê phiếu bầu"}</h3><p>{"Theo dõi số phiếu của từng ứng viên; cuộc bầu cử đang diễn ra tự cập nhật mỗi 5 giây."}</p></div></div>
                <div className="panel-card" style={{ marginBottom: 18 }}>
                  <div className="panel-heading"><div><h3>Phiên theo dõi kiểm thử · 5 phút</h3><p>Chạy dữ liệu phiếu giả lập trong 5 phút để kiểm tra biểu đồ. Không tạo tài khoản, không gửi phiếu và không thay đổi dữ liệu bầu cử thật.</p></div></div>
                  <div className="form-actions">
                    <button type="button" className="primary-button" disabled={!observationElectionId || elections.find(item => item.id === observationElectionId)?.status !== "OPEN" || Boolean(observationEndsAt)} onClick={startFiveMinuteObservation}>Bắt đầu giả lập 5 phút</button>
                  </div>
                  <p className="muted-note">Dữ liệu giả lập chỉ hiển thị trên biểu đồ, không được lưu vào cơ sở dữ liệu.</p>
                  {observationEndsAt && <p className="election-inline-success" role="status">Đang theo dõi · còn {Math.max(0, Math.ceil((observationEndsAt - observationNow) / 1000))} giây. Biểu đồ được cập nhật tự động mỗi phút.</p>}
                  {observationCompleted && !observationEndsAt && <p className="election-lock-notice">Phiên theo dõi 5 phút đã kết thúc.</p>}
                </div>
                <div className="election-form">
                  <label>Cuộc bầu cử dùng để giả lập
                    <select value={observationElectionId} onChange={(e) => setObservationElectionId(e.target.value)} disabled={Boolean(observationEndsAt)}>
                      <option value="">-- Chọn cuộc bầu cử đang diễn ra --</option>
                      {elections.filter(item => item.status === "OPEN").map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
                    </select>
                  </label>
                  <label>Cuộc bầu cử xem kết quả
                    <select value={resultElectionId} onChange={(e) => {
                      const electionId = e.target.value;
                      const selected = elections.find((item) => item.id === electionId);
                      setResultElectionId(electionId);
                      setElectionResults(null);
                      if (electionId) loadElectionResults(electionId, selected?.status === "OPEN");
                    }}>
                      <option value="">-- Chọn cuộc bầu cử --</option>
                      {elections.filter((item) => item.status === "OPEN" || item.status === "CLOSED").map((item) => <option key={item.id} value={item.id}>{item.title} · {item.status === "OPEN" ? "Đang diễn ra" : "Đã kết thúc"}</option>)}
                    </select>
                  </label>
                </div>
                {resultElectionId && elections.find(item => item.id === resultElectionId)?.status === "CLOSED" && <ElectionAuditPanel
                  token={sessionStorage.getItem("evoting_token") || ""}
                  electionId={resultElectionId}
                  electionTitle={elections.find(item => item.id === resultElectionId)?.title || ""}
                />}
                {elections.every((item) => item.status !== "CLOSED" && item.status !== "OPEN") && <div className="empty-state">Chưa có cuộc bầu cử nào đang diễn ra hoặc đã kết thúc.</div>}
                {resultsLoading && <div className="empty-state">Đang tải kết quả...</div>}
                {electionResults && <>
                  <div className="stats-grid report-stats-grid">
                    <article className="metric-card"><strong>{observationElectionId === resultElectionId && simulationData ? simulationData.candidates.reduce((sum: number, candidate: any) => sum + candidate.votes, 0) : electionResults.summary.totalVotes}</strong><span className="metric-label">{observationElectionId === resultElectionId && simulationData ? "Tổng phiếu mô phỏng" : "Tổng số phiếu"}</span></article>
                    <article className="metric-card"><strong>{observationElectionId === resultElectionId && simulationData ? simulationData.initialEligible : electionResults.summary.eligibleCount}</strong><span className="metric-label">{observationElectionId === resultElectionId && simulationData ? "Sinh viên đủ điều kiện ban đầu" : "Cử tri đủ điều kiện"}</span></article>
                    <article className="metric-card"><strong>{observationElectionId === resultElectionId && simulationData ? simulationData.candidates.reduce((sum: number, candidate: any) => sum + candidate.votes, 0) : electionResults.summary.participationCount}</strong><span className="metric-label">{observationElectionId === resultElectionId && simulationData ? "Lượt mô phỏng" : "Số người đã tham gia"}</span></article>
                    <article className="metric-card"><strong>{observationElectionId === resultElectionId && simulationData ? (simulationData.initialEligible ? Number((simulationData.candidates.reduce((sum: number, candidate: any) => sum + candidate.votes, 0) / simulationData.initialEligible * 100).toFixed(2)) : 0) : electionResults.summary.turnoutPercentage}%</strong><span className="metric-label">{observationElectionId === resultElectionId && simulationData ? "Tỷ lệ mô phỏng" : "Tỷ lệ tham gia"}</span></article>
                  </div>
                  <VoteTrendChart
                    candidates={observationElectionId === resultElectionId && simulationData ? simulationData.candidates : electionResults.candidates}
                    timeline={observationElectionId === resultElectionId && simulationData ? simulationData.timeline : electionResults.timeline}
                    status={electionResults.election.status}
                  />
                  {observationElectionId === resultElectionId && simulationData && <>
                    <p className="election-inline-success">{observationEndsAt ? "Đang hiển thị" : "Đã kết thúc"} dữ liệu giả lập · {simulationData.candidates.reduce((sum: number, candidate: any) => sum + candidate.votes, 0)} lượt mô phỏng · còn {simulationData.remainingEligible}/{simulationData.initialEligible} sinh viên đủ điều kiện · không ảnh hưởng kết quả thật.</p>
                    <div className="panel-card" style={{ marginTop: 16 }}>
                      <div className="panel-heading"><div><h3>Lịch sử lượt tham gia mô phỏng</h3><p>Mỗi sinh viên chỉ xuất hiện một lần trong phiên này.</p></div></div>
                      {simulationData.activity.length === 0 ? <p className="muted-note">Chưa có lượt mô phỏng. Hệ thống sẽ tạo 2–3 lượt sau mỗi phút.</p> : <div className="table-responsive"><table><thead><tr><th>Mã sinh viên</th><th>Họ tên</th><th>Lựa chọn mô phỏng</th><th>Thời điểm</th></tr></thead><tbody>{simulationData.activity.map((item, index) => <tr key={item.studentCode}><td>{item.studentCode}</td><td>{item.fullName}</td><td>{item.candidateName}</td><td>{new Date(item.at).toLocaleTimeString("vi-VN")}</td></tr>)}</tbody></table></div>}
                    </div>
                  </>}
                  <div className="panel-heading"><div><h3>Kết quả theo ứng viên</h3><p>{electionResults.election.title}</p></div><button type="button" className="secondary-button" onClick={() => {
                    const csvRows = [
                      ["Loại dữ liệu", "Nội dung", "Giá trị"],
                      ["Cuộc bầu cử", "Tên", electionResults.election.title],
                      ["Tổng hợp", "Tổng số phiếu", String(electionResults.summary.totalVotes)],
                      ["Tổng hợp", "Cử tri đủ điều kiện", String(electionResults.summary.eligibleCount)],
                      ["Tổng hợp", "Số người đã tham gia", String(electionResults.summary.participationCount)],
                      ["Tổng hợp", "Tỷ lệ tham gia", String(electionResults.summary.turnoutPercentage) + "%"],
                      [],
                      ["Ứng viên", "Mã ứng viên", "Họ và tên", "Số phiếu", "Tỷ lệ"]
                    ];
                    electionResults.candidates.forEach((candidate: any) => csvRows.push([
                      "Ứng viên", candidate.candidateCode, candidate.fullName, String(candidate.votes), String(candidate.percentage) + "%"
                    ]));
                    const escapeCsv = (value: unknown) => '"' + String(value ?? "").replace(/"/g, '""') + '"';
                    const csv = "\uFEFF" + csvRows.map(row => row.map(escapeCsv).join(",")).join("\r\n");
                    const blobUrl = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
                    const link = document.createElement("a");
                    link.href = blobUrl;
                    link.download = "ket-qua-bau-cu.csv";
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    URL.revokeObjectURL(blobUrl);
                  }}>Xuất kết quả CSV</button></div>
                  {electionResults.candidates.length === 0 ? <div className="empty-state">Cuộc bầu cử không có ứng viên.</div> : <div className="status-breakdown">
                    {electionResults.candidates.map((candidate: any) => <div className="status-breakdown-row" key={candidate.id}>
                      <div><span>{candidate.fullName} ({candidate.candidateCode})</span><strong>{candidate.votes} phiếu · {candidate.percentage}%</strong></div>
                      <div className="status-track"><i className="open" style={{ width: `${candidate.percentage}%` }} /></div>
                    </div>)}
                  </div>}
                  <div className="table-wrap"><table><thead><tr><th>ỨNG VIÊN</th><th>SỐ PHIẾU</th><th>TỶ LỆ</th></tr></thead><tbody>
                    {electionResults.candidates.map((candidate: any) => <tr key={candidate.id}><td><strong>{candidate.fullName}</strong><small>{candidate.candidateCode}</small></td><td>{candidate.votes}</td><td>{candidate.percentage}%</td></tr>)}
                  </tbody></table></div>
                  {electionResults.election.status === "CLOSED" && <div className="panel-card result-decision-panel">
                    <div className="panel-heading"><div><h3>Quyết định kết quả</h3><p>Việc xem kết quả và Blockchain Audit không tự động công nhận kết quả bầu cử.</p></div>
                      <strong>{electionResults.election.resultDecision === "RECOGNIZED" ? "Đã công nhận" : electionResults.election.resultDecision === "REJECTED" ? "Không công nhận" : "Chưa công nhận"}</strong>
                    </div>
                    <div className="form-actions">
                      <button type="button" className="primary-button" onClick={() => void decideElectionResult("RECOGNIZED")}>Công nhận kết quả</button>
                      <button type="button" className="secondary-button" onClick={() => void decideElectionResult("REJECTED")}>Không công nhận</button>
                    </div>
                    {electionResults.election.resultDecisionAt && <p className="muted-note">Quyết định gần nhất: {new Date(electionResults.election.resultDecisionAt).toLocaleString("vi-VN")}. Admin có thể cập nhật lại quyết định nếu cần.</p>}
                  </div>}
                  <p className="muted-note">{electionResults.election.status === "OPEN" ? "Số liệu trực tiếp được cập nhật mỗi 5 giây khi trang đang mở. Chỉ hiển thị số phiếu tổng hợp, không hiển thị danh tính hoặc lựa chọn của từng cử tri." : "Kết quả cuối cùng được tổng hợp từ bảng phiếu bầu sau khi cuộc bầu cử đóng; dữ liệu không chứa danh tính người bỏ phiếu."}</p>
                </>}
                <div className="panel-heading"><div><h3>Báo cáo quản trị tổng quan</h3><p>Thống kê số lượng cuộc bầu cử, sinh viên và ứng viên.</p></div><button className="secondary-button" onClick={()=>{const rows=[["Cuộc bầu cử","Trạng thái","Ứng viên","Cử tri đủ điều kiện"],...elections.map(e=>[e.title,e.status,String(e.candidates?.length||0),String(e._count?.eligibilities||0)])];const csv="\uFEFF"+rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));const a=document.createElement("a");a.href=url;a.download="bao-cao-e-voting.csv";a.click();URL.revokeObjectURL(url);}}>Xuất CSV</button></div>
                <div className="stats-grid report-stats-grid"><article className="metric-card"><strong>{elections.length}</strong><span className="metric-label">Tổng cuộc bầu cử</span></article><article className="metric-card"><strong>{students.length}</strong><span className="metric-label">Tài khoản sinh viên</span></article><article className="metric-card"><strong>{elections.reduce((n,e)=>n+(e.candidates?.length||0),0)}</strong><span className="metric-label">Ứng viên</span></article><article className="metric-card"><strong>{elections.reduce((n,e)=>n+(e._count?.eligibilities||0),0)}</strong><span className="metric-label">Lượt đủ điều kiện</span></article></div>
              </section>}
              
              {activeSection === "Lịch sử bỏ phiếu" && !isAdmin && <section className="panel-card student-history-panel">
                <div className="panel-heading">
                  <div><h3>Lịch sử bỏ phiếu</h3><p>Danh sách các lượt tham gia đã được hệ thống ghi nhận. Lịch sử không hiển thị ứng viên bạn đã chọn.</p></div>
                  <button type="button" className="refresh-button" onClick={() => { const token = sessionStorage.getItem("evoting_token"); if (token) void loadMyVoteHistory(token); }} disabled={voteHistoryLoading}>{voteHistoryLoading ? "Đang tải..." : "↻ Làm mới"}</button>
                </div>
                {voteHistoryError && <div className="alert-error">{voteHistoryError}</div>}
                {voteHistoryLoading ? <div className="empty-state">Đang tải lịch sử bỏ phiếu...</div> : voteHistory.length === 0 ? <div className="empty-state">Bạn chưa có lượt tham gia bỏ phiếu nào được ghi nhận.</div> : <>
                  <div className="student-history-summary"><strong>{voteHistory.length}</strong><span>lượt tham gia đã ghi nhận</span></div>
                  <div className="student-history-list">
                    {voteHistory.map((item:any) => <article className="student-history-item" key={item.receiptId}>
                      <div className="student-history-icon">✓</div>
                      <div className="student-history-copy">
                        <strong>{item.election?.title || "Cuộc bầu cử"}</strong>
                        <span>Mã biên nhận: {item.receiptId}</span>
                        <small>Ghi nhận lúc {new Date(item.createdAt).toLocaleString("vi-VN")}</small>
                      </div>
                      <button type="button" className="secondary-button" onClick={() => setVoteReceipt({
                        electionTitle: item.election?.title || "Cuộc bầu cử",
                        receiptId: item.receiptId,
                        createdAt: item.createdAt,
                        studentCode: user?.studentCode || "",
                        fullName: user?.fullName || ""
                      })}>Xem biên nhận</button>
                    </article>)}
                  </div>
                </>}
                <p className="muted-note">Mã biên nhận chỉ xác nhận lượt tham gia. Hệ thống không hiển thị hoặc liên kết lịch sử này với lựa chọn ứng viên.</p>
              </section>}


              {activeSection === "Hồ sơ cá nhân" && !isAdmin && <section className="panel-card student-profile-panel">
                <div className="panel-heading"><div><h3>Hồ sơ cá nhân</h3><p>Quản lý thông tin liên hệ và bảo mật tài khoản của bạn.</p></div></div>
                <div className="student-profile-header">
                  <div className="student-profile-avatar">{(user.fullName || "S").trim().charAt(0).toLocaleUpperCase("vi-VN")}</div>
                  <div><h2>{user.fullName}</h2><p>{user.studentCode}</p></div>
                </div>
                <form className="student-account-form" onSubmit={saveStudentProfile}>
                  <h4>Thông tin cá nhân</h4>
                  <div className="student-account-fields">
                    <label>Mã sinh viên<input value={user.studentCode} disabled /></label>
                    <label>Họ và tên<input required minLength={2} maxLength={120} value={profileForm.fullName} onChange={(e) => setProfileForm(current => ({ ...current, fullName: e.target.value }))} /></label>
                    <label>Email<input required type="email" maxLength={254} value={profileForm.email} onChange={(e) => setProfileForm(current => ({ ...current, email: e.target.value }))} /></label>
                    <label>Vai trò<input value="Sinh viên" disabled /></label>
                  </div>
                  <div className="student-account-actions"><button className="primary-button" type="submit" disabled={profileSaving}>{profileSaving ? "Đang lưu..." : "Lưu thay đổi"}</button></div>
                </form>
                <form className="student-account-form" onSubmit={changeStudentPassword}>
                  <h4>Đổi mật khẩu</h4>
                  <div className="student-account-fields">
                    <label>Mật khẩu hiện tại<input type="password" autoComplete="current-password" required value={passwordForm.currentPassword} onChange={(e) => setPasswordForm(current => ({ ...current, currentPassword: e.target.value }))} /></label>
                    <label>Mật khẩu mới<input type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={passwordForm.newPassword} onChange={(e) => setPasswordForm(current => ({ ...current, newPassword: e.target.value }))} /></label>
                    <label>Xác nhận mật khẩu mới<input type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm(current => ({ ...current, confirmPassword: e.target.value }))} /></label>
                  </div>
                  <div className="student-account-actions"><button className="secondary-button" type="submit" disabled={passwordSaving}>{passwordSaving ? "Đang cập nhật..." : "Đổi mật khẩu"}</button></div>
                  <p className="muted-note">Mật khẩu mới cần có ít nhất 8 ký tự. Hệ thống yêu cầu xác nhận mật khẩu hiện tại trước khi thay đổi.</p>
                </form>
              </section>}

              {activeSection === "Lá phiếu" && !isAdmin && <section className="panel-card voting-workspace">
                <div className="panel-heading"><div><h3>Lá phiếu của tôi</h3><p>Chọn cuộc bầu cử đủ điều kiện và một ứng viên. Mỗi sinh viên chỉ được bỏ một phiếu trong mỗi cuộc bầu cử.</p></div><button type="button" className="refresh-button" onClick={() => { const token = sessionStorage.getItem("evoting_token"); if (token) void loadElections(token); }} disabled={electionLoading}>{electionLoading ? "Đang cập nhật..." : "↻ Làm mới trạng thái"}</button></div>
                {elections.length === 0 ? <div className="empty-state">Hiện chưa có cuộc bầu cử nào.</div> : <div className="voting-election-list">
                  {elections.map((election: any) => {
                    const status = voteStatuses[election.id];
                    const isOpen = election.status === "OPEN" && clockNow >= new Date(election.startAt).getTime() && clockNow < new Date(election.endAt).getTime();
                    const selected = selectedVoteElectionId === election.id;
                    return <article className={`voting-election-card ${selected ? "selected" : ""}`} key={election.id}>
                      <div className="voting-election-header">
                        <div><strong>{election.title}</strong><p>{election.description || "Không có mô tả."}</p><small>{new Date(election.startAt).toLocaleString("vi-VN")} – {new Date(election.endAt).toLocaleString("vi-VN")}</small></div>
                        <span className={`status-pill ${status?.hasVoted ? "closed" : isOpen ? "open" : "draft"}`}>{status?.hasVoted ? "Đã bỏ phiếu" : isOpen ? "Đang mở" : "Chưa mở / Đã kết thúc"}</span>
                      </div>
                      {!status ? <p className="voting-note">Đang kiểm tra quyền tham gia...</p> : !status.eligible ? <p className="voting-note">Tài khoản của bạn chưa được cấp quyền tham gia cuộc bầu cử này.</p> : status.hasVoted ? <p className="voting-success">✓ Phiếu của bạn đã được ghi nhận. Bạn không thể bỏ phiếu lần thứ hai.</p> : !isOpen ? <p className="voting-note">Cuộc bầu cử hiện chưa trong thời gian nhận phiếu.</p> : <>
                        <button type="button" className="secondary-button voting-select-election" onClick={() => { setSelectedVoteElectionId(selected ? "" : election.id); setSelectedCandidateId(""); }}>{selected ? "Thu gọn" : "Xem ứng viên và bỏ phiếu"}</button>
                        {selected && <div className="candidate-choice-list">
                          {(election.candidates || []).length === 0 ? <div className="empty-state">Cuộc bầu cử chưa có ứng viên.</div> : election.candidates.map((candidate: any) => <button type="button" key={candidate.id} className={`candidate-choice ${selectedCandidateId === candidate.id ? "active" : ""}`} onClick={() => setSelectedCandidateId(candidate.id)}>
                            <span className="candidate-choice-radio">{selectedCandidateId === candidate.id ? "●" : "○"}</span><span><strong>{candidate.fullName}</strong><small>Mã ứng viên: {candidate.candidateCode}</small>{candidate.manifesto && <p>{candidate.manifesto}</p>}</span>
                          </button>)}
                          <div className="vote-submit-row"><span>{selectedCandidateId ? "Đã chọn một ứng viên." : "Bạn chưa chọn ứng viên."}</span><button type="button" className="primary-button" disabled={!selectedCandidateId || voteSubmitting} onClick={submitVote}>{voteSubmitting ? "Đang gửi phiếu..." : "Xác nhận bỏ phiếu"}</button></div>
                        </div>}
                      </>}
                    </article>;
                  })}
                </div>}
              </section>}

            </main>
            {voteReceipt && <VoteReceipt receipt={voteReceipt} onClose={() => setVoteReceipt(null)} />}
            <footer className="footer">E‑Voting © 2026 · Hệ thống bỏ phiếu điện tử minh bạch</footer>
          </div>
        </section>

      </main>
    );
  }

  return (
    <main className="login-page">
      <section className="login-hero">
        <div className="hero-content">
          <a className="brand hero-brand" href="#home">
            <span className="brand-icon"><img src={logo} alt="" /></span>
            <span>E-VOTING</span>
          </a>

          <div className="hero-main">
            <span className="eyebrow">ELECTRONIC VOTING SYSTEM</span>
            <h1>Mỗi lá phiếu,<br />một tiếng nói.</h1>
            <p>
              Nền tảng bỏ phiếu điện tử dành cho bầu cử lớp, Đoàn và Hội
              Sinh viên. Hướng đến sự minh bạch, bảo mật và công bằng.
            </p>

            <div className="hero-features">
              <div><span>✎</span> Xác thực người tham gia</div>
              <div><span>✎</span> Bảo vệ quyền riêng tư</div>
              <div><span>✎</span> Minh bạch kết quả bầu cử</div>
            </div>
          </div>

          <div className="hero-footer">
            HỆ THỐNG BỎ PHIẾU ĐIỆN TỬ · E-VOTING
          </div>
        </div>
        <div className="hero-decoration decoration-one" />
        <div className="hero-decoration decoration-two" />
      </section>

      <section className="login-section">
        <div className="login-card">
          <div className="mobile-brand">
            <span className="brand-icon"><img src={logo} alt="" /></span> E-VOTING
          </div>

          <div className="login-heading">
            <span className="eyebrow">WELCOME BACK</span>
            <h2>Đăng nhập</h2>
            <p>Nhập thông tin tài khoản để tiếp tục.</p>
          </div>

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label htmlFor="studentCode">Mã sinh viên / Tài khoản</label>
              <div className="input-wrap">
                <span className="input-icon">♙</span>
                <input
                  id="studentCode"
                  type="text"
                  placeholder="Nhập mã tài khoản"
                  value={studentCode}
                  onChange={(e) => setStudentCode(e.target.value)}
                  autoComplete="username"
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">Mật khẩu</label>
              <div className="input-wrap">
                <span className="input-icon">♧</span>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Nhập mật khẩu"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  disabled={loading}
                  required
                />
                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? "Ẩn" : "Hiện"}
                </button>
              </div>
            </div>

            {error && (
              <div className="error-message" role="alert">
                <span>!</span> {error}
              </div>
            )}

            <button className="login-button" type="submit" disabled={loading}>
              {loading ? "ĐANG XÁC THỰC..." : "ĐĂNG NHẬP"}
              {!loading && <span>→</span>}
            </button>
          </form>

          <div className="login-security">
            <span className="security-icon">♢</span>
            <p>Thông tin đăng nhập được xác thực qua máy chủ E-Voting.</p>
          </div>

          <div className="api-status">
            <span className={apiStatus === "Đang hoạt động" ? "status-dot online" : "status-dot"} />
            Backend: {apiStatus}
          </div>
        </div>

        <footer className="login-footer">
          © 2026 E-Voting. All rights reserved.
        </footer>
      </section>
    </main>
  );
}

export default App;