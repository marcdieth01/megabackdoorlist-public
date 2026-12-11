import type { Metadata } from "next";
import { trackPageview } from "@/lib/track";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { absolute: "About After-Tax 401k List | megabackdoorlist.com" },
  description:
    "Who runs After-Tax 401k List (megabackdoorlist.com), how employer entries are sourced and corrected, and how the site is funded.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  await trackPageview("/about");
  return (
    <article className="prose">
      <h1>About After-Tax 401k List</h1>
      <p>
        After-Tax 401k List (megabackdoorlist.com) is a crowdsourced list of US employers whose 401(k) plans reportedly allow after-tax
        (non-Roth) contributions plus an in-plan Roth conversion or an in-service withdrawal. Together, those features are often called
        the &quot;mega backdoor Roth.&quot; Every entry lists its sources.
      </p>

      <h2>Who runs it</h2>
      <p>
        After-Tax 401k List is run and edited by <strong>Marc Dieth</strong>.
      </p>
      <p>
        One forgotten IRA can make a backdoor Roth taxable. One unread plan document can leave an after-tax 401(k) option sitting
        unused. I started this list because answers like these shouldn&apos;t be so hard to find.
      </p>
      <p>
        I&apos;m Marc Dieth. I explain retirement-account rules step by step, in plain English, for DIY index fund investors who like to
        handle their own money. Every entry links to its source so you can check it yourself, and I&apos;ll tell you when something depends
        on your own plan or situation.
      </p>
      <p>
        In November 2026 I launched megabackdoorlist.com, a crowdsourced list of employers whose 401(k) plans reportedly allow after-tax
        contributions and the mega backdoor Roth.
      </p>
      <p>
        Marc Dieth is not a registered investment adviser, broker-dealer, CPA, or attorney. Content is educational only and is not
        personalized financial, tax, or legal advice.
      </p>

      <h2>Why the list exists</h2>
      <p>
        Whether a 401(k) reportedly allows after-tax contributions, and whether that money can be moved to Roth, depends on each
        employer&apos;s plan. That information is often spread across plan documents, benefits pages, and forum posts. This list collects
        what&apos;s publicly reported, employer by employer, with links to the sources so you can check them yourself.
      </p>
      <p>The list describes plan features. It doesn&apos;t tell anyone what to do with them.</p>

      <h2>How entries are sourced</h2>
      <ul>
        <li>
          <strong>Every entry links its sources.</strong> Each source is labeled as one of:
          <ul>
            <li>
              <strong>Official:</strong> a plan document or the employer&apos;s own benefits page.
            </li>
            <li>
              <strong>Third-party:</strong> for example, an article or a guide published by a financial firm.
            </li>
            <li>
              <strong>User-reported:</strong> for example, a forum post or a reader submission.
            </li>
          </ul>
        </li>
        <li>
          <strong>Each entry shows a &quot;Last verified&quot; date.</strong> It&apos;s the date of the entry&apos;s most recent source or recheck,
          whichever is newer. Entries are being rechecked against their sources on a rolling basis.
        </li>
        <li>
          <strong>Statuses are &quot;reported,&quot; not guaranteed.</strong> Plans change, and a source can be out of date. Employers on the list
          reportedly allow after-tax or mega backdoor contributions; that is not stated as verified fact.
        </li>
        <li>
          <strong>Reader submissions are reviewed before they appear.</strong> Nothing a reader sends goes live automatically.
        </li>
      </ul>
      <p>
        The first 38 employers on the list were compiled in November 2026 with the help of an AI assistant, using web searches and the
        public pages it found. No purchased or third-party dataset was used. Four entries (Microsoft, NVIDIA, Boeing, and AECOM) cite
        the employer&apos;s own benefits pages or official documents. The 26 law firm entries come from a user-compiled thread on Reddit&apos;s
        r/biglaw, so they are user-reported. The rest cite third-party pages, mostly financial planner and wealth-advisor articles plus
        one engineers&apos; union site. Most entries have a single source, and each employer page links to it, so you can check it yourself.
        Marc Dieth is personally spot-checking selected entries against their sources. If you spot an error, please{" "}
        <a href="/submit">send a fix</a>.
      </p>

      <h2>Corrections and additions</h2>
      <p>
        If your plan is missing or an entry is wrong, use <a href="/submit">Add or fix your plan</a>. A link to your summary plan
        description (SPD) or benefits page helps most. Please don&apos;t include personal account details. Submissions are reviewed before
        they appear.
      </p>

      <h2>How the site is funded</h2>
      <p>
        The site and the Tuesday newsletter, <em>The Backdoor Brief</em> (byline: Marc Dieth — explaining the rules step by step in
        plain English), are free. They&apos;re funded by sponsors: one sponsor per week, shown in the bar at the top of the site and in that
        week&apos;s issue of <em>The Backdoor Brief</em>. The newsletter goes out Tuesdays at 7 AM ET. Details are on the{" "}
        <a href="/sponsor">Sponsor</a> page.
      </p>
      <ul>
        <li>Sponsorships are clearly labeled &quot;Sponsor.&quot;</li>
        <li>Sponsors don&apos;t influence which employers are listed or what an entry says.</li>
        <li>Sponsors don&apos;t receive subscribers&apos; email addresses. They get click counts for their week.</li>
        <li>The site doesn&apos;t use affiliate links.</li>
      </ul>

      <h2>Not advice</h2>
      <p>
        After-Tax 401k List is a crowdsourced reference. Plans change; always confirm with your plan documents or benefits team.
        Nothing here is financial, tax, or legal advice.
      </p>
      <p>
        This site explains how plan features work and reports which employers&apos; plans reportedly allow those features. It doesn&apos;t
        recommend contributing, converting, or any other action. Taxes and plan rules depend on your situation and your plan document;
        talk to a qualified tax professional or your plan administrator before acting.
      </p>

      <h2>Contact</h2>
      <p>
        Email: <a href="mailto:hello@megabackdoorlist.com">hello@megabackdoorlist.com</a>
      </p>
      <p>Mailing address: PO Box 341, Davenport, FL 33836</p>
      <p>
        For corrections, please use <a href="/submit">Add or fix your plan</a>. For sponsorships, use the form on the{" "}
        <a href="/sponsor">Sponsor</a> page.
      </p>
    </article>
  );
}
