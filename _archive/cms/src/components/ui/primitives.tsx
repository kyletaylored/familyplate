// Minimal, hand-rolled Tailwind primitives — a placeholder for a proper
// shadcn/ui port (see the old app's src/components/ui/*), deliberately
// kept small so Phase 7 can prove the new backend works end-to-end without
// first re-doing the old app's entire component library from scratch. A
// dedicated polish pass (Phase 9) can replace these with real shadcn
// components later.
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' | 'ghost' | 'destructive' }) {
  const base = 'rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50 disabled:pointer-events-none'
  const variants: Record<string, string> = {
    primary: 'bg-green-600 text-white hover:bg-green-700',
    outline: 'border border-gray-300 hover:bg-gray-50',
    ghost: 'hover:bg-gray-100',
    destructive: 'bg-red-600 text-white hover:bg-red-700',
  }
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-md border border-gray-300 px-3 py-2 text-sm ${props.className ?? ''}`}
    />
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-gray-200 bg-white p-4 shadow-sm ${className}`}>{children}</div>
}

export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-lg font-semibold">{title}</h1>
      {description && <p className="text-sm text-gray-500">{description}</p>}
    </div>
  )
}
