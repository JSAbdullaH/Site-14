import { toast } from "sonner";
import ConfirmDialog from "@/shared/components/ConfirmDialog";
import { deactivateSite } from "../api";
import type { SiteSummary } from "../types";
import { t } from "@/i18n";

type Props = {
  site: SiteSummary | null;
  onClose: () => void;
  onDeactivated: (site: SiteSummary) => void;
};

// Sites are deactivated, never deleted: their shifts, tasks and issued reports point at them.
export default function DeactivateSiteDialog({ site, onClose, onDeactivated }: Props) {
  // The server refuses these two cases; say so before the click instead of after it.
  const blockedReason = !site
    ? undefined
    : site.on_site_count > 0
      ? t("sites.blockedWorkers", { count: site.on_site_count })
      : site.employee_count > 0
        ? t("sites.blockedEmployees", { count: site.employee_count })
        : undefined;

  async function deactivate() {
    if (!site) return;
    await deactivateSite(site.id);
    toast.success(t("sites.deactivatedToast", { name: site.name }), { description: t("sites.deactKeep") });
    onDeactivated({ ...site, is_active: false });
  }

  return (
    <ConfirmDialog
      open={site !== null}
      onOpenChange={(open) => !open && onClose()}
      title={t("sites.deactivateQ", { name: site?.name ?? t("sites.thisSite") })}
      description={t("sites.deactDesc")}
      details={[
        t("sites.deactKeepAll"),
        t("sites.deactReports"),
        t("sites.deactReactivate"),
      ]}
      confirmLabel={t("sites.deactivate")}
      blockedReason={blockedReason}
      onConfirm={deactivate}
    />
  );
}
