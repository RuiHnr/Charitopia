"use client";

import Image from "next/image";
import { useState } from "react";
import type { Organization } from "@/lib/types";

/** Unoptimized local assets also load without an image service or network. Names appear beside them. */
export function OrganizationLogo({ logo, initials }: { logo?: Organization["logo"]; initials: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return (
    <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface font-semibold text-fg">
      {logo && failedSrc !== logo.src ? (
        <Image src={logo.src} alt="" width={40} height={40} unoptimized className="size-10 rounded-md object-contain" onError={() => setFailedSrc(logo.src)} />
      ) : initials}
    </span>
  );
}
