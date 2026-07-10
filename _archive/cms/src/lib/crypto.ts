import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

function getEncryptionKey(): Buffer {
  const hex = process.env.ENCRYPTION_KEY
  if (hex) {
    const key = Buffer.from(hex, 'hex')
    if (key.length !== 32) throw new Error('ENCRYPTION_KEY must be 32 bytes hex-encoded')
    return key
  }

  // ENCRYPTION_KEY is optional — fall back to a key derived from
  // PAYLOAD_SECRET so a fresh local/homelab setup only needs to generate one
  // secret, not three.
  const payloadSecret = process.env.PAYLOAD_SECRET
  if (!payloadSecret) throw new Error('PAYLOAD_SECRET is not set')
  return createHash('sha256').update(payloadSecret).digest()
}

// AES-256-GCM at-rest encryption for user-supplied secrets (third-party API
// keys) stored in the settings table. Shared by every key type (Gemini,
// Pexels, ...) so there's one place to get the cipher parameters right.
export function encryptSecret(plaintext: string): { encrypted: string; iv: string } {
  const key = getEncryptionKey()
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()

  return {
    encrypted: Buffer.concat([encrypted, authTag]).toString('hex'),
    iv: iv.toString('hex'),
  }
}

export function decryptSecret(encryptedHex: string, ivHex: string): string {
  const key = getEncryptionKey()
  const iv = Buffer.from(ivHex, 'hex')
  const payload = Buffer.from(encryptedHex, 'hex')
  const authTag = payload.subarray(payload.length - 16)
  const encrypted = payload.subarray(0, payload.length - 16)

  const decipher = createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAuthTag(authTag)
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()])
  return decrypted.toString('utf8')
}
