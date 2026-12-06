import type { AvatarId, TeamId } from "@/shared/components/avatar";

export type EmployeeStatus = "active" | "inactive";

export type Employee = {
  id: string;
  full_name: string;
  employee_number?: string | null;
  job_category: string;
  status: EmployeeStatus;
  site_id: string | null;
  site_name?: string | null;
  device?: { id: string; serial_number: string } | null;
  consent_given_at?: string | null;
  avatar?: AvatarId | null;
  glasses?: boolean;
  team?: TeamId | null;
  /** At work right now: removing them or their device ends this shift. */
  on_shift?: boolean;
};

export type ListEmployeesResponse = {
  data: Employee[];
  page: number;
  limit: number;
  total: number;
};

export type CreateEmployeeInput = {
  full_name: string;
  job_category: string;
  employee_number?: string | null;
  site_id?: string | null;
  consent?: boolean;
  avatar?: AvatarId | null;
  glasses?: boolean;
  team?: TeamId | null;
};

// Only the fields that change are sent. null clears the number or the site.
export type UpdateEmployeeInput = {
  full_name?: string;
  job_category?: string;
  employee_number?: string | null;
  site_id?: string | null;
  consent?: boolean;
  avatar?: AvatarId | null;
  glasses?: boolean;
  team?: TeamId | null;
};

export type DeviceOption = { id: string; serial_number: string };

// --- CSV import -------------------------------------------------------

export type ImportValidRow = {
  row: number;
  full_name: string;
  employee_number: string | null;
  job_category: string;
  site_name: string | null;
};

export type ImportInvalidRow = { row: number; reason: string };

export type ImportDuplicateRow = {
  row: number;
  employee_number: string;
  reason: string;
};

export type ImportUncheckedRow = {
  row: number;
  full_name: string;
  warning: string | null;
};

export type ImportPreviewResponse = {
  total_rows: number;
  valid_rows: ImportValidRow[];
  invalid_rows: ImportInvalidRow[];
  duplicates: ImportDuplicateRow[];
  unchecked_rows: ImportUncheckedRow[];
};

export type ImportCommitResponse = {
  created: number;
  skipped: ImportDuplicateRow[];
  errors: ImportInvalidRow[];
};