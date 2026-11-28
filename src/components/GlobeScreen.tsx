"use client";

import { MapPinOff, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDonor } from "@/hooks/useDonor";
import { useDonorProfile } from "@/hooks/useDonorProfile";
import { useGlobeData } from "@/hooks/useGlobeData";
import { addCoin, allocationTotal, emptyAllocation, removeCoin, type CoinAmount } from "@/lib/allocation";
import { TOP_UP_EUR } from "@/lib/donations";
import { formatEur } from "@/lib/format";
import { toGlobeLayers } from "@/lib/globe-layers";
import { buildReview } from "@/lib/review";
import { categoryCentroids } from "@/lib/twist";
import type { DonorProfile, GlobeData, GlobeLayers } from "@/lib/types";
import { CoinWallet } from "./CoinWallet";
import type { GlobeStage } from "./Globe";
import { ReviewDialog } from "./ReviewDialog";
import { UtopiaIntro } from "./UtopiaIntro";
import { BUILDINGS, GLIDE_MS, type IntroBuilding } from "./utopia-content";

// react-globe.gl touches `window` on import, so it only runs in the browser.
const Globe = dynamic(() => import("./Globe").then((m) => m.Globe), {
  ssr: false,
  loading: () => <GlobeSkeleton />,
});

const buttonClass =
  "h-10 rounded-md bg-primary px-4 font-medium text-primary-fg transition-colors duration-200 ease-out hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

function GlobeSkeleton() {
  return (
    <div className="flex size-full items-center justify-center" aria-busy="true">
      <div className="aspect-square w-96 max-w-full animate-pulse rounded-full bg-muted" />
      <span className="sr-only">Loading the globe…</span>
    </div>
  );
}

function GlobeMessage({ text, tone, onRetry }: { text: string; tone: "danger" | "muted"; onRetry: () => void }) {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-4 p-6 text-center">
      {tone === "muted" && <MapPinOff className="size-6 text-fg-muted" aria-hidden />}
      <p className={tone === "danger" ? "text-lg text-danger" : "text-lg text-fg-muted"}>{text}</p>
      <button type="button" onClick={onRetry} className={buttonClass}>
        Try again
      </button>
    </div>
  );
}

const MESSAGE_MS = 4000;
const TRIPLE_CLICK_MS = 800;

type Message = { tone: "success" | "danger"; text: string };

function WalletSkeleton() {
  return (
    <div className="h-48 w-80 max-w-full animate-pulse rounded-lg bg-muted" aria-busy="true">
      <span className="sr-only">Loading your wallet…</span>
    </div>
  );
}

function WalletError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex w-80 max-w-full flex-col gap-4 rounded-lg border border-border bg-surface p-6 shadow-md">
      <p className="text-danger">We couldn&apos;t load your wallet.</p>
      <button type="button" onClick={onRetry} className={buttonClass}>
        Try again
      </button>
    </div>
  );
}

type DonateLayerProps = {
  data: GlobeData;
  /** Anything but `real` is the utopia intro: the wallet stays hidden until the twist is over. */
  stage: GlobeStage;
  buildings: readonly IntroBuilding[];
  /** The hidden demo reset also forgets the archetype, so the intro starts over. */
  onReset: () => void;
};

