import { z } from "zod";
import { ARCHETYPES, CATEGORIES, type DonorProfile, type DonorStore } from "@/lib/types";

// TODO(hackathon): browser-only stand-in until the cookie-backed /api/donor route exists (James).
// Swap the import in useDonor for an ApiDonorStore implementing the same DonorStore interface.

const STORAGE_KEY = "charitopia.donor";

const profileSchema = z.object({
  archetype: z.enum(ARCHETYPES),
  hands: z.array(z.object({ category: z.enum(CATEGORIES), placedAt: z.number() })),
});

export const localDonorStore: DonorStore = {
  async load(): Promise<DonorProfile | null> {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return profileSchema.parse(JSON.parse(raw));
    } catch (err) {
      // A corrupt or outdated entry just means the donor sees the intro again.
      console.error("Reading the stored donor profile failed", err);
      return null;
    }
  },
  async save(profile) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch (err) {
      // Private mode or full storage: the intro still works, it just isn't remembered.
      console.error("Saving the donor profile failed", err);
    }
  },
  async clear() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.error("Clearing the donor profile failed", err);
    }
  },
};
