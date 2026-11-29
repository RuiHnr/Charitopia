"use client";

import { MapPinOff } from "lucide-react";
import dynamic from "next/dynamic";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { useDonor } from "@/hooks/useDonor";
import { useDonorOrigin } from "@/hooks/useDonorOrigin";
import { useDonorProfile } from "@/hooks/useDonorProfile";
import { useReceipts } from "@/hooks/useReceipts";
import { useGlobeData } from "@/hooks/useGlobeData";
import { useRecommendationFilter } from "@/hooks/useRecommendationFilter";
import {
  addCoin,
  emptyAllocation,
  removeCoin,
  targetKey,
  type CoinAmount,
  type DonationTarget,
} from "@/lib/allocation";
import { planFlow, type FlowPlan, type LatLng, type Landing } from "@/lib/flow";
import { givenFromKey, givenKey } from "@/lib/given";
import { headquartersSizePx, pinSizePx } from "@/lib/pin-size";
import { layerMarkers, placeData, placeLayers, spreadMarkers, type SpreadView } from "@/lib/marker-spread";
import { formatEur } from "@/lib/format";
import { scopeLayers, toGlobeLayers } from "@/lib/globe-layers";
import { PROJECT_DROP_ATTRIBUTE, ORGANIZATION_DROP_ATTRIBUTE } from "@/lib/drop-target";
import { browse, chooseFilter, type BrowseSort, type BrowseView } from "@/lib/browse";
import { toOrganizationTiles } from "@/lib/organization-row";
import { toProjectTiles } from "@/lib/project-row";
import { recommend } from "@/lib/recommendation";
import { landingCategories } from "@/lib/celebration";
import { paidLabel, paymentReceipt } from "@/lib/receipts";
import { buildReview, toDonationItems } from "@/lib/review";
import type { Checkout } from "@/lib/wallet-view";
import type { SearchResult } from "@/lib/search";
import type { ArchetypeId, Category, DonorProfile, GlobeData, GlobeLayers, Organization, PlacedHand } from "@/lib/types";
import { BrowsePanel } from "./BrowsePanel";
import type { GlobeFocus, GlobeStage } from "./Globe";
import { ThankYouCelebration } from "./ThankYouCelebration";
import { GivingPanel, type ShownReceipt, type WalletTab } from "./GivingPanel";
import { GlobeSearch } from "./GlobeSearch";
import { OrganizationCard } from "./OrganizationCard";
import { ProjectCard } from "./ProjectCard";
import { TopBar } from "./TopBar";
import { ImpactDashboard } from "./ImpactDashboard";
import { Button } from "./ui/Button";
import { TwistClouds, CLOUDS_COVERED_MS, CLOUDS_GONE_MS } from "./TwistClouds";
import { UtopiaIntro, type IntroStep } from "./UtopiaIntro";
import { BUILDINGS, GLIDE_MS, type IntroBuilding } from "./utopia-content";

// react-globe.gl touches `window` on import, so it only runs in the browser.
const Globe = dynamic(() => import("./Globe").then((m) => m.Globe), {
  ssr: false,
  loading: () => <GlobeSkeleton />,
});

function GlobeSkeleton() {
  return (
    <div className="flex size-full items-center justify-center" aria-busy="true">
      <div className="aspect-square w-96 max-w-full animate-pulse rounded-full bg-muted" />
      <span className="sr-only">Loading the globe…</span>
    </div>
  );
}

/** First paint: the intro's frame, not the real globe's chrome, so opening the app starts in the game. */
function IntroLoading() {
  return (
    <div className="flex size-full flex-col items-center p-4 sm:p-6 lg:p-8" aria-busy="true">
      <div className="rounded-xl bg-surface px-6 py-3 text-center shadow-md">
        <p className="font-display text-2xl font-bold text-fg">Build your utopia</p>
        <p className="text-sm text-fg-muted sm:text-base">Getting the world ready…</p>
      </div>
      <div className="flex flex-1 items-center justify-center">
        <div className="aspect-square w-96 max-w-full animate-pulse rounded-full bg-muted" />
      </div>
    </div>
  );
}

