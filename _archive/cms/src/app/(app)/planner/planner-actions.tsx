'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/primitives'

export function PlannerActions({ planId }: { planId: number }) {
  const router = useRouter()
  const [filling, setFilling] = useState(false)

  async function fillWeek() {
    setFilling(true)
    await fetch(`/api/meal-plans/${planId}/autofill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ overwriteExisting: false }),
    })
    setFilling(false)
    router.refresh()
  }

  return (
    <div className="flex gap-2">
      <Button variant="outline" onClick={fillWeek} disabled={filling}>
        {filling ? 'Filling...' : 'Fill my week'}
      </Button>
      <a
        href={`/api/meal-plans/${planId}/export`}
        download
        className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium hover:bg-gray-50"
      >
        Export .ics
      </a>
    </div>
  )
}
