import type { CollectionConfig, Endpoint } from 'payload'
import { autofillPlan } from '../lib/planner/autofill'
import { buildIcs, computeEventTimes, type IcsEvent } from '../lib/calendar/ical'

const autofillEndpoint: Endpoint = {
  method: 'post',
  path: '/:id/autofill',
  handler: async (req) => {
    if (!req.user) return Response.json({ errors: [{ message: 'Unauthorized' }] }, { status: 401 })
    const planId = Number(req.routeParams?.id)
    const body = ((await req.json?.()) ?? {}) as { overwriteExisting?: boolean }
    const overwriteExisting = Boolean(body.overwriteExisting)

    try {
      const entries = await autofillPlan(req.payload, planId, overwriteExisting)
      return Response.json({ data: entries })
    } catch (e) {
      return Response.json(
        { errors: [{ message: e instanceof Error ? e.message : 'Autofill failed' }] },
        { status: 404 },
      )
    }
  },
}

const exportIcsEndpoint: Endpoint = {
  method: 'get',
  path: '/:id/export',
  handler: async (req) => {
    if (!req.user) return Response.json({ errors: [{ message: 'Unauthorized' }] }, { status: 401 })
    const planId = Number(req.routeParams?.id)

    const plan = await req.payload.findByID({ collection: 'meal-plans', id: planId })
    // Payload's `date` field always returns a full ISO datetime (e.g.
    // "2026-07-06T00:00:00.000Z") even though the app only ever stores a
    // plain date — slice back down to "YYYY-MM-DD" before doing date-only
    // arithmetic on it.
    const weekStart = plan.weekStart.slice(0, 10)
    const { docs: entries } = await req.payload.find({
      collection: 'meal-plan-entries',
      where: { plan: { equals: planId }, mealSlot: { equals: 'dinner' } },
      depth: 1,
      pagination: false,
    })

    const mealTime = '18:30' // TODO (Phase 6): move to household-settings once GCal fields exist

    const events: IcsEvent[] = []
    for (const entry of entries) {
      if (typeof entry.recipe !== 'object' || !entry.recipe) continue
      const recipe = entry.recipe
      const { start, end } = computeEventTimes(
        weekStart,
        entry.dayOfWeek,
        mealTime,
        (recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0),
      )
      events.push({
        uid: `${entry.id}@familyplate`,
        summary: recipe.name,
        description: `Complexity: ${recipe.complexity ?? '?'}/5 · Prep: ${recipe.prepMinutes ?? 0}min · Cook: ${recipe.cookMinutes ?? 0}min`,
        start,
        end,
      })
    }

    const ics = buildIcs(`FamilyPlate — week of ${weekStart}`, events)
    return new Response(ics, {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="familyplate-${weekStart}.ics"`,
      },
    })
  },
}

// Weekly meal plan headers. Ported from
// apps/server/src/lib/db/schema.ts's meal_plans table. Day-to-day planning
// stays open to any authenticated user (matches the old app's RBAC — meal
// plan entry CRUD was never gated behind family_manager).
export const MealPlans: CollectionConfig = {
  slug: 'meal-plans',
  admin: {
    useAsTitle: 'weekStart',
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    {
      name: 'weekStart',
      type: 'date',
      required: true,
      admin: {
        description: 'ISO date, must be a Monday.',
      },
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      hasMany: false,
    },
    {
      name: 'notes',
      type: 'textarea',
    },
  ],
  endpoints: [autofillEndpoint, exportIcsEndpoint],
}
