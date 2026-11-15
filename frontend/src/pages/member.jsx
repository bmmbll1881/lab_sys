import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  FlaskConical,
  MapPin,
  Microscope,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  endpoint,
  localDate,
  request,
  reservationStatuses,
  roleNames,
  safeImage,
  useRemote,
} from "../api/client.js";
import {
  Button,
  ConfirmDialog,
  Dialog,
  Empty,
  Field,
  FloorPlan,
  Loading,
  Notice,
  PageHeading,
  Pagination,
  RemoteState,
  SearchBox,
  Status,
} from "../components/common.jsx";

export function LabCard({ lab, onBook, index = 0 }) {
  const image = safeImage(lab.img);
  return (
    <article className="lab-card">
      <div className={`lab-visual visual-${index % 3}`}>
        {image ? (
          <img src={image} alt={`${lab.name} 实验室`} />
        ) : (
          <FloorPlan variant={index + 1} />
        )}
        <span className="visual-label">
          SPACE / {String(lab.id).padStart(3, "0")}
        </span>
        <Status status={lab.lab_status} resource />
      </div>
      <div className="lab-card-body">
        <h3>{lab.name}</h3>
        <p className="card-description">
          {lab.description || "查看开放时间，选择适合你的实验时段。"}
        </p>
        <div className="lab-meta">
          <span>
            <MapPin size={14} />
            {lab.address || "位置待补充"}
          </span>
          <span>
            <Users size={14} />
            容量 {lab.capacity} 人
          </span>
        </div>
        <div className="lab-card-bottom">
          <span>
            <Clock3 size={14} />
            {lab.open_time || "不限"} — {lab.close_time || "不限"}
          </span>
          <button
            aria-label={`预约${lab.name}`}
            disabled={lab.lab_status !== 1}
            onClick={() => onBook({ lab })}
          >
            预约
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

export function BookingDialog({ selection, onClose, onCreated }) {
  const { lab, equipment } = selection;
  const [form, setForm] = useState({
    date: localDate(1),
    start_time: "09:00",
    end_time: "10:00",
    equipment_id: equipment ? String(equipment.id) : "",
    remark: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const resources = useRemote(
    endpoint("/api/equipment/equipment_list", {
      page: 1,
      page_size: 200,
      status: 1,
      lab_id: lab.id,
    }),
  );
  const change = (event) =>
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (form.start_time >= form.end_time) {
      setError("结束时间必须晚于开始时间。");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await request("/api/reservation", {
        method: "POST",
        data: {
          ...form,
          lab_id: lab.id,
          equipment_id: form.equipment_id ? Number(form.equipment_id) : null,
        },
      });
      onCreated();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  };
  return (
    <Dialog
      title="安排一段实验时间"
      eyebrow="NEW RESERVATION"
      onClose={() => !busy && onClose()}
      footer={
        <>
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            暂不预约
          </Button>
          <Button type="submit" form="booking-form" busy={busy}>
            提交预约
            <ArrowRight size={16} />
          </Button>
        </>
      }
    >
      <div className="booking-summary">
        <FlaskConical size={25} />
        <div>
          <strong>{lab.name}</strong>
          <span>
            {lab.address || "实验室"} · 开放 {lab.open_time || "不限"}—
            {lab.close_time || "不限"}
          </span>
        </div>
      </div>
      <form id="booking-form" onSubmit={submit}>
        <Field label="预约日期">
          <input
            name="date"
            type="date"
            min={localDate()}
            required
            value={form.date}
            onChange={change}
          />
        </Field>
        <div className="form-grid">
          <Field label="开始时间">
            <input
              name="start_time"
              type="time"
              required
              step="60"
              value={form.start_time}
              onChange={change}
            />
          </Field>
          <Field label="结束时间">
            <input
              name="end_time"
              type="time"
              required
              step="60"
              value={form.end_time}
              onChange={change}
            />
          </Field>
        </div>
        <Field
          label="需要使用的设备"
          hint="不选择设备表示仅预约实验室；所有预约提交后均需审核。"
        >
          <select
            name="equipment_id"
            value={form.equipment_id}
            onChange={change}
          >
            <option value="">仅预约实验室</option>
            {equipment &&
              !(resources.data?.list || []).some(
                (item) => item.id === equipment.id,
              ) && <option value={equipment.id}>{equipment.name}</option>}
            {resources.data?.list?.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
        {resources.error && (
          <Notice>
            设备列表加载失败：{resources.error}。如需设备，请关闭后重试。
          </Notice>
        )}
        <Field label="用途 / 备注">
          <textarea
            name="remark"
            maxLength={255}
            rows={3}
            placeholder="例如：材料样本检测，预计使用 1 小时"
            value={form.remark}
            onChange={change}
          />
        </Field>
        <Notice>{error}</Notice>
      </form>
    </Dialog>
  );
}

export function Dashboard({ user, onBook }) {
  const labs = useRemote("/api/lab/lab_list?page=1&page_size=3&status=1");
  const devices = useRemote(
    "/api/equipment/equipment_list?page=1&page_size=1&status=1",
  );
  const pending = useRemote(
    "/api/reservation/list?page=1&page_size=1&status=0",
  );
  const reservations = useRemote("/api/reservation/list?page=1&page_size=3");
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "上午好" : hour < 18 ? "下午好" : "晚上好";
  return (
    <>
      <PageHeading
        eyebrow="YOUR RESEARCH, IN FOCUS"
        title={`${greeting}，${user.name || user.username}`}
        description="把实验资源与研究节奏，放在同一个清晰的视野里。"
        action={
          <a className="button secondary" href="#/reservations">
            <CalendarDays size={16} />
            我的预约
          </a>
        }
      />
      <section className="dashboard-hero">
        <div className="hero-copy">
          <span className="eyebrow">给下一次发现，留出空间</span>
          <h2>
            专注研究。
            <br />
            <em>让安排更从容。</em>
          </h2>
          <p>
            找到合适的实验室，选好时段，
            <br />
            剩下的时间，交给你的好奇心。
          </p>
          <a className="hero-link" href="#/labs">
            探索实验空间
            <ArrowRight size={18} />
          </a>
        </div>
        <div className="hero-plan">
          <FloorPlan variant={0} />
          <span className="plan-caption">
            <i />
            LABROOM / RESEARCH IN PROGRESS
          </span>
        </div>
      </section>
      <div className="metrics">
        {[
          {
            label: "开放实验室",
            remote: labs,
            unit: "间",
            icon: FlaskConical,
            link: "labs",
          },
          {
            label: "正常设备",
            remote: devices,
            unit: "台 / 类",
            icon: Microscope,
            link: "equipment",
          },
          {
            label: "我的待审核",
            remote: pending,
            unit: "条",
            icon: Clock3,
            link: "reservations",
          },
        ].map(({ label, remote, unit, icon: Icon, link }) => (
          <a className="metric" key={label} href={`#/${link}`}>
            <span className="metric-icon">
              <Icon size={21} strokeWidth={1.6} />
            </span>
            <div>
              <span>{label}</span>
              <strong>
                {remote.loading || remote.error
                  ? "—"
                  : (remote.data?.total ?? 0)}
                <small>{unit}</small>
              </strong>
              {remote.error && <small className="text-error">暂未连接</small>}
            </div>
            <ArrowRight className="metric-arrow" size={17} />
          </a>
        ))}
      </div>
      <div className="section-heading">
        <div>
          <span className="eyebrow">FIND YOUR SPACE</span>
          <h2>开放中的实验室</h2>
        </div>
        <a className="text-link" href="#/labs">
          查看全部
          <ArrowRight size={16} />
        </a>
      </div>
      <RemoteState
        remote={labs}
        isEmpty={!labs.data?.list?.length}
        empty={
          <Empty
            title="还没有开放的实验室"
            description={
              user.role === "admin"
                ? "前往实验室管理，添加第一间实验室。"
                : "管理员开放实验室后，你就可以在这里预约。"
            }
          />
        }
      >
        <div className="lab-grid">
          {labs.data?.list?.map((lab, index) => (
            <LabCard lab={lab} key={lab.id} index={index} onBook={onBook} />
          ))}
        </div>
      </RemoteState>
      <div className="section-heading">
        <div>
          <span className="eyebrow">RECENT ACTIVITY</span>
          <h2>最近的预约</h2>
        </div>
        <a className="text-link" href="#/reservations">
          管理预约
          <ArrowRight size={16} />
        </a>
      </div>
      <RemoteState
        remote={reservations}
        isEmpty={!reservations.data?.list?.length}
        empty={
          <Empty
            title="从第一段实验时间开始"
            description="选择一间实验室，提交你的第一次预约。"
            action={
              <a className="button secondary" href="#/labs">
                浏览实验室
                <ArrowRight size={16} />
              </a>
            }
          />
        }
      >
        <div className="activity-list">
          {reservations.data?.list?.map((item) => (
            <div className="activity" key={item.id}>
              <span className="activity-icon">
                <CalendarDays size={19} />
              </span>
              <div>
                <strong>{item.lab_name || `实验室 #${item.lab_id}`}</strong>
                <span>
                  {item.date} · {item.start_time}—{item.end_time}
                </span>
              </div>
              <Status status={item.status} />
            </div>
          ))}
        </div>
      </RemoteState>
    </>
  );
}

export function Catalog({ type = "labs", onBook }) {
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [labFilter, setLabFilter] = useState("");
  const isLabs = type === "labs";
  const remote = useRemote(
    endpoint(isLabs ? "/api/lab/lab_list" : "/api/equipment/equipment_list", {
      page,
      page_size: 8,
      status: 1,
      keywords: keyword,
      lab_id: labFilter,
    }),
  );
  const labs = useRemote(
    !isLabs ? "/api/lab/lab_list?page=1&page_size=200&status=1" : null,
  );
  const [error, setError] = useState("");
  const [openingId, setOpeningId] = useState(null);
  const openDevice = async (equipment) => {
    setOpeningId(equipment.id);
    setError("");
    try {
      const lab = await request(`/api/lab/${equipment.lab_id}`);
      onBook({ lab, equipment });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setOpeningId(null);
    }
  };
  return (
    <>
      <PageHeading
        eyebrow={isLabs ? "RESEARCH SPACES" : "RESEARCH INSTRUMENTS"}
        title={isLabs ? "找到你的实验空间" : "让研究，得心应手"}
        description={
          isLabs
            ? "查看开放时间与场地信息，提交合适的预约。"
            : "按实验室查找设备；设备状态正常不代表指定时段一定空闲。"
        }
      />
      <div className="toolbar">
        <SearchBox
          placeholder={isLabs ? "搜索实验室名称" : "搜索设备名称"}
          onSearch={(value) => {
            setKeyword(value);
            setPage(1);
          }}
        />
        {!isLabs && (
          <select
            className="filter-select"
            aria-label="按实验室筛选"
            value={labFilter}
            onChange={(event) => {
              setLabFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="">全部实验室</option>
            {labs.data?.list?.map((lab) => (
              <option value={lab.id} key={lab.id}>
                {lab.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <Notice>{error}</Notice>
      <RemoteState
        remote={remote}
        isEmpty={!remote.data?.list?.length}
        empty={
          <Empty
            title="没有找到匹配的资源"
            description="试试更短的关键词，或者调整实验室筛选。"
          />
        }
      >
        <div className={isLabs ? "lab-grid catalog-grid" : "equipment-grid"}>
          {remote.data?.list?.map((item, index) =>
            isLabs ? (
              <LabCard key={item.id} lab={item} index={index} onBook={onBook} />
            ) : (
              <article className="equipment-card" key={item.id}>
                <div className="equipment-icon">
                  {safeImage(item.img) ? (
                    <img src={safeImage(item.img)} alt={item.name} />
                  ) : (
                    <Microscope size={35} strokeWidth={1.25} />
                  )}
                </div>
                <div className="equipment-card-content">
                  <span className="eyebrow">
                    INSTRUMENT / {String(item.id).padStart(3, "0")}
                  </span>
                  <h3>{item.name}</h3>
                  <p>{item.description || "查看设备信息，选择使用时段。"}</p>
                  <div className="equipment-spec">
                    <span>
                      <MapPin size={14} />
                      {item.lab_name || `实验室 #${item.lab_id}`}
                    </span>
                    <span>
                      规格：{item.spec || "未填写"} · 数量 {item.count}
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    busy={openingId === item.id}
                    disabled={openingId !== null}
                    onClick={() => openDevice(item)}
                  >
                    预约设备
                    <ArrowRight size={15} />
                  </Button>
                </div>
              </article>
            ),
          )}
        </div>
      </RemoteState>
      {remote.data && !remote.loading && (
        <Pagination page={page} total={remote.data.total} onChange={setPage} />
      )}
    </>
  );
}

export function Reservations({ admin = false, notify }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState(admin ? "0" : "");
  const [action, setAction] = useState(null);
  const remote = useRemote(
    endpoint(admin ? "/api/reservation/admin/list" : "/api/reservation/list", {
      page,
      page_size: 8,
      status,
    }),
  );
  const perform = async () => {
    await request(
      `/api/reservation/${action.item.id}/${action.kind === "cancel" ? "cancel" : "audit"}`,
      {
        method: "PUT",
        data:
          action.kind === "cancel"
            ? undefined
            : { status: action.kind === "approve" ? 1 : 2 },
      },
    );
    remote.reload();
    notify(action.kind === "cancel" ? "预约已取消" : "审核结果已保存");
  };
  return (
    <>
      <PageHeading
        eyebrow={admin ? "RESERVATION REVIEW" : "YOUR RESERVATIONS"}
        title={admin ? "让每次使用，都有序发生" : "你的研究时间表"}
        description={
          admin
            ? "仅管理员可查看全部预约并处理待审核申请。"
            : "追踪审核进度，查看实验安排；待审核预约可以取消。"
        }
        action={
          !admin && (
            <a className="button primary" href="#/labs">
              <Plus size={17} />
              新建预约
            </a>
          )
        }
      />
      <div className="tabs" role="group" aria-label="预约状态筛选">
        {[
          ["", "全部"],
          ...reservationStatuses.map((label, index) => [String(index), label]),
        ].map(([value, label]) => (
          <button
            key={value}
            className={status === value ? "selected" : ""}
            onClick={() => {
              setStatus(value);
              setPage(1);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <RemoteState
        remote={remote}
        isEmpty={!remote.data?.list?.length}
        empty={
          <Empty
            title="当前没有这类预约"
            description={
              admin
                ? "新的预约申请会显示在这里。"
                : "还没有实验安排？先去看看开放中的实验室。"
            }
            action={
              !admin && (
                <a className="button secondary" href="#/labs">
                  浏览实验室
                  <ArrowRight size={16} />
                </a>
              )
            }
          />
        }
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>预约 / 实验室</th>
                {admin && <th>申请人</th>}
                <th>日期与时段</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {remote.data?.list?.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.lab_name || `实验室 #${item.lab_id}`}</strong>
                    <span className="table-sub">
                      #{item.id} · {item.equipment_name || "仅实验室"}
                      {item.remark ? ` · ${item.remark}` : ""}
                    </span>
                  </td>
                  {admin && (
                    <td>{item.user_name || `用户 #${item.user_id}`}</td>
                  )}
                  <td>
                    <span className="date-value">{item.date}</span>
                    <span className="table-sub mono">
                      {item.start_time}—{item.end_time}
                    </span>
                  </td>
                  <td>
                    <Status status={item.status} />
                  </td>
                  <td>
                    {item.status === 0 ? (
                      <div className="row-actions">
                        {admin ? (
                          <>
                            <button
                              className="text-action"
                              onClick={() =>
                                setAction({ item, kind: "approve" })
                              }
                            >
                              通过
                            </button>
                            <button
                              className="text-action text-error"
                              onClick={() =>
                                setAction({ item, kind: "reject" })
                              }
                            >
                              拒绝
                            </button>
                          </>
                        ) : (
                          <button
                            className="text-action"
                            onClick={() => setAction({ item, kind: "cancel" })}
                          >
                            取消预约
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </RemoteState>
      {remote.data && !remote.loading && (
        <Pagination page={page} total={remote.data.total} onChange={setPage} />
      )}
      {action && (
        <ConfirmDialog
          title={
            action.kind === "cancel"
              ? "取消这次预约？"
              : action.kind === "approve"
                ? "通过这次预约？"
                : "拒绝这次预约？"
          }
          description={`${action.item.lab_name || "实验室"} · ${action.item.date} ${action.item.start_time}—${action.item.end_time}。操作后将更新预约状态。`}
          danger={action.kind !== "approve"}
          onClose={() => setAction(null)}
          onConfirm={perform}
        />
      )}
    </>
  );
}

export function Assistant({ onChanged }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bottom = useRef(null);
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, busy]);
  const send = async (event) => {
    event.preventDefault();
    if (!draft.trim() || busy) return;
    const history = [
      ...messages.filter((message) => !message.failed),
      { role: "user", content: draft.trim() },
    ];
    setMessages(history);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const reply = await request("/api/ai/chat", {
        method: "POST",
        data: { messages: history },
        timeout: 120000,
      });
      setMessages([...history, { role: "assistant", content: reply.content }]);
      onChanged();
    } catch (failure) {
      setError(
        `${failure.message} 如刚才要求创建预约，请先到“我的预约”确认结果，不要直接重复提交。`,
      );
      setMessages(
        history.map((message, index) =>
          index === history.length - 1 ? { ...message, failed: true } : message,
        ),
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeading
        eyebrow="YOUR LAB COPILOT"
        title="把安排，交给一句话"
        description="助手可以查询真实实验室、设备，并在你明确要求时提交预约。"
        action={
          <Button
            variant="secondary"
            disabled={busy || messages.length === 0}
            onClick={() => {
              setMessages([]);
              setError("");
            }}
          >
            新对话
          </Button>
        }
      />
      <section className="chat-shell">
        <div className="chat-scroll">
          {!messages.length && (
            <div className="chat-welcome">
              <span className="assistant-emblem">
                <Sparkles size={29} strokeWidth={1.5} />
              </span>
              <h2>下一次实验，从哪里开始？</h2>
              <p>
                告诉我想找什么设备，或者你打算何时使用实验室。
                <br />
                提交前请明确实验室、日期和时段。
              </p>
              <div className="prompt-grid">
                {[
                  "有哪些正常开放的实验室？",
                  "帮我查找可以使用的设备",
                  "预约实验室需要哪些信息？",
                ].map((prompt) => (
                  <button key={prompt} onClick={() => setDraft(prompt)}>
                    {prompt}
                    <ArrowRight size={15} />
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((message, index) => (
            <div
              key={index}
              className={`chat-message ${message.role} ${message.failed ? "failed" : ""}`}
            >
              <span className="chat-avatar">
                {message.role === "assistant" ? <Sparkles size={16} /> : "我"}
              </span>
              <div>
                <small>
                  {message.role === "assistant" ? "Labroom 助手" : "你"}
                  {message.failed && " · 未确认处理结果"}
                </small>
                <div className="message-content">{message.content}</div>
              </div>
            </div>
          ))}
          {busy && (
            <div className="chat-thinking" role="status">
              <Sparkles size={16} />
              <span>正在查询与处理，请稍候</span>
              <i />
              <i />
              <i />
            </div>
          )}
          <div ref={bottom} />
        </div>
        <div className="chat-input-area">
          <Notice>{error}</Notice>
          <form className="chat-composer" onSubmit={send}>
            <textarea
              aria-label="发给 AI 助手的消息"
              rows={2}
              maxLength={4000}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  send(event);
                }
              }}
              placeholder="例如：查一下材料实验室有哪些设备…"
            />
            <button
              aria-label="发送消息"
              type="submit"
              disabled={busy || !draft.trim()}
            >
              <Send size={19} />
            </button>
          </form>
          <p>Enter 发送 · Shift + Enter 换行 · 预约以“我的预约”中的记录为准</p>
        </div>
      </section>
    </>
  );
}

export function Profile({ user, onUpdated, notify }) {
  const [form, setForm] = useState({
    name: user.name || "",
    email: user.email || "",
    phone: user.phone || "",
  });
  const [password, setPassword] = useState({
    old_password: "",
    new_password: "",
  });
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const save = async (event) => {
    event.preventDefault();
    setBusy("profile");
    setError("");
    try {
      const updated = await request("/api/user/me/update_info", {
        method: "PUT",
        data: form,
      });
      onUpdated(updated);
      notify("个人资料已保存");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy("");
    }
  };
  const updatePassword = async (event) => {
    event.preventDefault();
    if (new TextEncoder().encode(password.new_password).length > 72) {
      setError("新密码不能超过 72 字节。");
      return;
    }
    setBusy("password");
    setError("");
    try {
      await request("/api/user/update_password", {
        method: "PUT",
        data: password,
      });
      setPassword({ old_password: "", new_password: "" });
      notify("密码已更新");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy("");
    }
  };
  return (
    <>
      <PageHeading
        eyebrow="PERSONAL SETTINGS"
        title="你的工作身份"
        description="更新联系方式，让实验室管理员在需要时找到你。"
      />
      <Notice>{error}</Notice>
      <div className="settings-grid">
        <section className="settings-card">
          <div className="settings-title">
            <span className="profile-large">
              {(user.name || user.username).slice(0, 1)}
            </span>
            <div>
              <h2>{user.username}</h2>
              <p>{roleNames[user.role] || user.role}</p>
            </div>
          </div>
          <form onSubmit={save}>
            {[
              ["name", "姓名", "text"],
              ["email", "邮箱", "email"],
              ["phone", "电话", "tel"],
            ].map(([name, label, type]) => (
              <Field key={name} label={label}>
                <input
                  type={type}
                  maxLength={20}
                  value={form[name]}
                  onChange={(event) =>
                    setForm({ ...form, [name]: event.target.value })
                  }
                />
              </Field>
            ))}
            <Button busy={busy === "profile"} disabled={!!busy}>
              保存资料
              <Check size={16} />
            </Button>
          </form>
        </section>
        <section className="settings-card">
          <span className="eyebrow">ACCOUNT SECURITY</span>
          <h2>更新登录密码</h2>
          <p className="muted">使用不容易被猜到的新密码，最多 72 字节。</p>
          <form onSubmit={updatePassword}>
            <Field label="当前密码">
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password.old_password}
                onChange={(event) =>
                  setPassword({ ...password, old_password: event.target.value })
                }
              />
            </Field>
            <Field label="新密码">
              <input
                required
                type="password"
                minLength={6}
                maxLength={72}
                autoComplete="new-password"
                value={password.new_password}
                onChange={(event) =>
                  setPassword({ ...password, new_password: event.target.value })
                }
              />
            </Field>
            <Button
              variant="secondary"
              busy={busy === "password"}
              disabled={!!busy}
            >
              更新密码
            </Button>
          </form>
        </section>
      </div>
    </>
  );
}
