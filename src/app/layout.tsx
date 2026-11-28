import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Charitopia",
  description: "See on a globe exactly where your donation goes.",
};

// TODO(hackathon): load Inter / Space Grotesk / JetBrains Mono via next/font. tokens.css names the
// families directly, so wiring next/font needs a tokens.css change (shared file, team heads-up).
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
