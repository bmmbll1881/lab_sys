import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Microscope,
  Settings2,
  Users,
  X,
} from "lucide-react";
import { clearToken, getToken, request, roleNames, saveToken } from "./api/client.js";
import {
  Brand,
  Button,
  Empty,
  Field,
  FloorPlan,
  Loading,
  Notice,
} from "./components/common.jsx";
import {
  Assistant,
  BookingDialog,
  Catalog,
  Dashboard,
  Profile,
  Reservations,
} from "./pages/member.jsx";
import { ResourceManager } from "./pages/admin.jsx";

const sections = [
  { key: "dashboard", label: "总览", icon: LayoutDashboard },
  { key: "labs", label: "实验空间", icon: FlaskConical },
  { key: "equipment", label: "设备目录", icon: Microscope },
  { key: "reservations", label: "我的预约", icon: CalendarDays },
  { key: "assistant", label: "AI 助手", icon: MessageCircle },
];
const adminSections = [
  { key: "review", label: "预约审核", icon: ClipboardCheck },
  { key: "manage-labs", label: "实验室管理", icon: Settings2 },
  { key: "manage-equipment", label: "设备管理", icon: Microscope },
  { key: "manage-users", label: "成员管理", icon: Users },
];
const routeKeys = new Set(
  [...sections, ...adminSections, { key: "profile" }].map(
    (section) => section.key,
  ),
);
const currentRoute = () => {
  const route = window.location.hash.slice(2);
  return routeKeys.has(route) ? route : "dashboard";
};

function Login({ onLogin, sessionMessage }) {
  const [register, setRegister] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", name: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (new TextEncoder().encode(form.password).length > 72) {
      setError("密码最多 72 字节，请缩短后重试。");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (register)
        await request("/api/auth/register", {
          method: "POST",
          data: { ...form, name: form.name.trim() || null },
        });
      const result = await request("/api/auth/login", {
        method: "POST",
        data: { username: form.username, password: form.password },
      });
      saveToken(result.token);
      onLogin(result.user);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="login-page">
      <section className="login-atmosphere">
        <Brand />
        <div className="login-copy">
          <span className="eyebrow">A PLACE FOR YOUR NEXT DISCOVERY</span>
          <h1>
            让每一段实验时间，
            <br />
            <em>被精确安排。</em>
          </h1>
          <p>
            空间、设备与研究节奏。
            <br />
            从一个清晰的工作台开始。
          </p>
          <div className="login-signal">
            <span>
              <i />
              资源 · 预约 · 协作
            </span>
            <span>LABROOM / {new Date().getFullYear()}</span>
          </div>
        </div>
        <div className="login-drawing">
          <FloorPlan variant={8} />
        </div>
      </section>
      <section className="login-side">
        <form className="login-card" onSubmit={submit}>
          <span className="eyebrow">YOUR RESEARCH WORKSPACE</span>
          <h2>{register ? "开启你的实验工作空间" : "欢迎回来"}</h2>
          <p className="muted">
            {register
              ? "注册成员账号，开始安排你的实验。"
              : "登录，继续你的下一次发现。"}
          </p>
          <div className="auth-tabs">
            <button
              type="button"
              disabled={busy}
              className={!register ? "selected" : ""}
              onClick={() => {
                setRegister(false);
                setError("");
              }}
            >
              登录
            </button>
            <button
              type="button"
              disabled={busy}
              className={register ? "selected" : ""}
              onClick={() => {
                setRegister(true);
                setError("");
              }}
            >
              注册
            </button>
          </div>
          <Field label="用户名">
            <input
              required
              maxLength={20}
              autoComplete="username"
              value={form.username}
              onChange={(event) =>
                setForm({ ...form, username: event.target.value })
              }
            />
          </Field>
          {register && (
            <Field label="姓名（选填）">
              <input
                maxLength={20}
                autoComplete="name"
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
              />
            </Field>
          )}
          <Field
            label="密码"
            hint={register ? "至少 6 个字符，最多 72 字节。" : undefined}
          >
            <input
              required
              type="password"
              minLength={register ? 6 : undefined}
              maxLength={72}
              autoComplete={register ? "new-password" : "current-password"}
              value={form.password}
              onChange={(event) =>
                setForm({ ...form, password: event.target.value })
              }
            />
          </Field>
          {!error && sessionMessage && <Notice>{sessionMessage}</Notice>}
          <Notice>{error}</Notice>
          <Button className="full" busy={busy} type="submit">
            {register ? "注册并进入工作台" : "进入工作台"}
            <ChevronRight size={17} />
          </Button>
          <small className="form-footnote">
            注册账号默认为研究成员；管理权限由管理员分配。
          </small>
        </form>
        <span className="login-copyright">
          LABROOM — MAKE ROOM FOR RESEARCH.
        </span>
      </section>
    </main>
  );
}

