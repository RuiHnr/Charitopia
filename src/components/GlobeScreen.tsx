"use client";

import { MapPinOff } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDonor } from "@/hooks/useDonor";
import { useGlobeData } from "@/hooks/useGlobeData";
import {
  addCoin,
  allocationTotal,
  emptyAllocation,
  removeCoin,
  targetKey,
  type CoinAmount,
  type DonationTarget,
} from "@/lib/allocation";
import { TOP_UP_EUR } from "@/lib/donations";
import { formatEur } from "@/lib/format";
import { toGlobeLayers } from "@/lib/globe-layers";
import { toOrganizationTiles } from "@/lib/organization-row";
import { buildReview, describeTargets, toDonationItems } from "@/lib/review";
import type { GlobeData, GlobeLayers } from "@/lib/types";
import { CoinWallet } from "./CoinWallet";
import { OrganizationRow } from "./OrganizationRow";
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

  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(null), MESSAGE_MS);
    return () => clearTimeout(timeout);
  }, [message]);

  const walletEur = donor.status === "ready" ? donor.donor.walletEur : 0;
  const fundedIds = donor.status === "ready" ? donor.donor.fundedProjectIds : null;
  const layers = useMemo(() => toGlobeLayers(data, new Set(fundedIds)), [data, fundedIds]);
  const allocatedKeys = useMemo(() => new Set(allocation.coins.map((c) => targetKey(c.target))), [allocation]);
  const allocatedOrganizationIds = useMemo(
    () => new Set(allocation.coins.flatMap((c) => (c.target.kind === "organization" ? [c.target.id] : []))),
    [allocation],
  );
  const tiles = useMemo(() => toOrganizationTiles(data), [data]);
  const review = useMemo(() => buildReview(allocation, data), [allocation, data]);
  const allocatedEur = allocationTotal(allocation);

  const names = useMemo(
    () =>
      new Map([
        ...data.projects.map((p) => [targetKey({ kind: "project", id: p.id }), p.title] as const),
        ...data.organizations.map(
          (o) => [targetKey({ kind: "organization", id: o.id }), `${o.name} (whole organization)`] as const,
        ),
      ]),
    [data],
  );
  const onDrop = useCallback(
    (target: DonationTarget, amountEur: CoinAmount) => {
      const result = addCoin(allocation, target, amountEur, walletEur);
      setAllocation(result.allocation);
      setMessage(
        result.added
          ? { tone: "success", text: `${formatEur(amountEur)} for ${names.get(targetKey(target)) ?? "this donation"}.` }
          : { tone: "danger", text: "Your wallet doesn't cover that coin." },
      );
    },
    [allocation, walletEur, names],
  );

  const onRemoveCoin = (coinId: string) => {
    const next = removeCoin(allocation, coinId);
    setAllocation(next);
    if (next.coins.length === 0) setReviewOpen(false);
  };

  const onSend = async () => {
    setSending(true);
    setSendError(null);
    const result = await donor.send({ items: toDonationItems(review) });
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

  return (
    <div className="relative size-full">
      <Globe layers={layers} allocatedKeys={allocatedKeys} />
      <SrOnlyLists layers={layers} />

      <button
        type="button"
        onClick={onLogoClick}
        className="absolute top-4 left-4 rounded-md px-2 font-display text-2xl font-bold text-fg transition-colors duration-200 ease-out select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        Charitopia
      </button>

      {/* Wallet bottom left, organization row centered in the space beside it; stacked on phones. */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="pointer-events-auto shrink-0">
          {donor.status === "loading" && <WalletSkeleton />}
          {donor.status === "error" && <WalletError onRetry={donor.retry} />}
          {donor.status === "ready" && (
            <CoinWallet
              availableEur={walletEur - allocatedEur}
              allocatedEur={allocatedEur}
              targetSummary={describeTargets(review)}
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
        <div className="flex min-w-0 flex-1 justify-center">
          <div className="pointer-events-auto min-w-0">
            <OrganizationRow tiles={tiles} allocatedIds={allocatedOrganizationIds} />
          </div>
        </div>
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
