"use client";

import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Panel } from "@/components/panel";
import { Wordmark } from "@/components/wordmark";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

/** The design's field label: smaller and more tracked than shadcn's default. */
const LABEL = "text-xs font-semibold tracking-[.06em] text-ink-soft";

type FieldId = "first" | "last" | "email" | "password" | "confirm" | "mobile";

const FIELDS: Array<{
  id: FieldId;
  label: string;
  placeholder: string;
  /** Columns this field takes in the two-up grid. */
  span: 1 | 2;
  type: string;
  autoComplete: string;
}> = [
  { id: "first", label: "First name", placeholder: "Jane", span: 1, type: "text", autoComplete: "given-name" },
  { id: "last", label: "Last name", placeholder: "Doe", span: 1, type: "text", autoComplete: "family-name" },
  {
    id: "email",
    label: "Email address",
    placeholder: "name@example.com",
    span: 2,
    type: "email",
    autoComplete: "email",
  },
  {
    id: "password",
    label: "Password",
    placeholder: "••••••••",
    span: 1,
    type: "password",
    autoComplete: "new-password",
  },
  {
    id: "confirm",
    label: "Confirm password",
    placeholder: "••••••••",
    span: 1,
    type: "password",
    autoComplete: "new-password",
  },
  {
    id: "mobile",
    label: "Mobile number (used for verification)",
    placeholder: "+1 (234) 567-8900",
    span: 2,
    type: "tel",
    autoComplete: "tel",
  },
];

const EMPTY: Record<FieldId, string> = {
  first: "",
  last: "",
  email: "",
  password: "",
  confirm: "",
  mobile: "",
};

/** Error copy follows /login: one sentence per field, naming what to fix. */
export function validate(values: Record<FieldId, string>): Partial<Record<FieldId, string>> {
  const errors: Partial<Record<FieldId, string>> = {};

  if (!values.first.trim()) errors.first = "First name is required.";
  if (!values.last.trim()) errors.last = "Last name is required.";

  if (!values.email.trim()) errors.email = "Email address is required.";
  else if (!EMAIL_RE.test(values.email.trim())) errors.email = "Enter a valid email address.";

  if (!values.password) errors.password = "Password is required.";
  else if (values.password.length < 8) errors.password = "Password must be at least 8 characters.";

  if (!values.confirm) errors.confirm = "Confirm your password.";
  else if (values.confirm !== values.password) errors.confirm = "Passwords do not match.";

  // Enough digits to be a real number, without policing country formats.
  if (!values.mobile.trim()) errors.mobile = "Mobile number is required.";
  else if (values.mobile.replace(/\D/g, "").length < 10) errors.mobile = "Enter a valid mobile number.";

  return errors;
}

export default function SignupPage() {
  const router = useRouter();
  const flash = useToast();

  const [values, setValues] = useState(EMPTY);
  const [submitted, setSubmitted] = useState(false);
  // Reveals both password fields at once — they are always checked against
  // each other, so hiding one while showing the other helps nobody.
  const [showPasswords, setShowPasswords] = useState(false);

  // Errors stay hidden until the first submit, the way /login does it.
  const errors = submitted ? validate(values) : {};

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(validate(values)).length) return;

    // The accounts in lib/data are a fixed set, so there is no registration to
    // call here yet — hand them to sign in. Replace along with the mock layer.
    flash("Registration isn't wired up in the demo — sign in with a demo account");
    router.push("/login");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-8 py-14">
      <form onSubmit={onSubmit} className="w-full max-w-[560px]">
        <Panel className="flex flex-col gap-7 px-12 py-11">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-3">
              <Wordmark className="text-sm" />
              <div className="h-px w-7 bg-gold" />
            </div>
            <h1 className="font-serif text-[38px] leading-[1.1]">Join Meridian Club</h1>
            <p className="text-sm leading-[1.6] text-ink-muted">
              Create an account to manage bookings, seats and add-ons.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-[18px]">
            {FIELDS.map((f) => {
              const error = errors[f.id] ?? "";
              const isPassword = f.type === "password";
              return (
                <Fragment key={f.id}>
                  <Field
                    className={cn("gap-2", f.span === 2 && "col-span-2")}
                    data-invalid={Boolean(error)}
                  >
                    <FieldLabel htmlFor={f.id} className={LABEL}>
                      {f.label}
                    </FieldLabel>
                    <Input
                      id={f.id}
                      type={isPassword && showPasswords ? "text" : f.type}
                      variant="field"
                      autoComplete={f.autoComplete}
                      placeholder={f.placeholder}
                      value={values[f.id]}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? `${f.id}-error` : undefined}
                      onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))}
                    />
                    <FieldError id={`${f.id}-error`}>{error}</FieldError>
                  </Field>

                  {/* Sits under the password pair rather than with the consent
                      checkbox at the foot of the form, where it reads as terms.
                      Styling matches the same toggle on /login. */}
                  {f.id === "confirm" && (
                    <label className="col-span-2 flex w-fit cursor-pointer items-center gap-2 text-xs text-ink-soft">
                      <input
                        type="checkbox"
                        checked={showPasswords}
                        onChange={(e) => setShowPasswords(e.target.checked)}
                        className="size-3.5 cursor-pointer accent-navy"
                      />
                      Show password
                    </label>
                  )}
                </Fragment>
              );
            })}
          </div>

          <label className="flex items-start gap-[11px]">
            <input type="checkbox" defaultChecked className="mt-0.5 h-4 w-4 shrink-0 accent-gold" />
            <span className="text-[12.5px] leading-[1.6] text-ink-muted">
              Enrol me in Meridian Club and send award-fare offers. I agree to the Conditions of Carriage and Privacy
              Policy.
            </span>
          </label>

          <div className="flex flex-col items-center gap-3.5">
            <Button type="submit" variant="navy" size="form" className="tracking-[.03em]">
              Create account
            </Button>
            <button
              type="button"
              onClick={() => router.push("/login")}
              className="text-[13px] text-gold-ink transition-colors hover:text-navy hover:underline"
            >
              Back to sign in
            </button>
          </div>
        </Panel>
      </form>
    </div>
  );
}
