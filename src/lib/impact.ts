import { z } from "zod";
import { CATEGORIES, type ImpactData } from "./types.ts";

const amount = z.number().finite().nonnegative();
export const impactSchema: z.ZodType<ImpactData> = z.object({
  totals: z.object({ givenEur: amount, projects: amount.int(), organizations: amount.int(), countries: amount.int(), adminEur: amount, projectEur: amount }),
  byCategory: z.array(z.object({ category: z.enum(CATEGORIES).nullable(), amountEur: amount })),
  byOrganization: z.array(z.object({ name: z.string(), amountEur: amount })),
  overTime: z.array(z.object({ date: z.string(), amountEur: amount })),
  units: z.array(z.object({ label: z.string(), quantity: amount, source: z.string().url() })),
});

/** Labels can be whole phrases, so keep their published wording instead of guessing plurals. */
export function impactSentence(units: ImpactData["units"]): string {
  if (!units.length) return "Your donations support work distributed by the organizations.";
  const number = new Intl.NumberFormat("en-IE", { maximumFractionDigits: 2 });
  const smallNumber = new Intl.NumberFormat("en-IE", { maximumSignificantDigits: 3 });
  const quantity = (value: number) => (value > 0 && value < 0.01 ? smallNumber : number).format(value);
  return `Your project share is equivalent to approximately ${units.map((unit) => `${quantity(unit.quantity)} × ${unit.label}`).join("; ")}.`;
}
