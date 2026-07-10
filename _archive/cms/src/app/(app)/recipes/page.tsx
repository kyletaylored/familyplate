import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requireUser } from '@/lib/auth/session'
import { hasRole } from '@/access/roles'
import { PageHeader, Card } from '@/components/ui/primitives'

export default async function RecipesPage() {
  const user = await requireUser()
  const canCreate = hasRole(user, 'family_manager')

  const payload = await getPayload({ config })
  const { docs: recipes } = await payload.find({ collection: 'recipes', pagination: false, sort: 'name' })

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <PageHeader title="Recipes" />
        {canCreate && (
          <Link
            href="/recipes/new"
            className="rounded-md bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700"
          >
            Add recipe
          </Link>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {recipes.map((recipe) => (
          <Link key={recipe.id} href={`/recipes/${recipe.id}`}>
            <Card className="h-full hover:border-green-600">
              <p className="font-medium">{recipe.name}</p>
              <p className="text-xs text-gray-500">
                {recipe.cuisine ?? 'Any cuisine'} · Complexity {recipe.complexity ?? '?'}/5
              </p>
            </Card>
          </Link>
        ))}
        {recipes.length === 0 && <p className="text-sm text-gray-400">No recipes yet.</p>}
      </div>
    </div>
  )
}
