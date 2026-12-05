import { useState } from "react";
import type { FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import FormField from "@/shared/components/FormField";
import { ApiError } from "@/shared/lib/api";
import { formatSar } from "@/shared/lib/money";
import { placeOrder } from "../api";
import { cartTotals } from "../types";
import type { CartLine, Order } from "../types";
import { t } from "@/i18n";

type Props = {
  open: boolean;
  lines: CartLine[];
  vatPercent: number;
  onOpenChange: (open: boolean) => void;
  onPlaced: (order: Order) => void;
};

type Errors = Partial<Record<"shipping_address" | "contact_phone" | "form", string>>;

export default function CheckoutDialog({ open, lines, vatPercent, onOpenChange, onPlaced }: Props) {
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const totals = cartTotals(lines, vatPercent);

  function check(): Errors {
    const next: Errors = {};
    if (address.trim().length < 10) next.shipping_address = t("market.addressErr");
    if (!/^\+?[0-9 ()-]{7,30}$/.test(phone.trim())) next.contact_phone = t("market.phoneErr");
    return next;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found = check();
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const order = await placeOrder({
        items: lines.map((l) => ({ product_id: l.product.id, quantity: l.quantity })),
        shipping_address: address.trim(),
        contact_phone: phone.trim(),
        notes: notes.trim() || undefined,
      });
      setAddress("");
      setPhone("");
      setNotes("");
      onPlaced(order);
    } catch (err) {
      if (err instanceof ApiError) {
        const stock = Object.entries(err.fields).find(([k]) => k.startsWith("items."));
        setErrors({
          shipping_address: err.fields.shipping_address,
          contact_phone: err.fields.contact_phone,
          form: stock ? `${lines[Number(stock[0].split(".")[1])]?.product.name ?? t("market.aProduct")}: ${stock[1]}` : err.message,
        });
      } else {
        setErrors({ form: t("market.placeError") });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("market.place")}</DialogTitle>
          <DialogDescription>
            {t("market.checkoutDesc", { count: totals.count, total: formatSar(totals.total) })}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} noValidate>
          {errors.form && (
            <p className="mb-4 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">{errors.form}</p>
          )}

          <div className="mb-5 grid gap-2">
            <Label htmlFor="shipping_address">{t("market.address")}</Label>
            <textarea
              id="shipping_address"
              rows={3}
              value={address}
              maxLength={500}
              aria-invalid={Boolean(errors.shipping_address)}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t("market.addressPh")}
              className="rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive"
            />
            {errors.shipping_address && <p className="text-sm font-medium text-destructive">{errors.shipping_address}</p>}
          </div>

          <FormField
            id="contact_phone"
            label={t("market.phone")}
            type="tel"
            autoComplete="tel"
            placeholder="+966 5X XXX XXXX"
            value={phone}
            error={errors.contact_phone}
            onChange={(e) => setPhone(e.target.value)}
          />

          <FormField
            id="order_notes"
            label={t("market.notes")}
            value={notes}
            maxLength={500}
            placeholder={t("market.notesPh")}
            onChange={(e) => setNotes(e.target.value)}
          />

          <p className="mb-5 text-xs text-muted-foreground">
            {t("market.invoice")}
          </p>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("market.back")}
            </Button>
            <Button type="submit" disabled={busy || lines.length === 0}>
              {busy ? t("market.placing") : t("market.placeOrder", { total: formatSar(totals.total) })}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
