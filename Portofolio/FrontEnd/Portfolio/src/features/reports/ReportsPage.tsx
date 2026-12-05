import { useEffect, useMemo, useRef, useState } from "react";
import type { DragEvent } from "react";
import { CheckCircle2, Download, ExternalLink, FileText, FileUp, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import AppShell from "@/shared/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/shared/lib/api";
import { listSites } from "@/features/sites/api";
import { downloadIssuedReport, generateReport, listIssuedReports, verifyReport } from "./api";
import type { IssuedReport, ReportType, ReportVerification } from "./types";
import { t, dateLocale } from "@/i18n";
import AppSelect from "@/shared/components/AppSelect";

type SiteOption = { id: string; name: string; display_id?: string };

const REFERENCE = /SITE14-R-\d{8}-[0-9A-F]{8}/i;

const riyadhToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });

const shiftDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000) + 1;

const niceDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString(dateLocale(), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const periodLabel = (from: string, to: string) => (from === to ? niceDate(from) : t("reports.range", { from: niceDate(from), to: niceDate(to) }));

type Preset = { id: string; label: string; range: () => { from: string; to: string } };

const PRESETS: Preset[] = [
  { id: "today", label: t("common.today"), range: () => ({ from: riyadhToday(), to: riyadhToday() }) },
  { id: "yesterday", label: t("reports.yesterday"), range: () => ({ from: shiftDays(riyadhToday(), -1), to: shiftDays(riyadhToday(), -1) }) },
  { id: "7d", label: t("reports.last7"), range: () => ({ from: shiftDays(riyadhToday(), -6), to: riyadhToday() }) },
  { id: "month", label: t("reports.thisMonth"), range: () => ({ from: `${riyadhToday().slice(0, 7)}-01`, to: riyadhToday() }) },
  {
    id: "last-month",
    label: t("reports.lastMonth"),
    range: () => {
      const firstOfThis = `${riyadhToday().slice(0, 7)}-01`;
      const lastOfPrev = shiftDays(firstOfThis, -1);
      return { from: `${lastOfPrev.slice(0, 7)}-01`, to: lastOfPrev };
    },
  },
];

// The register's type follows the period it covers, so a 30-day file is never labelled "daily".
function typeFor(from: string, to: string): ReportType {
  const days = daysBetween(from, to);
  if (days <= 1) return "daily";
  if (days <= 7) return "weekly";
  return "monthly";
}

async function sha256Hex(file: Blob) {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default function ReportsPage() {
  const today = riyadhToday();
  const [sites, setSites] = useState<SiteOption[]>([]);
  const [sitesError, setSitesError] = useState("");

  const [siteId, setSiteId] = useState("");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [issued, setIssued] = useState<IssuedReport[]>([]);
  const [issuedError, setIssuedError] = useState("");
  const [fresh, setFresh] = useState<Record<string, Blob>>({});

  const loadIssued = () =>
    listIssuedReports()
      .then((list) => {
        setIssued(list);
        setIssuedError("");
      })
      .catch((err) => setIssuedError(err instanceof ApiError ? err.message : t("reports.historyError")));

  useEffect(() => {
    loadIssued();
  }, []);

  useEffect(() => {
    listSites(true)
      .then((res) => {
        setSites(res.data.map((s) => ({ id: s.id, name: s.name, display_id: s.display_id })));
        if (res.data.length) setSiteId(res.data[0].id);
      })
      .catch((err) => setSitesError(err instanceof ApiError ? err.message : t("reports.loadSitesError")));
  }, []);

  const rangeInvalid = from > to;
  const future = to > today;
  const reportType = typeFor(from, to);
  const days = rangeInvalid ? 0 : daysBetween(from, to);
  const preset = PRESETS.find((p) => {
    const r = p.range();
    return r.from === from && r.to === to;
  });
  const canGenerate = Boolean(siteId) && !rangeInvalid && !future && !busy;
  const siteName = useMemo(() => sites.find((s) => s.id === siteId)?.name ?? "", [sites, siteId]);

  async function handleGenerate() {
    setBusy(true);
    setError("");
    try {
      const report = await generateReport({ siteId, reportType, from, to });
      setFresh((map) => ({ ...map, [report.reference]: report.blob }));
      setIssued((list) => [
        {
          reference_number: report.reference,
          report_type: reportType,
          period_start: from,
          period_end: to,
          file_size_bytes: report.blob.size,
          issued_at: new Date().toISOString(),
          issued_by: "",
          site: { id: siteId, name: siteName },
        },
        ...list.filter((r) => r.reference_number !== report.reference),
      ]);
      loadIssued();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("reports.generateError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell title={t("nav.reports")} subtitle={t("reports.subtitle")}>
      {sitesError && (
        <p className="mb-5 rounded-md bg-warn-bg px-4 py-3 text-sm font-medium text-warn">{sitesError}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <section className="rounded-xl border bg-background p-5 sm:p-6">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <FileText className="size-5" />
              </span>
              <div>
                <h2 className="text-base font-semibold">{t("reports.register")}</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {t("reports.registerDesc")}
                </p>
              </div>
            </div>

            <div className="grid gap-5">
              <div className="grid gap-2">
                <Label htmlFor="rep_site">{t("map.site")}</Label>
                <AppSelect
                  id="rep_site"
                  value={siteId}
                  onValueChange={setSiteId}
                  className="h-10"
                  options={sites.length === 0 ? [{ value: "", label: t("tasks.noSites") }] : sites.map((s) => ({ value: s.id, label: `${s.name}${s.display_id ? ` (${s.display_id})` : ""}` }))}
                />
              </div>

              <div className="grid gap-2">
                <Label>{t("reports.period")}</Label>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("reports.quick")}>
                  {PRESETS.map((p) => {
                    const on = preset?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          const r = p.range();
                          setFrom(r.from);
                          setTo(r.to);
                        }}
                        className={`h-8 rounded-full border px-3 text-[13px] font-medium transition-colors ${
                          on ? "border-transparent bg-ink text-white" : "hover:bg-secondary"
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1 grid gap-3 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label htmlFor="rep_from" className="text-xs text-muted-foreground">
                      {t("reports.from")}
                    </Label>
                    <Input id="rep_from" type="date" value={from} max={today} onChange={(e) => e.target.value && setFrom(e.target.value)} aria-invalid={rangeInvalid} />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="rep_to" className="text-xs text-muted-foreground">
                      {t("reports.to")}
                    </Label>
                    <Input id="rep_to" type="date" value={to} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} aria-invalid={rangeInvalid || future} />
                  </div>
                </div>
                {rangeInvalid ? (
                  <p className="text-sm font-medium text-destructive">{t("reports.startAfterEnd")}</p>
                ) : future ? (
                  <p className="text-sm font-medium text-destructive">{t("reports.future")}</p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium capitalize text-foreground">{reportType}</span> {t("reports.registerDays", { count: days })}
                    {to === today && ` · ${t("reports.todayProvisional")}`}
                  </p>
                )}
              </div>
            </div>

            {error && (
              <p className="mt-5 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">{error}</p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t pt-5">
              <Button size="lg" onClick={handleGenerate} disabled={!canGenerate}>
                {busy ? <Loader2 className="animate-spin" /> : <FileText />}
                {busy ? t("reports.generating") : t("reports.generate")}
              </Button>
              {siteName && !rangeInvalid && !future && (
                <span className="text-sm text-muted-foreground">
                  {siteName} · {periodLabel(from, to)}
                </span>
              )}
            </div>
          </section>

          {issuedError && <p className="rounded-md bg-warn-bg px-4 py-3 text-sm font-medium text-warn">{issuedError}</p>}

          {issued.length > 0 && (
            <section className="rounded-xl border bg-background">
              <h2 className="border-b px-5 py-3 text-sm font-semibold">{t("reports.issuedList")}</h2>
              <ul className="divide-y">
                {issued.map((r) => (
                  <IssuedRow key={r.reference_number} report={r} blob={fresh[r.reference_number]} />
                ))}
              </ul>
            </section>
          )}
        </div>

        <VerifyPanel />
      </div>
    </AppShell>
  );
}

function IssuedRow({ report, blob }: { report: IssuedReport; blob?: Blob }) {
  const [url, setUrl] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [rowError, setRowError] = useState("");
  const filename = `${report.reference_number}.pdf`;

  useEffect(() => {
    if (!blob) return;
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);

  async function fetchUrl() {
    if (url) return url;
    setLoading(true);
    setRowError("");
    try {
      const next = URL.createObjectURL(await downloadIssuedReport(report.reference_number));
      setUrl(next);
      return next;
    } catch (err) {
      setRowError(err instanceof ApiError ? err.message : t("errors.download"));
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function download() {
    const target = await fetchUrl();
    if (!target) return;
    const a = document.createElement("a");
    a.href = target;
    a.download = filename;
    a.click();
  }

  async function open() {
    const tab = url ? null : window.open("", "_blank");
    const target = await fetchUrl();
    if (!target) {
      tab?.close();
      return;
    }
    if (tab) tab.location.href = target;
    else window.open(target, "_blank", "noopener");
  }

  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-4">
      <CheckCircle2 className="size-5 shrink-0 text-ok" />
      <div className="min-w-0 flex-1">
        <p className="font-mono text-sm font-semibold">{report.reference_number}</p>
        <p className="text-sm text-muted-foreground">
          {report.site.name} · {periodLabel(report.period_start, report.period_end)}
        </p>
        <p className="text-xs text-muted-foreground">
          {new Date(report.issued_at).toLocaleString(dateLocale(), { dateStyle: "medium", timeStyle: "short" })} · {report.issued_by}
        </p>
        {rowError && <p className="mt-1 text-xs font-medium text-danger">{rowError}</p>}
      </div>
      <div className="flex w-full gap-2 ps-8 sm:w-auto sm:ps-0">
        <button
          type="button"
          onClick={download}
          disabled={loading}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
          {t("reports.download")}
        </button>
        <button
          type="button"
          onClick={open}
          disabled={loading}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium hover:bg-secondary disabled:opacity-60"
        >
          <ExternalLink className="size-4" />
          {t("reports.open")}
        </button>
      </div>
    </li>
  );
}

type FileCheck = { name: string; matches: boolean } | null;

// A reference alone only proves a report was issued; hashing the PDF in hand proves this file
// is that report, unchanged. The file never leaves the browser.
function VerifyPanel() {
  const [lookup, setLookup] = useState("");
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState("");
  const [checked, setChecked] = useState<ReportVerification | null>(null);
  const [fileCheck, setFileCheck] = useState<FileCheck>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function verify(reference: string, file?: File) {
    const ref = reference.trim().toUpperCase();
    if (!ref) return;
    setChecking(true);
    setCheckError("");
    setChecked(null);
    setFileCheck(null);
    try {
      const found = await verifyReport(ref);
      setChecked(found);
      if (file) setFileCheck({ name: file.name, matches: (await sha256Hex(file)) === found.sha256 });
    } catch (err) {
      setCheckError(err instanceof ApiError ? err.message : t("reports.checkError"));
    } finally {
      setChecking(false);
    }
  }

  async function checkFile(file: File) {
    // The issued file is named after its reference; otherwise use the one typed in.
    const ref = REFERENCE.exec(file.name)?.[0] ?? REFERENCE.exec(lookup)?.[0];
    if (!ref) {
      setCheckError(t("reports.typeRef"));
      setChecked(null);
      setFileCheck(null);
      return;
    }
    setLookup(ref.toUpperCase());
    await verify(ref, file);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) checkFile(file);
  }

  return (
    <section className="h-fit rounded-xl border bg-background p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary">
          <ShieldCheck className="size-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold">{t("reports.check")}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{t("reports.checkDesc")}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex w-full flex-col items-center gap-1.5 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors ${
          dragging ? "border-primary bg-accent/40" : "hover:bg-secondary/60"
        }`}
      >
        <FileUp className="size-6 text-muted-foreground" />
        <span className="text-sm font-medium">{t("reports.drop")}</span>
        <span className="text-xs text-muted-foreground">{t("reports.local")}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) checkFile(file);
        }}
      />

      <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {t("reports.orByRef")}
        <span className="h-px flex-1 bg-border" />
      </div>

      <div className="flex gap-2">
        <Input
          aria-label={t("reports.reference")}
          placeholder="SITE14-R-20261104-A3F91C08"
          value={lookup}
          onChange={(e) => setLookup(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && verify(lookup)}
          className="font-mono text-[13px]"
        />
        <Button type="button" variant="outline" onClick={() => verify(lookup)} disabled={checking || !lookup.trim()}>
          {checking ? <Loader2 className="animate-spin" /> : t("reports.checkBtn")}
        </Button>
      </div>

      {checkError && <p className="mt-4 rounded-md bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger">{checkError}</p>}

      {fileCheck && (
        <div
          className={`mt-4 flex gap-2.5 rounded-lg px-3 py-3 text-sm ${fileCheck.matches ? "bg-ok-bg text-ok" : "bg-danger-bg text-danger"}`}
        >
          {fileCheck.matches ? <ShieldCheck className="mt-px size-4 shrink-0" /> : <ShieldAlert className="mt-px size-4 shrink-0" />}
          <p>
            <span className="font-semibold">{fileCheck.matches ? t("reports.genuine") : t("reports.noMatch")}</span>{" "}
            {fileCheck.matches
              ? t("reports.exactMatch", { name: fileCheck.name })
              : t("reports.differs", { name: fileCheck.name })}
          </p>
        </div>
      )}

      {checked && (
        <dl className="mt-4 grid gap-2.5 rounded-lg bg-secondary/60 px-4 py-3 text-sm">
          {!fileCheck && (
            <p className="flex items-center gap-1.5 font-medium text-ok">
              <CheckCircle2 className="size-4" />
              {t("reports.wasIssued")}
            </p>
          )}
          <Row label={t("map.site")} value={checked.site} />
          <Row label={t("sites.client")} value={checked.client ?? "—"} />
          <Row label={t("reports.period")} value={periodLabel(checked.period_start, checked.period_end)} />
          <Row label={t("reports.type")} value={checked.report_type.charAt(0).toUpperCase() + checked.report_type.slice(1)} />
          <Row label={t("reports.issuedBy")} value={checked.issued_by} />
          <Row
            label={t("reports.issuedAt")}
            value={new Date(checked.issued_at).toLocaleString(dateLocale(), { dateStyle: "medium", timeStyle: "short" })}
          />
          <div className="grid gap-1 border-t pt-2.5">
            <dt className="text-muted-foreground">{t("reports.fingerprint")}</dt>
            <dd className="font-mono text-[11px] break-all">{checked.sha256}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-end font-medium">{value}</dd>
    </div>
  );
}
