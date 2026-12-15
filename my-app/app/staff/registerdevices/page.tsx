"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { getEngineers } from "@/lib/devices";
import { getMyUserId } from "@/lib/chat";
import { errorMessage } from "@/lib/errors";
import { checkPictures, MAX_PICTURES, PICTURE_TYPES } from "@/lib/device-pictures";
import {
  DEVICE_TYPES,
  deviceName,
  registerDeviceAtCounter,
  searchClients,
  type ClientMatch,
  type DeviceType,
} from "@/lib/register";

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

function formatDate(isoDate: string) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export default function RegisterDevicePage() {
  const [query, setQuery] = useState("");
  const [clients, setClients] = useState<ClientMatch[]>([]);
  const [client, setClient] = useState<ClientMatch | null>(null);

  const [engineers, setEngineers] = useState<{ id: string; full_name: string | null }[]>([]);
  const [myId, setMyId] = useState<string | null>(null);
  const [engineerId, setEngineerId] = useState("");

  const [deviceType, setDeviceType] = useState<DeviceType>("Phone");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [serial, setSerial] = useState("");
  const [accessories, setAccessories] = useState<string[]>([]);

  const [problem, setProblem] = useState("");
  const [failureType, setFailureType] = useState(FAILURES[0]);
  const [powersOn, setPowersOn] = useState(true);
  const [arrivalCondition, setArrivalCondition] = useState("");
  const [estimatedReady, setEstimatedReady] = useState("");
  const [pictures, setPictures] = useState<{ file: File; preview: string }[]>([]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [list, me] = await Promise.all([getEngineers(), getMyUserId()]);
        setEngineers(list);
        setMyId(me);
      } catch (err) {
        setError(errorMessage(err, "Could not load the engineers."));
      }
    }
    load();
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        setClients(await searchClients(query));
      } catch (err) {
        setError(errorMessage(err, "Could not search for clients."));
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const picturesRef = useRef(pictures);
  useEffect(() => {
    picturesRef.current = pictures;
  }, [pictures]);
  useEffect(() => {
    return () => picturesRef.current.forEach((p) => URL.revokeObjectURL(p.preview));
  }, []);

  function addPictures(files: FileList | null) {
    if (!files) return;
    const chosen = [...pictures.map((p) => p.file), ...Array.from(files)];
    const problemWithFiles = checkPictures(chosen);
    if (problemWithFiles) {
      setError(problemWithFiles);
      return;
    }
    setError("");
    setPictures((prev) => [
      ...prev,
      ...Array.from(files).map((file) => ({ file, preview: URL.createObjectURL(file) })),
    ]);
  }

  function removePicture(index: number) {
    URL.revokeObjectURL(pictures[index].preview);
    setPictures((prev) => prev.filter((_, i) => i !== index));
  }

  const chosenEngineerId = engineerId || myId || "";
  const engineerName = (id: string) =>
    id === myId ? "Me" : engineers.find((e) => e.id === id)?.full_name ?? "Engineer";

  function toggleAccessory(a: string) {
    setAccessories((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  }

  function resetForm() {
    setClient(null);
    setQuery("");
    setDeviceType("Phone");
    setBrand("");
    setModel("");
    setYear("");
    setSerial("");
    setAccessories([]);
    setProblem("");
    setFailureType(FAILURES[0]);
    setPowersOn(true);
    setArrivalCondition("");
    setEstimatedReady("");
    setEngineerId("");
    pictures.forEach((p) => URL.revokeObjectURL(p.preview));
    setPictures([]);
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");

    const purchaseYear = Number(year);
    if (!client) return setError("Choose the client first.");
    if (!brand.trim()) return setError("Fill in the brand.");
    if (!model.trim()) return setError("Fill in the model.");
    if (!year || !Number.isInteger(purchaseYear) || purchaseYear < 1990 || purchaseYear > new Date().getFullYear()) {
      return setError(`Fill in the year of purchase (1990 to ${new Date().getFullYear()}).`);
    }
    if (!problem.trim()) return setError("Describe the problem.");
    if (!chosenEngineerId) return setError("Choose the engineer.");

    setSaving(true);
    try {
      await registerDeviceAtCounter({
        clientId: client.id,
        engineerId: chosenEngineerId,
        deviceType,
        brand,
        model,
        purchaseYear,
        serialNumber: serial,
        accessories,
        problem,
        failureType,
        powersOn,
        arrivalCondition,
        estimatedReady,
      }, pictures.map((p) => p.file));
      setNotice(`${deviceName({ brand, model, deviceType })} was registered for ${client.full_name ?? client.email}.`);
      resetForm();
    } catch (err) {
      setError(errorMessage(err, "Could not register the device."));
    }
    setSaving(false);
  }

  return (
    <div className="bg-soft-waves relative h-dvh overflow-hidden">
    <main className="relative h-full overflow-y-auto px-7 py-8">
      <h1 className="text-2xl font-bold">Register a device</h1>
      <p className="mt-0.5 text-sm text-muted">Fill this in when a client brings a device to the service.</p>

      <form onSubmit={handleSubmit} className="mt-5 grid gap-3.5 lg:grid-cols-[2fr_1fr]">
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
                <input
                  id="client-search"
                  type="search"
                  placeholder="Name, email or phone"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className={fieldClass}
                />
              </Field>
            </div>
            <ul className="mt-3 flex flex-col gap-2">
              {clients.length === 0 && <li className="text-sm text-muted">No clients match this search.</li>}
              {clients.map((c) => {
                const selected = client?.id === c.id;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setClient(c)}
                      className={
                        "flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent " +
                        (selected ? "border-accent bg-accent-soft" : "border-border hover:border-accent")
                      }
                    >
                      <span>
                        <span className="block font-semibold">{c.full_name ?? "No name"}</span>
                        <span className="block text-xs text-muted">
                          {c.email}
                          {c.phone ? `, ${c.phone}` : ""}
                        </span>
                      </span>
                      {selected && <span className="shrink-0 text-xs font-semibold">Selected</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* 2. Device */}
          <section className={card} aria-labelledby="device-title">
            <h2 id="device-title" className="text-base font-bold">2. Device</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Type" htmlFor="device-type">
                <select
                  id="device-type"
                  value={deviceType}
                  onChange={(e) => setDeviceType(e.target.value as DeviceType)}
                  className={fieldClass}
                >
                  {DEVICE_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <Field label="Brand" htmlFor="device-brand">
                <input
                  id="device-brand"
                  required
                  placeholder="Apple"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className={fieldClass}
                />
              </Field>
              <Field label="Model" htmlFor="device-model">
                <input
                  id="device-model"
                  required
                  placeholder="iPhone 11"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className={fieldClass}
                />
              </Field>
              <Field
                label="Year of purchase"
                htmlFor="device-year"
                hint="Older devices get a discount on the repair."
              >
                <input
                  id="device-year"
                  required
                  type="number"
                  min="1990"
                  max={new Date().getFullYear()}
                  placeholder="2020"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className={fieldClass}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Serial number or IMEI (optional)" htmlFor="device-serial">
                  <input
                    id="device-serial"
                    value={serial}
                    onChange={(e) => setSerial(e.target.value)}
                    className={fieldClass}
                  />
                </Field>
              </div>
            </div>

            <fieldset className="mt-4">
              <legend className="text-sm font-medium">Accessories received</legend>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ACCESSORIES.map((a) => (
                  <label key={a} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="accessories"
                      value={a}
                      checked={accessories.includes(a)}
                      onChange={() => toggleAccessory(a)}
                      className="h-4 w-4 accent-accent"
                    />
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
                  required
                  rows={4}
                  placeholder="Describe the problem in the client's words and anything you noticed"
                  value={problem}
                  onChange={(e) => setProblem(e.target.value)}
                  className={textareaClass}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Type of failure" htmlFor="problem-type">
                  <select
                    id="problem-type"
                    value={failureType}
                    onChange={(e) => setFailureType(e.target.value)}
                    className={fieldClass}
                  >
                    {FAILURES.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </Field>

                <fieldset>
                  <legend className="text-sm font-medium">Does the device power on?</legend>
                  <div className="mt-2 flex gap-6 text-sm">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="powers-on"
                        value="yes"
                        checked={powersOn}
                        onChange={() => setPowersOn(true)}
                        className="h-4 w-4 accent-accent"
                      />
                      Yes
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="powers-on"
                        value="no"
                        checked={!powersOn}
                        onChange={() => setPowersOn(false)}
                        className="h-4 w-4 accent-accent"
                      />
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
                  value={arrivalCondition}
                  onChange={(e) => setArrivalCondition(e.target.value)}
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
                  <span className="mt-0.5 text-xs text-muted">
                    JPG or PNG, you can select several (up to {MAX_PICTURES}, 5 MB each)
                  </span>
                  <input
                    id="problem-photos"
                    type="file"
                    accept={PICTURE_TYPES.join(",")}
                    multiple
                    onChange={(e) => {
                      addPictures(e.target.files);
                      e.target.value = "";
                    }}
                    className="sr-only"
                  />
                </label>

                {pictures.length > 0 && (
                  <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {pictures.map((p, i) => (
                      <li key={p.preview} className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.preview}
                          alt={p.file.name}
                          className="aspect-square w-full rounded-lg border border-border object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removePicture(i)}
                          aria-label={`Remove ${p.file.name}`}
                          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-surface text-sm font-bold shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          &times;
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          {/* 4. Repair */}
          <section className={card} aria-labelledby="repair-title">
            <h2 id="repair-title" className="text-base font-bold">4. Repair</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Assigned engineer" htmlFor="repair-engineer">
                <select
                  id="repair-engineer"
                  value={chosenEngineerId}
                  onChange={(e) => setEngineerId(e.target.value)}
                  className={fieldClass}
                >
                  {engineers.map((eng) => (
                    <option key={eng.id} value={eng.id}>
                      {eng.id === myId ? "Me" : eng.full_name ?? "Engineer"}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Estimated ready date" htmlFor="repair-date">
                <input
                  id="repair-date"
                  type="date"
                  value={estimatedReady}
                  onChange={(e) => setEstimatedReady(e.target.value)}
                  className={fieldClass}
                />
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
                <dd className="font-medium">{client ? client.full_name ?? client.email : "Not chosen yet"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Device</dt>
                <dd className="font-medium">
                  {brand || model ? `${deviceName({ brand, model, deviceType })}${year ? `, ${year}` : ""}` : deviceType}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Problem</dt>
                <dd className="font-medium">{failureType}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Pictures</dt>
                <dd className="font-medium">{pictures.length === 0 ? "None" : pictures.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Engineer</dt>
                <dd className="font-medium">{chosenEngineerId ? engineerName(chosenEngineerId) : "Not chosen yet"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Estimated ready</dt>
                <dd className="font-medium">{estimatedReady ? formatDate(estimatedReady) : "Not set"}</dd>
              </div>
            </dl>

            {error && (
              <p className="mt-4 text-sm text-red-600" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="mt-4 text-sm font-medium text-accent" role="status">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-lg bg-accent text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60"
            >
              {saving ? "Registering..." : "Register device"}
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
      </form>
    </main>
    </div>
  );
}
