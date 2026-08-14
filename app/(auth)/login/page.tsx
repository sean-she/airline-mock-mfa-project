"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Eyebrow } from "@/components/eyebrow";
import { BrandPanel } from "@/components/auth/brand-panel";
import { DemoCredentials } from "@/components/auth/demo-credentials";
import { useSession } from "@/components/session-provider";
import { useToast } from "@/components/toast";
import { authenticate, sendMfaCode } from "@/lib/api";
import { Separator } from "@/components/ui/separator";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

/** The design's field label: smaller and more tracked than shadcn's default. */
const LABEL = "text-xs font-semibold tracking-[.06em] text-ink-soft";

export default function LoginPage() {
  const router = useRouter();
  const { beginMfa } = useSession();
  const flash = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [credentialsBad, setCredentialsBad] = useState(false);

  const emailBad = submitted && !EMAIL_RE.test(email.trim());
  const pwBad = submitted && password.length < 8;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setCredentialsBad(false);
    if (!EMAIL_RE.test(email.trim()) || password.length < 8) return;

    const account = await authenticate(email, password);
    if (!account) {
      setCredentialsBad(true);
      return;
    }
    // Issue the passcode here so /verify has one the moment it mounts.
    const { otp, expiresAt } = await sendMfaCode();
    beginMfa(account, otp, expiresAt);
    router.push("/verify");
  }

  const emailError = emailBad ? (email ? "Enter a valid email address." : "Email address is required.") : "";

  // One message for a bad email *or* a bad password — never confirm which half
  // of the pair was wrong.
  const passwordError = pwBad
    ? password
      ? "Password must be at least 8 characters."
      : "Password is required."
    : credentialsBad
      ? "Email or password is incorrect."
      : "";

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[1.02fr_1fr]">
      <BrandPanel />

      <div className="flex items-center justify-center px-10 py-14">
        <form onSubmit={onSubmit} className="flex w-full max-w-[392px] flex-col gap-[30px]">
          <div className="flex flex-col gap-2.5">
            <Eyebrow>Account login</Eyebrow>
            <h2 className="font-serif text-[40px] font-normal leading-[1.1]">Welcome back</h2>
          </div>

          <div className="flex flex-col gap-5">
            <Field className="gap-2" data-invalid={Boolean(emailError)}>
              <FieldLabel htmlFor="email" className={LABEL}>
                Email address
              </FieldLabel>
              <Input
                id="email"
                type="email"
                variant="field"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "email-error" : undefined}
                onChange={(e) => setEmail(e.target.value)}
              />
              <FieldError id="email-error">{emailError}</FieldError>
            </Field>

            <Field className="gap-2" data-invalid={Boolean(passwordError)}>
              <div className="flex items-baseline justify-between">
                <FieldLabel htmlFor="password" className={LABEL}>
                  Password
                </FieldLabel>
                <button
                  type="button"
                  onClick={() => flash("Password reset link sent to the address on file")}
                  className="text-xs text-gold-ink"
                >
                  Forgot password?
                </button>
              </div>
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                variant="field"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                aria-invalid={Boolean(passwordError)}
                aria-describedby={passwordError ? "password-error" : undefined}
                onChange={(e) => setPassword(e.target.value)}
              />
              <FieldError id="password-error">{passwordError}</FieldError>
              <label className="flex w-fit cursor-pointer items-center gap-2 text-xs text-ink-soft">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                  className="size-3.5 cursor-pointer accent-navy"
                />
                Show password
              </label>
            </Field>

            <Button type="submit" variant="navy" size="form" className="mt-1 tracking-[.03em]">
              Continue
            </Button>

            <div className="flex items-center gap-3.5">
              <Separator className="flex-1 bg-rule-hair" />
              <span className="text-[11px] tracking-[.12em] text-ink-ghost">OR</span>
              <Separator className="flex-1 bg-rule-hair" />
            </div>

            <Button
              type="button"
              variant="outlineSand"
              size="formSm"
              onClick={() => router.push("/signup")}
              className="w-full text-sm"
            >
              Create an account
            </Button>
          </div>

          <DemoCredentials
            onPick={(pickedEmail, pickedPassword) => {
              setEmail(pickedEmail);
              setPassword(pickedPassword);
              setSubmitted(false);
              setCredentialsBad(false);
            }}
          />
        </form>
      </div>
    </div>
  );
}
