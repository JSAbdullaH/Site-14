import { t, dateLocale } from "@/i18n";
export const DASH = "—";

export function ago(iso: string | null, now = Date.now()) {
  if (!iso) return null;
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 10) return t("time.justNow");
  if (s < 60) return t("time.sAgo", { n: s });
  if (s < 3600) return t("time.minAgo", { n: Math.round(s / 60) });
  if (s < 86_400) return t("time.hMinAgo", { h: Math.floor(s / 3600), m: Math.round((s % 3600) / 60) });
  return new Date(iso).toLocaleDateString(dateLocale());
}

export function duration(ms: number) {
  const m = Math.max(0, Math.round(ms / 60_000));
  if (m < 60) return t("time.min", { n: m });
  return t("time.hMin", { h: Math.floor(m / 60), m: m % 60 });
}

export const clock = (iso: string) => new Date(iso).toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" });

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

export function batteryTone(pct: number | null) {
  if (pct === null) return "text-muted-foreground";
  if (pct <= 15) return "text-danger";
  if (pct <= 30) return "text-warn";
  return "text-ok";
}

// Floating panels share one surface so the map overlays read as a single system.
export const GLASS =
  "border border-black/5 bg-card/92 shadow-[0_8px_30px_rgba(0,0,0,0.16)] backdrop-blur-md supports-[backdrop-filter]:bg-card/85";
