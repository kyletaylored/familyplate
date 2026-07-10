'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Input, Button } from '@/components/ui/primitives'

export function NewRecipeForm() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [instructions, setInstructions] = useState('')
  const [servings, setServings] = useState('4')
  const [prepMinutes, setPrepMinutes] = useState('')
  const [cookMinutes, setCookMinutes] = useState('')
  const [complexity, setComplexity] = useState('2')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const res = await fetch('/api/recipes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        description: description || undefined,
        instructions: instructions || undefined,
        servings: Number(servings),
        prepMinutes: prepMinutes ? Number(prepMinutes) : undefined,
        cookMinutes: cookMinutes ? Number(cookMinutes) : undefined,
        complexity: Number(complexity),
      }),
    })
    setSaving(false)
    if (!res.ok) return
    const json = (await res.json()) as { doc: { id: number } }
    router.push(`/recipes/${json.doc.id}`)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block text-sm font-medium">
        Name
        <Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <label className="block text-sm font-medium">
        Description
        <Input className="mt-1" value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <label className="block text-sm font-medium">
        Instructions (one step per line)
        <textarea
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          rows={6}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
        />
      </label>
      <div className="grid grid-cols-3 gap-3">
        <label className="block text-sm font-medium">
          Servings
          <Input type="number" className="mt-1" value={servings} onChange={(e) => setServings(e.target.value)} />
        </label>
        <label className="block text-sm font-medium">
          Prep (min)
          <Input
            type="number"
            className="mt-1"
            value={prepMinutes}
            onChange={(e) => setPrepMinutes(e.target.value)}
          />
        </label>
        <label className="block text-sm font-medium">
          Cook (min)
          <Input
            type="number"
            className="mt-1"
            value={cookMinutes}
            onChange={(e) => setCookMinutes(e.target.value)}
          />
        </label>
      </div>
      <label className="block text-sm font-medium">
        Complexity (1-5)
        <Input
          type="number"
          min={1}
          max={5}
          className="mt-1"
          value={complexity}
          onChange={(e) => setComplexity(e.target.value)}
        />
      </label>
      <Button type="submit" disabled={saving || !name.trim()}>
        {saving ? 'Saving...' : 'Save recipe'}
      </Button>
    </form>
  )
}
