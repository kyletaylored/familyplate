import type { Endpoint } from 'payload'
import { hasRole } from '../access/roles'
import { runFactoryReset } from '../lib/db/factoryReset'

// Requires the literal string "RESET" in `confirm` as a lightweight safety
// net against a stray request — the admin-role check below is the actual
// security boundary, same split as the old app's
// POST /api/settings/factory-reset.
export const factoryResetEndpoint: Endpoint = {
  method: 'post',
  path: '/factory-reset',
  handler: async (req) => {
    if (!hasRole(req.user, 'admin')) {
      return Response.json({ errors: [{ message: 'Forbidden' }] }, { status: 403 })
    }

    const body = ((await req.json?.()) ?? {}) as { confirm?: string; mode?: 'data-only' | 'full' }
    if (body.confirm !== 'RESET' || (body.mode !== 'data-only' && body.mode !== 'full')) {
      return Response.json(
        { errors: [{ message: 'mode must be "data-only" or "full", confirm must be "RESET"' }] },
        { status: 400 },
      )
    }

    await runFactoryReset(req.payload, body.mode)
    return Response.json({ data: { mode: body.mode } })
  },
}
