import type { Metadata } from "next";

export const metadata: Metadata = { title: "Reporting guidelines" };

const GUIDELINES = [
  "Report problems with public infrastructure and services, not disputes with people.",
  "Describe what you saw. Do not accuse or name individuals or businesses.",
  "Keep faces, number plates, house numbers and documents out of photos.",
  "Do not mark your own home as the location.",
  "In an emergency or immediate danger, contact emergency services. CivicPulse does not respond to emergencies.",
];

export default function GuidelinesPage() {
  return (
    <div className="grid max-w-2xl gap-4">
      <h1 className="text-4xl font-extrabold">Reporting guidelines</h1>
      <p className="text-sm text-muted-foreground">Draft, to be reviewed before launch.</p>
      <ul className="list-disc space-y-2 pl-5">
        {GUIDELINES.map((guideline) => (
          <li key={guideline}>{guideline}</li>
        ))}
      </ul>
    </div>
  );
}
