import Link from "next/link";
import type { ReactNode } from "react";

const CLIENTS = [
  { id: "c1", name: "Maria Ionescu", email: "maria.ionescu@example.com", phone: "0722 000 111", selected: true },
  { id: "c2", name: "Radu Popescu", email: "radu.popescu@example.com", phone: "0733 000 222", selected: false },
];

const DEVICE_TYPES = ["Phone", "Laptop", "Tablet", "Console", "TV", "Other"];
const FAILURES = ["Cracked screen", "Battery", "Does not power on", "Overheating", "Water damage", "Other"];
const ACCESSORIES = ["Charger", "Case", "SIM card", "Memory card", "Original box"];

const fieldClass =
  "h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground " +
  "placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

const textareaClass =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground " +
  "placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

const card = "rounded-2xl border border-border bg-surface p-5";

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export default function RegisterDevicePage() {
  return (
    <div className="bg-soft-waves relative h-dvh overflow-hidden">
    <main className="relative h-full overflow-y-auto px-7 py-8">
      <h1 className="text-2xl font-bold">Register a device</h1>
      <p className="mt-0.5 text-sm text-muted">Fill this in when a client brings a device to the service.</p>

      <div className="mt-5 grid gap-3.5 lg:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-3.5">
          {/* 1. Client */}
          <section className={card} aria-labelledby="client-title">
            <h2 id="client-title" className="text-base font-bold">1. Client</h2>
            <div className="mt-4">
              <Field
                label="Find the client"
                htmlFor="client-search"
                hint="The client needs an account. If they do not have one yet, ask them to sign up first."
              >
                <input id="client-search" type="search" placeholder="Name, email or phone" className={fieldClass} />
              </Field>
            </div>
            <ul className="mt-3 flex flex-col gap-2">
              {CLIENTS.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-pressed={c.selected}
                    className={
                      "flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent " +
                      (c.selected ? "border-accent bg-accent-soft" : "border-border hover:border-accent")
                    }
                  >
                    <span>
                      <span className="block font-semibold">{c.name}</span>
                      <span className="block text-xs text-muted">
                        {c.email}, {c.phone}
                      </span>
                    </span>
                    {c.selected && <span className="shrink-0 text-xs font-semibold">Selected</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* 2. Device */}
          <section className={card} aria-labelledby="device-title">
            <h2 id="device-title" className="text-base font-bold">2. Device</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Type" htmlFor="device-type">
                <select id="device-type" className={fieldClass}>
                  {DEVICE_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <Field label="Brand" htmlFor="device-brand">
                <input id="device-brand" placeholder="Apple" className={fieldClass} />
              </Field>
              <Field label="Model" htmlFor="device-model">
                <input id="device-model" placeholder="iPhone 11" className={fieldClass} />
              </Field>
              <Field
                label="Year of purchase"
                htmlFor="device-year"
                hint="Older devices get a discount on the repair."
              >
                <input id="device-year" type="number" min="1990" max="2100" placeholder="2020" className={fieldClass} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Serial number or IMEI (optional)" htmlFor="device-serial">
                  <input id="device-serial" className={fieldClass} />
                </Field>
              </div>
            </div>

            <fieldset className="mt-4">
              <legend className="text-sm font-medium">Accessories received</legend>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ACCESSORIES.map((a) => (
                  <label key={a} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="accessories" value={a} className="h-4 w-4 accent-accent" />
                    {a}
                  </label>
                ))}
              </div>
            </fieldset>
          </section>

          {/* 3. Problem */}
          <section className={card} aria-labelledby="problem-title">
            <h2 id="problem-title" className="text-base font-bold">3. Problem</h2>
            <div className="mt-4 flex flex-col gap-4">
              <Field label="What the client reports" htmlFor="problem-description">
                <textarea
                  id="problem-description"
                  rows={4}
                  placeholder="Describe the problem in the client's words and anything you noticed"
                  className={textareaClass}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Type of failure" htmlFor="problem-type">
                  <select id="problem-type" className={fieldClass}>
                    {FAILURES.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </Field>

                <fieldset>
                  <legend className="text-sm font-medium">Does the device power on?</legend>
                  <div className="mt-2 flex gap-6 text-sm">
                    <label className="flex items-center gap-2">
                      <input type="radio" name="powers-on" value="yes" defaultChecked className="h-4 w-4 accent-accent" />
                      Yes
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="radio" name="powers-on" value="no" className="h-4 w-4 accent-accent" />
                      No
                    </label>
                  </div>
                </fieldset>
              </div>

              <Field label="Condition on arrival (optional)" htmlFor="problem-condition">
                <textarea
                  id="problem-condition"
                  rows={2}
                  placeholder="Scratches, dents, missing screws"
                  className={textareaClass}
                />
              </Field>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Pictures (optional)</span>
                <label
                  htmlFor="problem-photos"
                  className="flex h-24 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border text-sm transition-colors focus-within:ring-2 focus-within:ring-accent hover:border-accent"
                >
                  <span className="font-semibold">Choose pictures</span>
                  <span className="mt-0.5 text-xs text-muted">JPG or PNG, you can select several</span>
                  <input id="problem-photos" type="file" accept="image/*" multiple className="sr-only" />
                </label>
              </div>
            </div>
          </section>

          {/* 4. Repair */}
          <section className={card} aria-labelledby="repair-title">
            <h2 id="repair-title" className="text-base font-bold">4. Repair</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Assigned engineer" htmlFor="repair-engineer">
                <select id="repair-engineer" className={fieldClass}>
                  <option>Me</option>
                  <option>Ioana M.</option>
                  <option>Mihai D.</option>
                </select>
              </Field>
              <Field label="Estimated ready date" htmlFor="repair-date">
                <input id="repair-date" type="date" className={fieldClass} />
              </Field>
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="h-fit lg:sticky lg:top-6" aria-labelledby="summary-title">
          <div className={card}>
            <h2 id="summary-title" className="text-base font-bold">Summary</h2>
            <dl className="mt-4 flex flex-col gap-3 text-sm">
              <div>
                <dt className="text-xs text-muted">Client</dt>
                <dd className="font-medium">Maria Ionescu</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Device</dt>
                <dd className="font-medium">Apple iPhone 11, 2020</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Problem</dt>
                <dd className="font-medium">Cracked screen</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Engineer</dt>
                <dd className="font-medium">Me</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Estimated ready</dt>
                <dd className="font-medium">Thu, 3 Dec</dd>
              </div>
            </dl>

            <button
              type="button"
              className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-lg bg-accent text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Register device
            </button>
            <Link
              href="/staff/queue"
              className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-lg border border-border text-sm font-semibold transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Cancel
            </Link>
            <p className="mt-4 text-xs text-muted">The client will see this device in their account and can follow every update.</p>
          </div>
        </aside>
      </div>
    </main>
    </div>
  );
}
