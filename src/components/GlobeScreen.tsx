"use client";

import { MapPinOff } from "lucide-react";
import dynamic from "next/dynamic";
import { AnimatePresence, MotionConfig } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { useDonor } from "@/hooks/useDonor";
import { useGlobeData } from "@/hooks/useGlobeData";
import { addCoin, allocationTotal, emptyAllocation, removeCoin, type CoinAmount } from "@/lib/allocation";
import { TOP_UP_EUR } from "@/lib/donations";
import { formatEur } from "@/lib/format";
import { toGlobeLayers } from "@/lib/globe-layers";
import { PIN_DROP_ATTRIBUTE } from "@/lib/pin-drop";
import { buildReview } from "@/lib/review";
import type { GlobeData, GlobeLayers } from "@/lib/types";
import { CoinWallet } from "./CoinWallet";
import { ProjectCard } from "./ProjectCard";
import { ReviewDialog } from "./ReviewDialog";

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

/** Wallet, coins, review and send: everything between "I have €50" and "the pins are filled". */
function DonateLayer({ data }: { data: GlobeData }) {
  const donor = useDonor();
  const [allocation, setAllocation] = useState(emptyAllocation);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [toppingUp, setToppingUp] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const bottomUiRef = useRef<HTMLDivElement>(null);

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
  };

  // Pins are plain DOM built by globe.gl, so their clicks and keys are caught here as they bubble up.
  const pinFromEvent = (target: EventTarget) =>
    target instanceof Element ? target.closest(`[${PIN_DROP_ATTRIBUTE}]`)?.getAttribute(PIN_DROP_ATTRIBUTE) : null;
  const onPinClick = (e: MouseEvent) => {
    const projectId = pinFromEvent(e.target);
    if (projectId) setSelectedProjectId(projectId);
  };
  const onPinKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const projectId = pinFromEvent(e.target);
    if (!projectId) return;
    e.preventDefault();
    setSelectedProjectId(projectId);
  };
  const closeCard = useCallback(() => setSelectedProjectId(null), []);
  const selectedProject = data.projects.find((p) => p.id === selectedProjectId);
  const selectedOrganization = data.organizations.find((o) => o.id === selectedProject?.organizationId);

  return (
    <div className="relative size-full" onClick={onPinClick} onKeyDown={onPinKeyDown}>
      {/* isolate: globe.gl gives every pin its own z-index; contain them so the card stays on top. */}
      <div className="isolate size-full">
        <Globe layers={layers} allocatedProjectIds={allocatedIds} />
      </div>
      <SrOnlyLists layers={layers} />

      {/* reducedMotion="user": with the OS setting on, the card fades without sliding. */}
      <MotionConfig reducedMotion="user">
        <AnimatePresence>
          {selectedProject && selectedOrganization && (
            <ProjectCard
              key={selectedProject.id}
              project={selectedProject}
              organization={selectedOrganization}
              funded={fundedIds?.includes(selectedProject.id) ?? false}
              avoidRef={bottomUiRef}
              onClose={closeCard}
            />
          )}
        </AnimatePresence>
      </MotionConfig>

      <button
        type="button"
        onClick={onLogoClick}
        className="absolute top-4 left-4 rounded-md px-2 font-display text-2xl font-bold text-fg transition-colors duration-200 ease-out select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        Charitopia
      </button>

      <div ref={bottomUiRef} className="absolute bottom-4 left-4 right-4 sm:right-auto">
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
  return <DonateLayer data={state.data} />;
}
