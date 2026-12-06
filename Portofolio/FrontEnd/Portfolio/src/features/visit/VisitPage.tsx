import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import FormField from "@/shared/components/FormField";
import { ApiError, apiFetch } from "@/shared/lib/api";
import { saveToken, saveUser } from "@/shared/lib/auth";
import type { SessionUser } from "@/shared/lib/auth";
import { emailOnlySchema } from "@/shared/lib/validation";
import { useFormValidation } from "@/shared/lib/useFormValidation";

type Session = { access_token: string; user: SessionUser };

// Where the marketing QR code lands. The visitor enters their email and opens the
// demo dashboard read-only. The API refuses every change a visitor tries to make.
export default function VisitPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [formError, setFormError] = useState("");
  const [hasAccount, setHasAccount] = useState(false);
  const [busy, setBusy] = useState(false);

  const form = useFormValidation(emailOnlySchema);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    setHasAccount(false);

    const result = form.validateAll({ email });
    if (!result.ok) return;

    setBusy(true);
    try {
      const name = fullName.trim();
      const session = await apiFetch<Session>("/auth/visitor", {
        method: "POST",
        body: JSON.stringify({ ...result.data, ...(name.length >= 2 && { full_name: name }) }),
      });
      saveToken(session.access_token);
      saveUser(session.user);
      navigate("/home", { replace: true });
    } catch (err) {
      setHasAccount(err instanceof ApiError && err.code === "ACCOUNT_EXISTS");
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-md rounded-xl border bg-card p-8">
        <span className="mb-5 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
          <Eye className="size-3.5" /> View only
        </span>
        <h1 className="mb-1 text-2xl font-semibold tracking-tight">See SITE14 live</h1>
        <p className="mb-8 text-sm text-muted-foreground">
          Enter your email to open the dashboard as a manager would see it. You can look around
          everything; nothing you do changes the data.
        </p>

        {formError && (
          <p className="mb-5 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">
            {formError}{" "}
            {hasAccount && (
              <Link to="/signin" className="underline">
                Go to sign in
              </Link>
            )}
          </p>
        )}

        <form onSubmit={submit} noValidate>
          <FormField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            error={form.errors.email}
            onChange={(e) => {
              setEmail(e.target.value);
              form.handleChange({ email: e.target.value });
            }}
            onBlur={() => form.handleBlur("email", { email })}
          />
          <FormField
            id="full_name"
            label="Name (optional)"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />

          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Opening..." : "Open the dashboard"}
          </Button>

          <Link
            to="/signin"
            className="mt-5 inline-block text-sm font-medium text-muted-foreground hover:text-primary"
          >
            Have an account? Sign in
          </Link>
        </form>
      </div>
    </main>
  );
}
