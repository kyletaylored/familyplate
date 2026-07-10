import '@/app/globals.css'

export const metadata = {
  title: 'FamilyPlate',
  description: 'Sign in to FamilyPlate',
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
