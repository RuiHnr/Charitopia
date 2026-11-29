import type { Category } from "@/lib/types";
import { CATEGORY } from "./category-icons";

/** The category as a muted pill with its coloured icon: on the project card and the side panel's tiles. */
export function CategoryPill({ category }: { category: Category }) {
  const { label, icon: Icon, text } = CATEGORY[category];
  return (
    <span className="flex max-w-full items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-fg-muted">
      <Icon className={`size-4 shrink-0 ${text}`} aria-hidden />
      {/* Truncates in the narrowest side panel instead of overflowing the tile. */}
      <span className="truncate">{label}</span>
    </span>
  );
}
