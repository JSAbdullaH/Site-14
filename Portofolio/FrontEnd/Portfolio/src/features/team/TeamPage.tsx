import AppShell from "@/shared/components/AppShell";
import { isAdmin } from "@/shared/lib/auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ManagersTab from "./components/ManagersTab";
import EmployeesTab from "@/features/employees/components/EmployeesTab";
import { t } from "@/i18n";

export default function TeamPage() {
  // Only a company admin can list or invite managers.
  const admin = isAdmin();

  return (
    <AppShell title={t("nav.team")} subtitle={t("team.subtitle")}>
      <Tabs defaultValue="employees">
        <TabsList className="mb-6">
          <TabsTrigger value="employees">{t("team.employees")}</TabsTrigger>
          {admin && <TabsTrigger value="managers">{t("team.managers")}</TabsTrigger>}
        </TabsList>

        <TabsContent value="employees">
          <EmployeesTab />
        </TabsContent>

        {admin && (
          <TabsContent value="managers">
            <ManagersTab />
          </TabsContent>
        )}
      </Tabs>
    </AppShell>
  );
}
