import type { Metadata, Viewport } from "next";
import "./globals.css";
import SponsorBar from "@/components/SponsorBar";
import { getActiveSponsor, getSignupCount } from "@/lib/db";
import { SITE_NAME, SITE_TAGLINE, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${SITE_NAME}: employers that allow the mega backdoor Roth`, template: `%s | ${SITE_NAME}` },
    description:
      "A crowdsourced list of US employers whose 401(k) plans allow after-tax contributions and in-plan Roth conversions or in-service withdrawals (the mega backdoor Roth). Every entry lists its sources.",
    openGraph: { siteName: SITE_NAME, type: "website", title: SITE_NAME, description: SITE_TAGLINE },
    twitter: { card: "summary_large_image", title: SITE_NAME, description: SITE_TAGLINE },
    alternates: { canonical: "/" },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0f6b4f" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [sponsor, signupCount] = await Promise.all([getActiveSponsor(), getSignupCount()]);
  return (
    <html lang="en">
      <body>
        <SponsorBar
          sponsor={sponsor ? { slug: sponsor.slug, name: sponsor.name, tagline: sponsor.tagline } : null}
          hasSubscribers={signupCount > 0}
        />
        <header className="site">
          <div className="wrap">
            <a href="/" className="brand">
              After-Tax <span>401k</span> List
            </a>
            <nav className="main" aria-label="Main">
              <a href="/">Employers</a>
              <a href="/mega-backdoor-roth">How it works</a>
              <a href="/submit">Add or fix your plan</a>
              <a href="/sponsor">Sponsor</a>
            </nav>
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="site">
          <div className="wrap">
            <p>
              {SITE_NAME} is a crowdsourced reference. Plans change; always confirm with your plan documents or benefits team.
              Nothing here is financial, tax, or legal advice.
            </p>
            <p>
              <a href="/submit">Add or fix your plan</a> · <a href="/mega-backdoor-roth">How the mega backdoor Roth works</a> ·{" "}
              <a href="/sponsor">Sponsor this list</a> · <a href="/about">About</a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
