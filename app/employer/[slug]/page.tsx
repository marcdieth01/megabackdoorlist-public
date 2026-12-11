import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SignupForm from "@/components/SignupForm";
import { getEntry } from "@/lib/db";
import { trackPageview } from "@/lib/track";
import { CONVERSION_LABEL, SOURCE_KIND_LABEL } from "@/lib/types";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const e = await getEntry(slug);
  if (!e) return { title: "Employer not found" };
  const verdict = e.mbdr === "yes" ? "reported to allow" : e.mbdr === "no" ? "reported not to allow" : "unclear on";
  return {
    title: `${e.name} 401(k): after-tax contributions and mega backdoor Roth`,
    description: `${e.name} is ${verdict} the mega backdoor Roth. After-tax: ${e.after_tax}. Conversion: ${CONVERSION_LABEL[e.conversion]}. Sources listed.`,
    alternates: { canonical: `/employer/${e.slug}` },
  };
}

export default async function EmployerPage({ params }: P) {
  const { slug } = await params;
  const e = await getEntry(slug);
  if (!e) notFound();
  await trackPageview(`/employer/${slug}`);
  const yn = { yes: "Yes", no: "No", unknown: "Unknown" }[e.after_tax];
  const mb = { yes: "Yes (reported)", no: "No (reported)", unclear: "Unclear" }[e.mbdr];
  const userReported = e.sources.every((s) => s.kind === "user_reported");
  return (
    <article>
      <p className="small">
        <a href="/">← All employers</a>
      </p>
      <h1>{e.name}</h1>
      <p className="lead">{e.industry}</p>
      {userReported && (
        <p className="notice">
          This entry is user-reported from a forum. Treat it as a lead, not a fact, and confirm with the plan&apos;s summary plan
          description or benefits team.
        </p>
      )}
      <table className="facts">
        <tbody>
          <tr>
            <th>Mega backdoor Roth</th>
            <td>
              <span className={`pill ${e.mbdr}`}>{mb}</span>
            </td>
          </tr>
          <tr>
            <th>After-tax (non-Roth) contributions</th>
            <td>{yn}</td>
          </tr>
          <tr>
            <th>Conversion method</th>
            <td>{CONVERSION_LABEL[e.conversion]}</td>
          </tr>
          <tr>
            <th>Notes</th>
            <td>{e.notes || "-"}</td>
          </tr>
          <tr>
            <th>Last verified</th>
            <td>{e.last_verified}</td>
          </tr>
        </tbody>
      </table>
      <div className="card" style={{ marginTop: 16 }}>
        <SignupForm source={`employer:${e.slug}`} cta={`Email me if ${e.name} changes`} />
      </div>
      <h2>Sources</h2>
      <ul>
        {e.sources.map((s) => (
          <li key={s.url} style={{ marginBottom: 8 }}>
            <a href={s.url} rel="nofollow noopener" target="_blank">
              {s.label}
            </a>
            <br />
            <span className="small muted">{SOURCE_KIND_LABEL[s.kind]}</span>
          </li>
        ))}
      </ul>
      <p>
        Know this plan? <a href={`/submit?slug=${e.slug}&employer=${encodeURIComponent(e.name)}`}>Send a fix or a source</a>. A
        link to the summary plan description or benefits page helps most. Every change is reviewed before it goes live.
      </p>
      <p className="small muted">Plans change. This is a reference, not financial, tax, or legal advice.</p>
    </article>
  );
}
