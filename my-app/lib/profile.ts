import { supabase } from "@/lib/supabase";

// The details shown on the Account page. Text that is missing is an empty string here.
export type ProfileValues = {
  fullName: string;
  username: string;
  email: string;
  phone: string;
  address: string;
};

export type Field = keyof ProfileValues;
export type FieldErrors = Partial<Record<Field, string>>;

// The fields that are saved in the profiles table. The email is not one of them (see requestEmailChange).
export type ProfileField = Exclude<Field, "email">;

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/; // letters, digits, dot, underscore, hyphen
const PHONE_PATTERN = /^\+?[0-9 ]+$/; // digits and spaces, with an optional + at the start
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sameText = (a: string, b: string) => a.trim() === b.trim();
// Email addresses are not case sensitive, so "Ana@x.com" and "ana@x.com" are the same address.
export const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// Which fields the user changed, compared with what is saved now.
export function changedFields(next: ProfileValues, current: ProfileValues): Field[] {
  const changed: Field[] = [];
  if (!sameText(next.fullName, current.fullName)) changed.push("fullName");
  if (!sameText(next.username, current.username)) changed.push("username");
  if (!sameEmail(next.email, current.email)) changed.push("email");
  if (!sameText(next.phone, current.phone)) changed.push("phone");
  if (!sameText(next.address, current.address)) changed.push("address");
  return changed;
}

// Checks the form before anything is sent. Returns one message per wrong field (empty = all fine).
// A field the user did not change keeps its old value, so we only check its FORMAT when it changed:
// otherwise an old account (for example a phone number written with dashes) could never save anything else.
export function validateProfile(next: ProfileValues, current: ProfileValues): FieldErrors {
  const errors: FieldErrors = {};
  const changed = changedFields(next, current);

  // Full name and username must always be there.
  if (!next.fullName.trim()) errors.fullName = "Full name is required.";

  const username = next.username.trim();
  if (!username) {
    errors.username = "Username is required.";
  } else if (changed.includes("username")) {
    if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
      errors.username = `Username must be ${USERNAME_MIN} to ${USERNAME_MAX} characters.`;
    } else if (!USERNAME_PATTERN.test(username)) {
      errors.username = "Use only letters, digits, dot, underscore and hyphen.";
    }
  }

  const email = next.email.trim();
  if (!email) {
    errors.email = "Email is required.";
  } else if (changed.includes("email") && !EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  // The phone number may be left empty. If it is filled in, it must look like a phone number.
  const phone = next.phone.trim();
  if (phone && changed.includes("phone")) {
    const digits = phone.replace(/\D/g, "").length;
    if (!PHONE_PATTERN.test(phone)) {
      errors.phone = "Use digits and spaces, with an optional + at the start.";
    } else if (digits < 7 || digits > 15) {
      errors.phone = "A phone number has 7 to 15 digits.";
    }
  }

  return errors;
}

// True if the database refused because another account already has this username
// (23505 is Postgres' code for "unique violation").
export function isUsernameTaken(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && (err as { code?: unknown }).code === "23505";
}

// Saves the changed profile fields. Only the four columns below can ever be sent, and only the ones that
// changed. The role is never sent, and the security rules would refuse it anyway.
export async function updateProfileFields(next: ProfileValues, changed: ProfileField[]) {
  // Only the logged-in user's own row is changed (the security rules also check this).
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You are not logged in.");

  const columns: Record<string, string | null> = {};
  if (changed.includes("fullName")) columns.full_name = next.fullName.trim();
  if (changed.includes("username")) columns.username = next.username.trim();
  if (changed.includes("phone")) columns.phone = next.phone.trim() || null; // an empty phone is stored as "nothing"
  if (changed.includes("address")) columns.address = next.address.trim() || null;

  const { data, error } = await supabase.from("profiles").update(columns).eq("id", user.id).select("id");
  if (error) throw error;
  // The security rules do not report an error when they block a change: they just change 0 rows.
  if (!data || data.length === 0) throw new Error("Your details could not be saved.");
}

// WHY THE EMAIL IS SEPARATE: the email address is not stored in the profiles table. It belongs to the
// login account (Supabase Auth), which has its own rules: changing it sends a confirmation link to the new
// address, and the old address stays the real one until that link is opened. So it is a different request,
// it can fail on its own, and it must not be mixed into the profile update.
export async function requestEmailChange(email: string) {
  const { error } = await supabase.auth.updateUser(
    { email: email.trim() },
    { emailRedirectTo: `${window.location.origin}/auth/callback` }
  );
  if (error) throw error;
}
