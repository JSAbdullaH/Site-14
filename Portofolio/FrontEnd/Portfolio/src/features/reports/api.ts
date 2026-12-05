import { ApiError, apiFetch, apiRaw } from "@/shared/lib/api";
import type { GeneratedReport, IssuedReport, ReportType, ReportVerification } from "./types";
import { t } from "@/i18n";

export async function generateReport(params: {
  siteId: string;
  reportType: ReportType;
  from: string;
  to: string;
}): Promise<GeneratedReport> {
  const query = new URLSearchParams({
    site_id: params.siteId,
    report_type: params.reportType,
    from: params.from,
    to: params.to,
  });

  const res = await apiRaw(`/reports?${query.toString()}`);

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      data?.error?.message || t("reports.generateError"),
      data?.error?.code,
    );
  }

  const reference = res.headers.get("X-Report-Reference") ?? "";
  return { reference, filename: `${reference || "report"}.pdf`, blob: await res.blob() };
}

export const verifyReport = (reference: string) =>
  apiFetch<ReportVerification>(`/reports/verify/${encodeURIComponent(reference)}`);

export const listIssuedReports = () =>
  apiFetch<{ data: IssuedReport[] }>("/reports/history?limit=50").then((res) => res.data);

export async function downloadIssuedReport(reference: string): Promise<Blob> {
  const res = await apiRaw(`/reports/${encodeURIComponent(reference)}/file`);
  if (!res.ok) {
    throw new ApiError(res.status, res.status === 410 ? t("reports.fileMissing") : t("errors.download"));
  }
  return res.blob();
}
