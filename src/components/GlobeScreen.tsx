"use client";

import { MapPinOff } from "lucide-react";
import dynamic from "next/dynamic";
import { AnimatePresence, MotionConfig } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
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
import { PROJECT_DROP_ATTRIBUTE } from "@/lib/drop-target";
import { toOrganizationTiles } from "@/lib/organization-row";
import { buildReview, describeTargets, toDonationItems } from "@/lib/review";
import type { SearchResult } from "@/lib/search";
import type { GlobeData, GlobeLayers } from "@/lib/types";
import { CoinWallet } from "./CoinWallet";
import type { GlobeFocus } from "./Globe";
import { GlobeSearch } from "./GlobeSearch";
import { OrganizationRow } from "./OrganizationRow";
import { ProjectCard } from "./ProjectCard";
import { ReviewDialog } from "./ReviewDialog";
import { TopBar } from "./TopBar";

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
  const [focus, setFocus] = useState<GlobeFocus | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(null), MESSAGE_MS);
    return () => clearTimeout(timeout);
  }, [message]);

  const walletEur = donor.status === "ready" ? donor.donor.walletEur : 0;
  const fundedIds = donor.status === "ready" ? donor.donor.fundedProjectIds : null;
  const layers = useMemo(() => toGlobeLayers(data, new Set(fundedIds)), [data, fundedIds]);
  const allocatedKeys = useMemo(() => new Set(allocation.coins.map((c) => targetKey(c.target))), [allocation]);
  const tiles = useMemo(() => {
    const ordered = focus?.selected.kind === "organization"
      ? [...data.organizations.filter((o) => o.id === focus.selected.id), ...data.organizations.filter((o) => o.id !== focus.selected.id)]
      : data.organizations;
    return toOrganizationTiles({ ...data, organizations: ordered });
  }, [data, focus]);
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
  const onReset = async () => {
    const result = await donor.reset();
    if (!result.ok) return setMessage({ tone: "danger", text: result.message });
    setAllocation(emptyAllocation());
    setReviewOpen(false);
    setMessage({ tone: "success", text: "Demo reset." });
  };

  // Pins are plain DOM built by globe.gl, so their clicks and keys are caught here as they bubble up.
  const pinFromEvent = (target: EventTarget) =>
    target instanceof Element
      ? target.closest(`[${PROJECT_DROP_ATTRIBUTE}]`)?.getAttribute(PROJECT_DROP_ATTRIBUTE)
      : null;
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

  const onPick = useCallback((result: SearchResult) => {
    setFocus({ lat: result.lat, lng: result.lng, selected: { kind: result.kind, id: result.id } });
    // A picked project also opens its card; an organization has no card, so any open one closes.
    setSelectedProjectId(result.kind === "project" ? result.id : null);
  }, []);

  return (
    <div className="relative size-full" onClick={onPinClick} onKeyDown={onPinKeyDown}>
      <TopBar active="globe" onReset={onReset} search={<GlobeSearch data={data} onPick={onPick} open={searchOpen} onOpenChange={setSearchOpen} />} />
      {/* isolate: globe.gl gives every pin its own z-index; contain them so the card stays on top. */}
      <div className="isolate size-full">
        <Globe layers={layers} allocatedKeys={allocatedKeys} focus={focus} />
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

      {/* Wallet bottom left, organization row centered in the space beside it. Phone: stacked,
          above the bottom tab bar. */}
      <div
        ref={bottomUiRef}
        className="pointer-events-none absolute inset-x-4 bottom-20 flex flex-col gap-4 sm:bottom-4 sm:flex-row sm:items-end"
      >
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
            <OrganizationRow tiles={tiles} allocatedKeys={allocatedKeys} onShowAll={() => setSearchOpen(true)} />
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
      <ul className="sr-only" aria-label="Organization locations on the globe">
        {layers.headquarters.map((h) => (
          <li key={h.id}>{h.label}</li>
        ))}
      </ul>
    </>
  );
}

export function GlobeScreen() {
  const state = useGlobeData();

  if (state.status === "ready" && state.data.projects.length > 0) return <DonateLayer data={state.data} />;
  // Without data there is nothing to search or reset, but the tabs still work.
  return (
    <div className="relative size-full">
      <TopBar active="globe" />
      {state.status === "loading" && <GlobeSkeleton />}
      {state.status === "error" && (
        <GlobeMessage tone="danger" text="We couldn't load the projects." onRetry={state.retry} />
      )}
      {state.status === "ready" && <GlobeMessage tone="muted" text="No projects to show yet." onRetry={state.retry} />}
    </div>
  );
}
