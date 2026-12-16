import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <div className="grid max-w-2xl gap-4">
      <h1 className="text-4xl font-extrabold">Privacy notice</h1>
      <p className="text-sm text-muted-foreground">
        Draft. It must be completed and reviewed, including against POPIA, before
        real people use CivicPulse.
      </p>
      <p>
        This test version has no accounts and stores nothing you enter. Search
        terms appear in the page address, so your browser history and the hosting
        server may record them.
      </p>
      <p>
        The planned service will keep your email address private, will not show
        who submitted a report publicly, and will publish photos only after a
        moderator has reviewed them.
      </p>
    </div>
  );
}
