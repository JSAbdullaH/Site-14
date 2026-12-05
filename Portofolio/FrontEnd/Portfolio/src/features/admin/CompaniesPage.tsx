import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import EmptyState from "@/shared/components/EmptyState";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatSar } from "@/shared/lib/money";
import AdminShell from "./components/AdminShell";
import { listCompanies } from "./api";
import type { AdminCompany } from "./types";
import { t, dateLocale } from "@/i18n";

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<AdminCompany[] | null>(null);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const t = window.setTimeout(() => {
      listCompanies({ search: search.trim() || undefined })
        .then((res) => {
          setCompanies(res.data);
          setTotal(res.total);
          setError("");
        })
        .catch((err: Error) => setError(err.message));
    }, search ? 250 : 0);
    return () => window.clearTimeout(t);
  }, [search]);

  return (
    <AdminShell title={t("admin.companies")} subtitle={t("admin.companiesUsing", { count: total })}>
      {error && <p className="mb-5 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">{error}</p>}
      <Input placeholder={t("admin.searchCompanies")} value={search} onChange={(e) => setSearch(e.target.value)} className="mb-4 w-64" />

      {companies === null ? (
        <Skeleton className="h-48 w-full" />
      ) : companies.length === 0 ? (
        <EmptyState title={t("admin.noCompanies")} />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("admin.company")}</TableHead>
                <TableHead>{t("admin.owner")}</TableHead>
                <TableHead>{t("nav.team")}</TableHead>
                <TableHead>{t("nav.sites")}</TableHead>
                <TableHead>{t("nav.devices")}</TableHead>
                <TableHead>{t("admin.orders")}</TableHead>
                <TableHead>{t("admin.spent")}</TableHead>
                <TableHead>{t("admin.joined")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {companies.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <p className="font-medium">{c.name}</p>
                    {c.commercial_registration && <p className="text-xs text-muted-foreground">CR {c.commercial_registration}</p>}
                  </TableCell>
                  <TableCell>
                    {c.owner ? (
                      <>
                        <p>{c.owner.full_name}</p>
                        <p className="text-xs text-muted-foreground">{c.owner.email}</p>
                      </>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {t("admin.nUsers", { n: c.users })}
                    <span className="block text-xs text-muted-foreground">{t("admin.nEmployees", { n: c.employees })}</span>
                  </TableCell>
                  <TableCell className="tabular-nums">{c.sites}</TableCell>
                  <TableCell className="tabular-nums">
                    <Link to={`/admin/devices?company=${c.id}`} className="hover:underline">
                      {c.devices}
                    </Link>
                    <span className="block text-xs text-ok">{t("admin.nOnline", { n: c.devices_online })}</span>
                  </TableCell>
                  <TableCell className="tabular-nums">{c.orders}</TableCell>
                  <TableCell className="tabular-nums">{formatSar(c.spent_halalas)}</TableCell>
                  <TableCell className="text-muted-foreground">{new Date(c.created_at).toLocaleDateString(dateLocale())}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </AdminShell>
  );
}
