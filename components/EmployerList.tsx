"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Entry } from "@/lib/types";
import { CONVERSION_LABEL } from "@/lib/types";
import SignupForm from "@/components/SignupForm";
import { noResultSource, sanitizeSearchQuery } from "@/lib/signupSource";

const YN_LABEL = { yes: "Yes", no: "No", unknown: "Unknown" } as const;
const MBDR_LABEL = { yes: "Mega backdoor: yes", no: "Mega backdoor: no", unclear: "Mega backdoor: unclear" } as const;

function sourceKinds(e: Entry) {
  if (e.sources.some((s) => s.kind === "official")) return "Official source";
  if (e.sources.some((s) => s.kind === "third_party")) return "Third-party source";
  return "User-reported";
}

export default function EmployerList({ entries, industries }: { entries: Entry[]; industries: string[] }) {
  const [q, setQ] = useState("");
  const [industry, setIndustry] = useState("");
  const [conv, setConv] = useState("");
  const [status, setStatus] = useState("");
  const logged = useRef(new Set<string>());

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("q")) setQ(p.get("q") || "");
    if (p.get("industry")) setIndustry(p.get("industry") || "");
  }, []);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return entries.filter((e) => {
      if (industry && e.industry !== industry) return false;
      if (status && e.mbdr !== status) return false;
      if (conv) {
        if (conv === "in_plan" && !(e.conversion === "in_plan" || e.conversion === "both")) return false;
        if (conv === "in_service" && !(e.conversion === "in_service" || e.conversion === "both")) return false;
        if (conv === "both" && e.conversion !== "both") return false;
      }
      if (!needle) return true;
      return (e.name + " " + e.industry + " " + e.notes).toLowerCase().includes(needle);
    });
  }, [entries, q, industry, conv, status]);

  useEffect(() => {
    const needle = q.trim().toLowerCase();
    if (needle.length < 3 || results.length > 0 || industry || conv || status) return;
    const t = setTimeout(() => {
      if (logged.current.has(needle)) return;
      logged.current.add(needle);
      fetch("/api/search-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: needle }),
        keepalive: true,
      }).catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [q, results.length, industry, conv, status]);

  const displayQuery = sanitizeSearchQuery(q);
  const noMatchHeading = displayQuery
    ? `We don't have ${displayQuery} yet. Want an email when we do?`
    : "We don't have a match yet. Want an email when we do?";

  return (
    <>
    <section aria-label="Employer list">
      <div className="filters">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search employers, e.g. Microsoft"
          aria-label="Search employers"
        />
        <select value={industry} onChange={(e) => setIndustry(e.target.value)} aria-label="Industry">
          <option value="">All industries</option>
          {industries.map((i) => (
            <option key={i} value={i}>
              {i}
            </option>
          ))}
        </select>
        <select value={conv} onChange={(e) => setConv(e.target.value)} aria-label="Conversion type">
          <option value="">Any conversion type</option>
          <option value="in_plan">In-plan Roth conversion</option>
          <option value="in_service">In-service withdrawal</option>
          <option value="both">Both</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Mega backdoor status">
          <option value="">Any status</option>
          <option value="yes">Offers it</option>
          <option value="unclear">Unclear</option>
          <option value="no">Doesn&apos;t offer it</option>
        </select>
      </div>
      <p className="count" aria-live="polite">
        {results.length} of {entries.length} employers
      </p>
      {results.length === 0 ? (
        <div className="card noresult-card">
          <SignupForm source={noResultSource(q)} cta="Notify me" heading={noMatchHeading} compact />
          <p className="small" style={{ margin: "10px 0 0" }}>
            Know this plan?{" "}
            <a href={`/submit${q ? `?employer=${encodeURIComponent(q)}` : ""}`}>Add it, and a source if you have one</a>. Every
            submission is reviewed before it goes live.
          </p>
        </div>
      ) : (
        <ul className="list">
          {results.map((e) => (
            <li key={e.slug} className="item">
              <div className="top">
                <a className="name" href={`/employer/${e.slug}`}>
                  {e.name}
                </a>
                <span className={`pill ${e.mbdr}`}>{MBDR_LABEL[e.mbdr]}</span>
              </div>
              <div className="facts">
                <span>
                  <b>After-tax:</b> {YN_LABEL[e.after_tax]}
                </span>
                <span>
                  <b>Conversion:</b> {CONVERSION_LABEL[e.conversion]}
                </span>
                <span className="tag">{e.industry}</span>
              </div>
              {e.notes && <p className="notes">{e.notes}</p>}
              <div className="meta">
                {sourceKinds(e)} · Last verified {e.last_verified} ·{" "}
                <a href={`/employer/${e.slug}`}>Sources</a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
      {results.length > 0 ? (
        <div className="card" style={{ marginTop: 20 }}>
          <SignupForm source="home" />
        </div>
      ) : null}
    </>
  );
}
