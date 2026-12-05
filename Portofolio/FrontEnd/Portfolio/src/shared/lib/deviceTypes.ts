import { flags } from "./flags";
import { t, dateLocale } from "@/i18n";

export type DeviceType = "phone" | "tablet" | "watch" | "laptop" | "desktop" | "tracker";

export type DeviceSource = "registered" | "paired" | "marketplace";

export type DeviceHealth = "online" | "offline" | "never" | "inactive";

export const ALL_DEVICE_TYPES: DeviceType[] = ["phone", "watch", "tablet", "laptop", "desktop", "tracker"];

export const DEVICE_TYPES = ALL_DEVICE_TYPES.filter((t) => flags.devices[t]);

export const DEVICE_TYPE_LABEL: Record<DeviceType, string> = {
  phone: t("device.type.phone"),
  tablet: t("device.type.tablet"),
  watch: t("device.type.watch"),
  laptop: t("device.type.laptop"),
  desktop: t("device.type.desktop"),
  tracker: t("device.type.tracker"),
};

export const DEVICE_SOURCE_LABEL: Record<DeviceSource, string> = {
  registered: t("device.source.registered"),
  paired: t("device.source.paired"),
  marketplace: t("device.source.marketplace"),
};

export const HEALTH_BADGE = {
  online: { tone: "ok", label: t("device.health.online") },
  offline: { tone: "warn", label: t("device.health.offline") },
  never: { tone: "neutral", label: t("device.health.never") },
  inactive: { tone: "neutral", label: t("device.health.inactive") },
} as const;

export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return t("time.sAgo", { n: s });
  if (s < 3600) return t("time.minAgo", { n: Math.round(s / 60) });
  if (s < 86_400) return t("time.hAgo", { n: Math.round(s / 3600) });
  return new Date(iso).toLocaleDateString(dateLocale());
}
