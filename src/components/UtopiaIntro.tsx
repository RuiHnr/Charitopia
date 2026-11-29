"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useElementSize } from "@/hooks/useElementSize";
import { BUILDINGS_PER_INTRO, deriveArchetype } from "@/lib/archetype";
import { buildingsLeft } from "@/lib/utopia-buildings";
import type { Category, DonorProfile } from "@/lib/types";
import { ArchetypeCard } from "./ArchetypeCard";
import { ArchetypeReveal } from "./ArchetypeReveal";
import { BuildingMarker, type BuildingDropResult } from "./BuildingMarker";
import { BuildingTray } from "./BuildingTray";
import { CoachMark } from "./CoachMark";
import { HeartBurst, type Burst } from "./HeartBurst";
import { Button } from "./ui/Button";
import {
  BUILDINGS,
  isOverBuildingTray,
  placementAnnouncement,
  utopiaBoxPlacement,
  type IntroBuilding,
  type LatLng,
} from "./utopia-content";
import { WelcomeScreen } from "./WelcomeScreen";

/**
 * The walkthrough: the welcome card, then a box pointing at the globe, then one pointing at the
 * tray (it goes once the first building stands). Once per page load, like the intro itself: a retake
 * later in the same visit goes straight to the game.
 */
type GuideStep = "welcome" | "globe" | "tray" | "done";
let guidedThisLoad = false;
/** Where Next (or a click anywhere) takes the walkthrough. The welcome card has its own button. */
const NEXT_GUIDE: Record<GuideStep, GuideStep> = { welcome: "welcome", globe: "tray", tray: "done", done: "done" };

/** Ids for placed buildings, unique for the page's lifetime so React and the portals never mix two up. */
let nextBuildingId = 0;

/** globe.gl's HTML layer ignores the pointer by default; a placed building is dragged, so re-enable it. */
function buildingElement(): HTMLElement {
  const el = document.createElement("div");
  el.className = "pointer-events-auto";
  return el;
}

/**
 * `play`: the game. `clouds`: the twist's clouds are up; the game's chrome steps aside.
 * `glide`: the clouds have parted; the buildings glide to their real projects.
 */
export type IntroStep = "play" | "clouds" | "glide";

type Props = {
  /** The buildings standing on the globe; React renders into their globe.gl elements. */
  buildings: readonly IntroBuilding[];
  /** A new array after every change. A moved building is the same object with a new `home`. */
  onBuildingsChange: (buildings: IntroBuilding[]) => void;
  /** The globe spot under a viewport point, or null beside the globe (the donor may have turned it). */
  spotAt: (clientX: number, clientY: number) => LatLng | null;
  step: IntroStep;
  onComplete: (profile: DonorProfile) => void;
  /** Only for donors who already have an archetype: straight to the globe, no twist. */
  onSkip?: () => void;
};

