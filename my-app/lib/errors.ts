// Turns any error into readable text.
// Supabase errors are plain objects with a "message", not real JavaScript Errors,
// so "err instanceof Error" alone would hide what the database actually said.
export function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object" && "message" in err && typeof err.message === "string") {
    return err.message;
  }
  return fallback;
}
