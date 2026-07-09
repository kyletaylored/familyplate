import type { Payload } from 'payload'
import nodemailer from 'nodemailer'
import { retrieveEncryptedGlobalField } from '../../access/encryptedField'

export interface SendEmailInput {
  to: string
  subject: string
  html: string
  text: string
}

// Ported from apps/server/src/lib/email/mailer.ts — same "bring your own
// SMTP relay" approach, reading from the Integrations Global instead of the
// old settings table.
export async function sendEmail(payload: Payload, input: SendEmailInput): Promise<void> {
  const integrations = await payload.findGlobal({ slug: 'integrations', overrideAccess: true })
  const password = await retrieveEncryptedGlobalField(payload, 'integrations', 'smtpPassword')

  if (!integrations.smtpHost || !integrations.smtpUser || !integrations.smtpFrom || !password) {
    throw new Error('EMAIL_NOT_CONFIGURED: No SMTP settings are stored')
  }

  const transport = nodemailer.createTransport({
    host: integrations.smtpHost,
    port: integrations.smtpPort ?? 587,
    secure: Boolean(integrations.smtpSecure),
    auth: { user: integrations.smtpUser, pass: password },
  })

  await transport.sendMail({
    from: integrations.smtpFrom,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  })
}
