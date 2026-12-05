import type { DeviceType } from "./deviceTypes";
import { t, dateLocale } from "@/i18n";

export type PresenceEventType = "site_enter" | "site_exit" | "zone_enter" | "zone_exit" | "device_offline" | "device_online";

export type PresenceEvent = {
  id: string;
  type: PresenceEventType;
  employee: { id: string; full_name: string };
  site: { id: string; name: string };
  zone_name: string | null;
  from_zone_name: string | null;
  device: { id: string; serial_number: string; name: string | null; device_type: DeviceType } | null;
  alert: { id: string; resolved: boolean; acknowledged: boolean } | null;
  latitude: number | null;
  longitude: number | null;
  occurred_at: string;
  created_at: string;
};

export type NotificationsResponse = {
  data: PresenceEvent[];
  unread_count: number;
  unread_capped: boolean;
  read_at: string | null;
  server_time: string;
};

export const UNREAD_TYPES: PresenceEventType[] = ["zone_exit", "device_offline"];

export type AlertSummary = { open: number; unacknowledged: number; by_type: Record<string, number> };

export const EVENT_TONE: Record<PresenceEventType, "ok" | "warn" | "danger" | "info" | "neutral"> = {
  zone_enter: "ok",
  zone_exit: "danger",
  site_enter: "info",
  site_exit: "neutral",
  device_offline: "warn",
  device_online: "ok",
};

export function describeEvent(e: PresenceEvent) {
  const name = e.employee.full_name;
  switch (e.type) {
    case "zone_exit":
      return { title: t("presence.outOfZone", { name }), detail: `${t("alerts.leftZone", { zone: e.zone_name ?? t("alerts.theWorkZone") })} · ${e.site.name}` };
    case "zone_enter":
      return {
        title: t("presence.entered", { name, zone: e.zone_name ?? t("alerts.aZone") }),
        detail: e.from_zone_name ? `${t("presence.movedFrom", { zone: e.from_zone_name })} · ${e.site.name}` : e.site.name,
      };
    case "site_enter":
      return { title: t("presence.arrived", { name }), detail: e.site.name };
    case "site_exit":
      return { title: t("presence.left", { name }), detail: e.site.name };
    case "device_offline":
      return { title: t("presence.offline", { name }), detail: `${t("presence.stoppedSending")} · ${e.site.name}` };
    case "device_online":
      return { title: t("presence.online", { name }), detail: e.site.name };
  }
}

export function sinceLabel(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return t("time.justNow");
  if (s < 3600) return t("time.minAgo", { n: Math.floor(s / 60) });
  if (s < 86_400) return t("time.hMinAgo", { h: Math.floor(s / 3600), m: Math.floor((s % 3600) / 60) });
  return new Date(iso).toLocaleString(dateLocale(), { dateStyle: "medium", timeStyle: "short" });
}

export function durationLabel(seconds: number) {
  if (seconds < 60) return t("time.s", { n: seconds });
  const m = Math.floor(seconds / 60);
  if (m < 60) return t("time.min", { n: m });
  return t("time.hMin", { h: Math.floor(m / 60), m: m % 60 });
}
