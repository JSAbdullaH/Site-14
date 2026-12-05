import type { DeviceHealth, DeviceSource, DeviceType } from "@/shared/lib/deviceTypes";
import { t } from "@/i18n";

export type Paged<T> = { data: T[]; page: number; limit: number; total: number };

export type OrderStatus = "placed" | "shipped" | "delivered" | "cancelled";

export type AdminProduct = {
  id: string;
  sku: string;
  name: string;
  description: string;
  device_type: DeviceType;
  manufacturer: string | null;
  model: string | null;
  price_halalas: number;
  in_stock: boolean;
  stock: number;
  features: string[];
  image_url: string | null;
  serial_prefix: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ProductInput = {
  sku?: string;
  name: string;
  description: string;
  device_type: DeviceType;
  manufacturer: string | null;
  model: string | null;
  serial_prefix: string;
  price_halalas: number;
  stock: number;
  features: string[];
  image_url: string | null;
  is_active: boolean;
};

export type AdminOrder = {
  id: string;
  reference_number: string;
  status: OrderStatus;
  company: { id: string; name: string };
  placed_by: { id: string; full_name: string; email: string } | null;
  subtotal_halalas: number;
  vat_halalas: number;
  total_halalas: number;
  shipping_address: string;
  contact_phone: string;
  notes: string | null;
  device_count: number;
  items: {
    id: string;
    product_name: string;
    device_type: DeviceType;
    sku: string;
    quantity: number;
    unit_price_halalas: number;
    line_total_halalas: number;
    devices: { id: string; serial_number: string; assigned: boolean; connected: boolean }[];
  }[];
  shipped_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  created_at: string;
};

export type ShippedKey = { serial_number: string; device_type: DeviceType; name: string | null; api_key: string };

export type Overview = {
  companies: { total: number; new_30d: number };
  users: { active: number };
  employees: { active: number };
  devices: { active: number; online: number; by_type: Record<DeviceType, number>; by_source: Record<DeviceSource, number> };
  orders: {
    by_status: Record<OrderStatus, number>;
    revenue_halalas: number;
    revenue_30d_halalas: number;
    daily: { day: string; orders: number; revenue_halalas: number }[];
    recent: AdminOrder[];
  };
  low_stock: AdminProduct[];
};

export type AdminCompany = {
  id: string;
  name: string;
  commercial_registration: string | null;
  owner: { full_name: string; email: string } | null;
  users: number;
  employees: number;
  sites: number;
  devices: number;
  devices_online: number;
  orders: number;
  spent_halalas: number;
  created_at: string;
};

export type AdminDevice = {
  id: string;
  serial_number: string;
  device_type: DeviceType;
  source: DeviceSource;
  name: string | null;
  manufacturer: string | null;
  model: string | null;
  os: { name: string; version: string | null } | null;
  browser: string | null;
  is_active: boolean;
  health: DeviceHealth;
  battery_percent: number | null;
  last_seen_at: string | null;
  employee: { id: string; full_name: string } | null;
  company: { id: string; name: string };
  created_at: string;
};

export const ORDER_STATUS = {
  placed: { tone: "warn", label: t("order.new") },
  shipped: { tone: "info", label: t("order.shipped") },
  delivered: { tone: "ok", label: t("order.delivered") },
  cancelled: { tone: "neutral", label: t("order.cancelled") },
} as const;

export type PlatformUser = {
  id: string;
  full_name: string;
  email: string;
  role: "company_admin" | "site_manager";
  company: { id: string; name: string };
  is_active: boolean;
  is_email_verified: boolean;
  is_platform_admin: boolean;
  invitation_pending: boolean;
  created_at: string;
};

export type PlatformSite = {
  id: string;
  name: string;
  client: string | null;
  company: { id: string; name: string };
  shift_start: string;
  shift_end: string;
  is_active: boolean;
  employee_count: number;
  on_site_count: number;
  zone_count: number;
  created_at: string;
};
