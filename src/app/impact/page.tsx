import { ImpactDashboard } from "@/components/ImpactDashboard";
import { TopBar } from "@/components/TopBar";

export default function ImpactPage() {
  return (
    <main className="relative min-h-dvh">
      <TopBar active="impact" />
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 pt-24 pb-24 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-bold">My Impact</h1>
        <ImpactDashboard />
      </div>
    </main>
  );
}
