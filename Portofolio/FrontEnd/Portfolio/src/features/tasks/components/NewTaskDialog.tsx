import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import FormField from "@/shared/components/FormField";
import { ApiError } from "@/shared/lib/api";
import { listEmployees } from "@/features/employees/api";
import type { Employee } from "@/features/employees/types";
import { createTask } from "../api";
import { todayInRiyadh } from "../types";
import { t } from "@/i18n";
import AppSelect from "@/shared/components/AppSelect";

type SiteOption = { id: string; name: string; display_id?: string };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
  sites: SiteOption[];
  defaultSiteId?: string;
  defaultEmployeeId?: string;
};


export default function NewTaskDialog({
  open,
  onOpenChange,
  onCreated,
  sites,
  defaultSiteId,
  defaultEmployeeId,
}: Props) {
  const [title, setTitle] = useState("");
  const [siteId, setSiteId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [scheduledFor, setScheduledFor] = useState(todayInRiyadh());

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSiteId(defaultSiteId ?? sites[0]?.id ?? "");
    setEmployeeId(defaultEmployeeId ?? "");
  }, [open, defaultSiteId, defaultEmployeeId, sites]);

  useEffect(() => {
    if (!open || !siteId) {
      setEmployees([]);
      return;
    }
    listEmployees({ siteId, status: "active", limit: 100 })
      .then((res) => setEmployees(res.data))
      .catch(() => setEmployees([]));
  }, [open, siteId]);

  function reset() {
    setTitle("");
    setEmployeeId("");
    setScheduledFor(todayInRiyadh());
    setErrors({});
    setFormError("");
  }

  function close() {
    reset();
    onOpenChange(false);
  }

  function validate() {
    const next: Record<string, string> = {};
    if (title.trim().length < 2) next.title = t("tasks.enterTitle");
    if (title.trim().length > 150) next.title = t("validation.max150");
    if (!siteId) next.site_id = t("map.chooseSite");
    if (!employeeId) next.employee_id = t("tasks.chooseEmployee");
    if (!scheduledFor) next.scheduled_for = t("tasks.chooseDay");
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;

    setBusy(true);
    try {
      await createTask({
        title: title.trim(),
        employee_id: employeeId,
        site_id: siteId,
        scheduled_for: scheduledFor,
      });
      close();
      onCreated();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) setErrors(err.fields);
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("tasks.new")}</DialogTitle>
          <DialogDescription>{t("tasks.newDesc")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} noValidate>
          {formError && (
            <p className="mb-4 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">
              {formError}
            </p>
          )}

          <FormField
            id="task_title"
            label={t("tasks.task")}
            placeholder={t("tasks.titlePh")}
            value={title}
            maxLength={150}
            error={errors.title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div className="mb-5 grid gap-2">
            <Label htmlFor="task_site">{t("map.site")}</Label>
            <AppSelect
              id="task_site"
              value={siteId}
              invalid={Boolean(errors.site_id)}
              onValueChange={(v) => {
                setSiteId(v);
                setEmployeeId("");
              }}
              options={[{ value: "", label: t("map.chooseSite") }, ...sites.map((s) => ({ value: s.id, label: `${s.name}${s.display_id ? ` (${s.display_id})` : ""}` }))]}
            />
            {errors.site_id && <p className="text-sm font-medium text-destructive">{errors.site_id}</p>}
          </div>

          <div className="mb-5 grid gap-2">
            <Label htmlFor="task_employee">{t("tasks.employee")}</Label>
            <AppSelect
              id="task_employee"
              value={employeeId}
              disabled={!siteId}
              invalid={Boolean(errors.employee_id)}
              onValueChange={setEmployeeId}
              options={[
                { value: "", label: siteId && employees.length === 0 ? t("tasks.noWorkers") : t("tasks.chooseEmployee") },
                ...employees.map((emp) => ({ value: emp.id, label: emp.full_name })),
              ]}
            />
            {errors.employee_id && (
              <p className="text-sm font-medium text-destructive">{errors.employee_id}</p>
            )}
          </div>

          <FormField
            id="task_day"
            label={t("tasks.day")}
            type="date"
            value={scheduledFor}
            error={errors.scheduled_for}
            onChange={(e) => setScheduledFor(e.target.value)}
          />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? t("common.creating") : t("tasks.create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
