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
import { listActiveEmployees, updateDevice } from "../api";
import type { Device, EmployeeOption } from "../types";
import { t } from "@/i18n";
import AppSelect from "@/shared/components/AppSelect";

type Props = {
  device: Device | null;
  onClose: () => void;
  onAssigned: () => void;
};

export default function AssignDeviceDialog({ device, onClose, onAssigned }: Props) {
  const [employees, setEmployees] = useState<EmployeeOption[] | null>(null);
  const [employeeId, setEmployeeId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!device) return;
    listActiveEmployees()
      .then((res) => setEmployees(res.data))
      .catch((err: Error) => {
        setEmployees([]);
        setError(t("errors.loadEmployees", { msg: err.message }));
      });
  }, [device]);

  const free = (employees ?? []).filter((e) => !e.device || e.device.id === device?.id);
  const chosen = free.find((e) => e.id === employeeId);
  // Moving the device off a wearer who is at work ends their shift.
  const endsShift = Boolean(device?.on_shift && device.employee && employeeId && employeeId !== device.employee.id);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!device || !employeeId) return;
    setBusy(true);
    setError("");
    try {
      await updateDevice(device.id, { employee_id: employeeId, ...(endsShift && { end_shift: true }) });
      onClose();
      onAssigned();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={Boolean(device)} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("devices.assignTitle", { serial: device?.serial_number ?? "" })}</DialogTitle>
          <DialogDescription>
            {t("devices.assignDesc")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} noValidate>
          {error && (
            <p className="mb-4 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">
              {error}
            </p>
          )}

          <div className="mb-4 grid gap-2">
            <Label htmlFor="assign_employee">{t("tasks.employee")}</Label>
            <AppSelect
              id="assign_employee"
              value={employeeId}
              disabled={employees === null}
              onValueChange={setEmployeeId}
              options={[
                {
                  value: "",
                  label: employees === null ? t("common.loading") : free.length ? t("tasks.chooseEmployee") : t("devices.allCarry"),
                },
                ...free.map((e) => ({ value: e.id, label: `${e.full_name} · ${e.site_name ?? t("common.noSite")}` })),
              ]}
            />
          </div>

          {chosen && !chosen.consent_given_at && (
            <p className="mb-4 rounded-md bg-warn-bg px-4 py-3 text-sm text-warn">
              {t("devices.noConsentAssign", { name: chosen.full_name })}
            </p>
          )}
          {chosen && chosen.consent_given_at && !chosen.site_name && (
            <p className="mb-4 rounded-md bg-warn-bg px-4 py-3 text-sm text-warn">
              {t("devices.noSiteYet", { name: chosen.full_name })}
            </p>
          )}

          {endsShift && device?.employee && (
            <p role="alert" className="mb-4 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">
              {t("devices.reassignEnds", { name: device.employee.full_name })}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" variant={endsShift ? "destructive" : "default"} disabled={!employeeId || busy}>
              {busy ? t("devices.assigning") : endsShift ? t("devices.endAssign") : t("emp.assignDevice")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
