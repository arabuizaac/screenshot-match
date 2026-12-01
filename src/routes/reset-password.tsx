import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Utugi | Reset your password" },
      { name: "description", content: "Choose a new password for your Utugi account." },
      { property: "og:title", content: "Utugi | Reset your password" },
      { property: "og:description", content: "Choose a new password for your Utugi account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [complete, setComplete] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const verifyRecoveryLink = async () => {
      const hashParams = new URLSearchParams(window.location.hash.slice(1));
      if (hashParams.get("type") !== "recovery") {
        setChecking(false);
        return;
      }

      const { data, error: authError } = await supabase.auth.getUser();
      if (!active) return;
      setRecoveryReady(Boolean(data.user) && !authError);
      setChecking(false);
    };

    void verifyRecoveryLink();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Your password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      setError("We couldn’t update your password. Request a fresh reset link and try again.");
      return;
    }
    setComplete(true);
  };

  return (
    <section className="auth-page page-section reset-password-page">
      <Button className="back-button" type="button" variant="ghost" onClick={() => void navigate({ to: "/auth" })}>
        Back to sign in
      </Button>
      <div className="reset-password-wrap">
        <div className="auth-card reset-password-card">
          {checking ? (
            <p role="status">Checking your reset link…</p>
          ) : complete ? (
            <div className="reset-password-state" role="status">
              <span className="step-label">Password updated</span>
              <h1>Your account is ready.</h1>
              <p>Use your new password the next time you sign in.</p>
              <Button className="primary-button auth-submit" type="button" variant="default" onClick={() => void navigate({ to: "/auth", search: { mode: "sign-in" } })}>
                Continue to sign in
              </Button>
            </div>
          ) : recoveryReady ? (
            <>
              <div className="auth-card__heading">
                <h1>Choose a new password</h1>
                <p>Set a new password for your Utugi account.</p>
              </div>
              <form className="form-stack" onSubmit={handleSubmit} noValidate>
                <div className="field-group">
                  <Label className="field-label" htmlFor="new-password">New password</Label>
                  <Input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
                </div>
                <div className="field-group">
                  <Label className="field-label" htmlFor="confirm-new-password">Confirm new password</Label>
                  <Input id="confirm-new-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
                </div>
                {error && <div className="form-message form-message--error" role="alert">{error}</div>}
                <Button className="primary-button auth-submit" type="submit" variant="default" disabled={busy}>
                  {busy ? "Please wait…" : "Update password"}
                </Button>
              </form>
            </>
          ) : (
            <div className="reset-password-state">
              <span className="step-label">Link unavailable</span>
              <h1>This reset link has expired.</h1>
              <p>Return to sign in to request another password reset.</p>
              <Button className="primary-button auth-submit" type="button" variant="default" onClick={() => void navigate({ to: "/auth" })}>
                Return to sign in
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}