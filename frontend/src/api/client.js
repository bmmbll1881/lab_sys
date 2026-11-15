import { useCallback, useEffect, useState } from "react";

const TOKEN_KEY = "labroom.token";
export const getToken = () => sessionStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => sessionStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => sessionStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function request(
  path,
  { method = "GET", data, signal, timeout = 30000 } = {},
) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, timeout);
  const token = getToken();
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const multipart = data instanceof FormData;
  if (data !== undefined && !multipart)
    headers["Content-Type"] = "application/json";
  try {
    const response = await fetch(path, {
      method,
      headers,
      body:
        data === undefined
          ? undefined
          : multipart
            ? data
            : JSON.stringify(data),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => null);
    if (response.status === 401 && token) {
      clearToken();
      window.dispatchEvent(new Event("labroom:session-expired"));
    }
    if (!response.ok || !payload || payload.code !== 200) {
      throw new ApiError(
        payload?.message || `服务请求失败（${response.status}），请稍后重试`,
        response.status,
      );
    }
    return payload.data;
  } catch (error) {
    if (error.name === "AbortError" && !signal?.aborted) {
      throw new ApiError(
        "请求超时。提交类操作请先检查记录，避免重复提交。",
        408,
      );
    }
    if (error instanceof TypeError)
      throw new ApiError("无法连接服务，请确认后端已启动。", 0);
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

export function endpoint(path, parameters = {}) {
  const query = new URLSearchParams();
  Object.entries(parameters).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined)
      query.set(key, String(value));
  });
  return `${path}${query.size ? `?${query}` : ""}`;
}

export function useRemote(path) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const reload = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    if (!path) {
      setState({ data: null, loading: false, error: "" });
      return;
    }
    const controller = new AbortController();
    setState((current) => ({ ...current, loading: true, error: "" }));
    request(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted)
          setState({ data, loading: false, error: "" });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ data: null, loading: false, error: error.message });
      });
    return () => controller.abort();
  }, [path, revision]);
  return { ...state, reload };
}

export function localDate(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function safeImage(source) {
  if (!source) return null;
  if (source.startsWith("/uploads/")) return source;
  try {
    const url = new URL(source);
    return ["http:", "https:"].includes(url.protocol) ? source : null;
  } catch {
    return null;
  }
}

export const reservationStatuses = ["待审核", "已通过", "已拒绝", "已取消"];
export const roleNames = {
  student: "研究成员",
  teacher: "指导教师",
  admin: "管理员",
};
