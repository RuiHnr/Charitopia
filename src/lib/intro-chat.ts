import type { Category } from "./types.ts";

// The chat bubbles in the utopia intro: a short comment each time the donor places a helping hand.
// Five lines per building, one for each hand it can hold, so even five hands on one building never
// repeat. Removing a hand gets no comment.

type FiveLines = readonly [string, string, string, string, string];

export const CHAT_LINES: Record<Category, FiveLines> = {
  education: [
    "A school! Every child deserves a classroom and a chance.",
    "Another hand for learning. Knowledge really does grow.",
    "Three hands on the school: you believe in books.",
    "Four! Somewhere a teacher just smiled.",
    "All in on education. Pure Bookworm energy!",
  ],
  environment: [
    "A forest! Trees clean the air for all of us.",
    "More green: this forest is growing.",
    "Three hands for nature. The birds approve.",
    "Four! You can almost hear this forest rustle.",
    "A whole forest of hands. The planet says thanks.",
  ],
  animals: [
    "An animal shelter! Every paw deserves a safe home.",
    "Another hand: tails are wagging.",
    "Three hands for the animals. They can't say thanks, so we will.",
    "Four! The shelter just ran out of empty bowls.",
    "All paws in. A true friend to animals.",
  ],
  health: [
    "A hospital! Care, medicine and clean water for everyone.",
    "Another hand for health. Someone will heal faster.",
    "Three hands: the doctors feel the support.",
    "Four! This hospital is getting a new wing.",
    "Full care mode. You'd make a great nurse.",
  ],
  community: [
    "A community center! Strong neighbors make strong towns.",
    "Another hand: the kettle's on for everyone.",
    "Three hands for togetherness. Nobody eats alone tonight.",
    "Four! The whole street is coming over.",
    "Community through and through. Welcome, neighbor!",
  ],
  emergency: [
    "An aid station! Help arrives first where disaster strikes.",
    "More blankets, more water, more hope.",
    "Three hands for emergency aid. Every minute counts.",
    "Four! The relief trucks are rolling.",
    "All hands on deck for people in crisis.",
  ],
};

/** Shown in addition to the last comment once all five hands are placed. */
export const CLOSING_LINE = "Five hands placed. Let's see who you are!";

/** The comment for a building that now holds `handsOnBuilding` hands (1 to 5). */
export function chatLine(category: Category, handsOnBuilding: number): string {
  const lines = CHAT_LINES[category];
  return lines[Math.min(lines.length, Math.max(1, handsOnBuilding)) - 1] ?? lines[0];
}
