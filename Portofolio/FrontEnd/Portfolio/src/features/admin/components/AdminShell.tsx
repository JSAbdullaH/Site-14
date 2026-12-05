import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogoMark } from "@/shared/components/Logo";
import { ArrowLeft, Building2, Cpu, LayoutDashboard, LogOut, MapPinned, Package, ShoppingCart, Users } from "lucide-react";
import { clearPlatformSession, getPlatformAdmin } from "@/shared/lib/platformAuth";
import { flags } from "@/shared/lib/flags";
import { t } from "@/i18n";

const ALL_NAV = [
  { to: "/admin", label: t("admin.overview"), icon: LayoutDashboard, exact: true },
  { to: "/admin/orders", label: t("admin.orders"), icon: ShoppingCart, market: true },
  { to: "/admin/products", label: t("admin.products"), icon: Package, market: true },
  { to: "/admin/companies", label: t("admin.companies"), icon: Building2 },
  { to: "/admin/sites", label: t("nav.sites"), icon: MapPinned },
  { to: "/admin/users", label: t("admin.users"), icon: Users },
  { to: "/admin/devices", label: t("admin.allDevices"), icon: Cpu },
];

const NAV = ALL_NAV.filter((n) => !n.market || flags.marketplace);

type Props = { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode };

export default function AdminShell({ title, subtitle, actions, children }: Props) {
  const location = useLocation();
  const navigate = useNavigate();
  const admin = getPlatformAdmin();

  function signOut() {
    clearPlatformSession();
    navigate("/admin/signin", { replace: true });
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="flex w-60 shrink-0 flex-col bg-ink px-3 py-6 text-white">
        <div className="mb-8 px-3">
          <LogoMark size={30} label="SITE14" className="mb-2 text-white" />
          <p className="text-[11px] font-semibold tracking-[0.14em] text-white/50 uppercase">{t("admin.console")}</p>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon, exact }) => {
            const active = exact ? location.pathname === to : location.pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                aria-current={active ? "page" : undefined}
                className={`flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
                  active ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/8 hover:text-white"
                }`}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-white/10 px-3 pt-4">
          <p className="truncate text-sm font-medium">{admin?.full_name ?? t("admin.owner")}</p>
          <p className="truncate text-xs text-white/50">{admin?.email}</p>
          {admin?.kind === "user" && (
            <Link to="/home" className="mt-3 inline-flex items-center gap-2 text-sm text-white/70 hover:text-white">
              <ArrowLeft className="size-4" />
              {t("admin.backTo", { name: admin.company?.name ?? t("admin.myCompany") })}
            </Link>
          )}
          <button
            type="button"
            onClick={signOut}
            className="mt-3 inline-flex items-center gap-2 text-sm text-white/70 hover:text-white"
          >
            <LogOut className="size-4" />
            {t("common.signOut")}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-20 shrink-0 flex-wrap items-center gap-4 border-b px-8 py-4">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold">{title}</h1>
            {subtitle && <p className="truncate text-[13px] text-muted-foreground">{subtitle}</p>}
          </div>
          {actions}
        </header>
        <main className="min-w-0 flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}
