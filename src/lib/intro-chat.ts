import { MAX_PER_CATEGORY } from "./archetype.ts";
import type { Category } from "./types.ts";

// The chat bubbles in the utopia intro: a short comment each time the donor places a building.
// Three lines per type, one for each building of that type the donor can place, so they never
// repeat. Moving or removing a building gets no comment.

type Lines = readonly [string, string, string];

export const CHAT_LINES: Record<Category, Lines> = {
  education: [
    "A school! Every child deserves a classroom and a chance.",
    "Another school. Knowledge really does grow.",
    "Three schools: you believe in books. Pure Bookworm energy!",
  ],
  environment: [
    "A forest! Trees clean the air for all of us.",
    "More green: your utopia is growing a second forest.",
    "Three forests. The planet says thanks.",
  ],
  animals: [
    "An animal shelter! Every paw deserves a safe home.",
    "Another shelter: tails are wagging.",
    "Three shelters. A true friend to animals.",
  ],
  health: [
    "A hospital! Care, medicine and clean water for everyone.",
    "Another hospital. Someone will heal faster.",
    "Three hospitals. You'd make a great nurse.",
  ],
  community: [
    "A community center! Strong neighbors make strong towns.",
    "Another center: the kettle's on for everyone.",
    "Three community centers. Welcome, neighbor!",
  ],
  emergency: [
    "An aid station! Help arrives first where disaster strikes.",
    "More blankets, more water, more hope.",
    "Three aid stations. Every minute counts.",
  ],
};

/** Shown in addition to the last comment once all five buildings stand. */
export const CLOSING_LINE = "Five places built. Let's see who you are!";

/** The comment for a type that now has `ofType` buildings standing (1 to 3). */
export function chatLine(category: Category, ofType: number): string {
  const lines = CHAT_LINES[category];
  return lines[Math.min(MAX_PER_CATEGORY, Math.max(1, ofType)) - 1] ?? lines[0];
}
