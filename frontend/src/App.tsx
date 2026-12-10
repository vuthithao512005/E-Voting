import { useEffect, useState, type FormEvent } from "react";
import "./App.css";

const API_URL = "http://localhost:3000";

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

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const health = await fetch(`${API_URL}/api/health`);
        if (active) {
          setApiStatus(health.ok ? "Đang hoạt động" : "Không khả dụng");
        }
      } catch {
        if (active) setApiStatus("Không kết nối được");
      }

      const token = localStorage.getItem("evoting_token");

      if (!token) {
        if (active) setChecking(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
          localStorage.removeItem("evoting_token");
          if (active) setUser(null);
          return;
        }

        const data = await response.json();

        if (active) setUser(data.user);
      } catch {
        if (active) setError("Không thể kết nối Backend. Hãy kiểm tra máy chủ.");
      } finally {
        if (active) setChecking(false);
      }
    }

    checkSession();

    return () => {
      active = false;
    };
  }, []);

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

      localStorage.setItem("evoting_token", result.token);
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
    localStorage.removeItem("evoting_token");
    setUser(null);
    setStudentCode("");
    setPassword("");
    setError("");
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

    return (
      <main className="dashboard">
        <header className="topbar">
          <a className="brand" href="#home">
            <span className="brand-icon">✎</span>
            <span>E-VOTING</span>
          </a>
          <div className="topbar-right">
            <span className="user-name">{user.fullName}</span>
            <span className="role-badge">{isAdmin ? "QUẢN TRỊ VIÊN" : "SINH VIÊN"}</span>
            <button className="logout-button" onClick={handleLogout}>
              Đăng xuất
            </button>
          </div>
        </header>

        <section className="dashboard-content">
          <div className="welcome-card">
            <div>
              <span className="eyebrow">E-VOTING PLATFORM</span>
              <h1>{isAdmin ? "Trung tâm quản trị" : "Không gian bầu cử"}</h1>
              <p>
                Xin chào <strong>{user.fullName}</strong>. Chào mừng bạn đến với
                hệ thống bỏ phiếu điện tử E-Voting.
              </p>
            </div>
            <div className="welcome-symbol">✎</div>
          </div>

          <div className="dashboard-grid">
            <article className="info-card">
              <span className="info-icon">♙</span>
              <h3>Tài khoản</h3>
              <p>{user.fullName}</p>
              <small>{user.studentCode}</small>
            </article>

            <article className="info-card">
              <span className="info-icon">✉</span>
              <h3>Email</h3>
              <p>{user.email}</p>
              <small>Thông tin tài khoản</small>
            </article>

            <article className="info-card">
              <span className="info-icon">◈</span>
              <h3>Vai trò</h3>
              <p>{isAdmin ? "Quản trị viên" : "Sinh viên"}</p>
              <small>Phân quyền hệ thống</small>
            </article>
          </div>

          <section className="notice-card">
            <div className="notice-icon">i</div>
            <div>
              <h3>{isAdmin ? "Khu vực quản trị" : "Thông tin bầu cử"}</h3>
              <p>
                {isAdmin
                  ? "Đăng nhập Admin đã được xác thực. Tại đây sẽ tập trung các công cụ điều phối và theo dõi hoạt động bầu cử khi được tích hợp."
                  : "Bạn đã đăng nhập thành công. Các cuộc bầu cử bạn đủ điều kiện tham gia sẽ được hiển thị tại không gian này khi module bầu cử được tích hợp."}
              </p>
            </div>
          </section>
        </section>

        <footer className="footer">
          E-Voting © 2026 · Hệ thống bỏ phiếu điện tử minh bạch
        </footer>
      </main>
    );
  }

  return (
    <main className="login-page">
      <section className="login-hero">
        <div className="hero-content">
          <a className="brand hero-brand" href="#home">
            <span className="brand-icon">✎</span>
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
            <span className="brand-icon">✎</span> E-VOTING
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