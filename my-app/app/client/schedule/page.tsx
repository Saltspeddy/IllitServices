"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  bookSlot,
  bookableDays,
  cancelBooking,
  formatDay,
  formatSlot,
  formatTime,
  getMyDevices,
  getTakenSlots,
  slotsForDay,
  type SchedulableDevice,
} from "@/lib/schedule";
import { errorMessage } from "@/lib/errors";

const chipBase =
  "h-10 shrink-0 rounded-lg border px-3 text-sm font-semibold transition-colors " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed";
const chipOff = "border-border bg-surface text-foreground hover:border-accent";
const chipOn = "border-accent bg-accent-soft text-foreground";
const chipTaken = "border-border bg-grey-tint/40 text-muted line-through";

export default function SchedulePage() {
  const [devices, setDevices] = useState<SchedulableDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0); // +1 = load everything again

  // The working days a client can choose from, computed once when the page opens.
  const [days] = useState(() => bookableDays());
  const [now] = useState(() => Date.now());

  // What the client picked. null = "not picked yet", then we fall back to a sensible default.
  const [chosenDeviceId, setChosenDeviceId] = useState<string | null>(null);
  const [chosenDay, setChosenDay] = useState<Date | null>(null);
  const [chosenSlot, setChosenSlot] = useState<Date | null>(null);

  // Taken slots, remembered together with the engineer + day + reload they belong to.
  const [taken, setTaken] = useState<{ key: string; slots: Set<number> } | null>(null);

  // Only devices the engineer has not accepted yet can be booked. Once accepted, the time is locked.
  const unbooked = devices.filter((d) => !d.booking && !d.accepted_at);
  const booked = devices.filter((d) => d.booking);
  const device = unbooked.find((d) => d.id === chosenDeviceId) ?? unbooked[0];
  const day =
    chosenDay ?? days.find((d) => slotsForDay(d).some((s) => s.getTime() > now)) ?? days[0];

  const takenKey = device ? `${device.engineer_id}|${day.getTime()}|${reloadKey}` : "";
  const takenLoading = !!device && taken?.key !== takenKey;

  // Load the client's devices (and their bookings).
  useEffect(() => {
    let ignore = false;
    getMyDevices()
      .then((list) => {
        if (!ignore) setDevices(list);
      })
      .catch((err) => {
        if (!ignore) setError(errorMessage(err, "Could not load your devices."));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  // Load which slots are already taken, every time the engineer or the day changes.
  useEffect(() => {
    if (!device) return;
    let ignore = false;
    getTakenSlots(device.engineer_id, day)
      .then((slots) => {
        if (!ignore) setTaken({ key: takenKey, slots });
      })
      .catch((err) => {
        if (!ignore) setError(errorMessage(err, "Could not load free slots."));
      });
    return () => {
      ignore = true;
    };
  }, [device, day, takenKey]);

  async function handleBook() {
    if (!device || !chosenSlot) return;
    setSaving(true);
    setError(null);
    try {
      await bookSlot(device.id, chosenSlot);
      setNotice(`${device.name} is booked for ${formatSlot(chosenSlot.toISOString())}.`);
      setChosenSlot(null);
      setChosenDeviceId(null);
    } catch (err) {
      setNotice("");
      setError(errorMessage(err, "Could not book this slot."));
      setChosenSlot(null);
    }
    setReloadKey((k) => k + 1); // refresh devices and taken slots either way
    setSaving(false);
  }

  async function handleCancel(d: SchedulableDevice) {
    if (!d.booking) return;
    setError(null);
    try {
      await cancelBooking(d.booking.id);
      setNotice(`The booking for ${d.name} was cancelled.`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err, "Could not cancel the booking."));
    }
  }

  return (
    <div className="bg-soft-waves min-h-screen">
  <div className="relative">
    <main className="mx-auto max-w-3xl px-6 py-8">
      <h1 className="text-2xl font-bold">Schedule a repair</h1>
      <p className="mt-1 text-sm text-muted">
        Pick a device, a day and a time to bring it to the service.
      </p>

      <p role="status" className="mt-3 min-h-5 text-sm font-medium text-accent">
        {notice}
      </p>
      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {loading && <p className="mt-4 text-sm text-muted">Loading your devices...</p>}

      {!loading && devices.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
          You have no devices yet.{" "}
          <Link href="/client/devices" className="font-semibold text-accent hover:underline">
            Register a device
          </Link>{" "}
          first, then come back to book a time.
        </p>
      )}

      {!loading && devices.length > 0 && unbooked.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
          None of your devices need a drop-off time right now.
        </p>
      )}

      {device && (
        <section className="mt-4 flex flex-col gap-6 rounded-2xl border border-border bg-surface p-5">
          {/* 1. Device */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="device" className="text-sm font-semibold">
              Device
            </label>
            <select
              id="device"
              value={device.id}
              onChange={(e) => {
                setChosenDeviceId(e.target.value);
                setChosenSlot(null);
              }}
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
            >
              {unbooked.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} (engineer: {d.engineer?.full_name ?? "unknown"})
                </option>
              ))}
            </select>
          </div>

          {/* 2. Day */}
          <fieldset>
            <legend className="text-sm font-semibold">Day</legend>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
              {days.map((d) => {
                const selected = d.getTime() === day.getTime();
                return (
                  <button
                    key={d.getTime()}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setChosenDay(d);
                      setChosenSlot(null);
                    }}
                    className={chipBase + " " + (selected ? chipOn : chipOff)}
                  >
                    {formatDay(d)}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 3. Time */}
          <fieldset>
            <legend className="text-sm font-semibold">Time</legend>
            {takenLoading ? (
              <p className="mt-2 text-sm text-muted">Checking free slots...</p>
            ) : (
              <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
                {slotsForDay(day).map((slot) => {
                  const isPast = slot.getTime() <= now;
                  const isTaken = taken?.slots.has(slot.getTime()) ?? false;
                  const selected = chosenSlot?.getTime() === slot.getTime();
                  return (
                    <button
                      key={slot.getTime()}
                      type="button"
                      disabled={isPast || isTaken}
                      aria-pressed={selected}
                      aria-label={`${formatTime(slot)}${isTaken ? ", taken" : isPast ? ", past" : ""}`}
                      onClick={() => setChosenSlot(slot)}
                      className={
                        chipBase +
                        " " +
                        (isTaken || isPast ? chipTaken : selected ? chipOn : chipOff)
                      }
                    >
                      {formatTime(slot)}
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>

          <button
            type="button"
            onClick={handleBook}
            disabled={!chosenSlot || saving}
            className="h-12 rounded-lg bg-accent text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60"
          >
            {saving
              ? "Booking..."
              : chosenSlot
              ? `Book ${formatDay(chosenSlot)}, ${formatTime(chosenSlot)}`
              : "Pick a time"}
          </button>
        </section>
      )}

      {booked.length > 0 && (
        <section className="mt-8">
          <h2 className="font-semibold">Your bookings</h2>
          <ul className="mt-2 divide-y divide-border">
            {booked.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <div className="font-semibold">{d.name}</div>
                  <div className="text-muted">{formatSlot(d.booking!.slot_start)}</div>
                </div>
                {d.accepted_at ? (
                  // The engineer accepted it: the time is confirmed and can no longer be cancelled.
                  <span className="shrink-0 rounded-full bg-ready-box px-3 py-1 text-xs font-semibold text-ready-text">
                    Confirmed
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleCancel(d)}
                    className="h-9 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-grey-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Cancel
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
    </div>
    </div>
  );
}
