import { Nfc } from "lucide-react";
import { formatEur } from "@/lib/format";

/**
 * The wallet's card (GLOSSARY: Wallet): a demo payment card, never real money. The big number is the
 * gift about to be paid; "Given so far" is everything sent before. Gold, because it's money (DESIGN.md).
 */
export function PaymentCard({ giftEur, givenTotalEur }: { giftEur: number; givenTotalEur: number }) {
  return (
    <div className="relative flex aspect-video w-full flex-col justify-between overflow-hidden rounded-xl bg-linear-to-br from-accent-soft via-accent-soft to-accent p-5 text-accent-fg shadow-md">
      {/* A soft sheen, like light on a card. Decorative. */}
      <span aria-hidden className="absolute -top-1/2 -right-1/4 size-full rounded-full bg-surface/30" />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="font-display text-lg font-bold">Charitopia</p>
          <p className="text-xs font-medium opacity-70">Giving card</p>
        </div>
        <span className="rounded-full bg-surface/70 px-2.5 py-0.5 text-xs font-medium">Demo</span>
      </div>

      <div className="relative">
        <p className="text-xs font-medium opacity-70">{giftEur > 0 ? "Ready to give" : "Drop coins to start"}</p>
        <p className="font-display text-4xl font-bold tabular-nums">{formatEur(giftEur)}</p>
      </div>

      <div className="relative flex items-end justify-between text-xs font-medium">
        <span className="flex items-center gap-2">
          <span aria-hidden className="h-6 w-8 rounded-sm bg-linear-to-br from-surface to-accent shadow-sm" />
          <Nfc className="size-4 opacity-70" aria-hidden />
          <span className="tabular-nums tracking-widest">•••• 2026</span>
        </span>
        <span className="tabular-nums">Given so far {formatEur(givenTotalEur)}</span>
      </div>
    </div>
  );
}
