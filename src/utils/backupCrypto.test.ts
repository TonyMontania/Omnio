import { describe, expect, it } from 'vitest'
import { decryptBackup, encryptBackup, isEncryptedBackup, WrongPasswordError } from './backupCrypto'

describe('encrypted backups', () => {
  const text = JSON.stringify({ items: [{ id: '1', title: 'Dune — ñandú' }], settings: { tmdbApiKey: 'secret' } })

  it('opens with the right password and hides the content', async () => {
    const sealed = await encryptBackup(text, 'correct horse', 1000)
    expect(sealed).not.toContain('Dune')
    expect(sealed).not.toContain('secret')
    const envelope = JSON.parse(sealed)
    expect(isEncryptedBackup(envelope)).toBe(true)
    expect(isEncryptedBackup({ items: [] })).toBe(false)
    expect(await decryptBackup(envelope, 'correct horse')).toBe(text)
  })

  it('refuses a wrong password', async () => {
    const envelope = JSON.parse(await encryptBackup(text, 'correct horse', 1000))
    await expect(decryptBackup(envelope, 'wrong horse')).rejects.toBeInstanceOf(WrongPasswordError)
  })

  it('uses a fresh salt every time', async () => {
    const [a, b] = await Promise.all([encryptBackup(text, 'pw', 1000), encryptBackup(text, 'pw', 1000)])
    expect(JSON.parse(a).salt).not.toBe(JSON.parse(b).salt)
    expect(JSON.parse(a).data).not.toBe(JSON.parse(b).data)
  })
})
