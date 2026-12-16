"use client";

import { useEffect, useRef, useState } from "react";
import { findUsers, setUserRole, type FoundUser, type UserRole } from "@/lib/admin";
import { errorMessage } from "@/lib/errors";

const MIN_CHARS = 2; // the database does not search for less
const DEBOUNCE_MS = 300; // wait this long after the last key before searching

const ROLE_LABEL: Record<UserRole, string> = { client: "Client", engineer: "Engineer" };

// Full class names, so Tailwind can find them.
const ROLE_STYLE: Record<UserRole, string> = {
  client: "bg-border/40 text-muted",
  engineer: "bg-accent-soft text-foreground",
};

const inputClass =
  "h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground " +
  "placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

function displayName(u: FoundUser) {
  return u.full_name || u.username || u.email;
}

// A button that opens a pop-up where the admin searches for an account and makes it an engineer.
// onChanged is called after a role was changed, so the page can reload its numbers.
export default function AddEngineerDialog({ onChanged }: { onChanged: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  // The last answer from the database, with the search it belongs to.
  const [answer, setAnswer] = useState<{ forQuery: string; users: FoundUser[]; error: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null); // the account being promoted right now
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const q = query.trim();
  const tooShort = q.length < MIN_CHARS;
  // We are "searching" from the moment the text changes until the answer for it arrives.
  const searching = !tooShort && answer?.forQuery !== q;

  // Search a moment after the admin stops typing. If they type again, the old search is forgotten,
  // so a slow, old answer can never replace a newer one.
  useEffect(() => {
    if (q.length < MIN_CHARS) return;
    let ignore = false;

    const timer = setTimeout(() => {
      findUsers(q)
        .then((users) => {
          if (!ignore) setAnswer({ forQuery: q, users, error: "" });
        })
        .catch((err) => {
          if (!ignore) setAnswer({ forQuery: q, users: [], error: errorMessage(err, "Could not search for accounts.") });
        });
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      ignore = true;
    };
  }, [q]);

  function open() {
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  // Runs every time the pop-up closes (Escape, Close button or a click outside): start fresh next time.
  function resetDialog() {
    setQuery("");
    setAnswer(null);
    setActionError("");
    setNotice("");
  }

  async function handlePromote(user: FoundUser) {
    setBusyId(user.id);
    setActionError("");
    setNotice("");
    try {
      await setUserRole(user.id, "engineer");
      // Show the new role in the list right away.
      setAnswer((prev) =>
        prev ? { ...prev, users: prev.users.map((u) => (u.id === user.id ? { ...u, role: "engineer" } : u)) } : prev
      );
      setNotice(`${displayName(user)} is now an engineer.`);
      onChanged();
    } catch (err) {
      // The database's own message, for example when the account cannot be changed.
      setActionError(errorMessage(err, "Could not change this account."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      >
        Add engineer
      </button>

      <dialog
        ref={dialogRef}
        onClick={(e) => e.target === dialogRef.current && close()} // a click on the backdrop closes it
        onClose={resetDialog}
        aria-labelledby="add-engineer-title"
        className="m-auto w-full max-w-lg rounded-2xl border border-border bg-surface p-0 text-foreground backdrop:bg-black/40"
      >
        <div className="flex flex-col gap-4 p-6">
          <div>
            <h2 id="add-engineer-title" className="text-xl font-bold">Add an engineer</h2>
            <p className="mt-1 text-sm text-muted">
              Search for a confirmed account by email, name or username.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="engineer-search" className="text-sm font-medium">Search accounts</label>
            <input
              id="engineer-search"
              type="search"
              autoComplete="off"
              placeholder="name@example.com"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={inputClass}
            />
          </div>

          {/* The result area. aria-live makes screen readers say what appears here. */}
          <div aria-live="polite" className="min-h-24">
            {tooShort && <p className="text-sm text-muted">Type at least {MIN_CHARS} characters to search.</p>}

            {searching && <p className="text-sm text-muted">Searching...</p>}

            {!tooShort && !searching && answer?.error && (
              <p className="text-sm text-red-600" role="alert">
                {answer.error}
              </p>
            )}

            {!tooShort && !searching && answer && !answer.error && answer.users.length === 0 && (
              <div className="rounded-xl border border-dashed border-border p-4 text-sm">
                <p className="font-medium">No matching confirmed accounts</p>
                <p className="mt-1 text-muted">
                  The person must sign up and confirm their email first. Then they will show up here.
                </p>
              </div>
            )}

            {!tooShort && !searching && answer && !answer.error && answer.users.length > 0 && (
              <ul className="flex flex-col gap-2">
                {answer.users.map((u) => (
                  <li
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{displayName(u)}</span>
                        <span className={"rounded-full px-2 py-0.5 text-xs font-semibold " + ROLE_STYLE[u.role]}>
                          {ROLE_LABEL[u.role]}
                        </span>
                      </div>
                      <div className="truncate text-sm text-muted">{u.email}</div>
                    </div>
                    {u.role === "client" ? (
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => handlePromote(u)}
                        className="h-10 shrink-0 rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60"
                      >
                        {busyId === u.id ? "Adding..." : "Add as engineer"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="h-10 shrink-0 rounded-lg border border-border px-4 text-sm font-semibold text-muted disabled:cursor-not-allowed"
                      >
                        Already an engineer
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {notice && (
            <p role="status" className="text-sm font-medium text-accent">
              {notice}
            </p>
          )}
          {actionError && (
            <p className="text-sm text-red-600" role="alert">
              {actionError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={close}
              className="h-11 rounded-lg border border-border px-4 text-sm font-semibold hover:bg-grey-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Close
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
