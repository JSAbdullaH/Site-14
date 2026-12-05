import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import ar from "./locales/ar.json";

type Lang = "en" | "ar";

const STORAGE_KEY = "site14_lang";
const ENGLISH_ONLY = /^\/(?:$|signin|signup|forgot-password|reset-password|invite\/|pair|tracker|admin\/signin)/;

export const isEnglishOnlyPath = (path: string) => ENGLISH_ONLY.test(path);

const savedLanguage = (): Lang => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
};

const languageFor = (path: string): Lang => (isEnglishOnlyPath(path) ? "en" : savedLanguage());

const applyDirection = (lng: string) => {
  const arabic = lng.startsWith("ar");
  document.documentElement.lang = arabic ? "ar" : "en";
  document.documentElement.dir = arabic ? "rtl" : "ltr";
};

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ar: { translation: ar } },
  lng: languageFor(window.location.pathname),
  fallbackLng: "en",
  supportedLngs: ["en", "ar"],
  interpolation: { escapeValue: false },
});

applyDirection(i18n.resolvedLanguage ?? "en");

export const t = (key: string, options?: Record<string, unknown>): string => i18n.t(key, options ?? {}) as string;

export const savedAppLanguage = savedLanguage;

export const setLanguage = (lng: Lang) => {
  try {
    localStorage.setItem(STORAGE_KEY, lng);
  } catch {
    return;
  }
  if (i18n.resolvedLanguage !== languageFor(window.location.pathname)) window.location.reload();
};

export const syncLanguage = (path: string) => {
  if (i18n.resolvedLanguage !== languageFor(path)) window.location.reload();
};

export const dateLocale = () => (i18n.resolvedLanguage?.startsWith("ar") ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB");
export const numberLocale = () => (i18n.resolvedLanguage?.startsWith("ar") ? "ar-SA-u-nu-latn" : "en-SA");

export default i18n;
