import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { hasRole } from '@/access/roles'
import { PageHeader } from '@/components/ui/primitives'
import { NewRecipeForm } from './new-recipe-form'

export default async function NewRecipePage() {
  const user = await requireUser()
  if (!hasRole(user, 'family_manager')) redirect('/recipes')

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Add recipe" />
      <NewRecipeForm />
    </div>
  )
}