function GlobeMessage({ text, tone, onRetry }: { text: string; tone: "danger" | "muted"; onRetry: () => void }) {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-4 p-6 text-center">
      {tone === "muted" && <MapPinOff className="size-6 text-fg-muted" aria-hidden />}
      <p className={tone === "danger" ? "text-lg text-danger" : "text-lg text-fg-muted"}>{text}</p>
      <Button variant="solid" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

const MESSAGE_MS = 4000;
/** The demo payment's "Processing…": long enough to read as a real payment, short enough not to wait. */
const PROCESSING_MS = 900;

type Message = { tone: "success" | "danger"; text: string };

// Shaped like the wallet column (GivingPanel), so nothing jumps when it arrives.
const walletColumn =
  "pointer-events-auto absolute inset-x-4 bottom-4 rounded-xl sm:inset-x-auto sm:top-24 sm:bottom-4 sm:left-4 sm:w-90";

function WalletSkeleton() {
  return (
    <div className={`${walletColumn} h-48 animate-pulse bg-muted sm:h-auto`} aria-busy="true">
      <span className="sr-only">Loading your wallet…</span>
    </div>
  );
}

function WalletError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className={`${walletColumn} flex flex-col justify-center gap-4 bg-surface p-6 shadow-md`}>
      <p className="text-danger">We couldn&apos;t load your wallet.</p>
      <Button variant="solid" ringOffset="surface" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

type DonateLayerProps = {
  data: GlobeData;
  /** Anything but `real` is the utopia intro: the top bar, wallet and cards wait for the twist to end. */
  stage: GlobeStage;
  buildings: readonly IntroBuilding[];
  archetype: ArchetypeId | null;
  /** The intro's helping hands (the donor's category tokens); null before the intro is done. */
  hands: readonly PlacedHand[] | null;
  recommendationOn: boolean;
  onRecommendationChange: (on: boolean) => void;
  /** The hidden demo reset also forgets the archetype, so the intro starts over. */
  onReset: () => void;
  onRetake: () => void;
  /** Behind the twist's clouds: the real globe is drawn. */
  onRealLookReady?: () => void;
};

/** Wallet, coins, review and send: everything between "I have €50" and "the pins are filled". */
function DonateLayer({
  data,
  stage,
  buildings,
  archetype,
  hands,
  recommendationOn,
  onRecommendationChange,
  onReset: onDonorReset,
  onRetake,
  onRealLookReady,
}: DonateLayerProps) {
  const real = stage === "real";
  const [activeView, setActiveView] = useState<"globe" | "impact">("globe");
  const [impactVisited, setImpactVisited] = useState(false);
  const reduceMotion = useReducedMotion();
  const impact = real && activeView === "impact";
  const donor = useDonor();
  // Munich until the browser shares a location; asked once the donor reaches the real globe (ADR 0006).
  const origin = useDonorOrigin(real);
  const [allocation, setAllocation] = useState(emptyAllocation);
  // The wallet's middle: building the gift, or paying for it (demo payment at send).
  const [checkout, setCheckout] = useState<Checkout>("gift");
  const [payError, setPayError] = useState<string | null>(null);
  // The gift just paid, for the landing callback (globe.gl's flow calls it outside React's render):
  // once the money lands, its receipt fills the wallet and the thank-you pops up.
  const paidRef = useRef<{ receipt: FlowPlan["receipt"]; categories: Category[] } | null>(null);
  // The receipt in the wallet's middle: the fresh one, or one opened from the Receipts tab.
  const [shownReceipt, setShownReceipt] = useState<ShownReceipt | null>(null);
  const [celebration, setCelebration] = useState<{ paidEur: number; categories: Category[] } | null>(null);
  // Bumped when the thank-you closes: the receipt in the wallet glows once.
  const [receiptGlowKey, setReceiptGlowKey] = useState(0);
  const [walletTab, setWalletTab] = useState<WalletTab>("gift");
  const [message, setMessage] = useState<Message | null>(null);
  const [selected, setSelected] = useState<DonationTarget | null>(null);
  // The wallet column: cards keep clear of it (left on desktop, the bottom sheet on phones).
  const bottomUiRef = useRef<HTMLElement>(null);
  const organizationRailRef = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState<GlobeFocus | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  // The money flow after Send; `landed` once the gold has reached every destination.
  const [flow, setFlow] = useState<FlowPlan | null>(null);
  // The spread (ADR 0007): the snapped camera it lays markers out for, and the shown positions a flight
  // was planned on. While that flight is set they hold, so no marker moves under an arc or its ring.
  const [spreadView, setSpreadView] = useState<SpreadView | null>(null);
  const [shownAtFlightStart, setShownAtFlightStart] = useState<ReadonlyMap<string, LatLng> | null>(null);
  const [landed, setLanded] = useState(false);
  // The rivers have reached their destinations: pins fill and grow then, before the rings close.
  const [arrived, setArrived] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sort, setSort] = useState<BrowseSort>("recommended");
  // Projects by default: the twist promises the buildings become real project pins (AGENTS.md demo step 2).
  const [view, setView] = useState<BrowseView>("projects");
  // The organization whose card a project was opened from: closing the project card goes back there.
  const [returnTo, setReturnTo] = useState<Organization | null>(null);

  // Every way onto the globe from the intro (finish, skip, retake) starts from the defaults: the
  // recommended view, sorted by the donor's hands, on the Projects tab the twist lands on.
  useEffect(() => {
    if (real) return;
    setCategories([]);
    setSort("recommended");
    setView("projects");
  }, [real]);

  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(null), MESSAGE_MS);
    return () => clearTimeout(timeout);
  }, [message]);

  const givenTotalEur = donor.status === "ready" ? donor.donor.givenTotalEur : 0;
  // Reloaded after each payment (the total given changes), so the new receipt joins the history.
  const receipts = useReceipts(givenTotalEur);
  // Only the euros given shape the globe. Keyed by content: a top-up (or a background refresh) brings
  // a new donor object with the same amounts, which must not rebuild every pin and headquarters.
  const givenContent = donor.status === "ready" ? givenKey(donor.donor) : null;
  const given = useMemo(() => (givenContent ? givenFromKey(givenContent) : undefined), [givenContent]);
  // What the globe and the side panel show, so pins, headquarters and tiles always agree. Review,
  // names and search keep the full `data`, so coins on a target the filter hides still count and
  // search still finds everything.
  const shown = useMemo(
    () => browse(data, hands, { recommendationOn, categories, sort, origin }),
    [data, hands, recommendationOn, categories, sort, origin],
  );
  // The projects an organization donation's aura passes (#13): their pins pulse, so they must be on
  // the globe even when the filter or the tab would hide them, and they light up once it has landed.
  const auraProjectIds = useMemo(() => new Set(flow?.auras.flatMap((a) => a.pins.map((p) => p.projectId)) ?? []), [flow]);
  const auraProjectKeys = useMemo(() => [...auraProjectIds].map((id) => targetKey({ kind: "project", id })), [auraProjectIds]);
  const withAuraProjects = useMemo(() => {
    const hidden = data.projects.filter((p) => auraProjectIds.has(p.id) && !shown.projects.some((s) => s.id === p.id));
    return hidden.length ? { ...shown, projects: [...shown.projects, ...hidden] } : shown;
  }, [data, shown, auraProjectIds]);
  // The server already counts the new donations as funded; the pins wait until the gold arrives.
  const allLayers = useMemo(() => {
    const inFlight = flow && !arrived ? new Set(flow.landings.filter((l) => l.kind === "project").map((l) => l.id)) : null;
    if (!given || !inFlight) return toGlobeLayers(withAuraProjects, given);
    const givenByProjectEur = Object.fromEntries(Object.entries(given.givenByProjectEur).filter(([id]) => !inFlight.has(id)));
    return toGlobeLayers(withAuraProjects, { ...given, givenByProjectEur });
  }, [withAuraProjects, given, flow, arrived]);
  const fundedSet = useMemo(() => new Set(allLayers.pins.filter((p) => p.funded).map((p) => p.id)), [allLayers]);
  const projectTiles = useMemo(() => toProjectTiles(shown, fundedSet), [shown, fundedSet]);
  // Destinations light up as the rivers reach them; an aura's pins only once the wave has passed
  // them all (with reduced motion both come at once).
  const landedKeys = useMemo(
    () =>
      new Set([
        ...(flow && arrived ? flow.landings.map((l) => targetKey(l)) : []),
        ...(flow && landed ? auraProjectKeys : []),
      ]),
    [flow, arrived, landed, auraProjectKeys],
  );
  const onFlowArrived = useCallback(() => setArrived(true), []);
  // Landed: the receipt takes the wallet's middle and the thank-you celebrates on top.
  const onFlowLanded = useCallback(() => {
    setLanded(true);
    setCheckout("gift");
    const paid = paidRef.current;
    if (!paid) return;
    setShownReceipt({ receipt: paid.receipt, date: new Date(), subtitle: "Every euro, traced.", fromHistory: false });
    setCelebration({ paidEur: paid.receipt.total.amountEur, categories: paid.categories });
  }, []);
  const onCelebrationClose = useCallback(() => {
    setCelebration(null);
    setReceiptGlowKey((k) => k + 1);
  }, []);
  // The size a destination marker has once this donation counts: what its arrival ring goes round.
  const markerSizeOf = useCallback(
    (landing: Landing) =>
      landing.kind === "project"
        ? pinSizePx(given?.givenByProjectEur[landing.id] ?? 0)
        : headquartersSizePx(given?.givenByOrganizationEur[landing.id] ?? 0),
    [given],
  );
  const allocatedKeys = useMemo(() => new Set(allocation.coins.map((c) => targetKey(c.target))), [allocation]);
  // The globe follows the panel's tab; an open card's target shows as a temporary marker (ADR 0004).
  // While the money flows (and its receipt is open), every headquarters and destination on its way
  // stays visible on either tab: the admin share drops at the headquarters, the gold lands on pins.
  const keptKeys = useMemo(
    () =>
      flow
        ? new Set([
            ...allocatedKeys,
            ...flow.landings.map((l) => targetKey(l)),
            ...flow.chips.map((c) => targetKey({ kind: "organization", id: c.organizationId })),
            ...auraProjectKeys,
          ])
        : allocatedKeys,
    [flow, allocatedKeys, auraProjectKeys],
  );
  const scopedLayers = useMemo(
    () => scopeLayers(allLayers, view, { selected, allocatedKeys: keptKeys }),
    [allLayers, view, selected, keptKeys],
  );
  // Only what the globe shows is spread (ADR 0007), so a marker the tab hides pushes nothing. While a
  // flight is set, only the positions it was planned on count: a marker that joins it (a headquarters
  // on the way) keeps its true spot, where its river runs.
  const spreadAt = useMemo(() => spreadMarkers(layerMarkers(scopedLayers), spreadView), [scopedLayers, spreadView]);
  const shownAt = flow && shownAtFlightStart ? shownAtFlightStart : spreadAt;
  const layers = useMemo(() => placeLayers(scopedLayers, shownAt), [scopedLayers, shownAt]);
  const tiles = useMemo(() => {
    const ordered = focus?.selected.kind === "organization"
      ? [...shown.organizations.filter((o) => o.id === focus.selected.id), ...shown.organizations.filter((o) => o.id !== focus.selected.id)]
      : shown.organizations;
    return toOrganizationTiles({ ...shown, organizations: ordered });
  }, [shown, focus]);
  const review = useMemo(() => buildReview(allocation, data), [allocation, data]);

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
      setAllocation(addCoin(allocation, target, amountEur));
      // A coin dropped while the Receipts tab is open shows up on the gift tab.
      setWalletTab("gift");
      setMessage({ tone: "success", text: `${formatEur(amountEur)} for ${names.get(targetKey(target)) ?? "this donation"}.` });
    },
    [allocation, names],
  );

  const onRemoveCoin = (coinId: string) => {
    const next = removeCoin(allocation, coinId);
    setAllocation(next);
    if (next.coins.length === 0) setCheckout("gift");
  };

  // The demo payment: a short "Processing…" (no real money moves), the server records the gift, then
  // the rivers flow. The flow is planned from the gift being paid, before the allocation is cleared,
  // on the shown positions, so the rivers end on the markers the donor sees.
  const onPay = async () => {
    setCheckout("processing");
    setPayError(null);
    const plan = planFlow(review, placeData(data, shownAt), origin);
    const [result] = await Promise.all([
      donor.send({ items: toDonationItems(review) }),
      new Promise((resolve) => setTimeout(resolve, reduceMotion ? 0 : PROCESSING_MS)),
    ]);
    if (!result.ok) {
      setCheckout("choose");
      return setPayError(result.message);
    }
    setAllocation(emptyAllocation());
    setCheckout("paid");
    paidRef.current = { receipt: plan.receipt, categories: landingCategories(plan, data) };
    setShownReceipt(null);
    setCelebration(null);
    setSelected(null);
    setLanded(false);
    setArrived(false);
    setShownAtFlightStart(shownAt);
    setFlow(plan);
  };

  // Done on a past receipt goes back to the list; on the fresh one it lets the rivers go and returns
  // to "Your gift" (the Receipts tab keeps it).
  const onReceiptDone = useCallback(() => {
    const fromHistory = shownReceipt?.fromHistory ?? false;
    setShownReceipt(null);
    if (fromHistory) return;
    setWalletTab("gift");
    setFlow(null);
    setLanded(false);
    setArrived(false);
  }, [shownReceipt]);

  // Hidden demo reset: a triple-click on the logo forgets this donor and starts over.
  const onReset = async () => {
    const result = await donor.reset();
    if (!result.ok) return setMessage({ tone: "danger", text: result.message });
    setAllocation(emptyAllocation());
    setCheckout("gift");
    setPayError(null);
    paidRef.current = null;
    setShownReceipt(null);
    setCelebration(null);
    setWalletTab("gift");
    setFlow(null);
    setLanded(false);
    setArrived(false);
    setMessage({ tone: "success", text: "Demo reset." });
    setActiveView("globe");
    onDonorReset();
  };

  const onPick = useCallback((result: Pick<SearchResult, "kind" | "id" | "lat" | "lng">) => {
    // Any new pick starts a new path; only the organization card's project list sets a return point.
    setReturnTo(null);
    // Flying to a hidden target would land on an empty spot, so show everything first.
    const visible = result.kind === "project" ? shown.projects : shown.organizations;
    if (!visible.some((item) => item.id === result.id)) {
      onRecommendationChange(false);
      setCategories([]);
    }
    const target = { kind: result.kind, id: result.id };
    setFocus({ lat: result.lat, lng: result.lng, selected: target });
    setSelected(target);
    if (window.matchMedia("(max-width: 639px)").matches) setSidebarOpen(false);
  }, [shown, onRecommendationChange]);

  // Globe markers and side-panel tiles share delegation; tiles retain their coin drop areas.
  const pickFromEvent = (target: EventTarget) => {
    if (!(target instanceof Element)) return;
    const element = target.closest(`[${PROJECT_DROP_ATTRIBUTE}], [${ORGANIZATION_DROP_ATTRIBUTE}]`);
    const projectId = element?.getAttribute(PROJECT_DROP_ATTRIBUTE);
    const organizationId = element?.getAttribute(ORGANIZATION_DROP_ATTRIBUTE);
    const project = data.projects.find((p) => p.id === projectId);
    const organization = data.organizations.find((o) => o.id === organizationId);
    if (project) onPick({ kind: "project", id: project.id, lat: project.lat, lng: project.lng });
    else if (organization) onPick({ kind: "organization", id: organization.id, ...organization.headquarters });
  };
  const onPinClick = (e: MouseEvent) => pickFromEvent(e.target);
  const onPinKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    // Native tile buttons already synthesize clicks; only globe.gl's role buttons need this.
    if (!(e.target instanceof Element) || e.target.getAttribute("role") !== "button") return;
    e.preventDefault();
    pickFromEvent(e.target);
  };
  const closeCard = useCallback(() => {
    // A project opened from an organization's card returns there: fly back and reopen it.
    if (selected?.kind === "project" && returnTo) {
      onPick({ kind: "organization", id: returnTo.id, lat: returnTo.headquarters.lat, lng: returnTo.headquarters.lng });
      return;
    }
    setSelected(null);
  }, [selected, returnTo, onPick]);
  // From `shown`: switching to Recommended hides cards whose markers it just hid.
  const selectedProject = selected?.kind === "project" ? shown.projects.find((p) => p.id === selected.id) : undefined;
  const projectOrganization = data.organizations.find((o) => o.id === selectedProject?.organizationId);
  const selectedOrganization = selected?.kind === "organization" ? shown.organizations.find((o) => o.id === selected.id) : undefined;

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative size-full overflow-hidden" onClick={onPinClick} onKeyDown={onPinKeyDown}>
      {real && (
        <TopBar
          active={activeView}
          impactDisabled={flow !== null || checkout !== "gift"}
          onViewChange={(view) => {
            setActiveView(view);
            if (view === "impact") {
              setImpactVisited(true);
              setSearchOpen(false);
            }
          }}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => {
            if (!sidebarOpen && window.matchMedia("(max-width: 639px)").matches) setSelected(null);
            setSidebarOpen((open) => !open);
          }}
          onReset={onReset}
          search={<GlobeSearch data={data} onPick={onPick} open={searchOpen} onOpenChange={setSearchOpen} />}
          archetype={archetype}
          onRetake={() => { setActiveView("globe"); onRetake(); }}
        />
      )}
      {/* isolate: globe.gl gives every pin its own z-index; contain them so the card stays on top. */}
      <div className="isolate size-full">
        <Globe
          impactView={impact}
          layers={layers}
          allocatedKeys={allocatedKeys}
          focus={focus}
          stage={stage}
          buildings={buildings}
          flow={flow}
          onFlowArrived={onFlowArrived}
          onFlowLanded={onFlowLanded}
          markerSizeOf={markerSizeOf}
          landedKeys={landedKeys}
          origin={origin}
          onRealLookReady={onRealLookReady}
          onSpreadViewChange={setSpreadView}
        />
      </div>
      <motion.div id="globe-panel" role="tabpanel" aria-labelledby="globe-tab" inert={impact} aria-hidden={impact} initial={false} animate={{ x: impact ? "-100%" : "0%", opacity: impact ? 0 : 1 }} transition={{ duration: reduceMotion ? 0 : 0.26, delay: reduceMotion || impact ? 0 : 0.12, ease: [0.4, 0, 0.2, 1] }} className="pointer-events-none absolute inset-0">
      {real && <SrOnlyLists layers={layers} />}

      {/* reducedMotion="user": with the OS setting on, the card fades without sliding. */}
      <MotionConfig reducedMotion="user">
        <div className="pointer-events-auto">
        <AnimatePresence mode="wait">
          {real && selectedProject && projectOrganization && (
            <ProjectCard
              key={selectedProject.id}
              project={selectedProject}
              organization={projectOrganization}
              funded={(given?.givenByProjectEur[selectedProject.id] ?? 0) > 0}
              avoidRef={bottomUiRef}
              sideAvoidRef={organizationRailRef}
              onClose={closeCard}
            />
          )}
          {real && selectedOrganization && (
            <OrganizationCard
              key={`organization-${selectedOrganization.id}`}
              organization={selectedOrganization}
              projects={data.projects.filter((p) => p.organizationId === selectedOrganization.id)}
              avoidRef={bottomUiRef}
              sideAvoidRef={organizationRailRef}
              onClose={closeCard}
              onProject={(project) => {
                onPick({ kind: "project", id: project.id, lat: project.lat, lng: project.lng });
                setReturnTo(selectedOrganization);
              }}
            />
          )}
        </AnimatePresence>
        </div>
      </MotionConfig>

      {/* The wallet: the left column, opposite the browse panel (a bottom sheet on phones). */}
      {real && donor.status === "loading" && <WalletSkeleton />}
      {real && donor.status === "error" && <WalletError onRetry={donor.retry} />}
      {real && donor.status === "ready" && (
        <MotionConfig reducedMotion="user">
          <GivingPanel
            panelRef={bottomUiRef}
            givenTotalEur={givenTotalEur}
            review={review}
            checkout={checkout}
            payError={payError}
            receipt={shownReceipt}
            onReceiptDone={onReceiptDone}
            receiptGlowKey={receiptGlowKey}
            message={message}
            onDrop={onDrop}
            onRemoveCoin={onRemoveCoin}
            onCheckout={() => {
              setPayError(null);
              setCheckout("choose");
            }}
            onPay={onPay}
            onBack={() => setCheckout("gift")}
            tab={walletTab}
            onTabChange={setWalletTab}
            receipts={{
              status: receipts.status,
              payments: receipts.status === "ready" ? receipts.payments : [],
              retry: receipts.retry,
            }}
            data={data}
            onOpenReceipt={(payment) =>
              setShownReceipt({
                receipt: paymentReceipt(payment, data),
                date: new Date(payment.paidAt),
                subtitle: paidLabel(payment.paidAt, new Date()),
                fromHistory: true,
              })
            }
          />
        </MotionConfig>
      )}
      <MotionConfig reducedMotion="user">
        <AnimatePresence>
          {real && celebration && (
            <ThankYouCelebration
              key="thanks"
              paidEur={celebration.paidEur}
              categories={celebration.categories}
              archetype={archetype}
              onClose={onCelebrationClose}
            />
          )}
        </AnimatePresence>
      </MotionConfig>
      {real && (
        <div ref={organizationRailRef} className={`pointer-events-auto absolute right-4 top-24 bottom-1/2 max-w-full flex-col items-end sm:bottom-4 ${sidebarOpen ? "flex" : "hidden"}`}>
          <BrowsePanel
            view={view}
            onViewChange={setView}
            selectedTypes={categories}
            recommendationOn={recommendationOn}
            onFilterChange={(choice) => {
              const next = chooseFilter({ recommendationOn, categories }, choice);
              setCategories(next.categories);
              onRecommendationChange(next.recommendationOn);
            }}
            sort={sort}
            onSortChange={setSort}
            organizationTiles={tiles}
            projectTiles={projectTiles}
            selectedProjectId={selectedProject?.id ?? null}
            allocatedKeys={allocatedKeys}
            onShowAll={() => setSearchOpen(true)}
          />
        </div>
      )}

      </motion.div>
      {impactVisited && <ImpactDashboard archetype={archetype} refreshKey={givenTotalEur} visible={impact} />}
    </div>
    </MotionConfig>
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
  const [activeView, setActiveView] = useState<"globe" | "impact">("globe");

  if (state.status === "ready" && state.data.projects.length > 0) return <IntroAndGlobe data={state.data} />;
  // Impact remains available even when project data cannot load.
  return (
    <div className="relative size-full">
      {state.status !== "loading" && <TopBar active={activeView} onViewChange={setActiveView} />}
      {activeView === "impact" && <ImpactDashboard archetype={null} visible />}
      {state.status === "loading" && <IntroLoading />}
      {state.status === "error" && (
        <GlobeMessage tone="danger" text="We couldn't load the projects." onRetry={state.retry} />
      )}
      {state.status === "ready" && <GlobeMessage tone="muted" text="No projects to show yet." onRetry={state.retry} />}
    </div>
  );
}