/** Wallet, coins, review and send: everything between "I have €50" and "the pins are filled". */
function DonateLayer({ data, stage, buildings, onReset }: DonateLayerProps) {
  const donor = useDonor();
  const [allocation, setAllocation] = useState(emptyAllocation);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [toppingUp, setToppingUp] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(null), MESSAGE_MS);
    return () => clearTimeout(timeout);
  }, [message]);

  const walletEur = donor.status === "ready" ? donor.donor.walletEur : 0;
  const fundedIds = donor.status === "ready" ? donor.donor.fundedProjectIds : null;
  const layers = useMemo(() => toGlobeLayers(data, new Set(fundedIds)), [data, fundedIds]);
  const allocatedIds = useMemo(() => new Set(allocation.coins.map((c) => c.projectId)), [allocation]);
  const review = useMemo(() => buildReview(allocation, data), [allocation, data]);
  const allocatedEur = allocationTotal(allocation);

  const titles = useMemo(() => new Map(data.projects.map((p) => [p.id, p.title])), [data]);
  const onDrop = useCallback(
    (projectId: string, amountEur: CoinAmount) => {
      const result = addCoin(allocation, projectId, amountEur, walletEur);
      setAllocation(result.allocation);
      setMessage(
        result.added
          ? { tone: "success", text: `${formatEur(amountEur)} for ${titles.get(projectId) ?? "this project"}.` }
          : { tone: "danger", text: "Your wallet doesn't cover that coin." },
      );
    },
    [allocation, walletEur, titles],
  );

  const onRemoveCoin = (coinId: string) => {
    const next = removeCoin(allocation, coinId);
    setAllocation(next);
    if (next.coins.length === 0) setReviewOpen(false);
  };

  const onSend = async () => {
    setSending(true);
    setSendError(null);
    const result = await donor.send({
      items: review.rows.map((r) => ({ projectId: r.projectId, amountEur: r.amountEur })),
    });
    setSending(false);
    if (!result.ok) return setSendError(result.message);
    setAllocation(emptyAllocation());
    setReviewOpen(false);
    setMessage({ tone: "success", text: `Sent ${formatEur(review.total.amountEur)}. Thank you!` });
  };

  const onTopUp = async () => {
    setToppingUp(true);
    const result = await donor.topUp();
    setToppingUp(false);
    setMessage(result.ok ? { tone: "success", text: `Added ${formatEur(TOP_UP_EUR)} demo money.` } : { tone: "danger", text: result.message });
  };

  // Hidden demo reset: a triple-click on the logo forgets this donor and starts over.
  // TODO(hackathon): the logo lives here until the top bar (#10) exists; move it there.
  // Clicks are counted by hand: `event.detail` doesn't count taps on many touch browsers.
  const logoClicks = useRef<number[]>([]);
  const onLogoClick = async () => {
    const now = Date.now();
    logoClicks.current = [...logoClicks.current.filter((t) => now - t < TRIPLE_CLICK_MS), now];
    if (logoClicks.current.length < 3) return;
    logoClicks.current = [];
    const result = await donor.reset();
    if (!result.ok) return setMessage({ tone: "danger", text: result.message });
    setAllocation(emptyAllocation());
    setReviewOpen(false);
    setMessage({ tone: "success", text: "Demo reset." });
    onReset();
  };

  return (
    <div className="relative size-full">
      <Globe layers={layers} allocatedProjectIds={allocatedIds} stage={stage} buildings={buildings} />
      {stage === "real" && <SrOnlyLists layers={layers} />}

      <button
        type="button"
        onClick={onLogoClick}
        className="absolute top-4 left-4 rounded-md px-2 font-display text-2xl font-bold text-fg transition-colors duration-200 ease-out select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        Charitopia
      </button>

      <div className={`absolute bottom-4 left-4 right-4 sm:right-auto ${stage === "real" ? "" : "hidden"}`}>
        {donor.status === "loading" && <WalletSkeleton />}
        {donor.status === "error" && <WalletError onRetry={donor.retry} />}
        {donor.status === "ready" && (
          <CoinWallet
            availableEur={walletEur - allocatedEur}
            allocatedEur={allocatedEur}
            projectCount={review.rows.length}
            message={message}
            toppingUp={toppingUp}
            onDrop={onDrop}
            onTopUp={onTopUp}
            onReview={() => {
              setSendError(null);
              setReviewOpen(true);
            }}
          />
        )}
      </div>

      <ReviewDialog
        open={reviewOpen}
        review={review}
        sending={sending}
        error={sendError}
        onRemoveCoin={onRemoveCoin}
        onSend={onSend}
        onClose={() => setReviewOpen(false)}
      />
    </div>
  );
}

