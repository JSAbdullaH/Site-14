import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, MapPinned, Plus } from "lucide-react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Select, SelectContent, SelectItem } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { isAdmin } from "@/shared/lib/auth";
import AppShell from "@/shared/components/AppShell";
import LiveMap from "./components/LiveMap";
import { GLASS } from "./components/format";
import { getActiveSiteId, setActiveSiteId } from "@/features/sites/api";
import { listSites } from "./api";
import type { SiteOption } from "./types";
import { t } from "@/i18n";

export default function MapPage() {
  const [sites, setSites] = useState<SiteOption[] | null>(null);
  const [siteId, setSiteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listSites()
      .then((list) => {
        setSites(list);
        const saved = getActiveSiteId();
        setSiteId(list.find((s) => s.id === saved)?.id ?? list[0]?.id ?? null);
      })
      .catch((err: Error) => {
        setSites([]);
        setError(t("errors.loadSites", { msg: err.message }));
      });
  }, []);

  function choose(id: string) {
    setSiteId(id);
    setActiveSiteId(id);
  }

  const site = sites?.find((s) => s.id === siteId);

  const notice: ReactNode =
    error ?? (sites === null ? t("map.loadingSites") : !siteId ? <NoZoneCard /> : null);

  const switcher =
    sites && sites.length > 1 ? (
      <Select value={siteId ?? ""} onValueChange={(v) => v && choose(String(v))}>
        <SelectPrimitive.Trigger
          aria-label={t("map.site")}
          className={`relative inline-flex h-9 cursor-pointer items-center gap-2 rounded-full pe-8 ps-3 text-[13px] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${GLASS}`}
        >
          <MapPinned className="size-4 text-primary" />
          <span className="max-w-[7.5rem] truncate sm:max-w-[12rem]">{site?.name ?? t("map.chooseSite")}</span>
          <ChevronDown className="pointer-events-none absolute end-2.5 size-4 text-muted-foreground" />
        </SelectPrimitive.Trigger>
        <SelectContent alignItemWithTrigger={false} align="start" className="min-w-48">
          {sites.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.display_id ? `${s.name} (${s.display_id})` : s.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    ) : null;

  return (
    <AppShell title={t("map.title")} subtitle={site ? site.name : undefined}>
      <LiveMap key={siteId ?? "none"} siteId={siteId} notice={notice} siteSwitcher={switcher} />
    </AppShell>
  );
}

function NoZoneCard() {
  const navigate = useNavigate();
  const admin = isAdmin();
  return (
    <div className={`flex w-[22rem] max-w-full flex-col items-center gap-3 rounded-2xl px-6 py-7 text-center ${GLASS} animate-in fade-in zoom-in-95`}>
      <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <MapPinned className="size-6" />
      </span>
      <div className="space-y-1">
        <p className="text-base font-semibold">{t("map.noZone")}</p>
        <p className="text-sm text-muted-foreground">
          {admin
            ? t("map.noZoneAdmin")
            : t("map.noZoneAsk")}
        </p>
      </div>
      {admin && (
        <Button className="mt-1" onClick={() => navigate("/sites/new")}>
          <Plus className="size-4" />
          {t("map.createSite")}
        </Button>
      )}
    </div>
  );
}
