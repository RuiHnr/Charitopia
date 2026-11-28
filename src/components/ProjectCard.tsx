"use client";

import {
  ArrowUpRight,
  GraduationCap,
  HeartPulse,
  ImageOff,
  MapPin,
  PawPrint,
  Siren,
  Trees,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, type RefObject } from "react";
import { useProjectDetails, type ProjectDetailsResult } from "@/hooks/useProjectDetails";
import { placeCallout, type Placement } from "@/lib/callout";
import { formatEur, formatPct } from "@/lib/format";
import { findPin } from "@/lib/drop-target";
import type { Category, Organization, Project, ProjectDetails } from "@/lib/types";

// Full class names so Tailwind sees them in the source.
const CATEGORY: Record<Category, { label: string; icon: LucideIcon; text: string }> = {
  education: { label: "Education", icon: GraduationCap, text: "text-cat-education" },
  environment: { label: "Environment", icon: Trees, text: "text-cat-environment" },
  animals: { label: "Animals", icon: PawPrint, text: "text-cat-animals" },
  health: { label: "Health", icon: HeartPulse, text: "text-cat-health" },
  community: { label: "Community", icon: Users, text: "text-cat-community" },
  emergency: { label: "Emergency", icon: Siren, text: "text-cat-emergency" },
};

// Offset in surface white, not bg: everything focusable here sits on the white card, where a sky gap would look like a hole.
const focusRing =
  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none";

/** Below this width the card sits above the pin in its compact form (DESIGN: Phone < 640 px). */
const PHONE_MAX_WIDTH = 640;
const DESKTOP_PLACEMENTS: Placement[] = ["right", "left", "above", "below"];
const PHONE_PLACEMENTS: Placement[] = ["above", "below"];
/** The header row: top-4 plus the 44 px round buttons, plus breathing room. */
const HEADER_INSET = 76;
const GAP = 16;
const MARGIN = 16;
const ARROW_HALF = 6;

/**
 * Glues the card to its pin every frame. globe.gl moves pins with the camera (drag, zoom, fly-to)
 * and hides the ones on the far side; reading the pin's own element follows all of that for free.
 * Position is written straight to the DOM: it changes every frame, and React state would re-render
 * the card 60 times a second. Inline styles are the only way to apply a per-frame pixel position.
 */
function usePinAnchor(
  projectId: string,
  positionerRef: RefObject<HTMLDivElement | null>,
  arrowRef: RefObject<HTMLDivElement | null>,
  avoidRef: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = requestAnimationFrame(update);
      const positioner = positionerRef.current;
      const arrow = arrowRef.current;
      const parent = positioner?.offsetParent;
      if (!positioner || !arrow || !parent) return;

      const pin = findPin(projectId);
      const visible = pin?.checkVisibility() ?? false;
      positioner.toggleAttribute("data-hidden", !visible);
      if (!pin || !visible) return;

      const area = parent.getBoundingClientRect();
      const pinRect = pin.getBoundingClientRect();
      const avoid = avoidRef.current?.getBoundingClientRect();
      const bottomInset = avoid && avoid.height > 0 ? area.bottom - avoid.top + GAP : MARGIN;
      const anchor = { x: pinRect.left + pinRect.width / 2 - area.left, y: pinRect.top + pinRect.height / 2 - area.top };

      // A pin under the header or the wallet has nothing to attach to; wait until it comes back out.
      const pinInView = anchor.y >= HEADER_INSET && anchor.y <= area.height - bottomInset;
      positioner.toggleAttribute("data-hidden", !pinInView);
      if (!pinInView) return;

      // Never taller than the free space, so it can't cover the bottom UI or its own pin; it scrolls instead.
      // Phone stacks the card above or below the pin, so only the bigger of those two gaps counts.
      const phone = area.width < PHONE_MAX_WIDTH;
      const freeHeight = phone
        ? Math.max(anchor.y - GAP - HEADER_INSET, area.height - bottomInset - anchor.y - GAP)
        : area.height - HEADER_INSET - bottomInset;
      const card = positioner.firstElementChild?.querySelector<HTMLElement>("[role=dialog]");
      if (card) card.style.maxHeight = `${Math.max(0, Math.floor(freeHeight))}px`;

      const { left, top, placement, arrowOffset } = placeCallout({
        anchor,
        card: { width: positioner.offsetWidth, height: positioner.offsetHeight },
        area: { width: area.width, height: area.height },
        insets: { top: HEADER_INSET, bottom: bottomInset },
        placements: phone ? PHONE_PLACEMENTS : DESKTOP_PLACEMENTS,
        gap: GAP,
        margin: MARGIN,
      });

      positioner.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
      // The arrow sits on the edge facing the pin.
      const vertical = placement === "above" || placement === "below";
      const along = `${arrowOffset - ARROW_HALF}px`;
      const edge = `${-ARROW_HALF}px`;
      arrow.style.left = vertical ? along : placement === "right" ? edge : "";
      arrow.style.right = placement === "left" ? edge : "";
      arrow.style.top = vertical ? (placement === "below" ? edge : "") : along;
      arrow.style.bottom = placement === "above" ? edge : "";
    };
    update();
    return () => cancelAnimationFrame(frame);
  }, [projectId, positionerRef, arrowRef, avoidRef]);
}

