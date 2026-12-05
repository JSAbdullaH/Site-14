import type { DeviceFilter, DeviceSummary } from "../types";
import { t } from "@/i18n";

type Tile = { filter: DeviceFilter; label: string; hint: string; dot?: string; value: (s: DeviceSummary) => number };

const TILES: Tile[] = [
  { filter: "active", label: t("devices.inFleet"), hint: t("devices.active"), value: (s) => s.active },
  { filter: "online", label: t("device.health.online"), hint: t("devices.heard2"), dot: "bg-ok", value: (s) => s.online },
  { filter: "offline", label: t("device.health.offline"), hint: t("devices.silent2"), dot: "bg-warn", value: (s) => s.offline },
  { filter: "never", label: t("devices.notConnected"), hint: t("devices.waitingFirst"), dot: "bg-muted-foreground", value: (s) => s.never },
  { filter: "unassigned", label: t("emp.unassigned"), hint: t("devices.notCarried"), dot: "bg-info", value: (s) => s.unassigned },
  { filter: "inactive", label: t("device.health.inactive"), hint: t("devices.refused"), dot: "bg-danger", value: (s) => s.inactive },
];

type Props = {
  summary: DeviceSummary | null;
  filter: DeviceFilter;
  onFilter: (filter: DeviceFilter) => void;
};

export default function DeviceStats({ summary, filter, onFilter }: Props) {
  return (
    <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {TILES.map((t) => {
        const selected = filter === t.filter;
        return (
          <button
            key={t.filter}
            type="button"
            aria-pressed={selected}
            onClick={() => onFilter(t.filter)}
            className={`rounded-lg border px-4 py-3 text-start transition-colors ${
              selected ? "border-primary bg-secondary" : "hover:bg-secondary/60"
            }`}
          >
            <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              {t.dot && <span className={`size-2 rounded-full ${t.dot}`} />}
              {t.label}
            </span>
            <span className="mt-1 block text-2xl font-semibold tabular-nums">{summary ? t.value(summary) : "–"}</span>
            <span className="block truncate text-[11px] text-muted-foreground">{t.hint}</span>
          </button>
        );
      })}
    </div>
  );
}
