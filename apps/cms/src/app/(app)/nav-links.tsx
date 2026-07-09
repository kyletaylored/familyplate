'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_LINKS = [
  { href: '/planner', label: 'Planner' },
  { href: '/recipes', label: 'Recipes' },
  { href: '/shopping', label: 'Shopping' },
  { href: '/family', label: 'Family' },
  { href: '/settings', label: 'Settings' },
]

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function NavLinks({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname()
  const links = isAdmin ? [...NAV_LINKS, { href: '/users', label: 'Users' }] : NAV_LINKS

  return (
    <nav className="flex flex-1 flex-col gap-1">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={`rounded-md px-3 py-2 text-sm font-medium hover:bg-gray-100 ${
            isActive(pathname, link.href) ? 'bg-green-50 font-semibold text-green-700' : ''
          }`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  )
}
