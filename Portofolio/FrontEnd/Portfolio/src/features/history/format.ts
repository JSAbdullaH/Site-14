import { t, dateLocale } from "@/i18n";
﻿export function todayInRiyadh() {
  return new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);
}

/** The calendar day `days` after (or before) an ISO date. */
export function shiftDay(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatMinutes(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return t("time.min", { n: m });
  return m ? t("time.hMin", { h, m }) : t("time.h", { n: h });
}

export function clock(iso: string) {
  return new Date(new Date(iso).getTime() + 3 * 3600_000).toISOString().slice(11, 16);
}

export function longDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString(dateLocale(), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export const ALERT_LABELS: Record<string, string> = {
  zone_exit: t("history.al.left"),
  hour_limit: t("history.al.over"),
  midday_ban: t("history.al.midday"),
  heart_rate_high: t("history.al.high"),
  heart_rate_low: t("history.al.low"),
};

export const FIELD_LABELS: Record<string, string> = {
  first_seen: t("history.firstSeen"),
  last_seen: t("devices.lastSeen"),
  worked_minutes: t("history.hours"),
};
