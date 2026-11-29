"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { groupPayments, paidDonationSchema, type Payment } from "@/lib/receipts";

const TIMEOUT_MS = 8000;
const responseSchema = z.object({ data: z.array(paidDonationSchema) });

type ReceiptsState = { status: "loading" } | { status: "error" } | { status: "ready"; payments: Payment[] };

/**
 * The donor's past payments for the wallet's Receipts tab. `refreshKey` changes after each payment
 * (the total given), so a new receipt joins the list without a reload.
 */
export function useReceipts(refreshKey: number): ReceiptsState & { retry: () => void } {
  const [state, setState] = useState<ReceiptsState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/donor/receipts", { signal: AbortSignal.timeout(TIMEOUT_MS) })
      .then(async (res) => {
        if (!res.ok) throw new Error(`GET /api/donor/receipts returned ${res.status}`);
        const { data } = responseSchema.parse(await res.json());
        if (!cancelled) setState({ status: "ready", payments: groupPayments(data) });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error("Loading the receipts failed", err);
        setState((prev) => (prev.status === "ready" ? prev : { status: "error" }));
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey, attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}
