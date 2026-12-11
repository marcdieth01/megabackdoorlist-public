"use client";
import { useEffect, useState } from "react";
import SignupForm from "@/components/SignupForm";

export default function SubmitForm() {
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");
  const [employer, setEmployer] = useState("");
  const [entrySlug, setEntrySlug] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setEmployer(p.get("employer") || "");
    setEntrySlug(p.get("slug") || "");
  }, []);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = typeof fd.get("email") === "string" ? String(fd.get("email")).trim() : "";
    setState("busy");
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(fd.entries())),
      });
      const data = await res.json();
      if (data.ok) {
        setSubmittedEmail(email);
        setState("ok");
        setMsg("Thanks. It's in the review queue. We check every submission before it goes live.");
      } else {
        setState("err");
        setMsg(data.error || "Something went wrong.");
      }
    } catch {
      setState("err");
      setMsg("Something went wrong.");
    }
  }
  if (state === "ok") {
    return (
      <>
        <p className="msg-ok">{msg}</p>
        <div className="card" style={{ marginTop: 16 }}>
          <SignupForm
            source="submit-success"
            heading="Want an email when it's published?"
            cta="Email me when it's published"
            defaultEmail={submittedEmail}
          />
        </div>
      </>
    );
  }
  return (
    <form onSubmit={onSubmit} className="card" noValidate>
      <input type="hidden" name="entry_slug" value={entrySlug} />
      <label htmlFor="employer">Employer</label>
      <input id="employer" name="employer" required value={employer} onChange={(e) => setEmployer(e.target.value)} placeholder="Company name" />
      <label htmlFor="details">Plan details</label>
      <textarea
        id="details"
        name="details"
        required
        rows={6}
        placeholder="Does the 401(k) allow after-tax (non-Roth) contributions? In-plan Roth conversion, in-service withdrawal to a Roth IRA, or both? Automatic conversion? Any after-tax cap? Recordkeeper? What year is this from?"
      />
      <label htmlFor="source_url">Source link (optional)</label>
      <input id="source_url" name="source_url" type="url" placeholder="Link to an SPD, benefits page, or post" />
      <label htmlFor="email">Your email (optional, only if we have a question)</label>
      <input id="email" name="email" type="email" autoComplete="email" />
      <input className="hp" tabIndex={-1} name="company_website" autoComplete="off" aria-hidden="true" />
      <p className="small muted">Don&apos;t include personal account details. Submissions are reviewed before they appear.</p>
      <button className="btn" disabled={state === "busy"}>
        {state === "busy" ? "Sending..." : "Submit for review"}
      </button>
      {state === "err" && <p className="msg-err small">{msg}</p>}
    </form>
  );
}
