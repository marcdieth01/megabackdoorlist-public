"use client";
import { useEffect, useState } from "react";

type Props = {
  sponsor: { slug: string; name: string; tagline: string } | null;
  hasSubscribers?: boolean;
};

export default function SponsorBar({ sponsor, hasSubscribers = false }: Props) {
  const key = `sponsorbar-closed:${sponsor?.slug ?? (hasSubscribers ? "placeholder" : "signup")}`;
  const [open, setOpen] = useState(true);
  useEffect(() => {
    try {
      if (sessionStorage.getItem(key) === "1") setOpen(false);
    } catch {
      /* ignore */
    }
  }, [key]);
  if (!open) return null;
  const close = () => {
    try {
      sessionStorage.setItem(key, "1");
    } catch {
      /* ignore */
    }
    setOpen(false);
  };
  const showSignup = !sponsor && !hasSubscribers;
  return (
    <div className="sponsorbar" role="complementary" aria-label={showSignup ? "Newsletter signup" : "Sponsor"}>
      <div className="wrap">
        <span className="lbl">{showSignup ? "Free" : "Sponsor"}</span>
        <span className="txt">
          {sponsor ? (
            <>
              <a href={`/go/${sponsor.slug}`} rel="sponsored noopener" target="_blank">
                {sponsor.name}
              </a>
              {sponsor.tagline ? ` - ${sponsor.tagline}` : ""}
            </>
          ) : showSignup ? (
            <>
              <a href="/#signup">Email me Tuesday&apos;s list</a>
            </>
          ) : (
            <>
              <a href="/sponsor">Sponsor this list</a> - reach people maxing out their 401(k).
            </>
          )}
        </span>
        <button type="button" aria-label={showSignup ? "Close signup bar" : "Close sponsor bar"} onClick={close}>
          ×
        </button>
      </div>
    </div>
  );
}
