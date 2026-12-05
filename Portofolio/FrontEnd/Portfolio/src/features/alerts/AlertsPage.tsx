import { useCallback, useEffect, useState } from "react";
import AppShell from "@/shared/components/AppShell";
import EmptyState from "@/shared/components/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { PresenceEvent } from "@/shared/lib/presence";
import AlertList from "./components/AlertList";
import ActivityLog from "./components/ActivityLog";
import { acknowledgeAlert, listActivity, listAlerts } from "./api";
import { ALERT_LABEL } from "./types";
import type { Alert, AlertType } from "./types";
import { t } from "@/i18n";
import AppSelect from "@/shared/components/AppSelect";

const REFRESH_MS = 10_000;

const ACTIVITY_FILTERS = [
  { value: "", label: t("alerts.everything") },
  { value: "zone_exit,zone_enter", label: t("search.zones") },
  { value: "site_enter,site_exit", label: t("alerts.arrivals") },
  { value: "device_offline,device_online", label: t("nav.devices") },
];

export default function AlertsPage() {
  const [tab, setTab] = useState("open");
  const [type, setType] = useState<AlertType | undefined>();
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [activity, setActivity] = useState<PresenceEvent[] | null>(null);
  const [activityType, setActivityType] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    try {
      if (tab === "activity") setActivity((await listActivity(activityType || undefined)).data);
      else setAlerts((await listAlerts({ status: tab === "open" ? "open" : "resolved", type })).data);
      setNow(Date.now());
      setError("");
    } catch (err) {
      setError((err as Error).message);
    }
  }, [tab, type, activityType]);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    const clock = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(clock);
    };
  }, [load]);

  async function acknowledge(a: Alert) {
    setBusy(a.id);
    try {
      const updated = await acknowledgeAlert(a.id);
      setAlerts((list) => list?.map((x) => (x.id === a.id ? updated : x)) ?? null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const openCount = tab === "open" && alerts ? alerts.length : null;

  return (
    <AppShell
      title={t("nav.alerts")}
      subtitle={openCount === null ? t("alerts.subtitle") : t("alerts.openCount", { count: openCount })}
    >
      {error && <p className="mb-5 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">{error}</p>}

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setAlerts(null);
          setActivity(null);
          setTab(String(v));
        }}
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="open">{t("alerts.open")}</TabsTrigger>
            <TabsTrigger value="resolved">{t("alerts.resolved")}</TabsTrigger>
            <TabsTrigger value="activity">{t("alerts.activity")}</TabsTrigger>
          </TabsList>

          {tab === "activity" ? (
            <AppSelect
              aria-label={t("alerts.show")}
              value={activityType}
              onValueChange={(v) => {
                setActivity(null);
                setActivityType(v);
              }}
              className="w-48"
              options={ACTIVITY_FILTERS.map((f) => ({ value: f.value, label: f.label }))}
            />
          ) : (
            <AppSelect
              aria-label={t("alerts.type")}
              value={type ?? ""}
              onValueChange={(v) => {
                setAlerts(null);
                setType((v || undefined) as AlertType | undefined);
              }}
              className="w-48"
              options={[{ value: "", label: t("alerts.allTypes") }, ...(Object.keys(ALERT_LABEL) as AlertType[]).map((a) => ({ value: a, label: ALERT_LABEL[a] }))]}
            />
          )}
        </div>

        {(["open", "resolved"] as const).map((value) => (
          <TabsContent key={value} value={value}>
            {alerts === null ? (
              <Skeleton className="h-40 w-full" />
            ) : alerts.length === 0 ? (
              <EmptyState
                title={value === "open" ? t("alerts.allClear") : t("alerts.noResolved")}
                description={value === "open" ? t("alerts.allClearDesc") : undefined}
              />
            ) : (
              <AlertList alerts={alerts} now={now} busy={busy} onAcknowledge={acknowledge} />
            )}
          </TabsContent>
        ))}

        <TabsContent value="activity">
          {activity === null ? (
            <Skeleton className="h-40 w-full" />
          ) : activity.length === 0 ? (
            <EmptyState title={t("alerts.noActivity")} description={t("alerts.activityHint")} />
          ) : (
            <ActivityLog events={activity} />
          )}
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
