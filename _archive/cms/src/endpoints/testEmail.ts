import type { Endpoint } from 'payload'
import { hasRole } from '../access/roles'
import { sendEmail } from '../lib/email/mailer'

// Mirrors the old app's POST /api/settings/smtp/test — sends a test email
// to the signed-in admin's own address as an immediate
// configuration-works/doesn't-work signal.
export const testEmailEndpoint: Endpoint = {
  method: 'post',
  path: '/integrations/test-email',
  handler: async (req) => {
    if (!hasRole(req.user, 'admin')) {
      return Response.json({ errors: [{ message: 'Forbidden' }] }, { status: 403 })
    }
    const email = (req.user as { email?: string } | null)?.email
    if (!email) {
      return Response.json({ errors: [{ message: 'Set an email on your account first' }] }, { status: 400 })
    }

    const householdSettings = await req.payload.findGlobal({ slug: 'household-settings' })
    const householdName = householdSettings.householdName || 'FamilyPlate'

    try {
      await sendEmail(req.payload, {
        to: email,
        subject: `${householdName} — test email`,
        html: `<p>This is a test email from your ${householdName} FamilyPlate instance. SMTP is working.</p>`,
        text: `This is a test email from your ${householdName} FamilyPlate instance. SMTP is working.`,
      })
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to send test email'
      return Response.json(
        { errors: [{ message: message.replace(/^EMAIL_NOT_CONFIGURED:\s*/, '') }] },
        { status: 400 },
      )
    }

    return Response.json({ data: { sent: true } })
  },
}
