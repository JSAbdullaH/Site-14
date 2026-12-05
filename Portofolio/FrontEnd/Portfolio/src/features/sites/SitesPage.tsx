import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Map as MapIcon, MoreHorizontal, Pencil, Plus, Power, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import AppShell from "@/shared/components/AppShell";
import EmptyState from "@/shared/components/EmptyState";
import StatusBadge from "@/shared/components/StatusBadge";
import { isAdmin } from "@/shared/lib/auth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import DeactivateSiteDialog from "./components/DeactivateSiteDialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listSites, setActiveSiteId, updateSite } from "./api";
import { shiftLabel } from "./types";
import type { SiteSummary } from "./types";
import { t } from "@/i18n";

// SITE-47, SITE-48: every project site of the company, running side by side.
export default function SitesPage() {
  const navigate = useNavigate();
  const admin = isAdmin();

  const [sites, setSites] = useState<SiteSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [closing, setClosing] = useState<SiteSummary | null>(null);

  const replace = (next: SiteSummary) => setSites((prev) => prev.map((s) => (s.id === next.id ? { ...s, ...next } : s)));

  async function reactivate(site: SiteSummary) {
    setError("");
    try {
      replace(await updateSite(site.id, { is_active: true }));
      toast.success(t("sites.activeAgainShort", { name: site.name }));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    listSites()
      .then((res) => setSites(res.data))
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  function openOnMap(site: SiteSummary) {
    setActiveSiteId(site.id);
    navigate("/home");
  }

  const activeCount = sites.filter((s) => s.is_active).length;

  return (
    <AppShell
      title={t("nav.sites")}
      subtitle={
        loading
          ? t("sites.subtitle")
          : t("sites.activeCount", { count: activeCount })
      }
    >
      {error && (
        <p className="mb-5 rounded-md bg-warn-bg px-4 py-3 text-sm font-medium text-warn">
          {error}
        </p>
      )}

      {admin && sites.length > 0 && (
        <div className="mb-4 flex justify-end">
          <Button onClick={() => navigate("/sites/new")}>
            <Plus />
            {t("sites.new")}
          </Button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : sites.length === 0 ? (
        <EmptyState
          title={t("sites.none")}
          description={
            admin
              ? t("sites.noneHint")
              : t("sites.askAdmin")
          }
          action={
            admin ? (
              <Button onClick={() => navigate("/sites/new")}>{t("sites.createA")}</Button>
            ) : undefined
          }
        />
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("common.id")}</TableHead>
                <TableHead>{t("map.site")}</TableHead>
                <TableHead>{t("worker.shift")}</TableHead>
                <TableHead>{t("sites.assigned")}</TableHead>
                <TableHead>{t("sites.onSiteNow")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>

            <TableBody>
              {sites.map((site) => (
                <TableRow
                  key={site.id}
                  className={`${admin ? "cursor-pointer" : ""} ${site.is_active ? "" : "text-muted-foreground"}`}
                  onClick={admin ? () => navigate(`/sites/${site.id}`) : undefined}
                >
                  <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                    {site.display_id}
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{site.name}</span>
                    {site.client && (
                      <span className="block text-xs text-muted-foreground">
                        {site.client}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="tabular-nums">{shiftLabel(site)}</TableCell>
                  <TableCell className="tabular-nums">
                    {site.employee_count}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {site.on_site_count}
                  </TableCell>
                  <TableCell>
                    <StatusBadge tone={site.is_active ? "ok" : "neutral"}>
                      {site.is_active ? t("common.active") : t("device.health.inactive")}
                    </StatusBadge>
                  </TableCell>
                  <TableCell className="text-end" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      {site.is_active && (
                        <Button variant="ghost" size="sm" onClick={() => openOnMap(site)}>
                          <MapIcon />
                          {t("sites.openMap")}
                        </Button>
                      )}
                      {admin && (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            aria-label={t("common.actionsFor", { name: site.name })}
                            className="inline-flex size-8 items-center justify-center rounded-md hover:bg-secondary"
                          >
                            <MoreHorizontal className="size-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="min-w-48">
                            <DropdownMenuItem onClick={() => navigate(`/sites/${site.id}`)}>
                              <Pencil />
                              {t("sites.edit")}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {site.is_active ? (
                              <DropdownMenuItem variant="destructive" onClick={() => setClosing(site)}>
                                <Power />
                                {t("sites.deactivate")}
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem onClick={() => reactivate(site)}>
                                <RotateCcw />
                                {t("sites.reactivate")}
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <DeactivateSiteDialog site={closing} onClose={() => setClosing(null)} onDeactivated={replace} />

      <p className="mt-4 text-sm text-muted-foreground">
        {t("sites.zonesHint")}
      </p>
    </AppShell>
  );
}
