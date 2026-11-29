import { CircleCheck } from "lucide-react";
import { formatEur } from "@/lib/format";

/** The wallet's middle while a fresh receipt is open; it goes back to the gift when the receipt closes. */
export function ThankYou({ paidEur }: { paidEur: number }) {
  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-2 text-center sm:py-8">
      <span className="hidden size-12 items-center justify-center rounded-full bg-accent-soft text-fg sm:flex">
        <CircleCheck className="size-6" aria-hidden />
      </span>
      <p className="font-semibold text-fg">Thank you for your {formatEur(paidEur)}!</p>
      <p className="text-sm text-fg-muted">Your receipt shows where every euro went.</p>
    </div>
  );
}
