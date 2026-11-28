import { ChartPie, Globe as GlobeIcon } from "lucide-react";
import Link from "next/link";
import { TopBar } from "@/components/TopBar";

export default function ImpactPage() {
  // TODO(hackathon): placeholder until the My Impact dashboard (#11) lands.
  return (
    <main className="relative min-h-dvh">
      <TopBar active="impact" />
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 pt-24 pb-24 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-bold">My Impact</h1>
        <section className="flex flex-col items-center gap-4 rounded-xl bg-surface p-6 text-center shadow-md">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
            <ChartPie className="size-6" aria-hidden />
          </span>
          <p className="text-lg text-fg-muted">Your donations will show up here once you send some.</p>
          <Link
            href="/"
            className="flex h-10 items-center gap-2 rounded-full bg-primary-soft px-4 font-medium text-primary transition-colors duration-200 ease-out hover:bg-primary hover:text-primary-fg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
          >
            <GlobeIcon className="size-5" aria-hidden />
            Go to the globe
          </Link>
        </section>
      </div>
    </main>
  );
}
