import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import QRCode from "qrcode";
import { CheckCircle2, Copy, Link2, RefreshCw, TimerOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import DeviceIcon from "@/shared/components/DeviceIcon";
import { DEVICE_TYPE_LABEL } from "@/shared/lib/deviceTypes";
import { cancelPairing, createPairing, getPairing, listActiveEmployees } from "../api";
import { deviceDetails, displayName, pairUrl } from "../types";
import type { EmployeeOption, NewPairing, Pairing } from "../types";
import { t } from "@/i18n";
import AppSelect from "@/shared/components/AppSelect";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConnected: () => void;
};

type Step = "setup" | "waiting" | "connected" | "expired";

const POLL_MS = 2000;

function useCountdown(until: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [until]);
  if (!until) return 0;
  return Math.max(0, Math.round((Date.parse(until) - now) / 1000));
}

export default function ConnectDeviceDialog({ open, onOpenChange, onConnected }: Props) {
  const [step, setStep] = useState<Step>("setup");
  const [employees, setEmployees] = useState<EmployeeOption[] | null>(null);
  const [employeeId, setEmployeeId] = useState("");
  const [label, setLabel] = useState("");
  const [pairing, setPairing] = useState<NewPairing | null>(null);
  const [result, setResult] = useState<Pairing | null>(null);
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pendingId = useRef<string | null>(null);

  const remaining = useCountdown(step === "waiting" ? pairing?.expires_at ?? null : null);
  const link = pairing ? pairUrl(pairing.code.replace("-", "")) : "";
  // Shown without "https://": shorter to read and to type, and browsers add it.
  const pairBase = pairUrl("").replace(/\/$/, "").replace(/^https?:\/\//, "");
  const pairHost = pairBase.replace(/\/pair$/, "");

  useEffect(() => {
    if (!open) return;
    listActiveEmployees()
      .then((res) => setEmployees(res.data))
      .catch(() => setEmployees([]));
  }, [open]);

  useEffect(() => {
    if (!link) return;
    QRCode.toDataURL(link, { margin: 1, width: 560, errorCorrectionLevel: "M", color: { dark: "#1A1A1A", light: "#FFFFFF" } })
      .then(setQr)
      .catch(() => setQr(""));
  }, [link]);

  useEffect(() => {
    if (step !== "waiting" || !pairing) return;
    let stopped = false;
    const tick = async () => {
      try {
        const next = await getPairing(pairing.id);
        if (stopped) return;
        if (next.status === "claimed") {
          pendingId.current = null;
          setResult(next);
          setStep("connected");
          onConnected();
        } else if (next.status === "expired" || next.status === "cancelled") {
          pendingId.current = null;
          setStep("expired");
        }
      } catch {
        return;
      }
    };
    const timer = window.setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [step, pairing, onConnected]);

  useEffect(() => {
    if (step === "waiting" && remaining === 0 && pairing) setStep("expired");
  }, [remaining, step, pairing]);

  function reset() {
    setStep("setup");
    setPairing(null);
    setResult(null);
    setQr("");
    setCopied(false);
    setError("");
    setEmployeeId("");
    setLabel("");
  }

  function close() {
    if (pendingId.current) cancelPairing(pendingId.current).catch(() => undefined);
    pendingId.current = null;
    reset();
    onOpenChange(false);
  }

  async function start(e?: FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await createPairing({ employee_id: employeeId || null, label: label.trim() || undefined });
      pendingId.current = created.id;
      setPairing(created);
      setStep("waiting");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const free = (employees ?? []).filter((e) => !e.device);
  const device = result?.device;

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className={step === "waiting" ? "sm:max-w-xl" : "sm:max-w-lg"}>
        {step === "setup" && (
          <form onSubmit={start} noValidate>
            <DialogHeader>
              <DialogTitle>{t("devices.connect")}</DialogTitle>
              <DialogDescription>
                {t("devices.connectDesc")}
              </DialogDescription>
            </DialogHeader>

            {error && (
              <p className="mt-4 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">{error}</p>
            )}

            <div className="mt-5 grid gap-2">
              <Label htmlFor="pair_employee">{t("devices.whoCarries")}</Label>
              <AppSelect
                id="pair_employee"
                value={employeeId}
                disabled={employees === null}
                onValueChange={setEmployeeId}
                options={[
                  { value: "", label: employees === null ? t("common.loading") : t("devices.later") },
                  ...free.map((e) => ({ value: e.id, label: `${e.full_name} · ${e.site_name ?? t("common.noSite")}` })),
                ]}
              />
              <p className="text-xs text-muted-foreground">{t("devices.onlyWithout")}</p>
            </div>

            <div className="mt-4 mb-6 grid gap-2">
              <Label htmlFor="pair_label">{t("devices.name")}</Label>
              <Input
                id="pair_label"
                value={label}
                maxLength={80}
                placeholder={t("devices.detected")}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? t("common.creating") : t("devices.showQr")}
              </Button>
            </DialogFooter>
          </form>
        )}

        {step === "waiting" && pairing && (
          <>
            <DialogHeader>
              <DialogTitle>{t("devices.scan")}</DialogTitle>
              <DialogDescription>
                {t("devices.pointCamera")}
                {pairing.employee ? ` ${t("devices.willBeGiven", { name: pairing.employee.full_name })}` : ""}
              </DialogDescription>
            </DialogHeader>

            <div className="grid min-w-0 gap-4">
              <div className="grid min-w-0 items-center justify-items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:justify-items-stretch sm:gap-5">
                <div className="rounded-xl border bg-white p-2.5">
                  {qr ? (
                    <img src={qr} alt={t("devices.qrFor", { link })} className="size-44 sm:size-48" />
                  ) : (
                    <Skeleton className="size-44 sm:size-48" />
                  )}
                </div>

                <div className="min-w-0 text-center sm:text-start">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t("devices.orType")}</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tracking-[0.15em] whitespace-nowrap sm:text-3xl">{pairing.code}</p>
                  <p className="mt-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">{t("devices.at")}</p>
                  <p className="mt-1 font-mono text-xs text-foreground [overflow-wrap:anywhere]">{pairBase}</p>
                </div>
              </div>

              <div className="flex min-w-0 items-center gap-2 rounded-md border bg-secondary/50 py-1.5 pe-1.5 ps-3">
                <Link2 className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex min-w-0 flex-1 font-mono text-xs" title={link}>
                  <span className="truncate">{pairHost}</span>
                  <span className="shrink-0">/pair/{pairing.code.replace("-", "")}</span>
                </span>
                <Button type="button" size="sm" variant="ghost" className="shrink-0" onClick={copyLink}>
                  <Copy />
                  {copied ? t("common.copied") : t("devices.copyLink")}
                </Button>
              </div>

              <p className="flex items-center justify-center gap-2 text-center text-sm text-muted-foreground" aria-live="polite">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-primary" />
                </span>
                {t("devices.waitingExpires")} {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
              </p>
            </div>

            <DialogFooter className="mt-2">
              <Button type="button" variant="outline" onClick={close}>
                {t("common.cancel")}
              </Button>
            </DialogFooter>
          </>
        )}

        {step === "expired" && (
          <>
            <DialogHeader>
              <DialogTitle>{t("devices.expired")}</DialogTitle>
              <DialogDescription>{t("devices.expiredDesc")}</DialogDescription>
            </DialogHeader>
            <div className="flex justify-center py-6">
              <TimerOff className="size-12 text-muted-foreground" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>
                {t("common.close")}
              </Button>
              <Button type="button" onClick={() => start()} disabled={busy}>
                <RefreshCw />
                {t("devices.newCode")}
              </Button>
            </DialogFooter>
          </>
        )}

        {step === "connected" && device && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle2 className="size-5 text-ok" />
                {t("devices.connected")}
              </DialogTitle>
              <DialogDescription>
                {device.browser?.startsWith("SITE14 app") ? t("devices.sendingApp") : t("devices.sendingBrowser")}
              </DialogDescription>
            </DialogHeader>

            <div className="my-2 flex items-center gap-4 rounded-lg border p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <DeviceIcon type={device.device_type} className="size-6" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{displayName(device)}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {DEVICE_TYPE_LABEL[device.device_type]}
                  {deviceDetails(device) ? ` · ${deviceDetails(device)}` : ""}
                </p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">{device.serial_number}</p>
              </div>
            </div>

            <p className="text-sm text-muted-foreground">
              {device.employee
                ? t("devices.assignedTo", { name: device.employee.full_name })
                : t("devices.notAssigned")}
            </p>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={reset}>
                {t("devices.connectAnother")}
              </Button>
              <Button type="button" onClick={close}>
                {t("common.done")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