function Shell({ user, onLogout, onUserUpdated }) {
  const [active, setActive] = useState(currentRoute);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [booking, setBooking] = useState(null);
  const [toast, setToast] = useState("");
  const [revision, setRevision] = useState(0);
  const toastTimer = useRef(null);
  const isAdmin = user.role === "admin";
  const notify = useCallback((message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4200);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  useEffect(() => {
    const onHash = () => {
      setActive(currentRoute());
      setMobileOpen(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const administrative = adminSections.some(
    (section) => section.key === active,
  );
  const title = [
    ...sections,
    ...adminSections,
    { key: "profile", label: "个人设置" },
  ].find((section) => section.key === active)?.label;
  let content;
  if (administrative && !isAdmin)
    content = (
      <Empty
        title="这个工作区仅向管理员开放"
        description="你仍然可以浏览资源并管理自己的预约。"
        action={
          <a className="button secondary" href="#/dashboard">
            返回总览
          </a>
        }
      />
    );
  else if (active === "dashboard")
    content = <Dashboard key={revision} user={user} onBook={setBooking} />;
  else if (active === "labs" || active === "equipment")
    content = <Catalog key={active} type={active} onBook={setBooking} />;
  else if (active === "reservations" || active === "review")
    content = (
      <Reservations
        key={`${active}-${revision}`}
        admin={active === "review"}
        notify={notify}
      />
    );
  else if (active.startsWith("manage-"))
    content = (
      <ResourceManager
        key={active}
        kind={active.replace("manage-", "")}
        notify={notify}
      />
    );
  else if (active === "profile")
    content = <Profile user={user} onUpdated={onUserUpdated} notify={notify} />;
  return (
    <div className="app-shell">
      {mobileOpen && (
        <button
          className="mobile-scrim"
          aria-label="收起导航"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="sidebar-top">
          <Brand />
          <button
            className="icon-button mobile-close"
            aria-label="关闭导航"
            onClick={() => setMobileOpen(false)}
          >
            <X />
          </button>
        </div>
        <div className="workspace-label">WORKSPACE / 研究工作空间</div>
        <nav aria-label="工作空间导航">
          {sections.map(({ key, label, icon: Icon }) => (
            <a
              href={`#/${key}`}
              key={key}
              aria-current={active === key ? "page" : undefined}
              className={active === key ? "active" : ""}
            >
              <Icon size={17} strokeWidth={1.7} />
              {label}
            </a>
          ))}
        </nav>
        {isAdmin && (
          <>
            <div className="workspace-label admin-label">
              ADMINISTRATION / 管理
            </div>
            <nav aria-label="管理导航">
              {adminSections.map(({ key, label, icon: Icon }) => (
                <a
                  href={`#/${key}`}
                  key={key}
                  aria-current={active === key ? "page" : undefined}
                  className={active === key ? "active" : ""}
                >
                  <Icon size={17} strokeWidth={1.7} />
                  {label}
                </a>
              ))}
            </nav>
          </>
        )}
        <div className="sidebar-note">
          <span>LAB NOTE</span>
          <p>
            安排不是限制，
            <br />
            是让专注有地方发生。
          </p>
        </div>
        <div className="sidebar-foot">
          <a className="profile-link" href="#/profile">
            <span className="avatar">
              {(user.name || user.username).slice(0, 1)}
            </span>
            <span>
              <strong>{user.name || user.username}</strong>
              <small>{roleNames[user.role] || user.role}</small>
            </span>
          </a>
          <button className="logout" aria-label="退出登录" onClick={onLogout}>
            <LogOut size={16} />
          </button>
        </div>
      </aside>
      <main className="main-shell">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            aria-label="打开导航"
            onClick={() => setMobileOpen(true)}
          >
            <Menu />
          </button>
          <div className="topbar-context">
            <span>工作空间</span>
            <ChevronRight size={13} />
            <strong>{title}</strong>
          </div>
          <div className="topbar-actions">
            <span className="topbar-date">
              {new Intl.DateTimeFormat("zh-CN", {
                month: "long",
                day: "numeric",
                weekday: "short",
              }).format(new Date())}
            </span>
            <a href="#/assistant" className="topbar-ai">
              <MessageCircle size={17} />
              问问助手
            </a>
            <a className="topbar-user" href="#/profile" aria-label="个人设置">
              <span className="avatar small">
                {(user.name || user.username).slice(0, 1)}
              </span>
            </a>
          </div>
        </header>
        <div className="page-content">
          {content}
          <div hidden={active !== "assistant"}>
            <Assistant onChanged={() => setRevision((value) => value + 1)} />
          </div>
          <footer className="page-footer">
            <span>LABROOM / 让研究有序发生</span>
            <span>资源状态不代表时段空闲 · 预约以审核结果为准</span>
          </footer>
        </div>
      </main>
      {booking && (
        <BookingDialog
          selection={booking}
          onClose={() => setBooking(null)}
          onCreated={() => {
            setBooking(null);
            setRevision((value) => value + 1);
            notify("预约已提交，等待管理员审核");
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <span>✓</span>
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));
  const [startupError, setStartupError] = useState("");
  const [sessionMessage, setSessionMessage] = useState("");
  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setStartupError("");
    setChecking(false);
    window.location.hash = "/dashboard";
  }, []);
  const loadUser = useCallback(async () => {
    setChecking(true);
    setStartupError("");
    try {
      setUser(await request("/api/user/me"));
    } catch (failure) {
      if (failure.status !== 401 && failure.status !== 403)
        setStartupError(failure.message);
      else clearToken();
    } finally {
      setChecking(false);
    }
  }, []);
  useEffect(() => {
    if (getToken()) loadUser();
  }, [loadUser]);
  useEffect(() => {
    const expired = () => {
      logout();
      setSessionMessage("登录已失效，请重新登录。");
    };
    window.addEventListener("labroom:session-expired", expired);
    return () => window.removeEventListener("labroom:session-expired", expired);
  }, [logout]);
  if (checking)
    return (
      <div className="app-loading">
        <FlaskConical size={32} />
        <Loading label="连接实验室工作空间" />
      </div>
    );
  if (startupError)
    return (
      <div className="app-loading">
        <Notice>{startupError}</Notice>
        <Button onClick={loadUser}>重新连接</Button>
        <Button variant="secondary" onClick={logout}>
          返回登录
        </Button>
      </div>
    );
  if (!user)
    return (
      <Login
        sessionMessage={sessionMessage}
        onLogin={(newUser) => {
          setSessionMessage("");
          setUser(newUser);
        }}
      />
    );
  return <Shell user={user} onLogout={logout} onUserUpdated={setUser} />;
}
