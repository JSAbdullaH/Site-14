import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, QrCode, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import AppShell from "@/shared/components/AppShell";
import ConfirmDialog from "@/shared/components/ConfirmDialog";
import EmptyState from "@/shared/components/EmptyState";
import DeviceIcon from "@/shared/components/DeviceIcon";
import { isAdmin } from "@/shared/lib/auth";
import { DEVICE_TYPES, DEVICE_TYPE_LABEL } from "@/shared/lib/deviceTypes";
import { flags } from "@/shared/lib/flags";
import type { DeviceType } from "@/shared/lib/deviceTypes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import DeviceStats from "./components/DeviceStats";
import DeviceTable from "./components/DeviceTable";
import ConnectDeviceDialog from "./components/ConnectDeviceDialog";
import RegisterDevicesDialog from "./components/RegisterDevicesDialog";
import AssignDeviceDialog from "./components/AssignDeviceDialog";
import RenameDeviceDialog from "./components/RenameDeviceDialog";
import DeviceKeysDialog from "./components/DeviceKeysDialog";
import { getDeviceSummary, listDevices, removeDevice, rotateDeviceKey, updateDevice } from "./api";
import { displayName } from "./types";
import type { Device, DeviceFilter, DeviceSummary, DeviceWithKey } from "./types";
import { t } from "@/i18n";

const REFRESH_MS = 10_000;

