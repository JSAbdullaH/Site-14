import { useCallback, useEffect, useState } from "react";
import { MoreHorizontal, ShieldCheck } from "lucide-react";
import EmptyState from "@/shared/components/EmptyState";
import ConfirmDialog from "@/shared/components/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getPlatformAdmin } from "@/shared/lib/platformAuth";
import AdminShell from "./components/AdminShell";
import { listPlatformUsers, updatePlatformUser } from "./api";
import type { PlatformUser } from "./types";
import { t, dateLocale } from "@/i18n";

type Change = { user: PlatformUser; body: Parameters<typeof updatePlatformUser>[1] };

const ROLE = { company_admin: t("roles.company_admin"), site_manager: t("roles.site_manager") } as const;

function describe({ user: u, body }: Change) {
  if (body.is_platform_admin === true)
    return {
      title: t("admin.giveOwner", { name: u.full_name }),
      description: t("admin.giveDesc"),
      confirmLabel: t("admin.give"),
    };
  if (body.is_platform_admin === false)
    return {
      title: t("admin.takeOwner", { name: u.full_name }),
      description: t("admin.takeDesc"),
      confirmLabel: t("admin.take"),
    };
  if (body.is_active === false)
    return {
      title: `Deactivate ${u.full_name}?`,
      description: t("admin.signedOutDesc", { company: u.company.name }),
      details: u.is_platform_admin ? [t("admin.alsoLose")] : undefined,
      confirmLabel: t("common.deactivate"),
    };
  if (body.is_active === true)
    return { title: t("admin.reactivateQ", { name: u.full_name }), description: t("admin.canSignIn"), confirmLabel: t("common.reactivate"), tone: "default" as const };
  const role = body.role ? ROLE[body.role] : "";
  return {
    title: t("admin.makeRoleQ", { name: u.full_name, role: role.toLowerCase() }),
    description: t("admin.roleSignOut"),
    confirmLabel: t("admin.makeRole", { role: role.toLowerCase() }),
    tone: "default" as const,
  };
}

export default function UsersPage() {
  const me = getPlatformAdmin();
  const [users, setUsers] = useState<PlatformUser[] | null>(null);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [staffOnly, setStaffOnly] = useState(false);
  const [error, setError] = useState("");
  const [change, setChange] = useState<Change | null>(null);

  const load = useCallback(
    () =>
      listPlatformUsers({ search: search.trim() || undefined, platform_admin: staffOnly ? true : undefined })
        .then((res) => {
          setUsers(res.data);
          setTotal(res.total);
          setError("");
        })
        .catch((err: Error) => setError(err.message)),
    [search, staffOnly],
  );

  useEffect(() => {
    const t = window.setTimeout(load, search ? 250 : 0);
    return () => window.clearTimeout(t);
  }, [load, search]);

  const confirm = change ? describe(change) : null;

  return (
    <AdminShell title={t("admin.users")} subtitle={t("admin.usersAcross", { count: total })}>
      {error && <p className="mb-5 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">{error}</p>}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input placeholder={t("admin.searchUsers")} value={search} onChange={(e) => setSearch(e.target.value)} className="w-72" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={staffOnly} onChange={(e) => setStaffOnly(e.target.checked)} />
          {t("admin.onlyOwner")}
        </label>
      </div>

      {users === null ? (
        <Skeleton className="h-48 w-full" />
      ) : users.length === 0 ? (
        <EmptyState title={t("admin.noUsers")} />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("admin.user")}</TableHead>
                <TableHead>{t("admin.company")}</TableHead>
                <TableHead>{t("common.role")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead>{t("admin.joined")}</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">{t("common.actions")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => {
                const self = me?.kind === "user" && me.id === u.id;
                return (
                  <TableRow key={u.id} className={u.is_active || u.invitation_pending ? "" : "opacity-60"}>
                    <TableCell>
                      <p className="flex items-center gap-1.5 font-medium">
                        {u.full_name}
                        {u.is_platform_admin && (
                          <span title={t("admin.ownerAccess")} className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
                            <ShieldCheck className="size-3" />
                            SITE14
                          </span>
                        )}
                        {self && <span className="text-xs text-muted-foreground">(you)</span>}
                      </p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </TableCell>
                    <TableCell>{u.company.name}</TableCell>
                    <TableCell>{ROLE[u.role]}</TableCell>
                    <TableCell>
                      {u.invitation_pending ? (
                        <span className="text-warn">{t("admin.invited")}</span>
                      ) : u.is_active ? (
                        <span className="text-ok">{t("common.active")}</span>
                      ) : (
                        <span className="text-muted-foreground">{t("device.health.inactive")}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{new Date(u.created_at).toLocaleDateString(dateLocale())}</TableCell>
                    <TableCell>
                      {!u.invitation_pending && (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            aria-label={t("common.actionsFor", { name: u.full_name })}
                            className="inline-flex size-8 items-center justify-center rounded-md hover:bg-secondary"
                          >
                            <MoreHorizontal className="size-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {u.is_active && !u.is_platform_admin && (
                              <DropdownMenuItem onClick={() => setChange({ user: u, body: { is_platform_admin: true } })}>
                                {t("admin.giveAccess")}
                              </DropdownMenuItem>
                            )}
                            {u.is_platform_admin && !self && (
                              <DropdownMenuItem onClick={() => setChange({ user: u, body: { is_platform_admin: false } })}>
                                {t("admin.takeAccess")}
                              </DropdownMenuItem>
                            )}
                            {u.is_active && (
                              <DropdownMenuItem
                                onClick={() =>
                                  setChange({ user: u, body: { role: u.role === "company_admin" ? "site_manager" : "company_admin" } })
                                }
                              >
                                {u.role === "company_admin" ? t("admin.makeManager") : t("admin.makeAdmin")}
                              </DropdownMenuItem>
                            )}
                            {!self && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant={u.is_active ? "destructive" : "default"}
                                  onClick={() => setChange({ user: u, body: { is_active: !u.is_active } })}
                                >
                                  {u.is_active ? t("common.deactivate") : t("common.reactivate")}
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {change && confirm && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setChange(null)}
          {...confirm}
          onConfirm={async () => {
            await updatePlatformUser(change.user.id, change.body);
            setChange(null);
            await load();
          }}
        />
      )}
    </AdminShell>
  );
}
