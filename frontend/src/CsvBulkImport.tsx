import { useMemo, useState } from "react";

type Props = { elections: any[]; onImported: () => Promise<void> };
type Kind = "students" | "elections" | "candidates";
type CsvRow = Record<string, string>;
type ImportResult = { summary: { total: number; imported: number; failed: number }; errors: Array<{ row: number; message: string }> };

const columns: Record<Kind, string[]> = {
  students: ["studentCode", "fullName", "email", "password"],
  elections: ["title", "description", "startAt", "endAt"],
  candidates: ["candidateCode", "fullName", "manifesto"]
};

function parseCsv(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(cell.trim()); cell = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i++;
      row.push(cell.trim()); cell = "";
      if (row.some(value => value !== "")) rows.push(row);
      row = [];
    } else cell += char;
  }
  if (quoted) throw new Error("CSV co dau ngoac kep chua dong.");
  row.push(cell.trim());
  if (row.some(value => value !== "")) rows.push(row);
  return rows;
}

function validate(kind: Kind, row: CsvRow): string {
  if (kind === "students") {
    if (!row.studentCode || row.studentCode.length < 2) return "Ma sinh vien phai co it nhat 2 ky tu.";
    if (!row.fullName || row.fullName.length < 2) return "Ho ten phai co it nhat 2 ky tu.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email || "")) return "Email khong hop le.";
    if ((row.password || "").length < 8) return "Mat khau phai co it nhat 8 ky tu.";
  }
  if (kind === "elections") {
    const start = Date.parse(row.startAt || ""), end = Date.parse(row.endAt || "");
    if (!row.title || row.title.length < 3) return "Tieu de phai co it nhat 3 ky tu.";
    if (!row.startAt || !row.endAt || !/(Z|[+-]\d{2}:\d{2})$/i.test(row.startAt) || !/(Z|[+-]\d{2}:\d{2})$/i.test(row.endAt) || !Number.isFinite(start) || !Number.isFinite(end)) return "Ngay gio phai theo ISO 8601 va co mui gio.";
    if (end <= start) return "Thoi gian ket thuc phai sau thoi gian bat dau.";
  }
  if (kind === "candidates") {
    if (!row.candidateCode) return "Ma ung vien khong duoc de trong.";
    if (!row.fullName || row.fullName.length < 2) return "Ho ten phai co it nhat 2 ky tu.";
  }
  return "";
}

