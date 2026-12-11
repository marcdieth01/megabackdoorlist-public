import type { Metadata } from "next";
import SignupForm from "@/components/SignupForm";
import { trackPageview } from "@/lib/track";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "How the mega backdoor Roth works (2026 IRS limits)",
  description:
    "A plain explanation of after-tax 401(k) contributions, in-plan Roth conversions, and in-service withdrawals, with the 2026 IRS limits from irs.gov. Not financial advice.",
  alternates: { canonical: "/mega-backdoor-roth" },
};

const IRS_NEWS = "https://www.irs.gov/newsroom/401k-limit-increases-to-24500-for-2026-ira-limit-increases-to-7500";
const IRS_NOTICE = "https://www.irs.gov/pub/irs-drop/n-25-67.pdf";

export default async function Explainer() {
  await trackPageview("/mega-backdoor-roth");
  return (
    <article className="prose">
      <h1>How the mega backdoor Roth works</h1>
      <p className="notice">
        <strong>Not financial advice.</strong> This page explains how the rules and plan features work. It doesn&apos;t tell you
        what to do. Taxes and plan rules depend on your situation and your plan document; talk to a qualified tax professional or
        your plan administrator before acting.
      </p>

      <h2>The short version</h2>
      <p>
        &quot;Mega backdoor Roth&quot; is a nickname, not an IRS term. It describes two plan features used together: (1) the 401(k) accepts
        after-tax (non-Roth) contributions on top of your regular pre-tax or Roth deferrals, and (2) the plan lets you move that
        after-tax money into Roth, either inside the plan or out to a Roth IRA. Both features have to be in your plan. Many plans have
        neither.
      </p>

      <h2>Three kinds of employee money in a 401(k)</h2>
      <ul>
        <li>
          <strong>Pre-tax deferrals:</strong> taxed when withdrawn.
        </li>
        <li>
          <strong>Roth deferrals:</strong> taxed now; qualified withdrawals of contributions and earnings are tax-free.
        </li>
        <li>
          <strong>After-tax (non-Roth) contributions:</strong> taxed now, but earnings on them are taxed when withdrawn unless the money
          is converted to Roth. These don&apos;t count toward the regular deferral limit; they count toward the overall annual limit.
        </li>
      </ul>

      <h2>The two ways to get after-tax money into Roth</h2>
      <ul>
        <li>
          <strong>In-plan Roth conversion</strong> (also called an in-plan Roth rollover): the plan moves after-tax money into the Roth
          401(k) bucket. Some plans can do this automatically for each contribution.
        </li>
        <li>
          <strong>In-service withdrawal</strong>: while still employed, you withdraw the after-tax money and roll it to a Roth IRA (and
          any earnings typically to a traditional IRA or Roth IRA, with tax on the earnings if they go to Roth).
        </li>
      </ul>
      <p>
        Either way, earnings that build up on after-tax money before it&apos;s converted are generally taxable when converted. That&apos;s why
        plans that convert quickly, or automatically, come up so often on this list.
      </p>

      <h2>2026 IRS limits</h2>
      <table>
        <tbody>
          <tr>
            <th>Employee deferral limit (pre-tax + Roth), 401(k)/403(b)/457/TSP</th>
            <td>$24,500 (up from $23,500 in 2025)</td>
          </tr>
          <tr>
            <th>Catch-up contribution, age 50+</th>
            <td>$8,000 (so up to $32,500 in deferrals)</td>
          </tr>
          <tr>
            <th>Higher catch-up, ages 60 to 63</th>
            <td>$11,250 instead of $8,000</td>
          </tr>
          <tr>
            <th>Total annual additions to a defined contribution plan, section 415(c)</th>
            <td>$72,000 (up from $70,000)</td>
          </tr>
          <tr>
            <th>Compensation limit, section 401(a)(17)</th>
            <td>$360,000</td>
          </tr>
          <tr>
            <th>IRA contribution limit</th>
            <td>$7,500 (catch-up for 50+: $1,100)</td>
          </tr>
          <tr>
            <th>Roth IRA income phase-out</th>
            <td>
              $153,000 to $168,000 single and head of household; $242,000 to $252,000 married filing jointly
            </td>
          </tr>
        </tbody>
      </table>
      <p className="small muted">
        Sources: IRS,{" "}
        <a href={IRS_NEWS} rel="noopener" target="_blank">
          &quot;401(k) limit increases to $24,500 for 2026, IRA limit increases to $7,500&quot; (IR-2025-111, Nov. 13, 2025)
        </a>{" "}
        and{" "}
        <a href={IRS_NOTICE} rel="noopener" target="_blank">
          IRS Notice 2025-67
        </a>
        .
      </p>

      <div className="card" style={{ marginTop: 16, marginBottom: 8 }}>
        <SignupForm source="guide-limits" heading="Get an email when IRS limits change" />
      </div>

      <h2>How the room is calculated</h2>
      <p>
        The $72,000 section 415(c) limit covers everything added to your account in a year: your pre-tax and Roth deferrals, employer
        contributions (match, profit sharing), and after-tax contributions. Catch-up contributions don&apos;t count toward it. The space
        left after deferrals and employer money is the most that could go in as after-tax contributions, and your plan may cap it
        lower (for example a percent of pay or a fixed dollar amount).
      </p>
      <p>
        Example arithmetic only: if someone defers $24,500 and their employer adds $10,000, the remaining 415(c) room is $72,000 -
        $24,500 - $10,000 = $37,500. Whether any of that can be used depends entirely on the plan.
      </p>

      <h2>What to look for in your plan</h2>
      <ul>
        <li>Does the summary plan description mention &quot;after-tax contributions&quot; separate from Roth contributions?</li>
        <li>Does it mention &quot;in-plan Roth conversion&quot; or &quot;in-plan Roth rollover&quot;, or in-service withdrawals of after-tax money?</li>
        <li>Is there a separate cap on after-tax contributions, or a limit on how often you can convert?</li>
        <li>Can conversions be automatic?</li>
      </ul>
      <p>
        Found the answer for your employer? <a href="/submit">Add it to the list</a> so others can find it.
      </p>

      <div className="card" style={{ marginTop: 24 }}>
        <SignupForm source="explainer" />
      </div>
    </article>
  );
}