export function UtopiaIntro({ buildings, onBuildingsChange, spotAt, step, onComplete, onSkip }: Props) {
  const twisting = step === "glide";
  const [showArchetype, setShowArchetype] = useState(false);
  const [guide, setGuide] = useState<GuideStep>(() => (guidedThisLoad ? "done" : "welcome"));
  const [bursts, setBursts] = useState<Burst[]>([]);
  const nextBurstId = useRef(0);
  // `count` changes on every placement, so the same sentence twice in a row is still read out.
  const [announcement, setAnnouncement] = useState({ text: "", count: 0 });
  const [overlayRef, overlaySize] = useElementSize<HTMLDivElement>();
  const boxPlacement = utopiaBoxPlacement(overlaySize.width, overlaySize.height);

  const allPlaced = buildings.length === BUILDINGS_PER_INTRO;
  const locked = showArchetype || step !== "play";
  const archetype = deriveArchetype(buildings);

  // A click (or tap) anywhere moves the walkthrough on: the globe box goes to the tray box, the
  // tray box closes. Next frame, so the click that opened a box doesn't close it straight away.
  const advanceGuide = () => setGuide((current) => NEXT_GUIDE[current]);
  useEffect(() => {
    if (guide !== "globe" && guide !== "tray") return;
    let frame = requestAnimationFrame(() => {
      window.addEventListener("pointerdown", advanceGuide, { once: true });
      frame = 0;
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", advanceGuide);
    };
  }, [guide]);

  function startGame() {
    guidedThisLoad = true;
    setGuide("globe");
  }

  function place(category: Category, clientX: number, clientY: number): boolean {
    if (locked || buildingsLeft(buildings, category) === 0 || isOverBuildingTray(clientX, clientY)) return false;
    const home = spotAt(clientX, clientY);
    if (!home) return false;
    const building: IntroBuilding = {
      kind: "building",
      id: nextBuildingId++,
      category,
      home,
      placedAt: Date.now(),
      target: null,
      element: buildingElement(),
    };
    onBuildingsChange([...buildings, building]);
    // The tray box has done its job once the donor places one.
    if (guide === "tray") setGuide("done");
    // The reward: hearts rise from where it landed, in its category color. Only for new buildings,
    // not moves or removals. Screen readers get the same moment as a sentence.
    const placed = BUILDINGS.find((b) => b.category === category);
    if (placed) {
      setBursts((prev) => [...prev, { id: nextBurstId.current++, x: clientX, y: clientY, colorClass: placed.iconClass }]);
      setAnnouncement((prev) => ({ text: placementAnnouncement(placed.label, buildings.length + 1), count: prev.count + 1 }));
    }
    return true;
  }

  function remove(id: number) {
    if (locked) return;
    onBuildingsChange(buildings.filter((b) => b.id !== id));
  }

  /** A placed building let go: back on the tray removes it, elsewhere on the globe moves it there. */
  function dropPlaced(building: IntroBuilding, clientX: number, clientY: number): BuildingDropResult {
    if (locked) return "none";
    if (isOverBuildingTray(clientX, clientY)) {
      remove(building.id);
      return "removed";
    }
    const home = spotAt(clientX, clientY);
    if (!home) return "none";
    // In place: globe.gl knows the building by this object (see IntroBuilding).
    building.home = home;
    onBuildingsChange([...buildings]);
    return "moved";
  }

  return (
    // reducedMotion="user": with the OS setting on, Motion keeps the fades and drops the movement.
    <MotionConfig reducedMotion="user">
      {buildings.map((placed) => {
        const building = BUILDINGS.find((b) => b.category === placed.category);
        if (!building) return null;
        return createPortal(
          <BuildingMarker
            building={building}
            locked={locked}
            twisting={twisting}
            hasTarget={placed.target !== null}
            onDrop={(x, y) => dropPlaced(placed, x, y)}
            onRemove={() => remove(placed.id)}
          />,
          placed.element,
          placed.id,
        );
      })}

      {/* Unpadded, so it measures the same box the globe sizes itself to. */}
      <div ref={overlayRef} aria-hidden className="pointer-events-none absolute inset-0" />

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-4 sm:p-6 lg:p-8">
        {/* The twist line shows on the clouds (CloudTransition), so the game's header leaves with the game. */}
        {step === "play" ? (
          <header className="rounded-xl bg-surface px-6 py-3 text-center shadow-md">
            <h2 className="font-display text-2xl font-bold text-fg">Build your utopia</h2>
            <p className="text-sm text-fg-muted sm:text-base">
              Build {BUILDINGS_PER_INTRO} places on the globe where help matters most to you.
            </p>
          </header>
        ) : (
          // Keeps the building tray at the bottom of the column.
          <div aria-hidden />
        )}

        <div className="pointer-events-auto relative flex items-end justify-center">
          <AnimatePresence>
            {guide === "tray" && !locked && (
              // Right above the tray it explains, so no Next button: placing a building (or any click) closes it.
              <CoachMark key="tray" pointing="down" className="bottom-full mb-4">
                <p>Drag a place onto the globe where it should help. You have {BUILDINGS_PER_INTRO}.</p>
              </CoachMark>
            )}
          </AnimatePresence>
          {/* Once all five buildings stand, a popup right above the tray opens the archetype; off the
              globe, so every building stays in reach. Removing one hides it. */}
          <AnimatePresence>
            {!locked && allPlaced && (
              <div key="reveal" className="pointer-events-none absolute bottom-full mb-3 flex w-[calc(100vw-2rem)] justify-center">
                <ArchetypeReveal onReveal={() => setShowArchetype(true)} />
              </div>
            )}
          </AnimatePresence>
          {/* Stays once all five stand: a building dropped back on it is removed. */}
          <AnimatePresence>
            {!locked && (
              <motion.div key="tray" exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2 }}>
                <BuildingTray placed={buildings} onDrop={place} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Hugging the globe's outline, pointing at it, so it's the first thing the donor reads. */}
      <AnimatePresence>
        {guide === "globe" && boxPlacement && (
          <CoachMark key="globe" pointing={boxPlacement.pointing} style={boxPlacement.style} onNext={advanceGuide}>
            <p className="font-display text-lg font-bold">This is your utopia. Where is help needed most?</p>
            <p className="text-fg-muted">Real charities are waiting behind every place you build.</p>
          </CoachMark>
        )}
      </AnimatePresence>

      {bursts.map((burst) => (
        <HeartBurst key={burst.id} burst={burst} onDone={() => setBursts((prev) => prev.filter((b) => b.id !== burst.id))} />
      ))}
      <p role="status" aria-live="polite" className="sr-only">
        {/* A trailing no-break space on every other placement changes the text, so it is announced. */}
        {step === "play" ? announcement.text + (announcement.count % 2 ? "\u00a0" : "") : ""}
      </p>

      <AnimatePresence>{guide === "welcome" && <WelcomeScreen key="welcome" onStart={startGame} />}</AnimatePresence>

      {onSkip && !locked && (
        <Button variant="ghost" onClick={onSkip} className="pointer-events-auto absolute top-4 right-4 text-sm sm:right-6">
          Skip
        </Button>
      )}

      <AnimatePresence>
        {showArchetype && step === "play" && (
          <motion.div
            key="archetype"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.32 }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-bg/40 p-4"
          >
            <ArchetypeCard
              archetype={archetype}
              onContinue={() =>
                onComplete({
                  archetype,
                  buildings: buildings.map(({ category, home, placedAt }) => ({ category, lat: home.lat, lng: home.lng, placedAt })),
                })
              }
            />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
