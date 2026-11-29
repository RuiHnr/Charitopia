"use client";

import { ArrowUpRight, MapPin, X } from "lucide-react";
import { motion } from "motion/react";
import { useRef, type RefObject } from "react";
import { usePinAnchor, useCardFocus } from "@/hooks/useDetailCard";
import { organizationInitials } from "@/lib/organization-row";
import { organizationProfiles } from "@/lib/organization-profiles";
import { projectSharePct } from "@/lib/format";
import { DETAIL_CARD_ATTRIBUTE, ORGANIZATION_DROP_ATTRIBUTE } from "@/lib/drop-target";
import type { Organization, Project } from "@/lib/types";
import { OrganizationLogo } from "./OrganizationLogo";
import { ProjectSharePill } from "./ProjectSharePill";
import { Button } from "./ui/Button";
import { buttonClasses } from "./ui/button-classes";

type OrganizationCardProps = {
  organization: Organization;
  projects: Project[];
  avoidRef: RefObject<HTMLElement | null>;
  sideAvoidRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
  onProject: (project: Project) => void;
};

/** Shares the project card's anchor and keyboard behavior, including focus restoration. */
export function OrganizationCard({ organization, projects, avoidRef, sideAvoidRef, onClose, onProject }: OrganizationCardProps) {
  const positionerRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const marker = { kind: "organization" as const, id: organization.id };
  usePinAnchor(marker, positionerRef, arrowRef, avoidRef, sideAvoidRef);
  useCardFocus(marker, cardRef, onClose);
  const profile = organizationProfiles[organization.id];
  const titleId = `organization-card-${organization.id}`;

  return (
    <div
      ref={positionerRef}
      data-hidden=""
      // A coin drop target like its pin and tile: the coin sets data-active while it hovers (see CoinTray).
      {...{ [ORGANIZATION_DROP_ATTRIBUTE]: organization.id, [DETAIL_CARD_ATTRIBUTE]: "" }}
      className="group absolute top-0 left-0 z-10 w-72 transition-opacity duration-200 ease-out data-hidden:pointer-events-none data-hidden:opacity-0 sm:w-96"
    >
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="relative"
      >
        <div ref={arrowRef} className="absolute size-3 rotate-45 rounded-xs bg-surface" aria-hidden />
        <div
          ref={cardRef}
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="relative transition-[scale,box-shadow] duration-200 ease-out group-data-active:scale-[1.03] group-data-active:ring-2 group-data-active:ring-accent overflow-y-auto overscroll-contain rounded-xl bg-surface p-4 text-fg shadow-md outline-none sm:p-6"
        >
          <Button variant="raised" size="icon" ringOffset="surface" onClick={onClose} aria-label="Close organization card" className="absolute top-2 right-2">
            <X className="size-5" aria-hidden />
          </Button>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 pr-12">
              <OrganizationLogo logo={organization.logo} initials={organizationInitials(organization.name)} />
              <h3 id={titleId} className="text-lg font-semibold">{organization.name}</h3>
            </div>
            <p className="flex items-center gap-2 text-sm text-fg-muted">
              <MapPin className="size-4 shrink-0" aria-hidden />
              {[organization.headquarters.city, organization.headquarters.country].filter(Boolean).join(", ") || "Location unavailable"}
            </p>
            {organization.headquarters.basis && (
              <p className="text-xs text-fg-muted">
                {organization.headquarters.basis.kind === "distributed-office"
                  ? "Representative office of a distributed organization"
                  : "Mailing address used for routing"}
              </p>
            )}
            <p className="text-sm text-fg-muted">
              {profile?.description ?? "An organization description is not available yet."}
              {profile && <a href={profile.source} target="_blank" rel="noopener noreferrer" aria-label={`Source of ${organization.name}'s description`} className="ml-2 rounded-sm text-xs text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring">Source</a>}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <ProjectSharePill projectSharePct={projectSharePct(organization.adminSharePct)} />
              {organization.adminShareSource && (
                <a href={organization.adminShareSource} aria-label={`Source of ${organization.name}'s project share`} target="_blank" rel="noopener noreferrer" className="rounded-sm text-xs text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                  Source
                </a>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <h4 className="text-sm font-semibold">Projects ({projects.length})</h4>
              {projects.length ? (
                <ul className="flex flex-col gap-2">
                  {projects.map((project) => (
                    <li key={project.id}>
                      <Button variant="ghost" size="sm" ringOffset="surface" onClick={() => onProject(project)} className="h-auto w-full justify-start whitespace-normal py-2 text-left">
                        {project.title}
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-fg-muted">No projects listed yet.</p>}
            </div>
            {organization.websiteUrl && (
              <a href={organization.websiteUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses("soft", "md", "surface")}>
                Visit website<ArrowUpRight className="size-5" aria-hidden />
              </a>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
