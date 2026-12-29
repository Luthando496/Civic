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
        If you create an account, we store your email address, a protected form
        of your password, your display name and, if you give it, your suburb. A
        cookie keeps you logged in. Search terms appear in the page address, so
        your browser history and the hosting server may record them.
      </p>
      <p>
        Your email address is private and reports never show publicly who wrote
        them. When photos are added, they will be published only after a
        moderator has reviewed them.
      </p>
    </div>
  );
}
