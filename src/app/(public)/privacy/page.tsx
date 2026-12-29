import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <div className="grid max-w-2xl gap-4">
      <h1 className="text-4xl font-extrabold">Privacy notice</h1>
      <p className="text-sm text-muted-foreground">
        Draft. It describes what the software does today. It must be completed and reviewed by someone qualified,
        including against POPIA, and given the operator&apos;s name and contact details, before real people use CivicPulse.
      </p>

      <h2 className="mt-2 text-xl font-bold">What we store</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <strong>Your account:</strong> your email address, a protected form of your password (we cannot read it), your
          display name and, if you give it, your suburb. A cookie keeps you logged in.
        </li>
        <li>
          <strong>Your reports:</strong> the title, description, category, suburb, the exact map pin you chose and any
          photos. Reports are public. Pins are shown exactly, so do not pin your own home.
        </li>
        <li>
          <strong>Your activity:</strong> reports you confirm (&quot;I see this too&quot;), reports you flag, and status
          changes you make to your own reports.
        </li>
      </ul>

      <h2 className="mt-2 text-xl font-bold">What is public, and what is not</h2>
      <p>
        A report&apos;s content is public, but it never shows who wrote it. Your email address is never shown. Photos are
        checked by a moderator before they appear, and the details hidden inside a photo file (such as where it was
        taken) are removed when it is saved. Moderators and administrators can see who wrote a report so they can deal
        with abuse.
      </p>

      <h2 className="mt-2 text-xl font-bold">Search terms</h2>
      <p>
        Search terms appear in the page address, so your browser history and the hosting server may record them.
      </p>

      <h2 className="mt-2 text-xl font-bold">Still to be decided before launch</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Who operates CivicPulse and how to contact them.</li>
        <li>How long reports and accounts are kept.</li>
        <li>How you ask to see, correct or delete your data.</li>
        <li>Which companies process the data on our behalf (the hosting and database providers).</li>
      </ul>
      <p className="text-sm text-muted-foreground">
        CivicPulse is independent and is not part of any municipality or government department.
      </p>
    </div>
  );
}
