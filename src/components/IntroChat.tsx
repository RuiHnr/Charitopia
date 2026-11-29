"use client";

import { HandHeart } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

export type ChatMessage = { id: number; text: string };

/** How many bubbles stay on screen; older ones scroll away. Phones show only the newest one. */
const VISIBLE = 3;

/** The intro's chat: a short comment on each building placed, like messages at the top left. */
export function IntroChat({ messages }: { messages: ChatMessage[] }) {
  return (
    <ol
      role="log"
      aria-label="Comments on your choices"
      aria-live="polite"
      // Top left, next to the title; on phones the title spans the width, so just below it.
      className="pointer-events-none absolute top-32 left-4 flex w-72 flex-col gap-2 sm:top-6 sm:left-6 sm:w-80"
    >
      <AnimatePresence initial={false}>
        {messages.slice(-VISIBLE).map((message, i, shown) => (
          <motion.li
            key={message.id}
            layout
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className={`flex items-end gap-2 ${i < shown.length - 1 ? "max-sm:hidden" : ""}`}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary shadow-sm">
              <HandHeart className="size-4" aria-hidden />
            </span>
            <p className="rounded-xl rounded-bl-sm bg-surface px-4 py-2 text-sm text-fg shadow-md">{message.text}</p>
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}
