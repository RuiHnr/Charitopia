"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useElementSize } from "@/hooks/useElementSize";
import { createPortal } from "react-dom";
import { deriveArchetype, HANDS_PER_INTRO } from "@/lib/archetype";
import { chatLine, CLOSING_LINE } from "@/lib/intro-chat";
import type { Category, DonorProfile } from "@/lib/types";
import { ArchetypeCard } from "./ArchetypeCard";
import { BuildingMarker } from "./BuildingMarker";
import { CoachMark } from "./CoachMark";
import { HandTray } from "./HandTray";
import { IntroChat, type ChatMessage } from "./IntroChat";
import { ProjectDisc } from "./ProjectDisc";
import { Button } from "./ui/Button";
import { buttonClasses } from "./ui/button-classes";
import { BUILDINGS, introGlobeRadiusPx, type IntroBuilding } from "./utopia-content";
import { WelcomeScreen } from "./WelcomeScreen";

type Hand = { id: number; category: Category; placedAt: number };

const HAND_IDS = Array.from({ length: HANDS_PER_INTRO }, (_, i) => i);

/** Gap between the utopia box's arrow and the globe's outline. */
const BOX_GAP_PX = 24;
/** The utopia box's width at sm and up (CoachMark's sm:w-80), plus a margin to the screen edge. */
const BOX_SPACE_PX = 320 + 16;

/**
 * The utopia box hugs the globe: left of its outline, vertically centered, when there's room;
 * otherwise (phones) just above it. Null until the overlay has a size.
 */
function utopiaBoxPlacement(width: number, height: number): { pointing: "right" | "down"; style: CSSProperties } | null {
  if (width <= 0 || height <= 0) return null;
  const radius = introGlobeRadiusPx(width, height);
  const leftOfGlobe = width / 2 - radius - BOX_GAP_PX;
  if (leftOfGlobe >= BOX_SPACE_PX) {
    return { pointing: "right", style: { right: width - leftOfGlobe, top: "50%", translate: "0 -50%" } };
  }
  return { pointing: "down", style: { bottom: height / 2 + radius + BOX_GAP_PX / 2, left: "50%", translate: "-50% 0" } };
}

/**
 * The walkthrough: the welcome card, then a box pointing at the globe, then one pointing at the
 * hands (it goes once the first hand is placed). Once per page load, like the intro itself: a retake
 * later in the same visit goes straight to the game.
 */
type GuideStep = "welcome" | "globe" | "hands" | "done";
let guidedThisLoad = false;

/**
 * `play`: the game. `clouds`: the twist's clouds are up; the game's chrome steps aside.
 * `glide`: the clouds have parted; the project discs glide to their real projects.
 */
export type IntroStep = "play" | "clouds" | "glide";

type Props = {
  /** The globe's intro elements (buildings and their project discs); React renders into them. */
  buildings: readonly IntroBuilding[];
  step: IntroStep;
  onComplete: (profile: DonorProfile) => void;
  /** Only for donors who already have an archetype: straight to the globe, no twist. */
  onSkip?: () => void;
};

