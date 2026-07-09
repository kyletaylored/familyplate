import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { hasRole } from "@/lib/auth/rbac";
import { getSetting } from "@/lib/db/settings";
import { SETTING_KEYS } from "@/lib/db/schema";
import { resolveAvatarSrc } from "@/lib/avatar";
import { UserAvatar } from "@/components/user-avatar";
import { LogoutButton } from "./logout-button";
import { SidebarNav, MobileNav } from "./nav-links";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const householdName = (await getSetting(SETTING_KEYS.HOUSEHOLD_NAME)) ?? "Our Family";
  const avatarSrc = resolveAvatarSrc(user);
  const isAdmin = hasRole(user, "admin");

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-t-4 border-t-primary/60 bg-card p-4 md:flex">
        <p className="mb-6 flex items-center gap-2 text-lg font-semibold">
          <span aria-hidden>🌿</span> {householdName}
        </p>
        <SidebarNav isAdmin={isAdmin} />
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
        <MobileNav />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
