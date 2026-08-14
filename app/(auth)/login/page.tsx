"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Wordmark } from "@/components/wordmark";
import { Eyebrow } from "@/components/eyebrow";
import { useSession } from "@/components/session-provider";
import { useToast } from "@/components/toast";
import { ACCOUNTS, PASSWORDS } from "@/lib/data";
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
      <div className="flex min-h-screen flex-col justify-between bg-navy px-[60px] py-14 text-paper-cream">
        <div className="flex flex-col gap-2.5">
          <Wordmark size="lg" className="text-paper-cream" />
          <div className="flex items-center gap-3">
            <div className="h-px w-[52px] bg-gold" />
            <div className="text-[10px] tracking-[.30em] text-gold">AIRWAYS</div>
          </div>
        </div>

        <div className="flex max-w-[420px] flex-col gap-[22px]">
          <h1 className="text-pretty font-serif text-[52px] font-normal leading-[1.06]">
            Passenger Services Portal
          </h1>
          <p className="text-[15px] leading-[1.7] text-onnavy-muted">
            Seat assignments, booking details and add-ons for departing flights. Staff and guests sign in with the
            same credentials.
          </p>
        </div>

        {/* Replace with real cabin photography (next/image). */}
        <div className="flex flex-col gap-2.5">
          <div className="h-[180px] rounded-xl border border-paper-cream/15 bg-[repeating-linear-gradient(135deg,rgba(244,241,234,.10)_0_8px,transparent_8px_16px)]" />
          <div className="font-mono text-[10px] tracking-[.08em] text-onnavy-faint">
            [ cabin photography — drop image here ]
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center px-10 py-14">
        <form onSubmit={onSubmit} className="flex w-full max-w-[392px] flex-col gap-[30px]">
          <div className="flex flex-col gap-2.5">
            <Eyebrow>Secure sign in</Eyebrow>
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
                type="password"
                variant="field"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                aria-invalid={Boolean(passwordError)}
                aria-describedby={passwordError ? "password-error" : undefined}
                onChange={(e) => setPassword(e.target.value)}
              />
              <FieldError id="password-error">{passwordError}</FieldError>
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

          {/* Demo directory — remove once a real identity provider is wired in. */}
          <div className="flex flex-col gap-1.5 rounded-[10px] border border-rule-sand bg-paper-sand px-4 py-3.5">
            <Eyebrow className="text-[10px]">Demo credentials</Eyebrow>
            <div className="flex flex-col gap-[7px]">
              {Object.values(ACCOUNTS).map((a) => (
                <button
                  key={a.email}
                  type="button"
                  onClick={() => {
                    setEmail(a.email);
                    setPassword(PASSWORDS[a.email]);
                    setSubmitted(false);
                    setCredentialsBad(false);
                  }}
                  className="flex flex-col gap-px text-left hover:opacity-70"
                >
                  <div className="flex items-center justify-between gap-3.5">
                    <span className="font-mono text-[11px] text-ink-soft">{a.email}</span>
                    <span className="whitespace-nowrap text-[10.5px] tracking-[.04em] text-ink-faint">
                      {a.role === "admin" ? "admin" : "passenger"} ·{" "}
                      {a.mfa === "sms" ? "text OTP" : a.mfa === "email" ? "email code" : "authenticator"}
                    </span>
                  </div>
                  <span className="font-mono text-[10.5px] text-ink-fainter">{PASSWORDS[a.email]}</span>
                </button>
              ))}
              <p className="pt-0.5 font-mono text-[10.5px] text-ink-fainter">tap a row to fill</p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