export function UtopiaIntro({ buildings, step, onComplete, onSkip }: Props) {
  const twisting = step === "glide";
  const [hands, setHands] = useState<Hand[]>([]);
  const [showArchetype, setShowArchetype] = useState(false);
  const [hovered, setHovered] = useState<Category | null>(null);
  const [guide, setGuide] = useState<GuideStep>(() => (guidedThisLoad ? "done" : "welcome"));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const nextMessageId = useRef(0);
  const [overlayRef, overlaySize] = useElementSize<HTMLDivElement>();
  const boxPlacement = utopiaBoxPlacement(overlaySize.width, overlaySize.height);

  const freeHandIds = HAND_IDS.filter((id) => !hands.some((h) => h.id === id));
  const allPlaced = freeHandIds.length === 0;
  const locked = showArchetype || step !== "play";
  const archetype = deriveArchetype(hands);

  // A click (or tap) anywhere moves the walkthrough on: the globe box goes to the hands box, the
  // hands box closes. Next frame, so the click that opened a box doesn't close it straight away.
  const advanceGuide = () => setGuide((step) => (step === "globe" ? "hands" : step === "hands" ? "done" : step));
  useEffect(() => {
    if (guide !== "globe" && guide !== "hands") return;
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

  function say(...texts: string[]) {
    setMessages((prev) => [...prev, ...texts.map((text) => ({ id: nextMessageId.current++, text }))]);
  }

  function place(id: number | undefined, category: Category) {
    if (id === undefined || locked || hands.some((h) => h.id === id)) return;
    setHands((prev) => [...prev, { id, category, placedAt: Date.now() }]);
    // The hands box has done its job once the donor places one.
    if (guide === "hands") setGuide("done");
    // A comment on the choice; after the fifth hand, the closing line as well.
    const onBuilding = hands.filter((h) => h.category === category).length + 1;
    say(chatLine(category, onBuilding), ...(hands.length + 1 === HANDS_PER_INTRO ? [CLOSING_LINE] : []));
  }

  function remove(id: number) {
    if (locked) return;
    setHands((prev) => prev.filter((h) => h.id !== id));
  }

  return (
    // reducedMotion="user": with the OS setting on, Motion keeps the fades and drops the movement.
    <MotionConfig reducedMotion="user">
      {buildings.map(({ role, category, element }, i) => {
        const building = BUILDINGS.find((b) => b.category === category);
        if (!building) return null;
        if (role === "project") return createPortal(<ProjectDisc building={building} twisting={twisting} />, element, `${category}-${i}`);
        return createPortal(
          <BuildingMarker
            building={building}
            handIds={hands.filter((h) => h.category === category).map((h) => h.id)}
            highlighted={hovered === category}
            canPlace={!locked && !allPlaced}
            locked={locked}
            twisting={twisting}
            onPlace={() => place(freeHandIds[0], category)}
            onRemove={remove}
          />,
          element,
          category,
        );
      })}

      <div ref={overlayRef} className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-4 sm:p-6 lg:p-8">
        {/* The twist line shows on the clouds (CloudTransition), so the game's header leaves with the game. */}
        {step === "play" ? (
          <header className="rounded-xl bg-surface px-6 py-3 text-center shadow-md">
            <h2 className="font-display text-2xl font-bold text-fg">Build your utopia</h2>
            <p className="text-sm text-fg-muted sm:text-base">
              Place {HANDS_PER_INTRO} helping hands on what matters most to you.
            </p>
          </header>
        ) : (
          // Keeps the hand tray at the bottom of the column.
          <div aria-hidden />
        )}

        {/* Fixed height, so swapping the tray for the button doesn't jump. */}
        <div className="pointer-events-auto relative flex h-24 items-end justify-center">
          <AnimatePresence>
            {guide === "hands" && !locked && (
              // Right above the tray it explains, so no Next button: placing a hand (or any click) closes it.
              <CoachMark key="hands" pointing="down" className="bottom-full mb-4">
                <p>
                  Drag a hand onto a building, or tap the building. You have {HANDS_PER_INTRO} hands, and a building
                  can take several.
                </p>
              </CoachMark>
            )}
          </AnimatePresence>
          <AnimatePresence mode="wait">
            {!locked && !allPlaced && (
              <motion.div key="tray" exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2 }}>
                <HandTray freeHandIds={freeHandIds} total={HANDS_PER_INTRO} onDrop={place} onHover={setHovered} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Center stage once every hand is placed, in the game's pink so it stands out from the sky and
          the globe (ADR 0007). Taking a hand back hides it and the tray returns. */}
      <AnimatePresence>
        {!locked && allPlaced && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <motion.button
              key="reveal"
              type="button"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", duration: 0.45, bounce: 0.35 }}
              onClick={() => setShowArchetype(true)}
              className={`pointer-events-auto ${buttonClasses("game", "xl")}`}
            >
              See my archetype
            </motion.button>
          </div>
        )}
      </AnimatePresence>

      {/* Hugging the globe's outline, pointing at it, so it's the first thing the donor reads. */}
      <AnimatePresence>
        {guide === "globe" && boxPlacement && (
          <CoachMark key="globe" pointing={boxPlacement.pointing} style={boxPlacement.style} onNext={advanceGuide}>
            <p className="font-display text-lg font-bold">This is your utopia. Where is help needed most?</p>
            <p className="text-fg-muted">Real charities are waiting behind every place you build.</p>
          </CoachMark>
        )}
      </AnimatePresence>

      {step === "play" && <IntroChat messages={messages} />}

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
                onComplete({ archetype, hands: hands.map(({ category, placedAt }) => ({ category, placedAt })) })
              }
            />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
