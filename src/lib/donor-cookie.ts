import { cookies } from "next/headers";
import { z } from "zod";

const COOKIE_NAME = "charitopia_donor";
const ONE_YEAR_S = 60 * 60 * 24 * 365;

/**
 * The anonymous donor ID (no login, GLOSSARY: Donor). The first API call of a visit creates it,
 * so route handlers never deal with a missing donor. Only callable from route handlers.
 */
export async function donorIdFromCookie(): Promise<string> {
  const jar = await cookies();
  const existing = z.string().uuid().safeParse(jar.get(COOKIE_NAME)?.value);
  if (existing.success) return existing.data;

  const id = crypto.randomUUID();
  jar.set(COOKIE_NAME, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR_S,
  });
  return id;
}
