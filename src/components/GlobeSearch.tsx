"use client";

import { MapPin, Search, SearchX, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { searchGlobe, type SearchResult } from "@/lib/search";
import type { Category, GlobeData } from "@/lib/types";
import { organizationInitials } from "@/lib/organization-row";
import { OrganizationLogo } from "./OrganizationLogo";

// Full class names so Tailwind sees them in the source.
const CATEGORY_TEXT: Record<Category, string> = {
  education: "text-cat-education",
  environment: "text-cat-environment",
  animals: "text-cat-animals",
  health: "text-cat-health",
  community: "text-cat-community",
  emergency: "text-cat-emergency",
};

const focusRing =
  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none";

function ResultIcon({ result, data }: { result: SearchResult; data: GlobeData }) {
  if (result.kind === "organization") return <OrganizationLogo logo={data.organizations.find((o) => o.id === result.id)?.logo} initials={organizationInitials(result.name)} />;
  return <MapPin className={`size-5 shrink-0 ${CATEGORY_TEXT[result.category]}`} aria-hidden />;
}

type GlobeSearchProps = {
  data: GlobeData;
  onPick: (result: SearchResult) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Round search button that opens a combobox over organizations and projects. */
export function GlobeSearch({ data, onPick, open, onOpenChange: setOpen }: GlobeSearchProps) {
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const optionId = (i: number) => `${listId}-${i}`;

  const results = useMemo<SearchResult[]>(() => query.trim()
    ? searchGlobe(data, query, data.organizations.length + data.projects.length)
    : data.organizations.map((o) => ({ kind: "organization", id: o.id, name: o.name,
      detail: `Organization · ${o.headquarters.city}, ${o.headquarters.country}`,
      lat: o.headquarters.lat, lng: o.headquarters.lng })), [data, query]);
  // Clamped so a stale index (e.g. after the data reloads) never points past the list.
  const active = Math.min(highlight, results.length - 1);

  useEffect(() => {
    if (open && active >= 0) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, listId]);

  // Clicking anywhere else (the globe, the wallet) closes the panel.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, setOpen]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const pick = (result: SearchResult) => {
    onPick(result);
    setQuery("");
    close();
  };

  // On the whole panel, so Escape also works from the close button.
  const onPanelKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    close();
  };

  // Tabbing out of the panel closes it, like clicking outside does.
  // (A click on something unfocusable, like the globe, is handled by the pointerdown listener.)
  const onRootBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (e.relatedTarget instanceof Node && !rootRef.current?.contains(e.relatedTarget)) setOpen(false);
  };

  const onInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setHighlight((active + step + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const result = results[active];
      if (result) pick(result);
    }
  };

  const blank = query.trim() === "";

  return (
    <div ref={rootRef} onBlur={onRootBlur} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label="Search organizations and projects"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`flex size-11 items-center justify-center rounded-full bg-surface text-fg shadow-sm transition-shadow duration-200 ease-out hover:shadow-md ${focusRing}`}
      >
        <Search className="size-5" aria-hidden />
      </button>

      {/* reducedMotion="user": with the OS setting on, the panel fades without sliding. */}
      <MotionConfig reducedMotion="user">
        <AnimatePresence>
          {open && (
            <motion.div
              onKeyDown={onPanelKeyDown}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              // Motion can't read CSS variables: these mirror --duration-base and --ease-out in tokens.css.
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              // Phone: full width under the header. Desktop: drops from the button, right-aligned.
              className="fixed inset-x-4 top-20 origin-top-right rounded-xl bg-surface-raised p-2 shadow-lg sm:absolute sm:inset-x-auto sm:top-14 sm:right-0 sm:w-96"
            >
              <div className="flex items-center gap-2">
                {/* The ring sits on the field, so the borderless input still shows focus. */}
                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md pl-3 focus-within:ring-2 focus-within:ring-ring">
                  <Search className="size-5 shrink-0 text-fg-muted" aria-hidden />
                  <input
                    autoFocus
                    type="text"
                    role="combobox"
                    aria-label="Search organizations and projects"
                    aria-expanded={results.length > 0}
                    aria-controls={listId}
                    aria-autocomplete="list"
                    aria-activedescendant={results.length > 0 ? optionId(active) : undefined}
                    placeholder="Search organizations or projects"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setHighlight(0);
                    }}
                    onKeyDown={onInputKeyDown}
                    className="h-11 min-w-0 flex-1 bg-transparent text-base text-fg placeholder:text-fg-subtle focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={close}
                  className={`flex size-11 shrink-0 items-center justify-center rounded-full text-fg-muted transition-colors duration-200 ease-out hover:bg-muted hover:text-fg ${focusRing}`}
                >
                  <X className="size-5" aria-hidden />
                </button>
              </div>

              <ul id={listId} role="listbox" aria-label="Results" className="flex max-h-64 flex-col gap-1 overflow-y-auto empty:hidden">
                {results.map((result, i) => (
                  <li
                    key={`${result.kind}-${result.id}`}
                    id={optionId(i)}
                    role="option"
                    aria-selected={i === active}
                    // mousedown would blur the input first; keep focus so the list stays put.
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseMove={() => setHighlight(i)}
                    onClick={() => pick(result)}
                    className={[
                      "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 transition-colors duration-200 ease-out",
                      i === active ? "bg-primary-soft" : "",
                    ].join(" ")}
                  >
                    <ResultIcon result={result} data={data} />
                    <span className="flex min-w-0 flex-col">
                      <span className={`truncate text-base font-medium ${i === active ? "text-primary" : "text-fg"}`}>
                        {result.name}
                      </span>
                      <span className="truncate text-xs font-medium text-fg-muted">{result.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>

              {blank && <p className="px-3 pt-1 pb-2 text-sm text-fg-muted">Choose an organization to find it on the globe and add its donation tile.</p>}
              {!blank && results.length === 0 && (
                <p className="flex items-center gap-2 px-3 pt-1 pb-2 text-sm text-fg-muted" role="status">
                  <SearchX className="size-4 shrink-0" aria-hidden />
                  No organization or project matches &ldquo;{query.trim()}&rdquo;.
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    </div>
  );
}
