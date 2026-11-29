"use client";

import { useState, SyntheticEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getHomePath } from "@/lib/home-path";

type Mode = "login" | "signup";
type Role = "client" | "engineer";

const STEPS = ["Received", "Diagnosed", "In repair", "Waiting for parts", "Ready for pickup"];
const CURRENT_STEP = 2;  //where we set the example in the beggining graph


//code for defining the input text blocks(casetele)
const inputClass =
  "h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground " +
  "placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";

function Field({ //what does a label of field has
  label,
  id,
  type = "text",
  autoComplete,
  placeholder,
}: {
  label: string;
  id: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
}) {
  return (
    //label is flexbox container, children verically, an gap between label and field
    <div className="flex flex-col gap-1.5"> 
      <label htmlFor={id} className="text-medium font-sm text-foreground">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required
        className={inputClass}
      />
    </div>
  );
}

export default function StartPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [role, setRole] = useState<Role>("client");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

   async function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    // read the form before any await (e.currentTarget becomes null afterwards)
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });
      if (error) {
        setError(
          error.message === "Email not confirmed"
            ? "Please confirm your email first. Check your inbox."
            : error.message
        );
      } else {
        router.push(await getHomePath());
      }
    } else {
      const { error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: data.fullName,
            username: data.username,
            phone: data.phone,
            address: data.address,
            role,
          },
        },
      });
      if (error) setError(error.message);
      else setNotice("We sent you a confirmation link. Open it to finish creating your account.");
    }

    setLoading(false);
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-12 px-6 py-10 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
        {/* Left: what the product does */}
        <section>
          <div className="text-lg font-bold tracking-tight">Illit Services</div>

          <h1 className="mt-10 max-w-lg text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Know exactly where your device is in the repair queue.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-muted">
            Book a slot, follow every step of the repair, chat with your engineer and pay online
            once your device is ready.
          </p>

          {/* Live-looking tracker preview */}
          <div className="mt-10 max-w-lg rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted">Repair</div>
                <div className="font-semibold">iPhone 11, screen replacement</div>
              </div>
              <span className="rounded-full bg-in-repair-box px-3 py-1 text-xs font-semibold text-in-repair-text"> 
                In repair
              </span>
            </div>
            <ol className="mt-5 flex items-center" aria-label="Repair progress">
              {STEPS.map((step, i) => (
                <li key={step} className="flex flex-1 items-center last:flex-none">
                  <span
                    className={
                      "h-3.5 w-3.5 shrink-0 rounded-full " +
                      (i < CURRENT_STEP
                        ? "bg-accent"
                        : i === CURRENT_STEP
                        ? "border-4 border-accent bg-surface"
                        : "bg-border")
                    }
                    aria-current={i === CURRENT_STEP ? "step" : undefined}
                  >
                    <span className="sr-only">{step}</span>
                  </span>
                  {i < STEPS.length - 1 && (
                    <span
                      className={"mx-1 h-0.5 flex-1 " + (i < CURRENT_STEP ? "bg-accent" : "bg-border")}
                    />
                  )}
                </li>
              ))}
            </ol>
            <div className="mt-2 flex justify-between text-xs text-muted">
              <span>Received</span>
              <span className="font-semibold text-foreground">In repair</span>
              <span>Ready</span>
            </div>
          </div>
        </section>

        {/* Right: auth card */}
        <section className="w-full max-w-md justify-self-center lg:justify-self-end">
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
            {/* Tabs */}
            <div role="tablist" aria-label="Account" className="grid grid-cols-2 rounded-lg bg-grey-tint p-1">
              {(["login", "signup"] as Mode[]).map((m) => (
                <button
                  key={m}
                  role="tab"
                  type="button"
                  aria-selected={mode === m}
                  onClick={() => setMode(m)}
                  className={
                    "h-10 rounded-md text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent " +
                    (mode === m ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground")
                  }
                >
                  {m === "login" ? "Log in" : "Sign up"}
                </button>
              ))}
            </div>

            <h2 className="mt-6 text-xl font-bold">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {mode === "login"
                ? "Log in to see your devices and repair queue."
                : "Choose how you will use the service."}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
              {mode === "signup" && (
                <fieldset className="grid grid-cols-2 gap-3">
                  <legend className="sr-only">Account type</legend>
                  {(
                    [
                      { value: "client", title: "Client", hint: "I need a repair" },
                      { value: "engineer", title: "Engineer", hint: "I repair devices" },
                    ] as { value: Role; title: string; hint: string }[]
                  ).map((r) => (
                    <label
                      key={r.value}
                      className={
                        "cursor-pointer rounded-xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-accent/40 " +
                        (role === r.value
                          ? "border-accent bg-accent-soft"
                          : "border-border bg-surface hover:border-grey-tint")
                      }
                    >
                      <input
                        type="radio"
                        name="role"
                        value={r.value}
                        checked={role === r.value}
                        onChange={() => setRole(r.value)}
                        className="sr-only"
                      />
                      <div className="text-sm font-semibold">{r.title}</div>
                      <div className="text-xs text-muted">{r.hint}</div>
                    </label>
                  ))}
                </fieldset>
              )}

              {mode === "signup" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" id="fullName" autoComplete="name" />
                  <Field label="Username" id="username" autoComplete="username" />
                </div>
              )}

              <Field
                label="Email"
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
              />
              <Field
                label="Password"
                id="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />

              {mode === "signup" && (
                <>
                  <Field label="Phone number" id="phone" type="tel" autoComplete="tel" />
                  <Field label="Address" id="address" autoComplete="street-address" />
                </>
              )}
              {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
              {notice && <p className="text-sm text-foreground" role="status">{notice}</p>}
              <button
                type="submit"
                disabled={loading}
                className="mt-2 h-12 rounded-lg bg-accent text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60"
              >
                {loading ? "Please wait..." : mode === "login" ? "Log in" : "Create account"}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-muted">
              {mode === "login" ? "New here?" : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={() => setMode(mode === "login" ? "signup" : "login")}
                className="font-semibold text-accent underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {mode === "login" ? "Create an account" : "Log in"}
              </button>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}