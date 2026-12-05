import { useState } from "react";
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
import { ApiError } from "@/shared/lib/api";
import { DEVICE_TYPES, DEVICE_TYPE_LABEL } from "@/shared/lib/deviceTypes";
import type { DeviceType } from "@/shared/lib/deviceTypes";
import { registerDevices } from "../api";
import { parseSerials } from "../types";
import type { DeviceWithKey } from "../types";
import { t } from "@/i18n";
import AppSelect from "@/shared/components/AppSelect";

const MAX_BATCH = 500;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRegistered: (devices: DeviceWithKey[]) => void;
};

export default function RegisterDevicesDialog({ open, onOpenChange, onRegistered }: Props) {
  const [text, setText] = useState("");
  const [deviceType, setDeviceType] = useState<DeviceType>("tracker");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const { serials, repeated, invalid } = parseSerials(text);
  const tooMany = serials.length > MAX_BATCH;
  const ready = serials.length > 0 && invalid.length === 0 && !tooMany;

  function close() {
    setText("");
    setError("");
    setDeviceType("tracker");
    onOpenChange(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError("");
    try {
      const res = await registerDevices(serials, deviceType);
      setText("");
      onOpenChange(false);
      onRegistered(res.data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.fields.serial_numbers ?? err.message);
      } else {
        setError(t("devices.registerError"));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("devices.register")}</DialogTitle>
          <DialogDescription>
            {t("devices.registerDesc", { n: MAX_BATCH })}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} noValidate>
          {error && (
            <p className="mb-4 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">
              {error}
            </p>
          )}

          <div className="mb-4 grid gap-2">
            <Label htmlFor="device_type">{t("devices.type")}</Label>
            <AppSelect
              id="device_type"
              value={deviceType}
              onValueChange={(v) => setDeviceType(v as DeviceType)}
              options={DEVICE_TYPES.map((d) => ({ value: d, label: DEVICE_TYPE_LABEL[d] }))}
            />
          </div>

          <div className="mb-3 grid gap-2">
            <Label htmlFor="device_serials">{t("devices.serials")}</Label>
            <textarea
              id="device_serials"
              rows={8}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setError("");
              }}
              placeholder={"GPS-0001\nGPS-0002\nGPS-0003"}
              spellCheck={false}
              className="rounded-md border border-input bg-transparent px-3 py-2 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
          </div>

          <div className="mb-6 space-y-1 text-sm">
            <p className="font-medium">
              {t("devices.toRegister", { count: serials.length })}
            </p>
            {repeated.length > 0 && (
              <p className="text-muted-foreground">
                {t("devices.listedTwice")} {repeated.join(", ")}
              </p>
            )}
            {invalid.length > 0 && (
              <p className="text-danger">
                {t("devices.fixFirst")} {invalid.slice(0, 5).map((i) => `"${i.serial}" (${i.message})`).join(", ")}
                {invalid.length > 5 && ` ${t("devices.andMore", { n: invalid.length - 5 })}`}
              </p>
            )}
            {tooMany && <p className="text-danger">{t("devices.registerMax", { n: MAX_BATCH })}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={!ready || busy}>
              {busy
                ? t("devices.registering")
                : t("devices.registerN", { count: serials.length })}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
