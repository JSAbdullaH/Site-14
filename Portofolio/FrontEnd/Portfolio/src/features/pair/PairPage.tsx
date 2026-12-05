import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Building2, CheckCircle2, Loader2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import DeviceIcon from "@/shared/components/DeviceIcon";
import { DEVICE_TYPE_LABEL } from "@/shared/lib/deviceTypes";
import type { DeviceType } from "@/shared/lib/deviceTypes";
import { ApiError } from "@/shared/lib/api";
import PairLayout from "./components/PairLayout";
import GetAppCard from "./components/GetAppCard";
import { claimPairing, disconnectDevice, forgetStoredDevice, loadStoredDevice, lookupPairing, saveStoredDevice } from "./api";
import { detectThisDevice } from "./detect";
import { detectPlatform } from "./geolocation";
import type { DetectedDevice, PairingInfo } from "./types";
import { t } from "@/i18n";

const clean = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
const pretty = (code: string) => (code.length > 4 ? `${code.slice(0, 4)}-${code.slice(4)}` : code);

export default function PairPage() {
  const params = useParams();
  const navigate = useNavigate();
  const [stored, setStored] = useState(() => loadStoredDevice());
  const [code, setCode] = useState(() => clean(params.code ?? ""));
  const [info, setInfo] = useState<PairingInfo | null>(null);
  const [detected, setDetected] = useState<DetectedDevice | null>(null);
  const [deviceType, setDeviceType] = useState<DeviceType | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsApp] = useState(() => detectPlatform() === "ios");

  useEffect(() => {
    detectThisDevice().then((d) => {
      setDetected(d);
      setDeviceType(d.guess);
    });
  }, []);

  async function check(value: string) {
    setBusy(true);
    setError("");
    try {
      setInfo(await lookupPairing(value));
    } catch (err) {
      setInfo(null);
      setError(err instanceof ApiError ? err.message : t("pair.checkError"));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const initial = clean(params.code ?? "");
    if (initial.length === 8 && !stored && !needsApp) check(initial);
  }, [params.code, stored, needsApp]);

  function submitCode(e: FormEvent) {
    e.preventDefault();
    if (code.length === 8) check(code);
    else setError(t("pair.enter8"));
  }

  async function connect() {
    if (!detected || !deviceType) return;
    setBusy(true);
    setError("");
    try {
      const fresh = await detectThisDevice();
      const res = await claimPairing(code, {
        device_type: deviceType,
        name: name.trim() || undefined,
        model: fresh.model,
        platform_version: fresh.platform_version,
        touch_points: fresh.touch_points,
        has_battery: deviceType === "laptop" ? true : fresh.has_battery,
        battery_percent: fresh.battery_percent,
      });
      const saved = saveStoredDevice({
        serial_number: res.serial_number,
        api_key: res.api_key,
        company_name: res.company_name,
        name: res.device.name || DEVICE_TYPE_LABEL[res.device.device_type],
        device_type: res.device.device_type,
      });
      if (!saved) {
        setError(t("pair.storage"));
        return;
      }
      navigate("/tracker", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("pair.connectError"));
    } finally {
      setBusy(false);
    }
  }

  if (needsApp && !stored) {
    return (
      <PairLayout>
        <h1 className="text-2xl font-semibold tracking-tight">{t("pair.iphone")}</h1>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">{t("pair.uses")}</p>
        <GetAppCard code={code} />
      </PairLayout>
    );
  }

  if (stored) {
    return (
      <PairLayout>
        <div className="rounded-xl border bg-background p-6 text-center">
          <CheckCircle2 className="mx-auto size-10 text-ok" />
          <h1 className="mt-3 text-xl font-semibold">{t("pair.already")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("pair.connectedAs", { type: DEVICE_TYPE_LABEL[stored.device_type].toLowerCase(), company: stored.company_name })}{" "}
            <span className="font-mono">{stored.serial_number}</span>.
          </p>
          <div className="mt-6 grid gap-2">
            <Link
              to="/tracker"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-primary text-sm font-medium text-primary-foreground"
            >
              {t("pair.openTracker")}
            </Link>
            <Button
              variant="ghost"
              onClick={() => {
                if (!window.confirm(t("pair.disconnectConfirm"))) return;
                disconnectDevice(stored).catch(() => {});
                forgetStoredDevice();
                setStored(null);
              }}
            >
              {t("pair.different")}
            </Button>
          </div>
        </div>
      </PairLayout>
    );
  }

  return (
    <PairLayout>
      <h1 className="text-2xl font-semibold tracking-tight">{t("pair.connect")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("pair.usesLong")}
      </p>

      {error && (
        <p role="alert" className="mt-5 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}

      {!info ? (
        <form onSubmit={submitCode} className="mt-6 rounded-xl border bg-background p-5" noValidate>
          <Label htmlFor="pair_code">{t("pair.code")}</Label>
          <Input
            id="pair_code"
            value={pretty(code)}
            onChange={(e) => {
              setCode(clean(e.target.value));
              setError("");
            }}
            placeholder="XXXX-XXXX"
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            inputMode="text"
            className="mt-2 h-12 text-center font-mono text-2xl tracking-[0.2em]"
          />
          <p className="mt-2 text-xs text-muted-foreground">{t("pair.codeHint")}</p>
          <Button type="submit" className="mt-5 h-10 w-full" disabled={busy || code.length !== 8}>
            {busy ? <Loader2 className="animate-spin" /> : null}
            {t("common.continue")}
          </Button>
        </form>
      ) : (
        <div className="mt-6 space-y-4">
          <div className="rounded-xl border bg-background p-5">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t("pair.connectingTo")}</p>
            <p className="mt-2 flex items-center gap-2 text-lg font-semibold">
              <Building2 className="size-5 text-muted-foreground" />
              {info.company_name}
            </p>
            {info.employee && (
              <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                <UserRound className="size-4" />
                {t("pair.carriedBy", { name: info.employee.full_name })}
              </p>
            )}
          </div>

          <div className="rounded-xl border bg-background p-5">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t("pair.detected")}</p>
            {!detected || !deviceType ? (
              <Skeleton className="mt-3 h-14 w-full" />
            ) : (
              <>
                <div className="mt-3 flex items-center gap-3">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <DeviceIcon type={deviceType} className="size-6" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold">{DEVICE_TYPE_LABEL[deviceType]}</p>
                    <p className="truncate text-sm text-muted-foreground">{detected.summary || t("pair.browserDevice")}</p>
                  </div>
                </div>

                {detected.choices.length > 1 && (
                  <fieldset className="mt-4">
                    <legend className="mb-2 text-sm font-medium">{t("pair.right")}</legend>
                    <div className="flex flex-wrap gap-2">
                      {detected.choices.map((t) => (
                        <button
                          key={t}
                          type="button"
                          aria-pressed={deviceType === t}
                          onClick={() => setDeviceType(t)}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium ${
                            deviceType === t ? "border-primary bg-accent text-accent-foreground" : "hover:bg-secondary"
                          }`}
                        >
                          <DeviceIcon type={t} className="size-4" />
                          {DEVICE_TYPE_LABEL[t]}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}

                {!info.label && (
                  <div className="mt-4 grid gap-2">
                    <Label htmlFor="device_name">{t("pair.nameOpt")}</Label>
                    <Input
                      id="device_name"
                      value={name}
                      maxLength={80}
                      placeholder={t("pair.namePh")}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                )}
              </>
            )}
          </div>

          {!window.isSecureContext && (
            <p className="rounded-md bg-warn-bg px-4 py-3 text-sm text-warn">
              {t("pair.insecure")}
            </p>
          )}

          <Button className="h-11 w-full" onClick={connect} disabled={busy || !detected}>
            {busy ? <Loader2 className="animate-spin" /> : null}
            {t("pair.connectDevice")}
          </Button>
          <button
            type="button"
            className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
            onClick={() => {
              setInfo(null);
              setCode("");
              navigate("/pair", { replace: true });
            }}
          >
            {t("pair.otherCode")}
          </button>
        </div>
      )}
    </PairLayout>
  );
}
