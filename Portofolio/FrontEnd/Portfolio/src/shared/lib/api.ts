import { API_BASE } from "@/shared/lib/config";
import { clearToken, getToken, isViewer, saveToken, saveUser } from "./auth";

const BASE = API_BASE;

// Every failed response has the shape { error: { code, message, fields? } }.
export class ApiError extends Error {
  status: number;
  code: string;
  fields: Record<string, string>;

  constructor(
    status: number,
    message: string,
    code = "UNKNOWN",
    fields: Record<string, string> = {},
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const NO_REFRESH = ["/auth/login", "/auth/refresh", "/auth/register", "/auth/check-email", "/auth/verify-email", "/auth/visitor"];

const PUBLIC_AUTH_PAGES = ["/signin", "/signup", "/forgot-password", "/reset-password", "/invite", "/visit"];
const onPublicAuthPage = () => PUBLIC_AUTH_PAGES.some((p) => window.location.pathname.startsWith(p));

// The session is over: visitors from the QR code go back to the visit page, everyone else to sign in.
function endSession() {
  const target = isViewer() ? "/visit" : "/signin";
  clearToken();
  if (!onPublicAuthPage()) window.location.href = target;
}

let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const res = await fetch(`${BASE}/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  }).catch(() => null);

  if (!res || !res.ok) return null;

  const data = await res.json().catch(() => null);
  if (!data?.access_token) return null;

  saveToken(data.access_token);
  if (data.user) saveUser(data.user);
  return data.access_token;
}

function refreshOnce(): Promise<string | null> {
  if (!refreshing) {
    refreshing = refreshAccessToken().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

function send(path: string, options: RequestInit, token: string | null) {
  const isForm = options.body instanceof FormData;

  return fetch(BASE + path, {
    ...options,
    credentials: "include",
    headers: {
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let res = await send(path, options, getToken());

  const canRefresh = !NO_REFRESH.some((p) => path.startsWith(p));

  if (res.status === 401 && canRefresh) {
    const fresh = await refreshOnce();

    if (fresh) {
      res = await send(path, options, fresh);
    } else {
      endSession();
      throw new ApiError(401, "Your session has ended. Sign in again.", "UNAUTHENTICATED");
    }
  }

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error?.message || data?.message || "Something went wrong. Try again.",
      data?.error?.code,
      data?.error?.fields,
    );
  }

  return data as T;
}

export async function apiRaw(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  let res = await send(path, options, getToken());

  if (res.status === 401) {
    const fresh = await refreshOnce();
    if (!fresh) {
      endSession();
      throw new ApiError(401, "Your session has ended. Sign in again.", "UNAUTHENTICATED");
    }
    res = await send(path, options, fresh);
  }

  return res;
}

export async function apiBlob(path: string): Promise<Blob> {
  const res = await apiRaw(path);
  if (!res.ok) throw new ApiError(res.status, "Could not download the file.");
  return res.blob();
}
