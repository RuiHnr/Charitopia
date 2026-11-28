"use client";

import { Building2, MapPin, Search, SearchX, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { searchGlobe, type SearchResult } from "@/lib/search";
import type { Category, GlobeData } from "@/lib/types";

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

function ResultIcon({ result }: { result: SearchResult }) {
  if (result.kind === "organization") return <Building2 className="size-5 shrink-0 text-fg-muted" aria-hidden />;
  return <MapPin className={`size-5 shrink-0 ${CATEGORY_TEXT[result.category]}`} aria-hidden />;
}

type GlobeSearchProps = {
  data: GlobeData;
  onPick: (result: SearchResult) => void;
};

/** Round search button that opens a combobox over organizations and projects. */
export function GlobeSearch({ data, onPick }: GlobeSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const optionId = (i: number) => `${listId}-${i}`;

  const results = useMemo(() => searchGlobe(data, query), [data, query]);

  // Clicking anywhere else (the globe, the wallet) closes the panel.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const pick = (result: SearchResult) => {
    onPick(result);
    setQuery("");
    close();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      return close();
    }
    if (results.length === 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setHighlight((i) => (i + step + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const result = results[highlight];
      if (result) pick(result);
    }
  };

  const blank = query.trim() === "";

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label="Search organizations and projects"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex size-11 items-center justify-center rounded-full bg-surface text-fg shadow-sm transition-shadow duration-200 ease-out hover:shadow-md ${focusRing}`}
      >
        <Search className="size-5" aria-hidden />
      </button>

      {/* reducedMotion="user": with the OS setting on, the panel fades without sliding. */}
      <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            // Phone: full width under the header. Desktop: drops from the button, right-aligned.
            className="fixed inset-x-4 top-20 origin-top-right rounded-xl bg-surface-raised p-2 shadow-lg sm:absolute sm:inset-x-auto sm:top-14 sm:right-0 sm:w-96"
          >
            <div className="flex items-center gap-2 px-2">
              <Search className="size-5 shrink-0 text-fg-muted" aria-hidden />
              <input
                autoFocus
                type="text"
                role="combobox"
                aria-label="Search organizations and projects"
                aria-expanded={results.length > 0}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={results.length > 0 ? optionId(highlight) : undefined}
                placeholder="Search organizations or projects"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlight(0);
                }}
                onKeyDown={onKeyDown}
                className="h-11 min-w-0 flex-1 bg-transparent text-base text-fg placeholder:text-fg-subtle focus:outline-none"
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={close}
                className={`flex size-8 shrink-0 items-center justify-center rounded-full text-fg-muted transition-colors duration-200 ease-out hover:bg-muted hover:text-fg ${focusRing}`}
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <ul id={listId} role="listbox" aria-label="Results" className="flex flex-col gap-1 empty:hidden">
              {results.map((result, i) => (
                <li
                  key={`${result.kind}-${result.id}`}
                  id={optionId(i)}
                  role="option"
                  aria-selected={i === highlight}
                  // mousedown would blur the input first; keep focus so the list stays put.
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseMove={() => setHighlight(i)}
                  onClick={() => pick(result)}
                  className={[
                    "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 transition-colors duration-200 ease-out",
                    i === highlight ? "bg-primary-soft" : "",
                  ].join(" ")}
                >
                  <ResultIcon result={result} />
                  <span className="flex min-w-0 flex-col">
                    <span className={`truncate text-base font-medium ${i === highlight ? "text-primary" : "text-fg"}`}>
                      {result.name}
                    </span>
                    <span className="truncate text-xs font-medium text-fg-muted">{result.detail}</span>
                  </span>
                </li>
              ))}
            </ul>

            {blank && <p className="px-3 pt-1 pb-2 text-sm text-fg-muted">Type a name to find it on the globe.</p>}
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
