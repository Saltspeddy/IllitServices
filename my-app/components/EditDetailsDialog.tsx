"use client";

import { useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import {
  changedFields,
  isUsernameTaken,
  requestEmailChange,
  sameEmail,
  updateProfileFields,
  validateProfile,
  type FieldErrors,
  type ProfileField,
  type ProfileValues,
} from "@/lib/profile";
import { errorMessage } from "@/lib/errors";

// What happened, so the page can refresh its card and say it. (The dialog may stay open if part of it failed.)
export type SaveResult = { profileSaved: boolean; emailRequestedTo: string | null };

const inputClass =
  "h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground " +
  "placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 " +
  "aria-[invalid=true]:border-red-600";

const secondaryButton =
  "inline-flex h-9 items-center justify-center rounded-lg border border-border bg-surface px-3 text-sm font-semibold " +
  "transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

// One labelled input with its error message under it.
function FieldBox({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// The "Edit details" button and the pop-up it opens. values = what is saved now.
export default function EditDetailsDialog({
  values,
  onSaved,
  onOpen,
}: {
  values: ProfileValues;
  onSaved: (result: SaveResult) => void;
  onOpen?: () => void; // called when the pop-up opens, so the page can remove its old "Details saved" message
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<ProfileValues>(values);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState(""); // an error that belongs to no single field
  const [sentNotice, setSentNotice] = useState(""); // "We sent a confirmation link..." while the pop-up is open
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null); // so we never send the same email request twice
  const [saving, setSaving] = useState(false);

  // What the user changed. An email we already asked for does not count again.
  const changed = changedFields(form, values).filter(
    (f) => !(f === "email" && emailSentTo !== null && sameEmail(emailSentTo, form.email))
  );
  const nothingChanged = changed.length === 0;

  function open() {
    // Start from what is saved now. Anything typed before was discarded when the pop-up closed.
    setForm(values);
    setErrors({});
    setFormError("");
    setSentNotice("");
    setEmailSentTo(null);
    onOpen?.();
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  function setField<K extends keyof ProfileValues>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined })); // the message goes away as soon as the user types
  }

  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving || nothingChanged) return;

    // 1. Check the form. Nothing is sent if something is wrong.
    const found = validateProfile(form, values);
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length > 0) return;

    setSaving(true);

    const profileChanged = changed.filter((f): f is ProfileField => f !== "email");
    const wantEmail = changed.includes("email");

    // 2. Two separate requests: the profile fields, and the email (see lib/profile.ts for why).
    //    allSettled waits for both and never throws, so one failing cannot hide what the other did.
    const [profileResult, emailResult] = await Promise.allSettled([
      profileChanged.length > 0 ? updateProfileFields(form, profileChanged) : Promise.resolve(),
      wantEmail ? requestEmailChange(form.email) : Promise.resolve(),
    ]);

    const nextErrors: FieldErrors = {};
    const profileSaved = profileChanged.length > 0 && profileResult.status === "fulfilled";
    const emailRequested = wantEmail && emailResult.status === "fulfilled";

    // 3. What went wrong, shown next to the right field. The user's input is kept.
    if (profileResult.status === "rejected") {
      if (isUsernameTaken(profileResult.reason)) nextErrors.username = "That username is already taken.";
      else setFormError(errorMessage(profileResult.reason, "Could not save your details."));
    }
    if (emailResult.status === "rejected") {
      nextErrors.email = errorMessage(emailResult.reason, "Could not change your email.");
    }
    setErrors(nextErrors);

    // 4. What worked.
    const newEmail = form.email.trim();
    if (emailRequested) {
      setEmailSentTo(newEmail);
      setSentNotice(`We sent a confirmation link to ${newEmail}. Your email changes after you confirm it.`);
    }
    if (profileSaved || emailRequested) {
      onSaved({ profileSaved, emailRequestedTo: emailRequested ? newEmail : null });
    }

    setSaving(false);
    // Close only if everything that was asked for worked.
    if (profileResult.status === "fulfilled" && emailResult.status === "fulfilled") close();
  }

  return (
    <>
      <button type="button" onClick={open} className={secondaryButton}>
        Edit details
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="edit-details-title"
        onClick={(e) => e.target === dialogRef.current && !saving && close()} // a click on the backdrop closes it
        onCancel={(e) => saving && e.preventDefault()} // Escape does not close it while saving
        // overflow-y-auto: on a small screen the pop-up scrolls instead of being cut off
        className="m-auto max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground backdrop:bg-black/40"
      >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 p-6">
          <h2 id="edit-details-title" className="text-xl font-bold">Edit details</h2>

          <FieldBox id="edit-fullname" label="Full name" error={errors.fullName}>
            <input
              id="edit-fullname"
              value={form.fullName}
              onChange={(e) => setField("fullName", e.target.value)}
              autoComplete="name"
              aria-invalid={!!errors.fullName}
              aria-describedby={errors.fullName ? "edit-fullname-error" : undefined}
              className={inputClass}
            />
          </FieldBox>

          <FieldBox id="edit-username" label="Username" error={errors.username}>
            <input
              id="edit-username"
              value={form.username}
              onChange={(e) => setField("username", e.target.value)}
              autoComplete="username"
              aria-invalid={!!errors.username}
              aria-describedby={errors.username ? "edit-username-error" : undefined}
              className={inputClass}
            />
          </FieldBox>

          <FieldBox
            id="edit-email"
            label="Email"
            error={errors.email}
            hint="If you change it, we send a confirmation link to the new address."
          >
            <input
              id="edit-email"
              type="email"
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
              autoComplete="email"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "edit-email-error" : undefined}
              className={inputClass}
            />
          </FieldBox>

          <FieldBox id="edit-phone" label="Phone number" error={errors.phone}>
            <input
              id="edit-phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setField("phone", e.target.value)}
              autoComplete="tel"
              placeholder="+40 700 000 000"
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? "edit-phone-error" : undefined}
              className={inputClass}
            />
          </FieldBox>

          <FieldBox id="edit-address" label="Address" error={errors.address}>
            <input
              id="edit-address"
              value={form.address}
              onChange={(e) => setField("address", e.target.value)}
              autoComplete="street-address"
              aria-invalid={!!errors.address}
              className={inputClass}
            />
          </FieldBox>

          {sentNotice && (
            <p role="status" className="text-sm font-medium text-accent">
              {sentNotice}
            </p>
          )}
          {formError && (
            <p className="text-sm text-red-600" role="alert">
              {formError}
            </p>
          )}

          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={close}
              disabled={saving}
              className="h-11 rounded-lg border border-border px-4 text-sm font-semibold hover:bg-grey-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || nothingChanged}
              className="h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
