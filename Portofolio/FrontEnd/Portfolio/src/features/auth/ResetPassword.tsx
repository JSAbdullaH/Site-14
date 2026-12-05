import { useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import FormField from "@/shared/components/FormField";
import { apiFetch } from "@/shared/lib/api";
import { resetPasswordSchema } from "@/shared/lib/validation";
import { useFormValidation } from "@/shared/lib/useFormValidation";
import { t } from "@/i18n";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const form = useFormValidation(resetPasswordSchema);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    setConfirmError("");

    const result = form.validateAll({ token, password });
    const mismatch = password !== confirm;

    if (mismatch) setConfirmError(t("auth.mismatch"));
    if (!result.ok || mismatch) return;

    setBusy(true);
    try {
      await apiFetch("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify(result.data),
      });
      navigate("/signin", { replace: true });
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5">
        <div className="w-full max-w-md rounded-xl border bg-card p-8">
          <h1 className="mb-1 text-2xl font-semibold tracking-tight">{t("auth.linkInvalid")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("auth.needLink")}
          </p>
          <Link
            to="/forgot-password"
            className="mt-8 inline-block text-sm font-medium text-primary"
          >
            {t("auth.newLink")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-md rounded-xl border bg-card p-8">
        <h1 className="mb-1 text-2xl font-semibold tracking-tight">
          {t("auth.setNew")}
        </h1>
        <p className="mb-8 text-sm text-muted-foreground">
          {t("auth.newHint")}
        </p>

        {formError && (
          <p className="mb-5 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">
            {formError}
          </p>
        )}

        <form onSubmit={submit} noValidate>
          <FormField
            id="password"
            label={t("auth.newPassword")}
            type="password"
            hint={t("auth.min10")}
            value={password}
            error={form.errors.password}
            onChange={(e) => {
              setPassword(e.target.value);
              form.handleChange({ token, password: e.target.value });
            }}
            onBlur={() => form.handleBlur("password", { token, password })}
          />

          <FormField
            id="confirm"
            label={t("auth.confirmNew")}
            type="password"
            value={confirm}
            error={confirmError}
            onChange={(e) => {
              setConfirm(e.target.value);
              if (confirmError) setConfirmError("");
            }}
          />

          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? t("common.savingDots") : t("auth.savePassword")}
          </Button>

          <Link
            to="/signin"
            className="mt-5 inline-block text-sm font-medium text-muted-foreground hover:text-primary"
          >
            {t("auth.backSignIn")}
          </Link>
        </form>
      </div>
    </main>
  );
}
