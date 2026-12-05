import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import StatusBadge from "@/shared/components/StatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatSar } from "@/shared/lib/money";
import AdminShell from "./components/AdminShell";
import StatTile from "./components/StatTile";
import RevenueChart from "./components/RevenueChart";
import TypeBars from "./components/TypeBars";
import { getOverview } from "./api";
import { flags } from "@/shared/lib/flags";
import { ORDER_STATUS } from "./types";
import type { Overview } from "./types";
import { t } from "@/i18n";

const REFRESH_MS = 30_000;

export default function OverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = () =>
      getOverview()
        .then((d) => {
          setData(d);
          setError("");
        })
        .catch((err: Error) => setError(err.message));
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <AdminShell title={t("admin.overview")} subtitle={flags.marketplace ? t("admin.subtitleOrders") : t("admin.subtitle")}>
      {error && <p className="mb-5 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">{error}</p>}

      {!data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {flags.marketplace && (
              <>
                <StatTile label={t("admin.revenue30")} value={formatSar(data.orders.revenue_30d_halalas)} hint={t("admin.allTime", { amount: formatSar(data.orders.revenue_halalas) })} />
                <StatTile
                  label={t("admin.ordersToShip")}
                  value={data.orders.by_status.placed}
                  hint={t("admin.shippedAwaiting", { n: data.orders.by_status.shipped })}
                />
              </>
            )}
            <StatTile label={t("admin.companies")} value={data.companies.total} hint={t("admin.joinedUsers", { n: data.companies.new_30d, users: data.users.active })} />
            <StatTile
              label={t("admin.devicesOnline")}
              value={`${data.devices.online} / ${data.devices.active}`}
              hint={t("admin.employeesTracked", { n: data.employees.active })}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
            {flags.marketplace && (
              <section className="rounded-xl border bg-card p-5">
                <h2 className="font-semibold">{t("admin.revenuePerDay")}</h2>
                <p className="mb-5 text-xs text-muted-foreground">{t("admin.revenueDesc")}</p>
                <RevenueChart data={data.orders.daily} />
              </section>
            )}

            <section className="rounded-xl border bg-card p-5">
              <h2 className="font-semibold">{t("admin.byType")}</h2>
              <p className="mb-5 text-xs text-muted-foreground">
                {flags.marketplace && <>{t("admin.bought", { n: data.devices.by_source.marketplace })} · </>}{t("admin.fromBrowser", { n: data.devices.by_source.paired })} ·{" "}
                {t("admin.bySerial", { n: data.devices.by_source.registered })}
              </p>
              <TypeBars counts={data.devices.by_type} />
            </section>
          </div>

          {flags.marketplace && (
            <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
              <section className="rounded-xl border bg-card">
                <div className="flex items-center justify-between px-5 pt-5 pb-3">
                  <h2 className="font-semibold">{t("admin.recentOrders")}</h2>
                  <Link to="/admin/orders" className="text-sm font-medium text-signal hover:underline">
                    {t("admin.allOrders")}
                  </Link>
                </div>
                {data.orders.recent.length === 0 ? (
                  <p className="px-5 pb-5 text-sm text-muted-foreground">{t("admin.noOrders")}</p>
                ) : (
                  <ul className="divide-y">
                    {data.orders.recent.map((o) => (
                      <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{o.company.name}</p>
                          <p className="font-mono text-xs text-muted-foreground">{o.reference_number}</p>
                        </div>
                        <span className="text-muted-foreground">{t("admin.nDevices", { n: o.device_count })}</span>
                        <StatusBadge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</StatusBadge>
                        <span className="w-28 text-end font-medium tabular-nums">{formatSar(o.total_halalas)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-xl border bg-card p-5">
                <h2 className="font-semibold">{t("admin.lowStock")}</h2>
                {data.low_stock.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">{t("admin.stockOk")}</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {data.low_stock.map((p) => (
                      <li key={p.id} className="flex items-center gap-2 text-sm">
                        <AlertTriangle className={`size-4 ${p.stock === 0 ? "text-danger" : "text-warn"}`} />
                        <span className="flex-1 truncate">{p.name}</span>
                        <span className="font-medium tabular-nums">{p.stock === 0 ? t("admin.soldOut") : `${p.stock} left`}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <Link to="/admin/products" className="mt-4 inline-block text-sm font-medium text-signal hover:underline">
                  {t("admin.manageProducts")}
                </Link>
              </section>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
