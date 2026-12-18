import { useEffect, useState, type FormEvent } from "react";

type SchoolClass = { id: string; code: string; name: string; _count?: { students: number } };

export default function ClassesManagement({ token }: { token: string }) {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch("http://localhost:3000/api/classes", { headers: { Authorization: `Bearer ${token}` } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Khong tai duoc danh sach lop.");
    setClasses(data.data || []);
  }
  useEffect(() => { load().catch(e => setError(e instanceof Error ? e.message : "Co loi xay ra.")); }, [token]);

  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`http://localhost:3000/api/classes${editingId ? `/${editingId}` : ""}`, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ code: code.trim(), name: name.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Khong the luu lop hoc.");
      setMessage(data.message); setCode(""); setName(""); setEditingId(""); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Co loi xay ra."); }
    finally { setBusy(false); }
  }
  async function remove(item: SchoolClass) {
    if (!window.confirm(`Xoa lop ${item.code}? Sinh vien trong lop se duoc chuyen sang chua phan lop.`)) return;
    setError(""); setMessage("");
    try {
      const response = await fetch(`http://localhost:3000/api/classes/${item.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json(); if (!response.ok) throw new Error(data.message || "Khong the xoa lop.");
      setMessage(data.message); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Co loi xay ra."); }
  }
  return <section className="panel-card">
    <div className="panel-heading"><div><h3>Quản lý lớp học</h3><p>Tạo và cập nhật lớp; sinh viên đã gán lớp sẽ được hiển thị trong danh sách sinh viên.</p></div><strong>{classes.length} lớp</strong></div>
    {message && <div className="alert-success">{message}</div>}{error && <div className="alert-error">{error}</div>}
    <form className="election-form" onSubmit={save}>
      <div className="form-dates"><label>Mã lớp<input required minLength={2} maxLength={30} placeholder="VD: D18CNPM4" value={code} onChange={e=>setCode(e.target.value)} /></label><label>Tên lớp<input required minLength={2} maxLength={120} placeholder="VD: Công nghệ phần mềm 4" value={name} onChange={e=>setName(e.target.value)} /></label></div>
      <div className="form-actions">{editingId && <button type="button" className="secondary-button" onClick={()=>{setEditingId("");setCode("");setName("");}}>Hủy sửa</button>}<button className="primary-button" disabled={busy}>{busy ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Thêm lớp"}</button></div>
    </form>
    <div className="table-wrap"><table><thead><tr><th>MÃ LỚP</th><th>TÊN LỚP</th><th>SỐ SINH VIÊN</th><th>THAO TÁC</th></tr></thead><tbody>{classes.map(item=><tr key={item.id}><td><strong>{item.code}</strong></td><td>{item.name}</td><td>{item._count?.students ?? 0}</td><td><button className="secondary-button" onClick={()=>{setEditingId(item.id);setCode(item.code);setName(item.name);}}>Sửa</button> <button className="danger-action" onClick={()=>remove(item)}>Xóa</button></td></tr>)}</tbody></table></div>
    {!classes.length && <div className="empty-state">Chưa có lớp học. Hãy thêm lớp đầu tiên.</div>}
  </section>;
}
