import Link from "next/link";
import { ArrowRight, ListChecks, Plus, Users, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PhotoCredits,
  PhotoMosaic,
} from "@/features/home/components/photo-mosaic";
import { CategoryIcon } from "@/features/reports/components/category-icon";
import { ReportCard } from "@/features/reports/components/report-card";
import { getCategories, getRecentReports } from "@/features/reports/queries";

const STEPS = [
  { icon: Camera, title: "Report it", text: "Describe the problem, add a photo and drop a pin where it is." },
  { icon: Users, title: "Neighbours confirm", text: "Residents who have seen it too back you up with one tap." },
  { icon: ListChecks, title: "Follow it through", text: "Every status change is on the timeline. Confirmation is evidence, not official verification." },
];

export default async function HomePage() {
  const [reports, categories] = await Promise.all([
    getRecentReports(4),
    getCategories(),
  ]);

  return (
    <div className="grid gap-16">
      <section className="grid items-center gap-10 py-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="grid gap-6">
          <p className="w-fit rounded-full bg-accent px-3.5 py-1 text-sm font-semibold text-accent-foreground">
            Community service-issue register
          </p>
          <h1 className="text-5xl font-extrabold leading-[1.02] sm:text-6xl">
            See it. Report it.{" "}
            <span className="rounded-2xl bg-cta/70 px-2 box-decoration-clone">
              Follow it through.
            </span>
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Water leaks, outages, potholes and dumping, recorded by neighbours
            in one place where everyone can see what happens next.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="cta" className="h-12 gap-2 rounded-2xl px-6 text-base">
              <Link href="/report/new">
                <Plus aria-hidden strokeWidth={3} />
                Report an issue
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-12 gap-2 rounded-2xl bg-card px-6 text-base">
              <Link href="/reports">
                Browse reports
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-2">
          <PhotoMosaic />
          <PhotoCredits />
        </div>
      </section>

      <section aria-labelledby="categories" className="grid gap-5">
        <h2 id="categories" className="text-3xl font-extrabold">
          What can you report?
        </h2>
        <ul className="flex flex-wrap gap-3">
          {categories.map((category) => (
            <li key={category.slug} className="min-w-0 flex-1 basis-56">
              <Link
                href={`/reports?category=${category.slug}`}
                className="flex h-full items-center gap-3 rounded-xl border border-l-4 border-l-primary bg-card p-3 text-sm font-semibold transition-shadow hover:shadow-md"
              >
                <CategoryIcon slug={category.slug} className="size-10" />
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="recent" className="grid gap-5">
        <div className="flex items-end justify-between gap-4">
          <h2 id="recent" className="text-3xl font-extrabold">
            Latest reports <span className="text-base font-semibold text-muted-foreground">(demo)</span>
          </h2>
          <Link href="/reports" className="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-primary">
            See all <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        <ul className="grid gap-3 md:grid-cols-2">
          {reports.map((report) => (
            <li key={report.id}>
              <ReportCard report={report} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how" className="grid gap-5">
        <h2 id="how" className="text-3xl font-extrabold">
          How it works
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="grid content-start gap-3 rounded-3xl border bg-card p-6">
              <span className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-2xl bg-cta font-display text-lg font-extrabold text-cta-foreground">
                  {index + 1}
                </span>
                <step.icon aria-hidden className="size-5 text-primary" />
              </span>
              <h3 className="text-lg font-bold">{step.title}</h3>
              <p className="text-sm text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col items-start justify-between gap-5 rounded-[2rem] bg-ink p-8 text-ink-foreground sm:flex-row sm:items-center sm:p-10">
        <div>
          <h2 className="text-3xl font-extrabold">Spotted something broken?</h2>
          <p className="mt-1 text-ink-foreground/80">
            It takes about two minutes. Your report is public; your name and
            contact details are not.
          </p>
        </div>
        <Button asChild variant="cta" className="h-12 shrink-0 rounded-2xl px-6 text-base">
          <Link href="/report/new">Report an issue</Link>
        </Button>
      </section>
    </div>
  );
}
