import React, { useState } from "react";
import { ArrowRight, ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { endpoint, request, roleNames, safeImage, useRemote } from "../api/client.js";
import {
  Button,
  ConfirmDialog,
  Dialog,
  Empty,
  Field,
  Notice,
  PageHeading,
  Pagination,
  RemoteState,
  SearchBox,
  Status,
} from "../components/common.jsx";

const resources = {
  labs: {
    title: "实验室",
    path: "/api/lab",
    list: "/api/lab/lab_list",
    defaults: {
      name: "",
      description: "",
      address: "",
      capacity: 0,
      open_time: "08:00",
      close_time: "22:00",
      lab_status: 1,
      img: "",
    },
  },
  equipment: {
    title: "设备",
    path: "/api/equipment",
    list: "/api/equipment/equipment_list",
    defaults: {
      name: "",
      lab_id: "",
      description: "",
      spec: "",
      count: 1,
      status: 1,
      img: "",
    },
  },
  users: {
    title: "用户",
    path: "/api/user",
    list: "/api/user/user_list",
    defaults: {
      username: "",
      password: "",
      name: "",
      email: "",
      phone: "",
      role: "student",
      status: 1,
    },
  },
};

function Editor({ kind, record, onClose, onSaved }) {
  const config = resources[kind];
  const editing = !!record.id;
  const [form, setForm] = useState(() =>
    Object.fromEntries(
      Object.keys(config.defaults).map((key) => [
        key,
        record[key] ?? config.defaults[key],
      ]),
    ),
  );
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const labs = useRemote(
    kind === "equipment" ? "/api/lab/lab_list?page=1&page_size=200" : null,
  );
  const change = (event) =>
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError("图片不能超过 10 MiB。");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const data = new FormData();
      data.append("file", file);
      const result = await request("/api/file/upload", {
        method: "POST",
        data,
      });
      setForm((current) => ({ ...current, img: result.url }));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };
  const submit = async (event) => {
    event.preventDefault();
    if (busy || uploading) return;
    const data = { ...form };
    if (
      kind === "users" &&
      !editing &&
      new TextEncoder().encode(data.password).length > 72
    ) {
      setError("密码不能超过 72 字节。");
      return;
    }
    if (kind === "users" && editing) {
      delete data.username;
      delete data.password;
    }
    ["lab_id", "capacity", "count", "status", "lab_status"].forEach((key) => {
      if (key in data) data[key] = Number(data[key]);
    });
    if (kind === "labs") {
      if (
        data.open_time &&
        data.close_time &&
        data.open_time >= data.close_time
      ) {
        setError("关闭时间必须晚于开放时间。");
        return;
      }
      if (!data.open_time) data.open_time = null;
      if (!data.close_time) data.close_time = null;
    }
    setBusy(true);
    setError("");
    try {
      await request(`${config.path}${editing ? `/${record.id}` : ""}`, {
        method: editing ? "PUT" : "POST",
        data,
      });
      onSaved();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  };
  const input = (
    name,
    label,
    { type = "text", required = false, maxLength, min, autoComplete } = {},
  ) => (
    <Field label={label}>
      <input
        name={name}
        type={type}
        required={required}
        maxLength={maxLength}
        min={min}
        autoComplete={autoComplete}
        value={form[name] ?? ""}
        onChange={change}
      />
    </Field>
  );
  return (
    <Dialog
      title={`${editing ? "编辑" : "添加"}${config.title}`}
      eyebrow="RESOURCE MANAGEMENT"
      onClose={() => !busy && !uploading && onClose()}
      footer={
        <>
          <Button
            variant="secondary"
            disabled={busy || uploading}
            onClick={onClose}
          >
            取消
          </Button>
          <Button
            form="resource-form"
            type="submit"
            busy={busy}
            disabled={uploading}
          >
            保存{config.title}
            <ArrowRight size={15} />
          </Button>
        </>
      }
    >
      <form id="resource-form" onSubmit={submit}>
        {kind === "users" ? (
          <>
            {!editing && (
              <>
                {input("username", "用户名", {
                  required: true,
                  maxLength: 20,
                  autoComplete: "off",
                })}
                {input("password", "初始密码", {
                  type: "password",
                  required: true,
                  maxLength: 72,
                  autoComplete: "new-password",
                })}
              </>
            )}
            {input("name", "姓名", { maxLength: 20 })}
            <div className="form-grid">
              {input("email", "邮箱", { type: "email", maxLength: 20 })}
              {input("phone", "电话", { type: "tel", maxLength: 20 })}
            </div>
            <Field label="角色">
              <select name="role" value={form.role} onChange={change}>
                {Object.entries(roleNames).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          </>
        ) : (
          <>
            {input("name", `${config.title}名称`, {
              required: true,
              maxLength: 50,
            })}
            {kind === "labs" ? (
              <>
                {input("address", "位置", { maxLength: 100 })}
                <div className="form-grid">
                  {input("capacity", "容纳人数", {
                    type: "number",
                    min: 0,
                    required: true,
                  })}
                  <Field label="开放状态">
                    <select
                      name="lab_status"
                      value={form.lab_status}
                      onChange={change}
                    >
                      <option value={1}>正常开放</option>
                      <option value={0}>已停用</option>
                    </select>
                  </Field>
                </div>
                <div className="form-grid">
                  {input("open_time", "开放时间", { type: "time" })}
                  {input("close_time", "关闭时间", { type: "time" })}
                </div>
              </>
            ) : (
              <>
                <Field label="所属实验室">
                  <select
                    name="lab_id"
                    required
                    value={form.lab_id}
                    onChange={change}
                  >
                    <option value="">请选择实验室</option>
                    {labs.data?.list?.map((lab) => (
                      <option key={lab.id} value={lab.id}>
                        {lab.name}
                      </option>
                    ))}
                  </select>
                </Field>
                {labs.error && <Notice>{labs.error}</Notice>}
                <div className="form-grid">
                  {input("spec", "规格", { maxLength: 100 })}
                  {input("count", "数量", {
                    type: "number",
                    min: 1,
                    required: true,
                  })}
                </div>
              </>
            )}
            <Field label="说明">
              <textarea
                name="description"
                rows={3}
                maxLength={500}
                value={form.description}
                onChange={change}
              />
            </Field>
            <div className="field">
              <span>资源图片</span>
              <div className="image-upload">
                {safeImage(form.img) && (
                  <img src={safeImage(form.img)} alt="资源图片预览" />
                )}
                <label className="upload-control">
                  <ImagePlus size={17} />
                  <span>{uploading ? "上传中…" : "上传图片"}</span>
                  <input
                    aria-label="上传资源图片"
                    type="file"
                    accept=".png,.jpg,.jpeg,.gif"
                    disabled={uploading}
                    onChange={upload}
                  />
                </label>
              </div>
              <small>支持 PNG / JPG / GIF，最大 10 MiB。图片保存在本地后端。</small>
            </div>
          </>
        )}
        {kind !== "labs" && (
          <Field label="状态">
            <select name="status" value={form.status} onChange={change}>
              <option value={1}>正常</option>
              <option value={0}>已停用</option>
            </select>
          </Field>
        )}
        <Notice>{error}</Notice>
      </form>
    </Dialog>
  );
}

export function ResourceManager({ kind, notify }) {
  const config = resources[kind];
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const remote = useRemote(
    endpoint(config.list, { page, page_size: 8, keywords: keyword }),
  );
  const saved = () => {
    setEditor(null);
    remote.reload();
    notify(`${config.title}已保存`);
  };
  const remove = async () => {
    await request(`${config.path}/${deleting.id}`, { method: "DELETE" });
    if (page > 1 && remote.data?.list?.length === 1) setPage(page - 1);
    else remote.reload();
    notify(`${config.title}已删除`);
  };
  return (
    <>
      <PageHeading
        eyebrow="ADMINISTRATION / RESOURCES"
        title={`${config.title}管理`}
        description={
          kind === "users"
            ? "为研究成员管理账号、角色与使用状态。"
            : `维护${config.title}档案和状态，让每次查询都有准确依据。`
        }
        action={
          <Button onClick={() => setEditor({})}>
            <Plus size={16} />
            添加{config.title}
          </Button>
        }
      />
      <div className="toolbar">
        <SearchBox
          placeholder={`搜索${config.title}${kind === "users" ? "名或姓名" : "名称"}`}
          onSearch={(value) => {
            setKeyword(value);
            setPage(1);
          }}
        />
      </div>
      <RemoteState
        remote={remote}
        isEmpty={!remote.data?.list?.length}
        empty={
          <Empty
            title={`还没有匹配的${config.title}`}
            description={`添加第一条${config.title}档案，或者换一个关键词。`}
            action={
              <Button variant="secondary" onClick={() => setEditor({})}>
                <Plus size={15} />
                添加{config.title}
              </Button>
            }
          />
        }
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{config.title} / 编号</th>
                <th>
                  {kind === "users"
                    ? "角色 / 联系方式"
                    : kind === "labs"
                      ? "开放时间 / 位置"
                      : "实验室 / 规格"}
                </th>
                <th>状态</th>
                <th>管理</th>
              </tr>
            </thead>
            <tbody>
              {remote.data?.list?.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name || item.username}</strong>
                    <span className="table-sub">
                      #{item.id}
                      {kind === "users" ? ` · ${item.username}` : ""}
                    </span>
                  </td>
                  <td>
                    {kind === "users" ? (
                      <>
                        {roleNames[item.role] || item.role}
                        <span className="table-sub">
                          {item.email || item.phone || "未填写联系方式"}
                        </span>
                      </>
                    ) : kind === "labs" ? (
                      <>
                        {item.open_time || "不限"}—{item.close_time || "不限"}
                        <span className="table-sub">
                          {item.address || "位置待补充"} · {item.capacity} 人
                        </span>
                      </>
                    ) : (
                      <>
                        {item.lab_name || `实验室 #${item.lab_id}`}
                        <span className="table-sub">
                          {item.spec || "未填写规格"} · 数量 {item.count}
                        </span>
                      </>
                    )}
                  </td>
                  <td>
                    <Status
                      resource
                      status={kind === "labs" ? item.lab_status : item.status}
                    />
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="row-icon"
                        aria-label={`编辑${item.name || item.username}`}
                        onClick={() => setEditor(item)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        className="row-icon text-error"
                        aria-label={`删除${item.name || item.username}`}
                        onClick={() => setDeleting(item)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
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
      {editor && (
        <Editor
          key={editor.id || "new"}
          kind={kind}
          record={editor}
          onClose={() => setEditor(null)}
          onSaved={saved}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`删除${config.title}？`}
          description={`即将删除“${deleting.name || deleting.username}”。存在关联设备或预约时，后端可能拒绝删除。此操作不可撤销。`}
          danger
          onClose={() => setDeleting(null)}
          onConfirm={remove}
        />
      )}
    </>
  );
}