export default function CsvBulkImport({ elections, onImported }: Props) {
  const [kind, setKind] = useState<Kind>("students");
  const [electionId, setElectionId] = useState("");
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<CsvRow[]>([]);
  const [parseError, setParseError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [requestError, setRequestError] = useState("");
  const preview = useMemo(() => rows.map((row, index) => ({ ...row, rowNumber: index + 2, error: validate(kind, row) })), [kind, rows]);
  const invalidCount = preview.filter(row => row.error).length;

  async function chooseFile(file?: File) {
    setResult(null); setRequestError(""); setParseError(""); setRows([]);
    if (!file) return;
    setFileName(file.name);
    try {
      const matrix = parseCsv(await file.text());
      const expected = columns[kind];
      const header = matrix.shift()?.map(value => value.trim());
      if (!header || expected.some(key => !header.includes(key))) throw new Error("Thieu cot bat buoc. Can cac cot: " + expected.join(", "));
      if (new Set(header).size !== header.length) throw new Error("CSV co ten cot bi trung.");
      const dataRows = matrix.map((values, index) => {
        if (values.length !== header.length) throw new Error(`Dong ${index + 2} co so cot khong khop voi tieu de.`);
        return Object.fromEntries(expected.map(key => [key, values[header.indexOf(key)] || ""]));
      });
      const parsed = dataRows;
      if (!parsed.length) throw new Error("CSV khong co dong du lieu.");
      if (parsed.length > (kind === "students" ? 500 : kind === "elections" ? 200 : 300)) throw new Error("So dong vuot gioi han cho phep.");
      setRows(parsed);
    } catch (error) { setParseError(error instanceof Error ? error.message : "Khong doc duoc CSV."); }
  }

  async function submit() {
    const token = sessionStorage.getItem("evoting_token");
    if (!token || !rows.length || invalidCount || (kind === "candidates" && !electionId)) return;
    setBusy(true); setRequestError(""); setResult(null);
    try {
      const path = kind === "students" ? "/api/students/bulk" : kind === "elections" ? "/api/elections/bulk" : `/api/elections/${electionId}/candidates/bulk`;
      const response = await fetch(`http://localhost:3000${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ rows })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Khong the nhap CSV.");
      setResult(data);
      await onImported();
    } catch (error) { setRequestError(error instanceof Error ? error.message : "Co loi xay ra."); }
    finally { setBusy(false); }
  }

  return <section className="panel-card csv-import-panel">
    <div className="panel-heading"><div><h3>Nhập dữ liệu hàng loạt bằng CSV</h3><p>Tải CSV, xem trước dữ liệu và kiểm tra lỗi trước khi xác nhận nhập.</p></div></div>
    <div className="csv-import-controls">
      <label>Loại dữ liệu<select value={kind} onChange={event => { setKind(event.target.value as Kind); setRows([]); setFileName(""); setResult(null); setParseError(""); }}>
        <option value="students">Sinh viên</option><option value="elections">Cuộc bầu cử</option><option value="candidates">Ứng viên</option>
      </select></label>
      {kind === "candidates" && <label>Cuộc bầu cử<select value={electionId} onChange={event => setElectionId(event.target.value)}><option value="">-- Chọn cuộc bầu cử --</option>{elections.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
      <label className="csv-file-label">Chọn tệp CSV<input type="file" accept=".csv,text/csv" onChange={event => chooseFile(event.target.files?.[0])}/></label>
    </div>
    <p className="csv-format-note">Cột yêu cầu: <code>{columns[kind].join(", ")}</code>{kind === "elections" && " · Ngày giờ ISO 8601 có múi giờ, ví dụ 2026-12-20T08:00:00+07:00"}{kind === "students" && " · Mật khẩu tối thiểu 8 ký tự"}.</p>
    {fileName && <p className="csv-file-name">Tệp: {fileName}</p>}
    {parseError && <p className="csv-error">{parseError}</p>}
    {requestError && <p className="csv-error">{requestError}</p>}
    {rows.length > 0 && <>
      <div className="csv-preview-summary"><strong>{rows.length} dòng</strong><span>{invalidCount} dòng lỗi kiểm tra trước</span></div>
      <div className="table-wrap csv-preview-table"><table><thead><tr><th>DÒNG</th>{columns[kind].map(key => <th key={key}>{key}</th>)}<th>KIỂM TRA</th></tr></thead><tbody>{preview.slice(0,100).map(row => <tr key={row.rowNumber}><td>{row.rowNumber}</td>{columns[kind].map(key => <td key={key}>{key === "password" ? "••••••••" : row[key]}</td>)}<td className={row.error ? "csv-error" : "csv-valid"}>{row.error || "Hợp lệ"}</td></tr>)}</tbody></table></div>
      {preview.length > 100 && <p className="muted-note">Đang hiển thị 100 dòng đầu tiên; toàn bộ {preview.length} dòng sẽ được gửi để xử lý.</p>}
      <div className="form-actions"><button type="button" className="secondary-button" onClick={() => { setRows([]); setFileName(""); setResult(null); }}>Bỏ tệp</button><button type="button" className="primary-button" disabled={busy || invalidCount > 0 || (kind === "candidates" && !electionId)} onClick={submit}>{busy ? "Đang nhập..." : "Xác nhận nhập dữ liệu"}</button></div>
    </>}
    {result && <div className="csv-result"><strong>Kết quả nhập dữ liệu</strong><span>Tổng: {result.summary.total} · Thành công: {result.summary.imported} · Lỗi: {result.summary.failed}</span>{result.errors.map(error => <p key={error.row}>Dòng {error.row}: {error.message}</p>)}</div>}
  </section>;
}
