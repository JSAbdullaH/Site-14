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
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import FormField from "@/shared/components/FormField";
import { inviteSchema } from "@/shared/lib/validation";
import { useFormValidation } from "@/shared/lib/useFormValidation";
import { inviteUser } from "../api";
import type { Role } from "../types";
import { t } from "@/i18n";
import AppSelect from "@/shared/components/AppSelect";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInvited: () => void;
};

export default function InviteDialog({ open, onOpenChange, onInvited }: Props) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("site_manager");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const form = useFormValidation(inviteSchema);

  const values = { full_name: fullName, email, role };

  function reset() {
    setFullName("");
    setEmail("");
    setRole("site_manager");
    setFormError("");
    form.reset();
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const result = form.validateAll(values);
    if (!result.ok) return;

    setBusy(true);
    try {
      await inviteUser(result.data);
      reset();
      onOpenChange(false);
      onInvited();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("team.invite")}</DialogTitle>
          <DialogDescription>
            {t("team.inviteDesc")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} noValidate>
          {formError && (
            <p className="mb-4 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">
              {formError}
            </p>
          )}

          <FormField
            id="invite_full_name"
            label={t("common.fullName")}
            value={fullName}
            error={form.errors.full_name}
            onChange={(e) => {
              setFullName(e.target.value);
              form.handleChange({ ...values, full_name: e.target.value });
            }}
            onBlur={() => form.handleBlur("full_name", values)}
          />

          <FormField
            id="invite_email"
            label={t("common.email")}
            type="email"
            value={email}
            error={form.errors.email}
            onChange={(e) => {
              setEmail(e.target.value);
              form.handleChange({ ...values, email: e.target.value });
            }}
            onBlur={() => form.handleBlur("email", values)}
          />

          <div className="mb-5 grid gap-2">
            <Label htmlFor="invite_role">{t("common.role")}</Label>
            <AppSelect
              id="invite_role"
              value={role}
              onValueChange={(v) => setRole(v as Role)}
              options={[
                { value: "site_manager", label: t("roles.site_manager") },
                { value: "company_admin", label: t("roles.company_admin") },
              ]}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset();
                onOpenChange(false);
              }}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? t("common.sending") : t("team.send")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