/**
 * `intro` → the twist (`cover` → `hold` → `part` → `glide`) → `globe`. The clouds close in `cover`,
 * hide the switch to the real globe in `hold`, open in `part`; then the buildings glide to their
 * projects. Until the donor acts, the phase follows the stored profile.
 */
type Phase = "intro" | "cover" | "hold" | "part" | "glide" | "globe";

/** What each phase shows: the globe's stage, whether the clouds are up, and the intro's step. */
const PHASES: Record<Phase, { stage: GlobeStage; clouds: "none" | "closed" | "parting"; intro: IntroStep }> = {
  intro: { stage: "intro", clouds: "none", intro: "play" },
  cover: { stage: "intro", clouds: "closed", intro: "clouds" },
  hold: { stage: "covered", clouds: "closed", intro: "clouds" },
  part: { stage: "covered", clouds: "parting", intro: "clouds" },
  glide: { stage: "twist", clouds: "none", intro: "glide" },
  globe: { stage: "real", clouds: "none", intro: "glide" },
};

/** The clouds stay at least this long, so the twist line can be read, */
const HOLD_MIN_MS = 1500;
/** and at most this long, so a slow texture can't stall the demo (the plain ocean shows instead). */
const HOLD_MAX_MS = 3000;
/** A beat after the buildings land, then the intro fades away. */
const GLIDE_END_MS = GLIDE_MS + 200;

