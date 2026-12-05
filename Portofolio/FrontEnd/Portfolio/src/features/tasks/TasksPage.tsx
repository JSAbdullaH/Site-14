import { useCallback, useEffect, useState } from "react";
import { Lock, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import AppShell from "@/shared/components/AppShell";
import ConfirmDialog from "@/shared/components/ConfirmDialog";
import EmptyState from "@/shared/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getActiveSiteId, listSites } from "@/features/sites/api";
import type { SiteSummary } from "@/features/sites/types";
import { listEmployees } from "@/features/employees/api";
import type { Employee } from "@/features/employees/types";
import { deleteTask, listTasks } from "./api";
import { STATUS_LABEL } from "./types";
import type { Task, TaskStatus } from "./types";
import NewTaskDialog from "./components/NewTaskDialog";
import TaskStatusSelect from "./components/TaskStatusSelect";
import { t, dateLocale } from "@/i18n";
import AppSelect from "@/shared/components/AppSelect";


const STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];

function dayLabel(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString(dateLocale(), {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

// SITE-42, SITE-43, SITE-44: give workers tasks, move them along, and see one worker's tasks.
export default function TasksPage() {
  const [sites, setSites] = useState<SiteSummary[]>([]);
  const [siteId, setSiteId] = useState("");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [status, setStatus] = useState<TaskStatus | "">("");
  const [day, setDay] = useState("");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<Task | null>(null);

  useEffect(() => {
    listSites(true)
      .then((res) => {
        setSites(res.data);
        const saved = getActiveSiteId();
        setSiteId(res.data.find((s) => s.id === saved)?.id ?? res.data[0]?.id ?? "");
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setEmployeeId("");
    if (!siteId) {
      setEmployees([]);
      return;
    }
    listEmployees({ siteId, status: "active", limit: 100 })
      .then((res) => setEmployees(res.data))
      .catch(() => setEmployees([]));
  }, [siteId]);

  const load = useCallback(() => {
    if (!siteId) {
      setTasks([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    setError("");
    listTasks({
      siteId,
      employeeId: employeeId || undefined,
      status: status || undefined,
      scheduledFor: day || undefined,
    })
      .then((res) => {
        setTasks(res.data);
        setTotal(res.total);
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [siteId, employeeId, status, day]);

  useEffect(() => {
    load();
  }, [load]);

  function replace(task: Task) {
    if (status && task.status !== status) {
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      setTotal((n) => n - 1);
      return;
    }
    setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
  }

  async function remove(task: Task) {
    await deleteTask(task.id);
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    setTotal((n) => n - 1);
    toast.success(`Task “${task.title}” deleted`);
  }

  const employee = employees.find((e) => e.id === employeeId);
  const openCount = tasks.filter((t) => t.status !== "done").length;
  const filtered = Boolean(employeeId || status || day);

  return (
    <AppShell
      title={employee ? t("tasks.ofPerson", { name: employee.full_name }) : t("nav.tasks")}
      subtitle={siteId ? t("tasks.countOpen", { count: total, open: openCount }) : t("tasks.subtitle")}
    >
      {error && (
        <p className="mb-5 rounded-md bg-warn-bg px-4 py-3 text-sm font-medium text-warn">{error}</p>
      )}

      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="tasks_site">{t("map.site")}</Label>
          <AppSelect
            id="tasks_site"
            value={siteId}
            onValueChange={setSiteId}
            className="w-48"
            options={sites.length === 0 ? [{ value: "", label: t("tasks.noSites") }] : sites.map((s) => ({ value: s.id, label: `${s.name}${s.display_id ? ` (${s.display_id})` : ""}` }))}
          />
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="tasks_employee">{t("tasks.employee")}</Label>
          <AppSelect
            id="tasks_employee"
            value={employeeId}
            disabled={!siteId}
            onValueChange={setEmployeeId}
            className="w-48"
            options={[{ value: "", label: t("tasks.allEmployees") }, ...employees.map((emp) => ({ value: emp.id, label: emp.full_name }))]}
          />
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="tasks_status">{t("common.status")}</Label>
          <AppSelect
            id="tasks_status"
            value={status}
            onValueChange={(v) => setStatus(v as TaskStatus | "")}
            className="w-44"
            options={[{ value: "", label: t("tasks.anyStatus") }, ...STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))]}
          />
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="tasks_day">{t("tasks.day")}</Label>
          <input
            id="tasks_day"
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          />
        </div>

        {filtered && (
          <Button
            variant="ghost"
            onClick={() => {
              setEmployeeId("");
              setStatus("");
              setDay("");
            }}
          >
            {t("tasks.clearFilters")}
          </Button>
        )}

        <div className="ms-auto">
          <Button onClick={() => setDialogOpen(true)} disabled={!siteId}>
            <Plus />
            {t("tasks.new")}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : !siteId ? (
        <EmptyState
          title={t("tasks.noSites")}
          description={t("tasks.needSite")}
        />
      ) : tasks.length === 0 ? (
        <EmptyState
          title={filtered ? t("tasks.noMatch") : t("tasks.none")}
          description={
            filtered
              ? t("tasks.tryOther")
              : t("tasks.noneHint")
          }
          action={
            filtered ? undefined : <Button onClick={() => setDialogOpen(true)}>{t("tasks.createA")}</Button>
          }
        />
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("common.id")}</TableHead>
                <TableHead>{t("tasks.task")}</TableHead>
                <TableHead>{t("tasks.employee")}</TableHead>
                <TableHead>{t("tasks.day")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead>{t("tasks.givenBy")}</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">{t("common.actions")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {tasks.map((task) => (
                <TableRow key={task.id}>
                  <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                    {task.display_id}
                  </TableCell>
                  <TableCell className="font-medium">{task.title}</TableCell>
                  <TableCell>
                    <button
                      type="button"
                      onClick={() => setEmployeeId(task.employee.id)}
                      className="text-start hover:text-primary hover:underline"
                      title={t("tasks.showAllFor", { name: task.employee.full_name })}
                    >
                      {task.employee.full_name}
                    </button>
                  </TableCell>
                  <TableCell className="tabular-nums">{dayLabel(task.scheduled_for)}</TableCell>
                  <TableCell>
                    <TaskStatusSelect task={task} onChanged={replace} onError={setError} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{task.created_by.full_name}</TableCell>
                  <TableCell>
                    {task.status === "done" ? (
                      <span
                        className="inline-flex size-8 items-center justify-center text-muted-foreground/60"
                        title={t("tasks.staysOnRecord")}
                      >
                        <Lock className="size-3.5" />
                        <span className="sr-only">{t("tasks.cantDelete")}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleting(task)}
                        aria-label={`Delete ${task.title}`}
                        title={t("tasks.delete")}
                        className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-danger-bg hover:text-danger"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("tasks.deleteQ", { title: deleting?.title ?? t("tasks.thisTask") })}
        description={
          deleting ? t("tasks.noLongerSees", { name: deleting.employee.full_name, day: dayLabel(deleting.scheduled_for) }) : ""
        }
        details={[t("tasks.deleteConfirm")]}
        confirmLabel={t("tasks.delete")}
        onConfirm={() => deleting && remove(deleting)}
      />

      <NewTaskDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={load}
        sites={sites}
        defaultSiteId={siteId || undefined}
        defaultEmployeeId={employeeId || undefined}
      />
    </AppShell>
  );
}
