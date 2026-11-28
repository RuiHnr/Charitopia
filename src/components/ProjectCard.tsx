"use client";

import { ArrowUpRight, ImageOff, MapPin, X, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import { useRef, type RefObject } from "react";
import { useProjectDetails, type ProjectDetailsResult } from "@/hooks/useProjectDetails";
import { usePinAnchor, useCardFocus } from "@/hooks/useDetailCard";
import { formatEur, formatPct } from "@/lib/format";
import type { Category, Organization, Project, ProjectDetails } from "@/lib/types";
import { Button } from "./ui/Button";
import { buttonClasses } from "./ui/button-classes";
import { CATEGORY_ICON } from "./category-icons";

// Full class names so Tailwind sees them in the source.
const CATEGORY: Record<Category, { label: string; icon: LucideIcon; text: string }> = {
  education: { label: "Education", icon: CATEGORY_ICON.education, text: "text-cat-education" },
  environment: { label: "Environment", icon: CATEGORY_ICON.environment, text: "text-cat-environment" },
  animals: { label: "Animals", icon: CATEGORY_ICON.animals, text: "text-cat-animals" },
  health: { label: "Health", icon: CATEGORY_ICON.health, text: "text-cat-health" },
  community: { label: "Community", icon: CATEGORY_ICON.community, text: "text-cat-community" },
  emergency: { label: "Emergency", icon: CATEGORY_ICON.emergency, text: "text-cat-emergency" },
};

// Offset in surface white, not bg: everything focusable here sits on the white card, where a sky gap would look like a hole.
const focusRing =
  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none";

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
          <figcaption className="px-4 pt-2 text-xs text-fg-muted sm:px-5">
            <a href={photo.source} target="_blank" rel="noopener noreferrer" className={`rounded-sm hover:underline ${focusRing}`}>
              {photo.credit}
            </a>
            {photo.source.startsWith("https://commons.wikimedia.org/") && (
              <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" className={`ml-2 rounded-sm text-primary hover:underline ${focusRing}`}>License</a>
            )}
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
        <Button variant="ghost" size="sm" ringOffset="surface" onClick={state.retry}>
          Try again
        </Button>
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
  sideAvoidRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
};

/** The Project card (GLOSSARY): a callout anchored to its pin on the globe. */
export function ProjectCard({ project, organization, funded, avoidRef, sideAvoidRef, onClose }: ProjectCardProps) {
  const positionerRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const details = useProjectDetails(project.id);
  usePinAnchor({ kind: "project", id: project.id }, positionerRef, arrowRef, avoidRef, sideAvoidRef);
  useCardFocus({ kind: "project", id: project.id }, cardRef, onClose);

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

          <Button
            variant="raised"
            size="icon"
            ringOffset="surface"
            onClick={onClose}
            aria-label="Close project card"
            className="absolute top-2 right-2"
          >
            <X className="size-5" aria-hidden />
          </Button>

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

            {details.status === "ready" && details.details.photos[0]?.credit.startsWith("Illustrative:") && (
              <p className="text-xs text-fg-muted sm:hidden">
                <a href={details.details.photos[0].source} target="_blank" rel="noopener noreferrer" className={`rounded-sm hover:underline ${focusRing}`}>{details.details.photos[0].credit}</a>
                {details.details.photos[0].source.startsWith("https://commons.wikimedia.org/") && <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" className={`ml-2 rounded-sm text-primary ${focusRing}`}>License</a>}
              </p>
            )}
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
                className={`${buttonClasses("soft", "sm", "surface")} ml-auto sm:mt-2 sm:h-10 sm:w-full sm:gap-2 sm:px-4`}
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
