import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireUser } from '@/lib/auth/session'
import { Card } from '@/components/ui/primitives'

function parseSteps(instructions: string | null | undefined): string[] {
  if (!instructions) return []
  return instructions
    .split('\n')
    .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*])\s*/, '').trim())
    .filter(Boolean)
}

export default async function RecipeDetailPage(props: { params: Promise<{ id: string }> }) {
  await requireUser()
  const { id } = await props.params
  const payload = await getPayload({ config })

  let recipe
  try {
    recipe = await payload.findByID({ collection: 'recipes', id: Number(id) })
  } catch {
    notFound()
  }

  const { docs: recipeIngredients } = await payload.find({
    collection: 'ingredients',
    where: { recipe: { equals: recipe.id } },
    depth: 2,
    pagination: false,
  })
  const { docs: ratings } = await payload.find({
    collection: 'meal-ratings',
    where: { recipe: { equals: recipe.id } },
    pagination: false,
  })
  const avgRating =
    ratings.length > 0 ? (ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length).toFixed(1) : null

  const steps = parseSteps(recipe.instructions)

  return (
    <div className="mx-auto max-w-4xl">
      {recipe.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={recipe.imageUrl} alt={recipe.name} className="mb-4 h-64 w-full rounded-lg object-cover" />
      )}
      <h1 className="mb-2 text-2xl font-semibold">{recipe.name}</h1>
      {recipe.description && <p className="mb-4 text-sm text-gray-600">{recipe.description}</p>}

      <Card className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <span>⏱ Prep {recipe.prepMinutes ?? '?'}min</span>
        <span>🍳 Cook {recipe.cookMinutes ?? '?'}min</span>
        <span>🍽 Serves {recipe.servings ?? '?'}</span>
        {avgRating && <span>⭐ {avgRating}</span>}
        <span>Complexity {recipe.complexity ?? '?'}/5</span>
        {recipe.cuisine && <span>{recipe.cuisine}</span>}
      </Card>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
        <div className="md:col-span-1">
          <h2 className="mb-2 font-medium">Ingredients</h2>
          <ul className="space-y-1 text-sm">
            {recipeIngredients.map((ingredient) => (
              <li key={ingredient.id}>
                {ingredient.quantity} {typeof ingredient.catalogItem === 'object' ? ingredient.catalogItem?.name : ''}
              </li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-2">
          <h2 className="mb-2 font-medium">Instructions</h2>
          <ol className="space-y-3 text-sm">
            {steps.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-600 text-xs text-white">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}
