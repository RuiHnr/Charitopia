import { GlobeScreen } from "@/components/GlobeScreen";

export default function HomePage() {
  return (
    <main className="h-dvh w-full bg-globe-sky">
      <h1 className="sr-only">Charitopia globe</h1>
      <GlobeScreen />
    </main>
  );
}
