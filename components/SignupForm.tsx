"use client";
import { useState } from "react";

const DEFAULT_HEADING = "Get an email when your employer's plan is added or updated";
const DEFAULT_BLURB =
  "One email on Tuesdays: newly added and updated employer plans, each with its sources, plus IRS limit changes when they're announced. Free. Unsubscribe anytime.";
const DEFAULT_SUCCESS = "You're on the list. First email arrives Tuesday.";
const DEFAULT_CTA = "Get the weekly list";

export default function SignupForm({
  source = "site",
  cta = DEFAULT_CTA,
  heading = DEFAULT_HEADING,
  blurb = DEFAULT_BLURB,
  compact = false,
  id,
  defaultEmail = "",
}: {
  source?: string;
  cta?: string;
  heading?: string | null;
  blurb?: string | null;
  compact?: boolean;
  id?: string;
  defaultEmail?: string;
}) {
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("busy");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fd.get("email"), company_website: fd.get("company_website"), source }),
      });
      const data = await res.json();
      if (data.ok) {
        setState("ok");
        setMsg(DEFAULT_SUCCESS);
      } else {
        setState("err");
        setMsg(data.error || "Something went wrong.");
      }
    } catch {
      setState("err");
      setMsg("Something went wrong.");
    }
  }
  if (state === "ok") return <p className="msg-ok">{msg}</p>;
  return (
    <form onSubmit={onSubmit} noValidate id={id} className={compact ? "signup-form compact" : "signup-form"}>
      {heading ? <h2 className="signup-heading">{heading}</h2> : null}
      <div className="signup">
        <input
          type="email"
          name="email"
          required
          placeholder="you@email.com"
          aria-label="Email address"
          autoComplete="email"
          defaultValue={defaultEmail}
        />
        <input className="hp" tabIndex={-1} name="company_website" autoComplete="off" aria-hidden="true" />
        <button className="btn" disabled={state === "busy"}>
          {state === "busy" ? "Adding..." : cta}
        </button>
      </div>
      {state === "err" && <p className="msg-err small">{msg}</p>}
      {blurb ? (
        <p className="small muted" style={{ margin: "6px 0 0" }}>
          {blurb}
        </p>
      ) : null}
    </form>
  );
}
