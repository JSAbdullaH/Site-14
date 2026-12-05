import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Building2, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Geofence } from "../api";
import { GLASS } from "./format";
import { t } from "@/i18n";

type Props = {
  zone: Geofence | null;
  saving: boolean;
  error: string | null;
  onSave: (values: { name: string; is_outdoor: boolean }) => void;
  onDeactivate?: () => void;
  onCancel: () => void;
};

function KindOption({
  active,
  onClick,
  icon,
  title,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  title: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`flex flex-1 flex-col items-start gap-1 rounded-xl border px-3 py-2.5 text-start transition-colors ${
        active ? "border-primary bg-accent/60 ring-1 ring-primary" : "bg-background hover:bg-secondary"
      }`}
    >
      <span className={`flex items-center gap-1.5 text-sm font-semibold ${active ? "text-accent-foreground" : ""}`}>
        {icon}
        {title}
      </span>
      <span className="text-[11px] leading-snug text-muted-foreground">{hint}</span>
    </button>
  );
}

export default function ZonePanel({ zone, saving, error, onSave, onDeactivate, onCancel }: Props) {
  const [name, setName] = useState(zone?.name ?? "");
  const [outdoor, setOutdoor] = useState(zone?.is_outdoor ?? false);

  useEffect(() => {
    setName(zone?.name ?? "");
    setOutdoor(zone?.is_outdoor ?? false);
  }, [zone]);

  return (
    <aside
      className={`pointer-events-auto absolute inset-x-2 bottom-7 z-40 rounded-2xl p-4 md:inset-x-auto md:bottom-auto md:end-3 md:top-16 md:w-80 ${GLASS} animate-in fade-in slide-in-from-bottom-3 duration-200 md:slide-in-from-bottom-0 md:slide-in-from-right-3`}
    >
      <p className="text-[15px] font-semibold">{zone ? t("zone.edit") : t("zone.new")}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {zone ? t("zone.dragHint") : t("zone.nameHint")}
      </p>

      <form
        className="mt-4 flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ name: name.trim(), is_outdoor: outdoor });
        }}
      >
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("zone.namePlaceholder")}
          maxLength={120}
          required
          autoFocus
          className="h-10"
        />

        <div role="radiogroup" aria-label={t("zone.type")} className="flex gap-2">
          <KindOption
            active={!outdoor}
            onClick={() => setOutdoor(false)}
            icon={<Building2 className="size-4" />}
            title={t("zone.indoorShort")}
            hint={t("zone.indoorDesc")}
          />
          <KindOption
            active={outdoor}
            onClick={() => setOutdoor(true)}
            icon={<Sun className="size-4" />}
            title={t("zone.outdoorShort")}
            hint={t("zone.middayBan")}
          />
        </div>

        {error && <p className="rounded-lg bg-danger-bg px-3 py-2 text-xs font-medium text-danger">{error}</p>}

        <div className="flex gap-2">
          <Button type="submit" size="lg" className="flex-1" disabled={saving || !name.trim()}>
            {saving ? t("common.saving") : zone ? t("common.saveChanges") : t("zone.create")}
          </Button>
          <Button type="button" size="lg" variant="outline" onClick={onCancel}>
            {t("common.cancel")}
          </Button>
        </div>

        {zone && onDeactivate && (
          <button
            type="button"
            onClick={onDeactivate}
            disabled={saving}
            className="self-start text-xs font-medium text-muted-foreground transition-colors hover:text-destructive"
          >
            {t("zone.deactivate")}
          </button>
        )}
      </form>
    </aside>
  );
}
