import EmployerList from "@/components/EmployerList";
import SignupForm from "@/components/SignupForm";
import { getEntries } from "@/lib/db";
import { trackPageview } from "@/lib/track";

export const dynamic = "force-dynamic";

export default async function Home() {
  await trackPageview("/");
  const entries = await getEntries();
  const industries = [...new Set(entries.map((e) => e.industry))].sort();
  const yes = entries.filter((e) => e.mbdr === "yes").length;
  return (
    <>
      <h1>Which employers allow the mega backdoor Roth?</h1>
      <p className="lead" style={{ fontWeight: 600, color: "var(--fg)", marginBottom: 8 }}>
        For W-2 employees who already max their 401(k).
      </p>
      <p className="lead">
        {entries.length} employers, {yes} reported to allow after-tax 401(k) contributions plus a Roth conversion. Every entry
        links its sources.
      </p>
      <div id="signup" className="signup-hero">
        <SignupForm source="home-hero" cta="Email me Tuesday's list" compact />
      </div>
      <EmployerList entries={entries} industries={industries} />
      <p className="small muted" style={{ marginTop: 16 }}>
        Missing your employer or something&apos;s out of date? <a href="/submit">Add or fix your plan</a>. New to this?{" "}
        <a href="/mega-backdoor-roth">Here&apos;s how it works</a>.
      </p>
    </>
  );
}
