import { Link, useNavigate } from "react-router-dom";
import { History, MoreHorizontal, Pencil, Smartphone, UserMinus } from "lucide-react";
import StatusBadge from "@/shared/components/StatusBadge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Employee } from "../types";
import { t } from "@/i18n";

type Props = {
  employees: Employee[];
  // Only an admin edits employees or hands out devices.
  canEdit?: boolean;
  onEdit?: (employee: Employee) => void;
  onDevice?: (employee: Employee) => void;
  onRemove?: (employee: Employee) => void;
  selected?: Set<string>;
  onToggle?: (id: string) => void;
  onToggleAll?: () => void;
};

export default function EmployeeTable({
  employees,
  canEdit = false,
  onEdit,
  onDevice,
  onRemove,
  selected,
  onToggle,
  onToggleAll,
}: Props) {
  const navigate = useNavigate();
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            {selected && (
              <TableHead className="w-10">
                <input
                  type="checkbox"
                  className="size-4 accent-signal"
                  checked={employees.length > 0 && employees.every((e) => selected.has(e.id))}
                  onChange={onToggleAll}
                  aria-label={t("common.selectAll")}
                />
              </TableHead>
            )}
            <TableHead className="text-start">{t("common.id")}</TableHead>
            <TableHead className="text-start">{t("common.name")}</TableHead>
            <TableHead>{t("worker.job")}</TableHead>
            <TableHead>{t("map.site")}</TableHead>
            <TableHead>{t("worker.device")}</TableHead>
            <TableHead>{t("common.status")}</TableHead>
            {canEdit && <TableHead className="w-12"><span className="sr-only">{t("common.actions")}</span></TableHead>}
          </TableRow>
        </TableHeader>

        <TableBody>
          {employees.map((e) => {
            const active = e.status === "active";
            return (
            <TableRow key={e.id} className={active ? undefined : "text-muted-foreground"}>
              {selected && (
                <TableCell>
                  {active && (
                    <input
                      type="checkbox"
                      className="size-4 accent-signal"
                      checked={selected.has(e.id)}
                      onChange={() => onToggle?.(e.id)}
                      aria-label={`Select ${e.full_name}`}
                    />
                  )}
                </TableCell>
              )}
              <TableCell className="text-start font-mono text-xs whitespace-nowrap text-muted-foreground">
                {e.display_id}
              </TableCell>

              <TableCell className="text-start font-medium">
                {/* name -> History page */}
                <Link to={`/history?employee=${e.id}`} className="hover:text-signal hover:underline">
                  {e.full_name}
                </Link>
              </TableCell>

              <TableCell className="text-muted-foreground">
                {e.job_category}
              </TableCell>

              <TableCell className="text-muted-foreground">
                {e.site_name ?? t("emp.unassigned")}
              </TableCell>

              <TableCell>
                {!active ? (
                  <span className="text-muted-foreground">&mdash;</span>
                ) : e.device ? (
                  <span className="font-mono text-xs">{e.device.serial_number}</span>
                ) : canEdit ? (
                  <button
                    type="button"
                    onClick={() => onDevice?.(e)}
                    className="text-sm font-medium text-signal hover:underline"
                  >
                    {t("emp.addDevice")}
                  </button>
                ) : (
                  <StatusBadge tone="warn">{t("status.noDevice")}</StatusBadge>
                )}
              </TableCell>

              <TableCell>
                <StatusBadge tone={active ? "ok" : "neutral"}>{active ? t("common.active") : t("emp.removed")}</StatusBadge>
              </TableCell>

              {canEdit && (
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger className="inline-flex size-8 items-center justify-center rounded-md hover:bg-secondary">
                      <MoreHorizontal className="size-4" />
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end" className="min-w-52">
                      {active && (
                        <>
                          <DropdownMenuItem onClick={() => onEdit?.(e)}>
                            <Pencil />
                            {t("emp.edit")}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onDevice?.(e)}>
                            <Smartphone />
                            {e.device ? t("emp.changeDevice") : t("emp.addDevice")}
                          </DropdownMenuItem>
                        </>
                      )}
                      <DropdownMenuItem onClick={() => navigate(`/history?employee=${e.id}`)}>
                        <History />
                        {t("emp.history")}
                      </DropdownMenuItem>
                      {active && onRemove && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onClick={() => onRemove(e)}>
                            <UserMinus />
                            {t("emp.remove")}
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              )}
            </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
