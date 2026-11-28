import { GlobeScreen } from "@/components/GlobeScreen";

export default function HomePage() {
  return (
    <main className="h-dvh w-full bg-radial from-bg to-bg-end">
      <h1 className="sr-only">Charitopia globe</h1>
      <GlobeScreen />
    </main>
  );
}
