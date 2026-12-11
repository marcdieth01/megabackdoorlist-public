import type { Metadata } from "next";
import InquiryForm from "@/components/InquiryForm";
import { getPublicStats } from "@/lib/db";
import { PUBLIC_SUBSCRIBER_THRESHOLD, SPONSOR_PRICE_USD } from "@/lib/site";
import { trackPageview } from "@/lib/track";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Sponsor the After-Tax 401k List",
  description: "One sponsor per week across the site bar and the weekly newsletter. Audience: people researching after-tax 401(k) and mega backdoor Roth plans.",
  alternates: { canonical: "/sponsor" },
};

function fmt(n: number) {
  return n.toLocaleString("en-US");
}

export default async function SponsorPage() {
  await trackPageview("/sponsor");
  const s = await getPublicStats();
  const isNew = s.subscribers < 50 && s.pageviews30d < 500;
  return (
    <>
      <h1>Sponsor this list</h1>
      <p className="lead">
        Readers here are looking up whether their 401(k) allows after-tax contributions and Roth conversions. That usually means they
        already max out their regular 401(k).
      </p>

      <h2>Current numbers</h2>
      {isNew && (
        <p className="notice">This is a new list, so the numbers are small and honest. They update live from our own database.</p>
      )}
      <div className="stats">
        {s.subscribers >= PUBLIC_SUBSCRIBER_THRESHOLD && (
          <div className="stat">
            <div className="n">{fmt(s.subscribers)}</div>
            <div className="l">newsletter subscribers</div>
          </div>
        )}
        <div className="stat">
          <div className="n">{fmt(s.pageviews30d)}</div>
          <div className="l">pageviews, last 30 days</div>
        </div>
        <div className="stat">
          <div className="n">{fmt(s.entries)}</div>
          <div className="l">employers listed</div>
        </div>
      </div>

      <h2>The offer</h2>
      <div className="card">
        <p style={{ marginTop: 0 }}>
          <strong>One sponsor per week. ${SPONSOR_PRICE_USD}/week.</strong>
        </p>
        <ul>
          <li>The sponsor bar at the top of every page for 7 days, linking to you</li>
          <li>A sponsor spot in that week&apos;s Tuesday newsletter</li>
          <li>Click counts for your week</li>
        </ul>
        <p className="small muted" style={{ marginBottom: 0 }}>
          We only take sponsors that fit the audience and we label every sponsorship clearly. No payment is taken on this site; we&apos;ll
          confirm details by email.
        </p>
      </div>

      <h2>Get in touch</h2>
      <InquiryForm />
    </>
  );
}