export default function DevicesPage() {
  const admin = isAdmin();

  const [devices, setDevices] = useState<Device[]>([]);
  const [summary, setSummary] = useState<DeviceSummary | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<DeviceFilter>("active");
  const [type, setType] = useState<DeviceType | undefined>();
  const [search, setSearch] = useState("");

  const [connectOpen, setConnectOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [assigning, setAssigning] = useState<Device | null>(null);
  const [renaming, setRenaming] = useState<Device | null>(null);
  const [keys, setKeys] = useState<DeviceWithKey[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);

  const load = useCallback(async () => {
    try {
      const [res, stats] = await Promise.all([
        listDevices({ filter, type, search: search.trim() || undefined }),
        getDeviceSummary(),
      ]);
      setDevices(res.data);
      setTotal(res.total);
      setSummary(stats);
      setError("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [filter, type, search]);

  useEffect(() => {
    const first = window.setTimeout(load, search ? 250 : 0);
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [load, search]);

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const unassign = (d: Device) => setPending({ kind: "unassign", device: d });
  const newKey = (d: Device) => setPending({ kind: "newKey", device: d });
  const remove = (d: Device) => setPending({ kind: "remove", device: d });
  // Reactivating is harmless, so only deactivating asks first.
  const toggleActive = (d: Device) =>
    d.is_active ? setPending({ kind: "deactivate", device: d }) : run(() => updateDevice(d.id, { is_active: true }));

  // Errors thrown here are shown inside the dialog, which stays open.
  const confirm = pending ? confirmation(pending, {
    unassign: async (d) => {
      await updateDevice(d.id, { employee_id: null, end_shift: true });
      toast.success(t("devices.takenBack", { name: displayName(d) }));
      await load();
    },
    deactivate: async (d) => {
      await updateDevice(d.id, { is_active: false, end_shift: true });
      toast.success(`${displayName(d)} deactivated`);
      await load();
    },
    newKey: async (d) => {
      const withKey = await rotateDeviceKey(d.id);
      setKeys([withKey]);
      await load();
    },
    remove: async (d) => {
      await removeDevice(d.id, true);
      toast.success(`${displayName(d)} removed`);
      await load();
    },
  }) : null;

  const changeFilter = (next: DeviceFilter) => {
    setLoading(true);
    setFilter(next);
  };

  const changeType = (next: DeviceType | undefined) => {
    setLoading(true);
    setType(next);
  };

  const subtitle = summary
    ? `${t("devices.summary", { count: summary.active, online: summary.online })}${summary.in_transit ? t("devices.onTheWay", { n: summary.in_transit }) : ""}`
    : t("devices.subtitle");

  return (
    <AppShell title={t("nav.devices")} subtitle={subtitle}>
      {error && (
        <p className="mb-5 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">{error}</p>
      )}

      <DeviceStats summary={summary} filter={filter} onFilter={changeFilter} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex flex-wrap rounded-md border p-0.5" role="group" aria-label={t("devices.type")}>
            <button
              type="button"
              aria-pressed={!type}
              onClick={() => changeType(undefined)}
              className={`rounded px-3 py-1.5 text-sm font-medium ${!type ? "bg-secondary" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t("devices.allTypes")}
            </button>
            {DEVICE_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={type === t}
                onClick={() => changeType(t)}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium ${
                  type === t ? "bg-secondary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <DeviceIcon type={t} className="size-3.5" />
                {DEVICE_TYPE_LABEL[t]}
                {summary && summary.by_type[t] > 0 && (
                  <span className="text-xs tabular-nums text-muted-foreground">{summary.by_type[t]}</span>
                )}
              </button>
            ))}
          </div>
          <Input
            placeholder={t("devices.search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-72"
          />
        </div>

        {admin && (
          <div className="flex flex-wrap gap-2">
            {flags.marketplace && (
              <Link
                to="/marketplace"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-medium hover:bg-secondary"
              >
                <ShoppingBag className="size-4" />
                {t("devices.buy")}
              </Link>
            )}
            {flags.devices.tracker && (
              <Button variant="outline" onClick={() => setRegisterOpen(true)}>
                <Plus />
                {t("devices.registerSerial")}
              </Button>
            )}
            <Button onClick={() => setConnectOpen(true)}>
              <QrCode />
              {t("devices.connect")}
            </Button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : devices.length === 0 ? (
        <EmptyState
          title={search ? t("devices.noMatch") : filter === "active" && !type ? t("devices.none") : t("common.nothingHere")}
          description={
            search
              ? t("devices.tryOther")
              : filter === "active" && !type
                ? `${t("devices.emptyConnect")}${flags.marketplace ? t("devices.emptyBuy") : ""}.`
                : undefined
          }
          action={
            admin && filter === "active" && !type && !search ? (
              <Button onClick={() => setConnectOpen(true)}>
                <QrCode />
                {t("devices.connect")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <DeviceTable
            devices={devices}
            canEdit={admin}
            onAssign={setAssigning}
            onUnassign={unassign}
            onRename={setRenaming}
            onNewKey={newKey}
            onToggleActive={toggleActive}
            onRemove={remove}
          />
          {total > devices.length && (
            <p className="mt-3 text-sm text-muted-foreground">
              {t("devices.showingOf", { n: devices.length, total })}
            </p>
          )}
        </>
      )}

      <ConnectDeviceDialog open={connectOpen} onOpenChange={setConnectOpen} onConnected={load} />

      <RegisterDevicesDialog
        open={registerOpen}
        onOpenChange={setRegisterOpen}
        onRegistered={(created) => {
          setKeys(created);
          load();
        }}
      />

      <AssignDeviceDialog
        key={assigning?.id ?? "none"}
        device={assigning}
        onClose={() => setAssigning(null)}
        onAssigned={load}
      />

      <RenameDeviceDialog
        key={renaming?.id ?? "rename"}
        device={renaming}
        onClose={() => setRenaming(null)}
        onRenamed={load}
      />

      <DeviceKeysDialog devices={keys} onClose={() => setKeys([])} />

      {confirm && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setPending(null)}
          {...confirm}
        />
      )}
    </AppShell>
  );
}

type Pending = { kind: "unassign" | "deactivate" | "newKey" | "remove"; device: Device };
type Actions = Record<Pending["kind"], (d: Device) => Promise<void>>;

// Shown first when the wearer is at work right now.
function shiftWarning(d: Device) {
  return d.on_shift && d.employee
    ? [t("devices.atWorkShiftEnds", { name: d.employee.full_name })]
    : [];
}

function confirmation({ kind, device: d }: Pending, actions: Actions) {
  const name = displayName(d);
  const onConfirm = () => actions[kind](d);
  const working = Boolean(d.on_shift && d.employee);
  switch (kind) {
    case "unassign":
      return {
        title: working ? t("devices.atWorkTakeBackQ", { worker: d.employee?.full_name, name }) : t("devices.takeBackQ", { name }),
        description: t("devices.stopsTracked", { name: d.employee?.full_name ?? t("devices.theWearer") }),
        details: [...shiftWarning(d), t("devices.takeBackDesc")],
        confirmLabel: working ? t("devices.endTakeBack") : t("devices.takeBack"),
        tone: working ? ("danger" as const) : ("default" as const),
        onConfirm,
      };
    case "deactivate":
      return {
        title: working ? t("devices.atWorkDeactivateQ", { worker: d.employee?.full_name, name }) : t("sites.deactivateQ", { name }),
        description: t("devices.stopsAccepted"),
        details: [
          ...shiftWarning(d),
          ...(d.employee ? [t("devices.takenBackFrom", { name: d.employee.full_name })] : []),
          t("devices.shiftsStay"),
          t("devices.reactivateLater"),
        ],
        confirmLabel: working ? t("devices.endDeactivate") : t("common.deactivate"),
        onConfirm,
      };
    case "newKey":
      return {
        title: t("devices.newKeyFor", { name }),
        description: t("devices.newKeyDesc"),
        confirmLabel: t("devices.makeKey"),
        tone: "default" as const,
        onConfirm,
      };
    case "remove":
      return {
        title: working ? t("devices.atWorkRemoveQ", { worker: d.employee?.full_name, name }) : t("emp.removeQ", { name }),
        description: t("devices.removeDesc"),
        details: [
          ...shiftWarning(d),
          ...(d.employee ? [t("devices.takenBackFrom", { name: d.employee.full_name })] : []),
          d.has_history
            ? t("devices.hoursStay")
            : t("devices.noShifts"),
        ],
        confirmLabel: working ? t("emp.endRemove") : t("devices.remove"),
        onConfirm,
      };
  }
}
