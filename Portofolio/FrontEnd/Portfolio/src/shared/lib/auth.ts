const KEY = "site14_access_token";
const USER_KEY = "site14_user";

export type Role = "company_admin" | "site_manager" | "viewer";

export const ROLE_LABEL: Record<string, string> = {
  company_admin: "Company admin",
  site_manager: "Site manager",
  viewer: "Visitor (view only)",
  platform_admin: "Platform admin",
};

export const ROLE_DESCRIPTION: Record<string, string> = {
  company_admin: "Full access to the company: sites, employees, devices, reports and user accounts.",
  site_manager: "Runs day-to-day work on the sites: live map, tasks, alerts and records.",
  viewer: "Opened the dashboard from the QR code. Can look at everything a site manager sees, change nothing.",
  platform_admin: "Manages the SITE14 platform.",
};

export const roleLabel = (role?: string | null) => (role ? (ROLE_LABEL[role] ?? role.replace(/_/g, " ")) : "Account");

export type SessionUser = {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  /** SITE14 staff: can open the owner portal with this account. */
  is_platform_admin?: boolean;
};

export function saveToken(token: string) {
  localStorage.setItem(KEY, token);
}

export function getToken(): string | null {
  return localStorage.getItem(KEY);
}

export function clearToken() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(USER_KEY);
}

export function isLoggedIn(): boolean {
  return Boolean(getToken());
}

export function saveUser(user: SessionUser) {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // ignore
  }
}

export function getUser(): SessionUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

// The role claim in the access token, for sessions started before the user was saved.
function tokenRole(): string | null {
  const token = getToken();
  if (!token) return null;
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, "="))).role ?? null;
  } catch {
    return null;
  }
}

// Only decides what to show; the API checks the role again on every request.
export const isAdmin = () => (getUser()?.role ?? tokenRole()) === "company_admin";

// A visitor from the marketing QR code: the dashboard is read-only for them.
export const isViewer = () => (getUser()?.role ?? tokenRole()) === "viewer";
