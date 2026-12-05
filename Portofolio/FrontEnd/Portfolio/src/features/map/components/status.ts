import type { LiveStatus } from "../api";
import { t } from "@/i18n";

type StatusStyle = { label: string; color: string; bg: string; hint: string };

export const STATUS: Record<LiveStatus, StatusStyle> = {
  out_of_zone: { label: t("status.outOfZone"), color: "#B42318", bg: "#FBE6E4", hint: t("status.outOfZoneDesc") },
  offline: { label: t("status.offline"), color: "#9A6B00", bg: "#FBF0D9", hint: t("status.offlineDesc") },
  in_zone: { label: t("status.inZone"), color: "#2F7D4F", bg: "#E8F3EC", hint: t("status.inZoneDesc") },
  on_site: { label: t("status.onSite"), color: "#DB4406", bg: "#FBE3D8", hint: t("status.onSiteDesc") },
  off_site: { label: t("status.offSite"), color: "#8E8A82", bg: "#EDE7DD", hint: t("status.offSiteDesc") },
  waiting: { label: t("status.waiting"), color: "#15607A", bg: "#E0F0F5", hint: t("status.waitingDesc") },
  no_consent: { label: t("status.noConsent"), color: "#6B6862", bg: "#EFEEEC", hint: t("status.noConsentDesc") },
  no_device: { label: t("status.noDevice"), color: "#6B6862", bg: "#EFEEEC", hint: t("status.noDeviceDesc") },
};

export const STATUS_ORDER: LiveStatus[] = ["out_of_zone", "offline", "in_zone", "on_site", "off_site", "waiting", "no_consent", "no_device"];

// The chips in the map toolbar. Each one filters the map and the roster.
export const FILTER_STATUSES: LiveStatus[] = ["out_of_zone", "offline", "in_zone", "on_site", "off_site"];

// Roster sections, most urgent first.
export const GROUPS: { id: string; label: string; statuses: LiveStatus[] }[] = [
  { id: "attention", label: t("status.attention"), statuses: ["out_of_zone"] },
  { id: "working", label: t("status.working"), statuses: ["in_zone", "on_site"] },
  { id: "away", label: t("status.notOnSite"), statuses: ["off_site"] },
  // Offline ends the shift, so it is not urgent: the notification says when it happened.
  { id: "disconnected", label: t("status.disconnected"), statuses: ["offline", "waiting", "no_consent", "no_device"] },
];

export const EMPTY_COUNTS: Record<LiveStatus, number> = {
  in_zone: 0,
  out_of_zone: 0,
  on_site: 0,
  offline: 0,
  off_site: 0,
  waiting: 0,
  no_consent: 0,
  no_device: 0,
};

export const countByStatus = (items: { status: LiveStatus }[]) =>
  items.reduce((acc, w) => {
    acc[w.status] += 1;
    return acc;
  }, { ...EMPTY_COUNTS });
