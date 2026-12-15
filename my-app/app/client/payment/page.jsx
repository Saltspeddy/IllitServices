"use client";

import { useState } from "react";

const ITEMS = [
  ["Diagnostics", 50],
  ["Replacement screen", 420],
  ["Labour", 120],
];
const CODES = { SPRING10: 0.1 };
const SUBTOTAL = ITEMS.reduce((a, [, p]) => a + p, 0);
const STEPS = ["Review", "Pay online", "Receipt"];

const money = (n) => `${n.toFixed(2)} RON`;

function luhn(num) {
  let sum = 0;
  let alt = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let n = Number(num[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

function formatExpiry(raw, prev) {
  const d = raw.replace(/\D/g, "").slice(0, 4);
  if (raw.length < prev.length && d.length <= 2) return d; // allow backspace over " / "
  if (d.length >= 3) return `${d.slice(0, 2)} / ${d.slice(2)}`;
  if (d.length === 2) return `${d} / `;
  return d;
}

/* Shared class strings */
const card = "rounded-2xl border border-border bg-surface p-6";
const eyebrow = "mb-2 text-xs font-semibold tracking-wider text-muted";
const labelCls = "mb-1.5 block text-[13px] font-semibold";
const inputCls =
  "h-11 w-full rounded-[10px] border border-border bg-surface px-3.5 text-foreground placeholder:text-muted/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const btn =
  "h-11 cursor-pointer rounded-[10px] border border-border bg-surface px-5 font-semibold text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-50";
const btnPrimary =
  "h-11 cursor-pointer rounded-[10px] border border-accent bg-accent px-5 font-semibold text-on-accent hover:border-accent-hover hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-50";
const linkBtn = "cursor-pointer text-[13px] font-semibold text-accent hover:text-accent-hover";
const row = "flex justify-between py-[5px]";

export default function PaymentPage() {
  const [step, setStep] = useState(1);
  const [code, setCode] = useState(null);
  const [codeInput, setCodeInput] = useState("");
  const [codeMsg, setCodeMsg] = useState("");
  const [form, setForm] = useState({ name: "Mara Ionescu", num: "", exp: "", cvc: "" });
  const [errors, setErrors] = useState({});
  const [sendReceipt, setSendReceipt] = useState(true);
  const [paying, setPaying] = useState(false);
  const [paidWithReceipt, setPaidWithReceipt] = useState(true);
  const [note, setNote] = useState("");
  const [showReceipt, setShowReceipt] = useState(false);

  const discount = code ? Math.round(SUBTOTAL * CODES[code] * 100) / 100 : 0;
  const total = SUBTOTAL - discount;

  const go = (n) => {
    setStep(n);
    window.scrollTo(0, 0);
  };

  const applyCode = () => {
    const v = codeInput.trim().toUpperCase();
    if (!v) return setCodeMsg("Enter a discount code.");
    if (!CODES[v]) return setCodeMsg("That code isn’t valid.");
    setCode(v);
    setCodeInput(v);
    setCodeMsg("");
  };

  const removeCode = () => {
    setCode(null);
    setCodeInput("");
    setCodeMsg("");
  };

  const setField = (key) => (e) => {
    let v = e.target.value;
    if (key === "num") v = v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
    if (key === "exp") v = formatExpiry(v, form.exp);
    if (key === "cvc") v = v.replace(/\D/g, "").slice(0, 4);
    setForm((f) => ({ ...f, [key]: v }));
  };

  const validate = () => {
    const e = {};
    const num = form.num.replace(/\s/g, "");
    const exp = form.exp.replace(/\D/g, "");
    const mm = Number(exp.slice(0, 2));
    const yy = Number(exp.slice(2));
    const now = new Date();
    const cy = now.getFullYear() % 100;
    const cm = now.getMonth() + 1;

    if (!form.name.trim()) e.name = "Enter the name on the card.";
    if (num.length !== 16 || !luhn(num)) e.num = "Enter a valid 16-digit card number.";
    if (exp.length !== 4 || mm < 1 || mm > 12 || yy < cy || (yy === cy && mm < cm))
      e.exp = "Enter a future date.";
    if (!/^\d{3,4}$/.test(form.cvc)) e.cvc = "Enter the 3-digit code.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const pay = async () => {
    if (!validate()) return;
    setPaying(true);
    try {
      // TODO: call your payment API here (Stripe, Netopia, ...)
      await new Promise((r) => setTimeout(r, 900));
      setPaidWithReceipt(sendReceipt);
      setNote("");
      setShowReceipt(false);
      go(3);
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="bg-soft-waves min-h-screen">
  <div className="relative"> {/* your content sits above the ::before layer */}
    <div className="mx-auto w-full max-w-[640px] px-4 py-6 text-[15px] sm:px-8 sm:py-10">
      <h1 className="text-2xl font-bold tracking-tight">Payment</h1>
      <p className="mb-6 mt-1.5 text-muted">iPhone 13 · Screen replacement · Repair #1042</p>

      {/* Stepper */}
      <div className="mb-[22px] flex items-center">
        {STEPS.map((label, i) => {
          const n = i + 1;
          const done = n < step;
          const cur = n === step;
          const canGo = done && step < 3;
          return (
            <div key={label} className={`flex items-center ${n < STEPS.length ? "flex-1" : ""}`}>
              <button
                type="button"
                onClick={() => canGo && go(n)}
                disabled={!canGo}
                aria-current={cur ? "step" : undefined}
                className={`flex items-center gap-2 text-sm enabled:cursor-pointer ${
                  cur ? "font-medium text-foreground" : "text-muted"
                }`}
              >
                <span
                  className={`grid size-7 place-items-center rounded-full border text-[13px] font-semibold ${
                    cur
                      ? "border-accent bg-accent text-on-accent"
                      : done
                        ? "border-ready-box bg-ready-box text-ready-text"
                        : "border-border bg-surface text-muted"
                  }`}
                >
                  {done ? "✓" : n}
                </span>
                <span className={cur ? "inline" : "hidden sm:inline"}>{label}</span>
              </button>
              {n < STEPS.length && <div className="mx-3 h-0.5 min-w-4 flex-1 rounded bg-border" />}
            </div>
          );
        })}
      </div>

      {/* Step 1: Review */}
      {step === 1 && (
        <section>
          <div className={eyebrow}>STEP 1 · REVIEW</div>
          <div className={card}>
            <div className="flex items-start justify-between gap-3 border-b border-border pb-[18px]">
              <div>
                <h2 className="text-lg font-semibold">iPhone 13 · Screen replacement</h2>
                <p className="mt-0.5 text-sm text-muted">Engineer: Andrei Pop · Repair #1042</p>
              </div>
              <span className="whitespace-nowrap rounded-full bg-ready-box px-2.5 py-[3px] text-xs font-semibold text-ready-text">
                Ready for pickup
              </span>
            </div>

            <div className="border-b border-border py-4">
              {ITEMS.map(([label, price]) => (
                <div key={label} className={row}>
                  <span>{label}</span>
                  <span>{money(price)}</span>
                </div>
              ))}
              {code && (
                <div className={`${row} font-medium text-ready-text`}>
                  <span>
                    Discount · {code} (−{CODES[code] * 100}%)
                  </span>
                  <span>−{money(discount)}</span>
                </div>
              )}
            </div>

            <div className="pt-[18px]">
              <label htmlFor="code" className={labelCls}>
                Discount code
              </label>
              <div className="flex gap-2.5">
                <input
                  id="code"
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && applyCode()}
                  autoComplete="off"
                  autoCapitalize="characters"
                  placeholder="Enter code"
                  className={inputCls}
                />
                <button type="button" className={btn} onClick={applyCode}>
                  Apply
                </button>
              </div>
              <div role="status">
                {codeMsg && (
                  <p className="mt-1.5 text-[13px] text-red-700 dark:text-red-400">{codeMsg}</p>
                )}
              </div>
              {code && (
                <div className="mt-2 inline-flex items-center gap-3 text-[13px]">
                  <b className="rounded-full bg-ready-box px-2.5 py-[3px] text-xs font-semibold text-ready-text">
                    {code} applied
                  </b>
                  <button type="button" className={linkBtn} onClick={removeCode}>
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="text-muted">Total to pay</span>
                <strong className="ml-3 text-[26px] tracking-tight">{money(total)}</strong>
              </div>
              <button type="button" className={btnPrimary} onClick={() => go(2)}>
                Continue to payment
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Step 2: Pay online */}
      {step === 2 && (
        <section>
          <div className={eyebrow}>STEP 2 · PAY ONLINE</div>
          <div className={card}>
            <div className="mb-[22px] flex items-center justify-between rounded-[10px] border border-border bg-background px-4 py-3.5 text-sm text-muted">
              <div>
                <div>Subtotal {money(SUBTOTAL)}</div>
                {code && (
                  <div className="font-medium text-ready-text">
                    {code} · −{money(discount)}
                  </div>
                )}
              </div>
              <div>
                <strong className="mr-3.5 text-xl text-foreground">{money(total)}</strong>
                <button type="button" className={linkBtn} onClick={() => go(1)}>
                  Edit
                </button>
              </div>
            </div>

            <Field id="name" label="Name on card" error={errors.name}>
              <input
                id="name"
                type="text"
                value={form.name}
                onChange={setField("name")}
                autoComplete="cc-name"
                className={`${inputCls} ${errors.name ? "border-red-600" : ""}`}
              />
            </Field>

            <Field id="num" label="Card number" error={errors.num}>
              <input
                id="num"
                type="text"
                inputMode="numeric"
                value={form.num}
                onChange={setField("num")}
                autoComplete="cc-number"
                placeholder="1234 5678 9012 3456"
                maxLength={19}
                className={`${inputCls} ${errors.num ? "border-red-600" : ""}`}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field id="exp" label="Expiry" error={errors.exp}>
                <input
                  id="exp"
                  type="text"
                  inputMode="numeric"
                  value={form.exp}
                  onChange={setField("exp")}
                  autoComplete="cc-exp"
                  placeholder="MM / YY"
                  maxLength={7}
                  className={`${inputCls} ${errors.exp ? "border-red-600" : ""}`}
                />
              </Field>
              <Field id="cvc" label="CVC" error={errors.cvc}>
                <input
                  id="cvc"
                  type="text"
                  inputMode="numeric"
                  value={form.cvc}
                  onChange={setField("cvc")}
                  autoComplete="cc-csc"
                  placeholder="123"
                  maxLength={4}
                  className={`${inputCls} ${errors.cvc ? "border-red-600" : ""}`}
                />
              </Field>
            </div>

            <label className="mb-5 mt-1 flex items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={sendReceipt}
                onChange={(e) => setSendReceipt(e.target.checked)}
                className="size-[18px] accent-accent"
              />
              <span>Send the receipt to mara@example.com</span>
            </label>

            <div className="flex gap-3 border-t border-border pt-5">
              <button type="button" className={btn} onClick={() => go(1)} disabled={paying}>
                Back
              </button>
              <button type="button" className={`${btnPrimary} flex-1`} onClick={pay} disabled={paying}>
                {paying ? "Processing…" : `Pay ${money(total)}`}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Step 3: Receipt */}
      {step === 3 && (
        <section>
          <div className={eyebrow}>STEP 3 · RECEIPT</div>
          <div className={`${card} border-dashed`}>
            <div className="mb-4 flex items-center gap-3.5">
              <div
                aria-hidden="true"
                className="grid size-9 place-items-center rounded-full bg-ready-box font-semibold text-ready-text"
              >
                ✓
              </div>
              <div>
                <h2 className="text-lg font-semibold">Payment received</h2>
                <p className="text-sm text-muted">
                  {paidWithReceipt
                    ? "Your receipt was sent to mara@example.com."
                    : "You chose not to receive a receipt by email."}
                </p>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                className={`${btn} !h-9 !px-4 text-sm`}
                onClick={() => setNote("Receipt sent to mara@example.com again.")}
              >
                Send again
              </button>
              <button
                type="button"
                className={`${btn} !h-9 !px-4 text-sm`}
                onClick={() => setShowReceipt((v) => !v)}
              >
                {showReceipt ? "Hide receipt" : "Download receipt"}
              </button>
            </div>
            <div role="status">
              {note && <p className="mt-2.5 text-[13px] text-muted">{note}</p>}
            </div>

            {showReceipt && (
              <div className="mt-[18px] border-t border-border pt-3.5 text-sm">
                <div className={row}>
                  <span>Repair #1042</span>
                  <span>Paid</span>
                </div>
                {ITEMS.map(([label, price]) => (
                  <div key={label} className={row}>
                    <span>{label}</span>
                    <span>{money(price)}</span>
                  </div>
                ))}
                {code && (
                  <div className={`${row} font-medium text-ready-text`}>
                    <span>{code}</span>
                    <span>−{money(discount)}</span>
                  </div>
                )}
                <div className={`${row} mt-1.5 border-t border-border pt-2.5 font-bold`}>
                  <span>Total paid</span>
                  <span>{money(total)}</span>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  </div>
</div>
  );
}

function Field({ id, label, error, children }) {
  return (
    <div className="mb-4">
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      {children}
      {error && <div className="mt-1.5 text-[13px] text-red-700 dark:text-red-400">{error}</div>}
    </div>
  );
}