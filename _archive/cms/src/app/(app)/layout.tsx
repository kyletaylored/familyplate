import '@/app/globals.css'
import { requireUser } from '@/lib/auth/session'
import { hasRole } from '@/access/roles'
import { NavLinks } from './nav-links'
import { LogoutButton } from './logout-button'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  const isAdmin = hasRole(user, 'admin')

  return (
    <html lang="en">
      <body>
        <div className="flex min-h-screen">
          <aside className="hidden w-56 shrink-0 flex-col border-r border-t-4 border-t-green-600/60 bg-white p-4 md:flex">
            <p className="mb-6 flex items-center gap-2 text-lg font-semibold">
              <span aria-hidden>🌿</span> FamilyPlate
            </p>
            <NavLinks isAdmin={isAdmin} />
            <div className="mt-auto border-t pt-3 text-sm text-gray-500">
              {user.name}
              <LogoutButton />
            </div>
          </aside>
          <main className="flex-1 p-4 md:p-6">{children}</main>
        </div>
      </body>
    </html>
  )
}
