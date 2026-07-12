"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/calendar", label: "Calendar" },
  { href: "/planner", label: "Planner" },
  { href: "/recipes", label: "Recipes" },
  { href: "/shopping", label: "Shopping" },
  { href: "/lists", label: "Lists" },
  { href: "/chores", label: "Chores" },
  { href: "/rewards", label: "Rewards" },
  { href: "/family", label: "Family" },
  { href: "/settings", label: "Settings" },
];

const ADMIN_NAV_LINK = { href: "/users", label: "Users" };

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const links = isAdmin ? [...NAV_LINKS, ADMIN_NAV_LINK] : NAV_LINKS;

  return (
    <nav className="flex flex-1 flex-col gap-1">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={isActive(pathname, link.href) ? "page" : undefined}
          className={cn(
            "rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground",
            isActive(pathname, link.href) && "bg-primary/10 font-semibold text-primary hover:bg-primary/15",
          )}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="flex justify-around border-b bg-card py-2 md:hidden">
      {NAV_LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={isActive(pathname, link.href) ? "page" : undefined}
          className={cn(
            "text-xs font-medium text-muted-foreground",
            isActive(pathname, link.href) && "font-semibold text-primary",
          )}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
