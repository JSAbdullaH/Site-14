import type { ReactNode } from "react";
import { Pencil } from "lucide-react";
import StatusBadge from "@/shared/components/StatusBadge";
import { Button } from "@/components/ui/button";
import type { AttendanceValue, DailyRecord } from "../types";
import { ALERT_LABELS, FIELD_LABELS, clock, formatMinutes } from "../format";
import { t, dateLocale } from "@/i18n";

type Props = { record: DailyRecord; onCorrect?: () => void };

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border bg-background">
      <div className="flex items-center justify-between gap-4 border-b px-5 py-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {aside}
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

function Stat<T>({ label, item, show }: { label: string; item: AttendanceValue<T>; show: (v: T) => string }) {
  return (
    <div className="rounded-lg border bg-background px-4 py-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{show(item.value)}</p>
      {item.corrected && (
        <p className="mt-1 text-xs text-muted-foreground">
          {t("history.recorded")} <span className="line-through">{show(item.original)}</span>
          <span className="ms-1.5 font-medium text-signal">{t("history.corrected")}</span>
        </p>
      )}
    </div>
  );
}

const time = (v: string | null) => v ?? "—";

// "Block A · 9 h 10 min of 8 h": only the parts the alert carries, joined without dangling commas.
function alertDetail(a: DailyRecord["alerts"][number]) {
  return [
    a.zone?.name,
    a.observed_minutes != null ? t("history.minutesOf", { a: formatMinutes(a.observed_minutes), b: formatMinutes(a.limit_minutes ?? 0) }) : null,
    a.observed_bpm != null ? t("history.bpm", { n: a.observed_bpm, limit: a.limit_bpm }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
const hours = (v: number) => formatMinutes(v);

export default function DailyRecordView({ record, onCorrect }: Props) {
  // Never zero, so a day with only empty zone entries cannot divide by zero.
  const zoneTotal = record.minutes_by_zone.reduce((sum, z) => sum + z.minutes, 0) || 1;
  const done = record.tasks.filter((t) => t.status === "done").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {record.status === "present" ? (
          <StatusBadge tone="ok">{t("history.present")}</StatusBadge>
        ) : (
          <StatusBadge tone="warn">{t("history.absent")}</StatusBadge>
        )}
        {record.is_provisional && <StatusBadge tone="info">{t("history.provisional")}</StatusBadge>}
        {record.stopped_reporting && (
          <StatusBadge tone="neutral">{t("history.stoppedReporting")}</StatusBadge>
        )}
        {record.has_corrections && <StatusBadge tone="neutral">{t("history.corrected")}</StatusBadge>}
        {record.sites.map((s) => (
          <span key={s.id} className="text-sm text-muted-foreground">
            {s.name}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("history.firstSeen")} item={record.attendance.first_seen} show={time} />
        <Stat label={t("devices.lastSeen")} item={record.attendance.last_seen} show={time} />
        <Stat label={t("history.hours")} item={record.attendance.worked_minutes} show={hours} />
        <div className="rounded-lg border bg-background px-4 py-3">
          <p className="text-xs font-medium text-muted-foreground">{t("history.deviceOffline")}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {record.offline_minutes ? formatMinutes(record.offline_minutes) : t("common.none")}
          </p>
        </div>
      </div>

      {record.status === "absent" && (
        <p className="rounded-md bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
          {record.is_provisional
            ? t("history.noReadingsToday")
            : t("history.noReadingsAbsent")}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Section title={t("history.perZone")}>
          {record.minutes_by_zone.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("history.noTime")}</p>
          ) : (
            <ul className="space-y-3">
              {record.minutes_by_zone.map((z) => (
                <li key={z.zone?.id ?? "none"}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">
                      {z.zone ? z.zone.name : t("history.outsideZones")}
                      {z.zone?.is_outdoor && <span className="ms-2 text-xs text-muted-foreground">{t("zone.outdoorShort")}</span>}
                    </span>
                    <span className="tabular-nums text-muted-foreground">{formatMinutes(z.minutes)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-secondary">
                    <div
                      className={`h-1.5 rounded-full ${z.zone ? "bg-signal" : "bg-steel"}`}
                      style={{ width: `${Math.max(2, (z.minutes / zoneTotal) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={t("nav.alerts")} aside={<span className="text-xs text-muted-foreground">{record.alerts.length}</span>}>
          {record.alerts.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("history.noAlerts")}</p>
          ) : (
            <ul className="divide-y">
              {record.alerts.map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-4 py-2 first:pt-0 last:pb-0">
                  <div className="text-sm">
                    <p className="font-medium">{ALERT_LABELS[a.type] ?? a.type}</p>
                    {alertDetail(a) && <p className="text-muted-foreground">{alertDetail(a)}</p>}
                  </div>
                  <div className="text-end">
                    <p className="text-sm tabular-nums">{clock(a.triggered_at)}</p>
                    <StatusBadge tone={a.resolved_at ? "neutral" : "danger"}>{a.resolved_at ? t("alerts.resolved") : t("alerts.open")}</StatusBadge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          title={t("nav.tasks")}
          aside={record.tasks.length > 0 && <span className="text-xs text-muted-foreground">{t("history.tasksDone", { done, total: record.tasks.length })}</span>}
        >
          {record.tasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("history.noTasks")}</p>
          ) : (
            <ul className="divide-y">
              {record.tasks.map((task) => (
                <li key={task.id} className="flex items-center justify-between gap-4 py-2 text-sm first:pt-0 last:pb-0">
                  <span className={task.status === "done" ? "" : "text-muted-foreground"}>
                    <span className="me-2 font-mono text-xs text-muted-foreground">{task.display_id}</span>
                    {task.title}
                  </span>
                  {task.status === "done" ? (
                    <StatusBadge tone="ok">{t("tasks.status.done")} {task.completed_at ? clock(task.completed_at) : ""}</StatusBadge>
                  ) : (
                    <StatusBadge tone="neutral">{task.status === "in_progress" ? t("tasks.status.in_progress") : t("tasks.status.todo")}</StatusBadge>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>

        {/* Correct record button -> onCorrect (opens CorrectionForm) */}
        <Section
          title={t("history.corrections")}
          aside={
            onCorrect && (
              <Button size="sm" variant="outline" onClick={onCorrect}>
                <Pencil />
                {t("history.correct")}
              </Button>
            )
          }
        >
          {record.corrections.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("history.noCorrections")}</p>
          ) : (
            <ol className="space-y-3">
              {record.corrections.map((c) => (
                <li key={c.id} className="rounded-md bg-sand px-3 py-2 text-sm">
                  <p className="font-medium">
                    {FIELD_LABELS[c.field] ?? c.field}:{" "}
                    <span className="text-muted-foreground line-through">
                      {c.field === "worked_minutes" && c.original_value ? formatMinutes(Number(c.original_value)) : c.original_value || "—"}
                    </span>{" "}
                    → {c.field === "worked_minutes" ? formatMinutes(Number(c.corrected_value)) : c.corrected_value}
                  </p>
                  <p className="mt-0.5">{c.reason}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {c.corrected_by.full_name}, {new Date(c.created_at).toLocaleString(dateLocale(), { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Section>
      </div>
    </div>
  );
}
