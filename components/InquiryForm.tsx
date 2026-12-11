"use client";
import { useState } from "react";

export default function InquiryForm() {
  const [state, setState] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("busy");
    try {
      const res = await fetch("/api/sponsor-inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(fd.entries())),
      });
      const data = await res.json();
      if (data.ok) {
        setState("ok");
        setMsg("Thanks. We'll reply by email soon.");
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
    <form onSubmit={onSubmit} className="card" noValidate>
      <div className="row">
        <div>
          <label htmlFor="name">Name</label>
          <input id="name" name="name" required autoComplete="name" />
        </div>
        <div>
          <label htmlFor="iemail">Email</label>
          <input id="iemail" name="email" type="email" required autoComplete="email" />
        </div>
      </div>
      <div className="row">
        <div>
          <label htmlFor="company">Company</label>
          <input id="company" name="company" autoComplete="organization" />
        </div>
        <div>
          <label htmlFor="website">Website</label>
          <input id="website" name="website" placeholder="https://" />
        </div>
      </div>
      <label htmlFor="message">Message</label>
      <textarea id="message" name="message" rows={5} required placeholder="What would you like to promote, and which week?" />
      <input className="hp" tabIndex={-1} name="company_website" autoComplete="off" aria-hidden="true" />
      <p>
        <button className="btn" disabled={state === "busy"}>
          {state === "busy" ? "Sending..." : "Get in touch"}
        </button>
      </p>
      {state === "err" && <p className="msg-err small">{msg}</p>}
    </form>
  );
}