function SrOnlyLists({ layers }: { layers: GlobeLayers }) {
  // The canvas is invisible to screen readers; these lists carry the same pins and markers.
  return (
    <>
      <ul className="sr-only" aria-label="Projects on the globe">
        {layers.pins.map((p) => (
          <li key={p.id}>
            {p.label}
            {p.funded ? " · funded by you" : ""}
          </li>
        ))}
      </ul>
      <ul className="sr-only" aria-label="Headquarters on the globe">
        {layers.headquarters.map((h) => (
          <li key={h.id}>{h.label}</li>
        ))}
      </ul>
    </>
  );
}

export function GlobeScreen() {
  const state = useGlobeData();

  if (state.status === "loading") return <GlobeSkeleton />;
  if (state.status === "error") {
    return <GlobeMessage tone="danger" text="We couldn't load the projects." onRetry={state.retry} />;
  }
  if (state.data.projects.length === 0) {
    return <GlobeMessage tone="muted" text="No projects to show yet." onRetry={state.retry} />;
  }
  return <IntroAndGlobe data={state.data} />;
}

/** `intro` → `twist` → `globe`. Until the donor acts, the phase follows the stored profile. */
type Phase = "intro" | "twist" | "globe";

/** The twist line stays up a moment after the buildings land, then the intro fades away. */
const TWIST_MS = GLIDE_MS + 600;

function buildingElement(category: string): HTMLElement {
  // globe.gl's HTML layer ignores the pointer by default; the buildings are drop targets, so re-enable it.
  // `data-building` is what a dragged hand looks for under the pointer (HandTray).
  const el = document.createElement("div");
  el.className = "pointer-events-auto";
  el.dataset.building = category;
  return el;
}

/** The utopia intro on the same globe the donor then gives on, so the twist is one continuous scene. */
function IntroAndGlobe({ data }: { data: GlobeData }) {
  const profile = useDonorProfile();
  const [chosenPhase, setChosenPhase] = useState<Phase | null>(null);
  // First visit (no stored profile) gets the intro; returning donors land on the real globe.
  const phase: Phase | "loading" =
    chosenPhase ?? (profile.status === "loading" ? "loading" : profile.profile ? "globe" : "intro");

  // Created once per dataset: globe.gl tracks each building by object identity, so it can glide.
  const buildings = useMemo<IntroBuilding[]>(() => {
    const centroids = categoryCentroids(data.projects);
    return BUILDINGS.map((b) => ({
      kind: "building",
      category: b.category,
      home: b.home,
      target: centroids[b.category] ?? null,
      element: buildingElement(b.category),
    }));
  }, [data]);

  useEffect(() => {
    if (phase !== "twist") return;
    const done = setTimeout(() => setChosenPhase("globe"), TWIST_MS);
    return () => clearTimeout(done);
  }, [phase]);

  const completeIntro = (result: DonorProfile) => {
    profile.save(result);
    setChosenPhase("twist");
  };
  const restartIntro = useCallback(() => {
    profile.forget();
    setChosenPhase("intro");
  }, [profile]);

  if (phase === "loading") return <GlobeSkeleton />;

  const stage: GlobeStage = phase === "globe" ? "real" : phase;

  return (
    <div className="relative size-full">
      <DonateLayer data={data} stage={stage} buildings={buildings} onReset={restartIntro} />

      <AnimatePresence>
        {phase !== "globe" && (
          <motion.div
            key="intro"
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="pointer-events-none absolute inset-0"
          >
            <UtopiaIntro buildings={buildings} twisting={phase === "twist"} onComplete={completeIntro} />
          </motion.div>
        )}
      </AnimatePresence>

      {phase === "globe" && (
        // TODO(hackathon): move "Retake intro" into the profile avatar menu once #10 lands.
        <button
          type="button"
          onClick={() => setChosenPhase("intro")}
          className="absolute top-4 right-4 flex h-10 items-center gap-2 rounded-full bg-surface px-4 text-sm font-medium text-fg shadow-sm transition-shadow duration-200 ease-out hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
        >
          <RotateCcw className="size-5 text-primary" aria-hidden />
          Retake intro
        </button>
      )}
    </div>
  );
}
