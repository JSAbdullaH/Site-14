import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Search, UserMinus } from "lucide-react";
import { toast } from "sonner";
import EmptyState from "@/shared/components/EmptyState";
import ConfirmDialog from "@/shared/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import EmployeeTable from "./EmployeeTable";
import AddEmployeeDialog from "./AddEmployeeDialog";
import ImportCsvDialog from "./ImportCsvDialog";
import EditEmployeeDialog from "./EditEmployeeDialog";
import EmployeeDeviceDialog from "./EmployeeDeviceDialog";
import { Upload } from "lucide-react";
import { isAdmin } from "@/shared/lib/auth";
import { assignEmployeesToSite, deactivateEmployee, deactivateEmployees, listEmployees } from "../api";
import { listSites } from "@/features/sites/api";
import type { SiteSummary } from "@/features/sites/types";
import type { Employee, EmployeeStatus } from "../types";
import { t } from "@/i18n";
import AppSelect from "@/shared/components/AppSelect";

export default function EmployeesTab() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [deviceFor, setDeviceFor] = useState<Employee | null>(null);
  const [removing, setRemoving] = useState<Employee | null>(null);
  const [status, setStatus] = useState<EmployeeStatus>("active");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sites, setSites] = useState<SiteSummary[]>([]);
  const [target, setTarget] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [removingMany, setRemovingMany] = useState(false);
  const admin = isAdmin();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await listEmployees({ limit: 100, status });
      setEmployees(res.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  async function remove(e: Employee) {
    await deactivateEmployee(e.id);
    toast.success(t("emp.wasRemoved", { name: e.full_name }), { description: t("emp.removeKeep") });
    await load();
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.display_id.toLowerCase().includes(q) ||
        e.full_name.toLowerCase().includes(q) ||
        e.job_category.toLowerCase().includes(q) ||
        (e.employee_number ?? "").toLowerCase().includes(q),
    );
  }, [employees, query]);

  useEffect(() => {
    if (admin) listSites(true).then((r) => setSites(r.data)).catch(() => {});
  }, [admin]);

  useEffect(() => {
    setSelected(new Set());
  }, [status, query]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    const ids = filtered.filter((e) => e.status === "active").map((e) => e.id);
    setSelected((prev) => (ids.every((id) => prev.has(id)) ? new Set() : new Set(ids)));
  }

  const workingSelected = employees.filter((e) => selected.has(e.id) && e.on_shift).length;

  async function removeSelected() {
    const { removed } = await deactivateEmployees([...selected]);
    toast.success(t("emp.nRemoved", { count: removed }), {
      description: t("emp.removeKeep"),
    });
    setSelected(new Set());
    await load();
  }

  async function assignSelected() {
    setAssigning(true);
    try {
      const siteId = target === "none" ? null : target;
      const { moved } = await assignEmployeesToSite([...selected], siteId);
      const name = sites.find((s) => s.id === target)?.name;
      toast.success(siteId ? t("emp.movedTo", { n: moved, name }) : t("emp.movedNone", { n: moved }));
      setSelected(new Set());
      setTarget("");
      await load();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setAssigning(false);
    }
  }

  return (
    <>
      {error && (
        <p className="mb-5 rounded-md bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
          {error}
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-input px-3 text-sm focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 sm:max-w-sm">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            placeholder={t("emp.search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
            aria-label={t("emp.searchLabel")}
          />
        </label>

        <div role="group" aria-label={t("alerts.show")} className="inline-flex rounded-lg bg-secondary p-0.5 text-sm font-medium">
          {(["active", "inactive"] as EmployeeStatus[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={status === s}
              onClick={() => setStatus(s)}
              className={`rounded-md px-3 py-1.5 transition-colors ${status === s ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {s === "active" ? t("common.active") : t("emp.removed")}
            </button>
          ))}
        </div>

        {/* Only an admin adds or imports employees; the server refuses anyone else. */}
        {admin && (
          <div className="ms-auto flex gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload />
              {t("emp.importCsvShort")}
            </Button>
            <Button onClick={() => setAddOpen(true)}>
              <Plus />
              {t("emp.add")}
            </Button>
          </div>
        )}
      </div>

      {admin && selected.size > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-3">
          <span className="text-sm font-medium">{t("common.nSelected", { n: selected.size })}</span>
          <AppSelect
            value={target}
            onValueChange={setTarget}
            className="w-56"
            aria-label={t("emp.siteToAssign")}
            options={[
              { value: "", label: t("map.chooseSite"), disabled: true },
              ...sites.map((s) => ({ value: s.id, label: `${s.name}${s.display_id ? ` (${s.display_id})` : ""}` })),
              { value: "none", label: t("emp.unassignAll") },
            ]}
          />
          <Button size="sm" onClick={assignSelected} disabled={!target || assigning}>
            {assigning ? t("emp.assigning") : t("emp.assign")}
          </Button>
          <Button size="sm" variant="ghost" className="ms-auto" onClick={() => setSelected(new Set())}>
            {t("common.clear")}
          </Button>
          <Button size="sm" variant="destructive" onClick={() => setRemovingMany(true)} disabled={assigning}>
            <UserMinus />
            {t("common.remove")}
          </Button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={query ? t("emp.noMatch") : status === "inactive" ? t("emp.noRemoved") : t("emp.none")}
          description={
            query
              ? t("emp.tryOther")
              : status === "inactive"
                ? t("emp.removedHint")
                : t("emp.firstHint")
          }
          action={
            !query && status === "active" && admin ? (
              <Button onClick={() => setAddOpen(true)}>{t("emp.add")}</Button>
            ) : undefined
          }
        />
      ) : (
        <EmployeeTable
          employees={filtered}
          canEdit={admin}
          onEdit={setEditing}
          onDevice={setDeviceFor}
          onRemove={admin ? setRemoving : undefined}
          selected={admin && status === "active" ? selected : undefined}
          onToggle={toggle}
          onToggleAll={toggleAll}
        />
      )}

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={
          removing?.on_shift
            ? t("emp.atWorkRemove", { name: removing.full_name })
            : t("emp.removeQ", { name: removing?.full_name ?? t("emp.thisEmployee") })
        }
        description={t("emp.removeLeave")}
        details={[
          ...(removing?.on_shift
            ? [t("emp.atWorkShiftEnds", { name: removing.full_name })]
            : []),
          removing?.device
            ? t("emp.deviceFreed", { serial: removing.device.serial_number })
            : t("emp.noDeviceFree"),
          t("emp.closeShift"),
          t("emp.keepAll"),
        ]}
        confirmLabel={removing?.on_shift ? t("emp.endRemove") : t("emp.remove")}
        onConfirm={() => removing && remove(removing)}
      />

      <ConfirmDialog
        open={removingMany}
        onOpenChange={setRemovingMany}
        title={t("emp.removeN", { count: selected.size })}
        description={t("emp.removeLeave")}
        details={[
          ...(workingSelected
            ? [t("emp.someAtWork", { count: workingSelected })]
            : []),
          t("emp.freeDevices"),
          t("emp.closeShift"),
          t("emp.keepAll"),
        ]}
        confirmLabel={`Remove ${selected.size}`}
        onConfirm={removeSelected}
      />

      {editing && (
        <EditEmployeeDialog
          key={editing.id}
          employee={editing}
          onClose={() => setEditing(null)}
          onSaved={load}
        />
      )}

      {deviceFor && (
        <EmployeeDeviceDialog
          key={deviceFor.id}
          employee={deviceFor}
          onClose={() => setDeviceFor(null)}
          onChanged={load}
        />
      )}
      <AddEmployeeDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onCreated={load}
        onImportClick={() => {
          setAddOpen(false);
          setImportOpen(true);
        }}
      />

      <ImportCsvDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImported={load}
      />
    </>
  );
}