/** Escape closes; focus moves into the card on open and back to where it came from on close. */
function useCardFocus(projectId: string, cardRef: RefObject<HTMLElement | null>, onClose: () => void) {
  useEffect(() => {
    const previous = document.activeElement;
    const card = cardRef.current;
    card?.focus({ preventScroll: true });
    return () => {
      // Hand focus back only if it is still ours: switching pins already focused the next card.
      const active = document.activeElement;
      if (active && active !== document.body && !card?.contains(active)) return;
      // The pin's element is rebuilt when the allocation changes, so the one that had focus may be gone.
      const target = previous instanceof HTMLElement && previous.isConnected && previous !== document.body ? previous : findPin(projectId);
      target?.focus({ preventScroll: true });
    };
  }, [projectId, cardRef]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Search and the review dialog handle their own Escape first.
      if (e.key !== "Escape" || e.defaultPrevented || document.querySelector("dialog[open]")) return;
      onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);
}

function SourceLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={`rounded-sm text-xs font-medium text-primary hover:underline ${focusRing}`}>
      Source
    </a>
  );
}

function Photos({ state }: { state: ProjectDetailsResult }) {
  const box = "relative h-28 w-full shrink-0 snap-center bg-muted sm:h-44";
  if (state.status === "loading") return <div className={`${box} animate-pulse`} aria-hidden />;
  const photos = state.status === "ready" ? state.details.photos : [];
  if (photos.length === 0) {
    return (
      <div className={`${box} flex items-center justify-center`}>
        <ImageOff className="size-6 text-fg-subtle" aria-hidden />
      </div>
    );
  }
  return (
    <div className="flex snap-x snap-mandatory overflow-x-auto">
      {photos.map((photo) => (
        <figure key={photo.src} className="w-full shrink-0 snap-center">
          <div className={box}>
            {/* Bundled demo photos are already sized; skipping the optimizer also allows remote originals. */}
            <Image src={photo.src} alt="" fill unoptimized sizes="384px" className="object-cover" />
          </div>
          <figcaption className="truncate px-4 pt-2 text-xs text-fg-subtle sm:px-5">
            <a href={photo.source} target="_blank" rel="noopener noreferrer" className={`rounded-sm hover:underline ${focusRing}`}>
              {photo.credit}
            </a>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** The compact form's photo: one small square next to the title, credit on hover and for screen readers. */
function Thumbnail({ state }: { state: ProjectDetailsResult }) {
  const box = "relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted sm:hidden";
  if (state.status === "loading") return <div className={`${box} animate-pulse`} aria-hidden />;
  const photo = state.status === "ready" ? state.details.photos[0] : undefined;
  if (!photo) {
    return (
      <div className={`${box} flex items-center justify-center`}>
        <ImageOff className="size-5 text-fg-subtle" aria-hidden />
      </div>
    );
  }
  return (
    <a href={photo.source} target="_blank" rel="noopener noreferrer" title={photo.credit} className={`${box} ${focusRing}`}>
      <Image src={photo.src} alt={`Photo: ${photo.credit}`} fill unoptimized sizes="64px" className="object-cover" />
    </a>
  );
}

function Funding({ state }: { state: ProjectDetailsResult }) {
  if (state.status === "loading") {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        <div className="h-4 w-2/3 animate-pulse rounded-md bg-muted" />
        <div className="h-2 animate-pulse rounded-full bg-muted" />
        <span className="sr-only">Loading funding progress…</span>
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-danger">We couldn&apos;t load photos and progress.</p>
        <button type="button" onClick={state.retry} className={`h-8 shrink-0 rounded-full px-3 text-sm font-medium text-fg-muted transition-colors duration-200 ease-out hover:bg-muted hover:text-fg ${focusRing}`}>
          Try again
        </button>
      </div>
    );
  }
  const funding: ProjectDetails["funding"] = state.details.funding;
  if (!funding) return <p className="text-sm text-fg-muted">This project publishes no funding progress.</p>;
  const amounts =
    funding.raisedEur !== null && funding.goalEur !== null
      ? `${formatEur(Math.round(funding.raisedEur))} of ${formatEur(Math.round(funding.goalEur))}`
      : "Raised so far";
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-fg tabular-nums">{amounts}</span>
        <span className="flex items-baseline gap-2">
          <span className="font-semibold text-success tabular-nums">{Math.round(funding.progressPct)}%</span>
          <SourceLink href={funding.source} label="Source of the funding progress" />
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Funding progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(funding.progressPct)}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        {/* Data-driven width: no token or scale class can express an arbitrary percentage. */}
        <div className="h-full rounded-full bg-success" style={{ width: `${funding.progressPct}%` }} />
      </div>
    </div>
  );
}

type ProjectCardProps = {
  project: Project;
  organization: Organization;
  /** The donor has already sent money to this project. */
  funded: boolean;
  /** The bottom UI (wallet, phone tabs); the card never covers it. */
  avoidRef: RefObject<HTMLElement | null>;
  onClose: () => void;
};

/** The Project card (GLOSSARY): a callout anchored to its pin on the globe. */
export function ProjectCard({ project, organization, funded, avoidRef, onClose }: ProjectCardProps) {
  const positionerRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const details = useProjectDetails(project.id);
  usePinAnchor(project.id, positionerRef, arrowRef, avoidRef);
  useCardFocus(project.id, cardRef, onClose);

  const category = CATEGORY[project.category];
  const CategoryIcon = category.icon;
  const titleId = `project-card-${project.id}`;

  return (
    // Starts hidden until the first frame has placed it next to the pin.
    <div
      ref={positionerRef}
      data-hidden=""
      className="absolute top-0 left-0 z-10 w-72 transition-opacity duration-200 ease-out data-hidden:pointer-events-none data-hidden:opacity-0 sm:w-96"
    >
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } }}
        exit={{ opacity: 0, transition: { duration: 0.12 } }}
        className="relative"
      >
        <div ref={arrowRef} className="absolute size-3 rotate-45 rounded-xs bg-surface" aria-hidden />
        <div
          ref={cardRef}
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="relative overflow-y-auto overscroll-contain rounded-xl bg-surface text-fg shadow-md outline-none"
        >
          {/* Phone uses the compact form: a thumbnail instead of the photo strip, so it fits above the pin. */}
          <div className="hidden sm:block">
            <Photos state={details} />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close project card"
            className={`absolute top-2 right-2 flex size-11 items-center justify-center rounded-full bg-surface text-fg shadow-sm transition-shadow duration-200 ease-out hover:shadow-md ${focusRing}`}
          >
            <X className="size-5" aria-hidden />
          </button>

          <div className="flex flex-col gap-3 p-3 sm:gap-4 sm:p-5">
            <div className="flex items-start gap-3 pr-12 sm:pr-0">
              <Thumbnail state={details} />
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-fg-muted">
                    <CategoryIcon className={`size-4 ${category.text}`} aria-hidden />
                    {category.label}
                  </span>
                  {funded && (
                    <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success">Funded by you</span>
                  )}
                </div>
                <h3 id={titleId} className="line-clamp-2 text-lg font-semibold">
                  {project.title}
                </h3>
                <p className="flex items-center gap-1 text-sm text-fg-muted">
                  <MapPin className="size-4 shrink-0" aria-hidden />
                  <span className="truncate">
                    {organization.name} · {project.country}
                  </span>
                </p>
              </div>
            </div>

            <Funding state={details} />

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-fg tabular-nums">
                {formatPct(organization.adminSharePct)} admin share
              </span>
              <SourceLink href={organization.adminShareSource} label={`Source of ${organization.name}'s admin share`} />
              {/* Phone: a small pill at the end of the row. Desktop: a full-width button on its own row. */}
              <a
                href={project.source}
                target="_blank"
                rel="noopener noreferrer"
                className={`ml-auto flex h-8 items-center justify-center gap-1 rounded-full bg-primary-soft px-3 text-sm font-medium text-primary transition-colors duration-200 ease-out hover:bg-primary hover:text-primary-fg sm:mt-2 sm:h-10 sm:w-full sm:gap-2 sm:px-4 ${focusRing}`}
              >
                <span className="sm:hidden">Project page</span>
                <span className="hidden sm:inline">View project page</span>
                <ArrowUpRight className="size-4 sm:size-5" aria-hidden />
              </a>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
