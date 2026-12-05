import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { toast } from "sonner";
import { Building2, KeyRound, Lock, Monitor, Moon, Palette, ShieldCheck, Sun, UserRound, Languages } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslation } from "react-i18next";
import { setLanguage, t, dateLocale } from "@/i18n";
import AppShell from "@/shared/components/AppShell";
import FormField from "@/shared/components/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/shared/lib/api";
import { ROLE_DESCRIPTION, getUser, isAdmin, roleLabel, saveUser } from "@/shared/lib/auth";
import type { Role, SessionUser } from "@/shared/lib/auth";

type Me = SessionUser & { created_at?: string };

type Company = {
  id: string;
  name: string;
  commercial_registration: string | null;
  created_at?: string;
};

const sinceText = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString(dateLocale(), { year: "numeric", month: "long" }) : null;

function initials(name?: string) {
  return (name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

const fieldError = (err: unknown, field: string) => (err instanceof ApiError ? err.fields?.[field] : undefined);

// A value people can see but not change here, marked with a lock.
function LockedField({ id, label, value, hint }: { id: string; label: string; value: string; hint: string }) {
  return (
    <div className="mb-5 grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          value={value}
          readOnly
          aria-readonly="true"
          aria-describedby={`${id}_hint`}
          className="cursor-default bg-muted/50 pe-9 text-muted-foreground"
        />
        <Lock className="pointer-events-none absolute top-1/2 end-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      </div>
      <p id={`${id}_hint`} className="text-sm text-muted-foreground">
        {hint}
      </p>
    </div>
  );
}

function RoleBadge({ role }: { role?: Role | string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground">
      <ShieldCheck className="size-4" aria-hidden />
      {roleLabel(role)}
    </span>
  );
}

function Section({ icon, title, description, children }: { icon: ReactNode; title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border bg-card">
      <header className="flex items-start gap-3 border-b px-6 py-5">
        <span className="mt-0.5 text-muted-foreground">{icon}</span>
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
      </header>
      <div className="px-6 pt-6 pb-1">{children}</div>
    </section>
  );
}

function SaveBar({ dirty, busy, onReset }: { dirty: boolean; busy: boolean; onReset: () => void }) {
  return (
    <div className="-mx-6 mt-1 flex items-center justify-end gap-2 border-t bg-muted/30 px-6 py-3">
      {dirty && (
        <Button type="button" variant="ghost" onClick={onReset} disabled={busy}>
          {t("common.discard")}
        </Button>
      )}
      <Button type="submit" disabled={!dirty || busy}>
        {busy ? t("common.savingDots") : t("common.saveChanges")}
      </Button>
    </div>
  );
}

const THEMES = [
  { value: "light", label: t("account.light"), icon: Sun },
  { value: "dark", label: t("account.dark"), icon: Moon },
  { value: "system", label: t("account.system"), icon: Monitor },
] as const;

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "ar", label: "العربية" },
] as const;

