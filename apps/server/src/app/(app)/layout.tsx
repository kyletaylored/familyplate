import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getSetting } from "@/lib/db/settings";
import { SETTING_KEYS } from "@/lib/db/schema";
import { resolveAvatarSrc } from "@/lib/avatar";
import { UserAvatar } from "@/components/user-avatar";
import { LogoutButton } from "./logout-button";

const NAV_LINKS = [
  { href: "/planner", label: "Planner" },
  { href: "/recipes", label: "Recipes" },
  { href: "/shopping", label: "Shopping" },
  { href: "/family", label: "Family" },
  { href: "/settings", label: "Settings" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const householdName = (await getSetting(SETTING_KEYS.HOUSEHOLD_NAME)) ?? "Our Family";
  const avatarSrc = resolveAvatarSrc(user);

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-t-4 border-t-primary/60 bg-card p-4 md:flex">
        <p className="mb-6 flex items-center gap-2 text-lg font-semibold">
          <span aria-hidden>🌿</span> {householdName}
        </p>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/profile"
          className="mt-4 flex items-center gap-2 rounded-md border p-2 text-sm hover:bg-accent hover:text-accent-foreground"
        >
          <UserAvatar name={user.name} src={avatarSrc} size="sm" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-medium">{user.name}</span>
            <span className="text-xs text-muted-foreground">View profile</span>
          </span>
        </Link>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b bg-card px-4 py-3 md:hidden">
          <p className="font-semibold">{householdName}</p>
        </header>
        <header className="hidden items-center justify-end gap-3 border-b bg-card px-6 py-3 md:flex">
          <Link
            href="/profile"
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <UserAvatar name={user.name} src={avatarSrc} size="sm" />
            {user.name}
          </Link>
          <LogoutButton />
        </header>
        <nav className="flex justify-around border-b bg-card py-2 md:hidden">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="text-xs font-medium">
              {link.label}
            </Link>
          ))}
        </nav>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