/** Each twist phase's successor and how long until it; `hold` may end early (see IntroAndGlobe). */
const TWIST_STEPS: Partial<Record<Phase, readonly [Phase, number]>> = {
  cover: ["hold", CLOUDS_COVERED_MS],
  hold: ["part", HOLD_MAX_MS],
  part: ["glide", CLOUDS_GONE_MS],
  glide: ["globe", GLIDE_END_MS],
};

function buildingElement(category: string): HTMLElement {
  // globe.gl's HTML layer ignores the pointer by default; the buildings are drop targets, so re-enable it.
  // `data-building` is what a dragged hand looks for under the pointer (HandTray).
  const el = document.createElement("div");
  el.className = "pointer-events-auto";
  el.dataset.building = category;
  return el;
}

/** A project disc's element: not a drop target, so the pointer passes through to the building below. */
function projectDiscElement(): HTMLElement {
  const el = document.createElement("div");
  el.className = "pointer-events-none";
  return el;
}

/**
 * Whether the intro already ran in this page load. Module state on purpose: it survives switching to
 * My Impact and back (a client-side navigation remounts this screen), but a reload or a new visit
 * starts fresh, so opening the app still begins with the game.
 */
let introDoneThisLoad = false;

/** The utopia intro on the same globe the donor then gives on, so the twist is one continuous scene. */
function IntroAndGlobe({ data }: { data: GlobeData }) {
  const profile = useDonorProfile();
  const recommendation = useRecommendationFilter();
  const [chosenPhase, setChosenPhase] = useState<Phase | null>(() => (introDoneThisLoad ? "globe" : null));
  // First visit (no stored profile) gets the intro; returning donors land on the real globe.
  // Opening the app always starts in the game; a saved archetype only adds the "Skip" way out.
  const phase: Phase | "loading" = chosenPhase ?? (profile.status === "loading" ? "loading" : "intro");

  // Created once per dataset: globe.gl tracks each item by object identity, which is what lets the
  // project discs glide. Each building gets one disc per real project in its category, waiting on it.
  const buildings = useMemo<IntroBuilding[]>(
    () =>
      BUILDINGS.flatMap((b) => [
        { kind: "building", role: "building", category: b.category, home: b.home, target: null, element: buildingElement(b.category) },
        ...data.projects
          .filter((p) => p.category === b.category)
          .map<IntroBuilding>((p) => ({
            kind: "building",
            role: "project",
            category: b.category,
            home: b.home,
            target: { lat: p.lat, lng: p.lng },
            element: projectDiscElement(),
          })),
      ]),
    [data],
  );

  const hands = profile.status === "ready" ? (profile.profile?.hands ?? null) : null;
  const twistCategories = useMemo(
    () => new Set(recommend(data, hands, true).projects.map((p) => p.category)),
    [data, hands],
  );

  useEffect(() => {
    if (phase === "globe") introDoneThisLoad = true;
  }, [phase]);

  // The twist runs on timers rather than animation callbacks: an interrupted animation never
  // skips its callback and strands the donor under the clouds.
  const [realLookReady, setRealLookReady] = useState(false);
  const [holdMinDone, setHoldMinDone] = useState(false);
  useEffect(() => {
    const step = phase === "loading" ? undefined : TWIST_STEPS[phase];
    if (!step) return;
    const timer = setTimeout(() => setChosenPhase(step[0]), step[1]);
    const minTimer = phase === "hold" ? setTimeout(() => setHoldMinDone(true), HOLD_MIN_MS) : undefined;
    return () => {
      clearTimeout(timer);
      clearTimeout(minTimer);
    };
  }, [phase]);
  // Part early, as soon as the real globe is drawn and the twist line had its moment.
  useEffect(() => {
    if (phase === "hold" && holdMinDone && realLookReady) setChosenPhase("part");
  }, [phase, holdMinDone, realLookReady]);
  const onRealLookReady = useCallback(() => setRealLookReady(true), []);

  const completeIntro = (result: DonorProfile) => {
    profile.save(result);
    // The twist promises "your utopia": always land on the recommended view (concept.md › Twist).
    recommendation.set(true);
    setRealLookReady(false);
    setHoldMinDone(false);
    setChosenPhase("cover");
  };
  const restartIntro = useCallback(() => {
    profile.forget();
    introDoneThisLoad = false;
    setChosenPhase("intro");
  }, [profile]);
  const retakeIntro = useCallback(() => {
    introDoneThisLoad = false;
    setChosenPhase("intro");
  }, []);

  if (phase === "loading") return <IntroLoading />;

  const { stage, clouds, intro } = PHASES[phase];
  // The twist lands on the recommended view, so only the discs that stay as pins glide out. Filtering
  // (not rebuilding) keeps each item's identity, which globe.gl needs to tween it.
  const globeBuildings =
    stage === "intro" ? buildings : buildings.filter((b) => b.role === "building" || twistCategories.has(b.category));
  const archetype = profile.status === "ready" ? (profile.profile?.archetype ?? null) : null;

  return (
    <div className="relative size-full">
      <DonateLayer
        data={data}
        stage={stage}
        buildings={globeBuildings}
        archetype={archetype}
        hands={hands}
        recommendationOn={recommendation.on}
        onRecommendationChange={recommendation.set}
        onReset={restartIntro}
        onRetake={retakeIntro}
        onRealLookReady={onRealLookReady}
      />

      <AnimatePresence>
        {phase !== "globe" && (
          <motion.div
            key="intro"
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="pointer-events-none absolute inset-0"
          >
            <UtopiaIntro
              buildings={buildings}
              step={intro}
              onComplete={completeIntro}
              onSkip={
                profile.status === "ready" && profile.profile
                  ? () => {
                      // Skipping still ends the intro, which lands on the recommended view (concept.md).
                      recommendation.set(true);
                      setChosenPhase("globe");
                    }
                  : undefined
              }
            />
          </motion.div>
        )}
      </AnimatePresence>

      {clouds !== "none" && (
        <TwistClouds covered={clouds === "closed"}>
          {/* The only heading on screen while the clouds are up, so it takes the h1 size. */}
          <h2 className="font-display text-3xl font-bold text-fg">Your utopia actually exists.</h2>
          <p className="mt-2 text-base text-fg-muted">These are real projects building exactly that.</p>
        </TwistClouds>
      )}
    </div>
  );
}
