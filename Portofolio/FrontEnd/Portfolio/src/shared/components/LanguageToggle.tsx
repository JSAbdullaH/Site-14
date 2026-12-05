import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";
import { setLanguage } from "@/i18n";

type Props = { className?: string };

export default function LanguageToggle({ className }: Props) {
  const { t, i18n } = useTranslation();
  const next = i18n.resolvedLanguage === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      onClick={() => setLanguage(next)}
      aria-label={t("language.label")}
      title={t("language.label")}
      lang={next}
      className={cn("inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground", className)}
    >
      <Languages className="size-4" />
      {t("language.switch")}
    </button>
  );
}
