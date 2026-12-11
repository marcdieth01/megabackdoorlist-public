import type { Metadata } from "next";
import SubmitForm from "@/components/SubmitForm";
import { trackPageview } from "@/lib/track";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Add or fix your plan",
  description: "Tell us whether your employer's 401(k) allows after-tax contributions and Roth conversions. Every submission is reviewed.",
  alternates: { canonical: "/submit" },
};

export default async function SubmitPage() {
  await trackPageview("/submit");
  return (
    <>
      <h1>Add or fix your plan</h1>
      <p className="lead">
        If you know whether an employer&apos;s 401(k) allows after-tax (non-Roth) contributions and a Roth conversion or in-service
        withdrawal, share what you know. A link to the summary plan description or benefits page helps most. Every submission is
        reviewed before it goes live, and you should still confirm the plan rules for yourself.
      </p>
      <SubmitForm />
    </>
  );
}
