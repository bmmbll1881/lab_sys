import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  LoaderCircle,
  Search,
  X,
} from "lucide-react";
import { reservationStatuses } from "../api/client.js";

export function Brand({ compact = false }) {
  return (
    <a className="brand" href="#/dashboard" aria-label="Labroom 首页">
      <span className="brand-mark">
        <FlaskConical size={20} strokeWidth={1.7} />
      </span>
      {!compact && (
        <span>
          lab<span className="brand-light">room</span>
          <sup>®</sup>
        </span>
      )}
    </a>
  );
}

export function Button({
  children,
  variant = "primary",
  busy = false,
  className = "",
  ...props
}) {
  return (
    <button
      className={`button ${variant} ${className}`}
      {...props}
      disabled={props.disabled || busy}
      aria-busy={busy}
    >
      {busy && <LoaderCircle size={16} className="spin" />}
      {children}
    </button>
  );
}

export function Field({ label, hint, children, className = "" }) {
  return (
    <label className={`field ${className}`}>
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Notice({ children, tone = "error" }) {
  if (!children) return null;
  return (
    <div
      className={`notice ${tone}`}
      role={tone === "error" ? "alert" : "status"}
    >
      {tone === "error" ? <AlertCircle size={17} /> : <Check size={17} />}
      <span>{children}</span>
    </div>
  );
}

export function Status({ status, resource = false }) {
  const label = resource
    ? status === 1
      ? "正常开放"
      : "已停用"
    : reservationStatuses[status] || "未知状态";
  const tone = resource
    ? status === 1
      ? "green"
      : "gray"
    : ["amber", "green", "red", "gray"][status];
  return (
    <span className={`status ${tone}`}>
      <i />
      {label}
    </span>
  );
}

export function Empty({ title = "这里暂时还没有记录", description, action }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <FlaskConical size={28} strokeWidth={1.3} />
      </div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}

export function Loading({ label = "正在读取实验数据" }) {
  return (
    <div className="loading" role="status">
      <LoaderCircle size={22} className="spin" />
      <span>{label}…</span>
    </div>
  );
}

export function RemoteState({ remote, children, empty, isEmpty }) {
  if (remote.loading) return <Loading />;
  if (remote.error)
    return (
      <div className="remote-error">
        <Notice>{remote.error}</Notice>
        <Button variant="secondary" onClick={remote.reload}>
          重新加载
        </Button>
      </div>
    );
  if (isEmpty) return empty || <Empty />;
  return children;
}

export function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function SearchBox({
  onSearch,
  placeholder = "搜索名称…",
  initialValue = "",
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <form
      className="search-box"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(value.trim());
      }}
    >
      <Search size={17} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="submit">搜索</button>
    </form>
  );
}

export function Pagination({ page, total, size = 8, onChange }) {
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <div className="pagination">
      <span>
        共 <strong>{total}</strong> 条记录
      </span>
      <div>
        <button
          aria-label="上一页"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft size={17} />
        </button>
        <span>
          {page} / {pages}
        </span>
        <button
          aria-label="下一页"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  );
}

export function Dialog({
  title,
  eyebrow,
  children,
  onClose,
  wide = false,
  footer,
}) {
  const titleId = useId();
  const panel = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = () => [
      ...panel.current.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]',
      ),
    ];
    (focusable()[0] || panel.current).focus();
    const keydown = (event) => {
      if (event.key === "Escape") closeRef.current();
      if (event.key === "Tab") {
        const elements = focusable();
        const first = elements[0];
        const last = elements[elements.length - 1];
        if (!first) {
          event.preventDefault();
          return;
        }
        if (
          event.shiftKey &&
          (document.activeElement === first ||
            !panel.current.contains(document.activeElement))
        ) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      document.removeEventListener("keydown", keydown);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`dialog ${wide ? "wide" : ""}`}
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="dialog-header">
          <div>
            {eyebrow && <div className="eyebrow">{eyebrow}</div>}
            <h2 id={titleId}>{title}</h2>
          </div>
          <button
            className="icon-button"
            aria-label="关闭对话框"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>
        <div className="dialog-body">{children}</div>
        {footer && <footer className="dialog-footer">{footer}</footer>}
      </section>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  title,
  description,
  onClose,
  onConfirm,
  danger = false,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  };
  return (
    <Dialog
      title={title}
      onClose={() => !busy && onClose()}
      footer={
        <>
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            返回
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            busy={busy}
            onClick={confirm}
          >
            确认操作
          </Button>
        </>
      }
    >
      <p className="dialog-description">{description}</p>
      <Notice>{error}</Notice>
    </Dialog>
  );
}

export function FloorPlan({ variant = 0 }) {
  return (
    <svg
      className={`floorplan floorplan-${variant % 3}`}
      viewBox="0 0 420 230"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={`grid-${variant}`}
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <path d="M20 0H0V20" stroke="currentColor" strokeOpacity=".09" />
        </pattern>
      </defs>
      <rect width="420" height="230" fill={`url(#grid-${variant})`} />
      <path
        d="M58 171V48h292v123H233m-50 0H58"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M183 171a50 50 0 0 1 50-50v50M145 48v48m112-48v48M58 123h54m184 0h54"
        stroke="currentColor"
        strokeOpacity=".4"
      />
      <rect
        x="82"
        y="67"
        width="46"
        height="28"
        rx="3"
        fill="currentColor"
        fillOpacity=".16"
      />
      <rect
        x="163"
        y="67"
        width="76"
        height="28"
        rx="3"
        fill="currentColor"
        fillOpacity=".16"
      />
      <rect
        x="278"
        y="67"
        width="46"
        height="28"
        rx="3"
        fill="currentColor"
        fillOpacity=".16"
      />
      <rect
        x="91"
        y="124"
        width="62"
        height="25"
        rx="3"
        fill="currentColor"
        fillOpacity=".1"
      />
      <rect
        x="260"
        y="124"
        width="62"
        height="25"
        rx="3"
        fill="currentColor"
        fillOpacity=".1"
      />
      <circle cx="201" cy="81" r="6" fill="currentColor" />
      <path
        d="M58 194h292M58 190v8m292-8v8M36 48v123m-4-123h8m-8 123h8"
        stroke="currentColor"
        strokeOpacity=".35"
      />
      <text x="173" y="210" fill="currentColor" fontSize="9" letterSpacing="3">
        LABROOM
      </text>
      <circle
        cx="367"
        cy="33"
        r="12"
        stroke="currentColor"
        strokeOpacity=".4"
      />
      <path d="m367 26-3 11 3-3 3 3-3-11Z" fill="currentColor" />
    </svg>
  );
}
