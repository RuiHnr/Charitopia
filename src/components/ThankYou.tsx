import { CircleCheck, ReceiptText } from "lucide-react";
import { formatEur } from "@/lib/format";
import { Button } from "./ui/Button";

/**
 * The wallet's middle once a gift has landed: a thank-you, and the way back to the receipt pop-up after
 * it was closed. The next dropped coin starts a new gift.
 */
export function ThankYou({ paidEur, onViewReceipt }: { paidEur: number; onViewReceipt: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-2 text-center sm:py-8">
      <span className="hidden size-12 items-center justify-center rounded-full bg-accent-soft text-fg sm:flex">
        <CircleCheck className="size-6" aria-hidden />
      </span>
      <p className="font-semibold text-fg">Thank you for your {formatEur(paidEur)}!</p>
      <p className="hidden text-sm text-fg-muted sm:block">Your receipt shows where every euro went.</p>
      <Button variant="soft" size="md" ringOffset="surface" onClick={onViewReceipt}>
        <ReceiptText className="size-5" aria-hidden />
        View receipt
      </Button>
    </div>
  );
}
