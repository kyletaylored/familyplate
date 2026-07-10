import { getPayload } from 'payload'
import config from '@payload-config'
import { requireUser } from '@/lib/auth/session'
import { PageHeader, Card } from '@/components/ui/primitives'
import { aggregateShoppingList } from '@/lib/shopping/aggregate'

function currentWeekMonday(): string {
  const now = new Date()
  const day = now.getUTCDay()
  const diff = (day === 0 ? -6 : 1) - day
  now.setUTCDate(now.getUTCDate() + diff)
  return now.toISOString().slice(0, 10)
}

export default async function ShoppingPage() {
  await requireUser()
  const payload = await getPayload({ config })
  const weekStart = currentWeekMonday()
  const list = await aggregateShoppingList(payload, weekStart)

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Shopping list" description={`Week of ${weekStart}`} />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <h2 className="mb-2 font-medium">Need to buy</h2>
          <Card>
            <ul className="space-y-1 text-sm">
              {list.needToBuy.map((item, i) => (
                <li key={i} className="flex justify-between">
                  <span>{item.name}</span>
                  <span className="text-gray-500">{item.quantity}</span>
                </li>
              ))}
              {list.needToBuy.length === 0 && <li className="text-gray-400">Nothing yet</li>}
            </ul>
          </Card>
        </div>
        <div>
          <h2 className="mb-2 font-medium">Check pantry</h2>
          <Card>
            <ul className="space-y-1 text-sm">
              {list.checkPantry.map((item, i) => (
                <li key={i} className="flex justify-between">
                  <span>{item.name}</span>
                  <span className="text-gray-500">{item.quantity}</span>
                </li>
              ))}
              {list.checkPantry.length === 0 && <li className="text-gray-400">Nothing yet</li>}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}
