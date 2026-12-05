import { t } from "@/i18n";
export type LocationPhase = "idle" | "requesting" | "searching" | "active" | "denied" | "unavailable" | "unsupported" | "insecure";

export type Platform = "ios" | "android" | "other";

export function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "other";
}

export const DENIED_STEPS: Record<Platform, string[]> = {
  ios: [
    t("geo.ios1"),
    t("geo.ios2"),
    t("geo.ios3"),
    t("geo.reloadTap"),
  ],
  android: [
    t("geo.android1"),
    t("geo.android2"),
    t("geo.reloadTap"),
  ],
  other: [
    t("geo.desktop1"),
    t("geo.desktop2"),
    t("geo.reloadClick"),
  ],
};

export const PHASE_TEXT: Record<LocationPhase, string> = {
  idle: t("geo.paused"),
  requesting: t("geo.asking"),
  searching: t("geo.finding"),
  active: t("geo.sharing"),
  denied: t("geo.blocked"),
  unavailable: t("geo.none"),
  unsupported: t("geo.unsupported"),
  insecure: t("geo.insecure"),
};

export function getQuickFix(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, maximumAge: 60_000, timeout: 15_000 }),
  );
}