export default function Account() {
  const admin = isAdmin();
  const { theme, setTheme } = useTheme();
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage === "ar" ? "ar" : "en";
  const [me, setMe] = useState<Me | null>(() => getUser());
  const [name, setName] = useState(() => getUser()?.full_name ?? "");
  const [nameError, setNameError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [company, setCompany] = useState<Company | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [cr, setCr] = useState("");
  const [companyErrors, setCompanyErrors] = useState<{ name?: string; cr?: string }>({});
  const [loadError, setLoadError] = useState("");
  const [savingCompany, setSavingCompany] = useState(false);

  const [resetSent, setResetSent] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  useEffect(() => {
    apiFetch<Me>("/users/me")
      .then((fresh) => {
        setMe(fresh);
        setName(fresh.full_name);
        saveUser({ id: fresh.id, full_name: fresh.full_name, email: fresh.email, role: fresh.role });
      })
      .catch(() => undefined);
    apiFetch<Company>("/companies/me")
      .then((c) => {
        setCompany(c);
        setCompanyName(c.name);
        setCr(c.commercial_registration ?? "");
      })
      .catch((err) => setLoadError((err as Error).message));
  }, []);

  const profileDirty = Boolean(me) && name.trim() !== me?.full_name;
  const companyDirty =
    Boolean(company) && (companyName.trim() !== company?.name || cr.trim() !== (company?.commercial_registration ?? ""));

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setNameError(t("account.nameMin"));
      return;
    }
    setSavingProfile(true);
    setNameError("");
    try {
      const updated = await apiFetch<Me>("/users/me", { method: "PATCH", body: JSON.stringify({ full_name: trimmed }) });
      setMe(updated);
      setName(updated.full_name);
      saveUser({ id: updated.id, full_name: updated.full_name, email: updated.email, role: updated.role });
      toast.success(t("account.nameSaved"));
    } catch (err) {
      setNameError(fieldError(err, "full_name") ?? (err as Error).message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function saveCompany(e: FormEvent) {
    e.preventDefault();
    if (!company) return;
    const body: Record<string, string | null> = {};
    if (companyName.trim() !== company.name) body.name = companyName.trim();
    if (cr.trim() !== (company.commercial_registration ?? "")) body.commercial_registration = cr.trim() || null;
    if (typeof body.name === "string" && body.name.length < 2) {
      setCompanyErrors({ name: t("account.companyMin") });
      return;
    }
    setSavingCompany(true);
    setCompanyErrors({});
    try {
      const updated = await apiFetch<Company>("/companies/me", { method: "PATCH", body: JSON.stringify(body) });
      setCompany(updated);
      setCompanyName(updated.name);
      setCr(updated.commercial_registration ?? "");
      toast.success(t("account.companySaved"));
    } catch (err) {
      const nameErr = fieldError(err, "name");
      const crErr = fieldError(err, "commercial_registration");
      setCompanyErrors(nameErr || crErr ? { name: nameErr, cr: crErr } : { name: (err as Error).message });
    } finally {
      setSavingCompany(false);
    }
  }

  async function sendReset() {
    if (!me?.email) return;
    setSendingReset(true);
    try {
      await apiFetch("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email: me.email }) });
    } finally {
      setResetSent(true);
      setSendingReset(false);
    }
  }

  const memberSince = sinceText(me?.created_at);

  return (
    <AppShell title={t("nav.account")} subtitle={t("account.subtitle")}>
      <div className="flex max-w-3xl flex-col gap-6">
        <section className="flex flex-col gap-4 rounded-xl border bg-card p-6 sm:flex-row sm:items-center">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-semibold text-primary-foreground">
            {initials(me?.full_name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xl font-semibold">{me?.full_name ?? t("account.yours")}</p>
            <p className="truncate text-sm text-muted-foreground">{me?.email}</p>
            {(company || memberSince) && (
              <p className="mt-1 truncate text-sm text-muted-foreground">
                {company?.name}
                {company && memberSince ? " · " : ""}
                {memberSince ? t("account.memberSince", { date: memberSince }) : ""}
              </p>
            )}
          </div>
          <div className="sm:self-start">
            <RoleBadge role={me?.role} />
          </div>
        </section>

        <Section icon={<UserRound className="size-5" />} title={t("account.profile")} description={t("account.profileDesc")}>
          <form onSubmit={saveProfile} noValidate>
            <FormField
              id="u_name"
              label={t("common.fullName")}
              value={name}
              maxLength={120}
              autoComplete="name"
              onChange={(e) => {
                setName(e.target.value);
                setNameError("");
              }}
              error={nameError}
            />
            <LockedField id="u_email" label={t("common.email")} value={me?.email ?? ""} hint={t("account.emailLocked")} />
            <LockedField
              id="u_role"
              label={t("common.role")}
              value={roleLabel(me?.role)}
              hint={`${me?.role ? `${ROLE_DESCRIPTION[me.role] ?? ""} ` : ""}${t("account.rolesHint")}`}
            />
            <SaveBar dirty={profileDirty} busy={savingProfile} onReset={() => { setName(me?.full_name ?? ""); setNameError(""); }} />
          </form>
        </Section>

        <Section
          icon={<Building2 className="size-5" />}
          title={t("account.company")}
          description={admin ? t("account.companyDesc") : t("account.onlyAdmin")}
        >
          {loadError && <p className="mb-5 rounded-md bg-warn-bg px-4 py-3 text-sm font-medium text-warn">{loadError}</p>}

          {!company && !loadError ? (
            <div className="grid gap-5 pb-5">
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
          ) : company && admin ? (
            <form onSubmit={saveCompany} noValidate>
              <FormField
                id="c_name"
                label={t("common.companyName")}
                value={companyName}
                maxLength={150}
                autoComplete="organization"
                onChange={(e) => {
                  setCompanyName(e.target.value);
                  setCompanyErrors((x) => ({ ...x, name: undefined }));
                }}
                error={companyErrors.name}
              />
              <FormField
                id="c_cr"
                label={t("common.cr")}
                value={cr}
                maxLength={50}
                placeholder={t("common.notSet")}
                inputMode="numeric"
                onChange={(e) => {
                  setCr(e.target.value);
                  setCompanyErrors((x) => ({ ...x, cr: undefined }));
                }}
                error={companyErrors.cr}
              />
              <SaveBar
                dirty={companyDirty}
                busy={savingCompany}
                onReset={() => {
                  setCompanyName(company.name);
                  setCr(company.commercial_registration ?? "");
                  setCompanyErrors({});
                }}
              />
            </form>
          ) : company ? (
            <>
              <LockedField id="c_name" label={t("common.companyName")} value={company.name} hint={t("account.askAdmin")} />
              <LockedField
                id="c_cr"
                label={t("common.cr")}
                value={company.commercial_registration ?? t("common.notSet")}
                hint={t("account.askAdmin")}
              />
            </>
          ) : null}
        </Section>

        <Section icon={<Palette className="size-5" />} title={t("account.appearance")}>
          <div className="pb-5">
            <div role="radiogroup" aria-label={t("account.theme")} className="inline-flex rounded-lg bg-secondary p-1 text-sm font-medium">
              {THEMES.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={theme === value}
                  onClick={() => setTheme(value)}
                  className={`inline-flex items-center gap-2 rounded-md px-4 py-2 transition-colors ${
                    theme === value ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="size-4" />
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-5 mb-2 text-sm font-medium">{t("settings.language")}</p>
            <div role="radiogroup" aria-label={t("settings.language")} className="inline-flex rounded-lg bg-secondary p-1 text-sm font-medium">
              {LANGUAGES.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  lang={value}
                  aria-checked={language === value}
                  onClick={() => setLanguage(value)}
                  className={`inline-flex items-center gap-2 rounded-md px-4 py-2 transition-colors ${
                    language === value ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Languages className="size-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </Section>

        <Section icon={<KeyRound className="size-5" />} title={t("common.password")} description={t("account.passwordDesc")}>
          <div className="pb-5">
            {resetSent ? (
              <p className="rounded-md bg-ok-bg px-4 py-3 text-sm text-ok">
                {t("account.ifExists")} <span className="font-medium">{me?.email}</span>{t("account.linkSent")}
              </p>
            ) : (
              <Button onClick={sendReset} disabled={sendingReset || !me?.email} variant="outline">
                {sendingReset ? t("common.sending") : t("account.sendLink")}
              </Button>
            )}
          </div>
        </Section>
      </div>
    </AppShell>
  );
}
