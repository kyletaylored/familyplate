import { createHash } from "node:crypto";

// Server-only (uses node:crypto) — import from Server Components or API
// routes and pass the resolved URL down as a prop. Never import this file
// from a "use client" component; use lib/avatar-shared.ts's `initials()`
// there instead.

// Gravatar's documented hashing scheme: trim + lowercase the email, then MD5.
// (Gravatar also accepts a SHA-256 variant, but MD5 remains the primary,
// universally-supported form — see https://docs.gravatar.com/api/avatars/images/.)
export function gravatarUrl(email: string, size = 200): string {
  const hash = createHash("md5").update(email.trim().toLowerCase()).digest("hex");
  // d=404 makes Gravatar 404 instead of serving a generic mystery-person
  // image when the email has no registered avatar, so <AvatarImage>'s
  // built-in Radix fallback-on-error takes over and shows initials instead.
  return `https://www.gravatar.com/avatar/${hash}?s=${size}&d=404`;
}

// Resolution order: custom upload > Gravatar(email) > undefined (renders
// initials via AvatarFallback).
export function resolveAvatarSrc(user: { avatarUrl?: string | null; email?: string | null }): string | undefined {
  if (user.avatarUrl) return user.avatarUrl;
  if (user.email) return gravatarUrl(user.email);
  return undefined;
}
