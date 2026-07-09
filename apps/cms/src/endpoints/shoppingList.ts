import type { Endpoint } from 'payload'
import { aggregateShoppingList } from '../lib/shopping/aggregate'

export const shoppingListEndpoint: Endpoint = {
  method: 'get',
  path: '/shopping-list',
  handler: async (req) => {
    if (!req.user) return Response.json({ errors: [{ message: 'Unauthorized' }] }, { status: 401 })
    const weekStart = req.query.week_start as string | undefined
    if (!weekStart) {
      return Response.json({ errors: [{ message: 'week_start is required' }] }, { status: 400 })
    }

    const list = await aggregateShoppingList(req.payload, weekStart)
    return Response.json({ data: list })
  },
}
