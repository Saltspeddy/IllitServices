"use client";

import { useRef, useState, type SyntheticEvent } from "react";
import { useRouter } from "next/navigation";
import { getEngineers, registerDevice } from "@/lib/devices";

const inputClass =
  "h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground " +
  "placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

export default function RegisterDeviceDialog() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [engineers, setEngineers] = useState<{ id: string; full_name: string | null }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function open() {
    setError(null);
    dialogRef.current?.showModal();
    try {
      setEngineers(await getEngineers());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load engineers.");
    }
  }

  function close() {
    dialogRef.current?.close();
    formRef.current?.reset();
    setError(null);
  }

  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;

    try {
      await registerDevice({ name: data.name, problem: data.problem, engineer_id: data.engineer });
      close();
      router.refresh(); // reload the list behind the pop-up
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
    setLoading(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="inline-flex h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      >
        Register new device
      </button>

      <dialog
        ref={dialogRef}
        onClick={(e) => e.target === dialogRef.current && close()} // click on the backdrop closes it
        onClose={() => formRef.current?.reset()}
        className="m-auto w-full max-w-md rounded-2xl border border-border bg-surface p-0 text-foreground backdrop:bg-black/40"
      >
        <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-4 p-6">
          <h2 className="text-xl font-bold">Register a device</h2>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="text-sm font-medium">Device</label>
            <input id="name" name="name" required placeholder="iPhone 11" className={inputClass} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="problem" className="text-sm font-medium">What is the problem?</label>
            <textarea
              id="problem"
              name="problem"
              required
              rows={3}
              placeholder="Cracked screen, touch not responding"
              className={inputClass + " h-auto py-2"}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="engineer" className="text-sm font-medium">Engineer</label>
            <select id="engineer" name="engineer" required defaultValue="" className={inputClass}>
              <option value="" disabled>Choose an engineer</option>
              {engineers.map((en) => (
                <option key={en.id} value={en.id}>{en.full_name ?? "Unnamed engineer"}</option>
              ))}
            </select>
          </div>

          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={close}
              className="h-11 rounded-lg border border-border px-4 text-sm font-semibold hover:bg-grey-tint"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-60"
            >
              {loading ? "Registering..." : "Register"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}