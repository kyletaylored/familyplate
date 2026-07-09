import { Card } from '@/components/ui/primitives'
import type { MealPlanEntry } from '@/payload-types'

export function PlannerGrid({ days, entries }: { days: string[]; entries: MealPlanEntry[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-7">
      {days.map((day, i) => {
        const entry = entries.find((e) => e.dayOfWeek === i)
        const recipe = entry && typeof entry.recipe === 'object' ? entry.recipe : null
        return (
          <Card key={day} className="min-h-[100px]">
            <p className="mb-2 text-xs font-medium text-gray-400">{day}</p>
            {recipe ? (
              <p className="text-sm font-medium">{recipe.name}</p>
            ) : (
              <p className="text-sm text-gray-300">—</p>
            )}
          </Card>
        )
      })}
    </div>
  )
}
