import { API_BASE } from "@/shared/lib/config";
import { clearToken, getToken, saveToken, saveUser } from "./auth";
import i18n, { t } from "@/i18n";

const apiErrorText = (code?: string) =>
  code && i18n.resolvedLanguage?.startsWith("ar") && i18n.exists(`apiErrors.${code}`) ? t(`apiErrors.${code}`) : "";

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

const NO_REFRESH = ["/auth/login", "/auth/refresh", "/auth/register", "/auth/check-email", "/auth/verify-email"];

const PUBLIC_AUTH_PAGES = ["/signin", "/signup", "/forgot-password", "/reset-password", "/invite"];
const onPublicAuthPage = () => PUBLIC_AUTH_PAGES.some((p) => window.location.pathname.startsWith(p));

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
      clearToken();
      if (!onPublicAuthPage()) {
        window.location.href = "/signin";
      }
      throw new ApiError(401, t("errors.session"), "UNAUTHENTICATED");
    }
  }

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      res.status,
      apiErrorText(data?.error?.code) || data?.error?.message || data?.message || t("common.error"),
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
      clearToken();
      if (!onPublicAuthPage()) {
        window.location.href = "/signin";
      }
      throw new ApiError(401, t("errors.session"), "UNAUTHENTICATED");
    }
    res = await send(path, options, fresh);
  }

  return res;
}

export async function apiBlob(path: string): Promise<Blob> {
  const res = await apiRaw(path);
  if (!res.ok) throw new ApiError(res.status, t("errors.download"));
  return res.blob();
}
