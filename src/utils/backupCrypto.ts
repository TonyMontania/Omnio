// Password-protected backups. The backup JSON is gzipped, then sealed
// with AES-256-GCM under a key derived from the password with
// PBKDF2-SHA256 (600,000 rounds, random salt). The file is a small JSON
// envelope, so Import backup can tell it apart from a plain one. There
// is no way back in without the password.

const MAGIC = 'omnio-encrypted-backup'
const ITERATIONS = 600_000

export interface EncryptedBackup {
  format: typeof MAGIC
  version: 1
  kdf: 'PBKDF2-SHA256'
  iterations: number
  salt: string
  iv: string
  gzip: boolean
  data: string
}

export class WrongPasswordError extends Error {
  constructor() { super('wrong password') }
}

const b64 = (bytes: Uint8Array) => {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function through(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

async function keyFor(password: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export function isEncryptedBackup(value: unknown): value is EncryptedBackup {
  const v = value as Partial<EncryptedBackup> | null
  return !!v && typeof v === 'object' && v.format === MAGIC && typeof v.data === 'string' && typeof v.salt === 'string' && typeof v.iv === 'string'
}

/** The envelope, as the text to save. */
export async function encryptBackup(text: string, password: string, iterations = ITERATIONS): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const gzip = typeof CompressionStream !== 'undefined'
  const plain = new TextEncoder().encode(text)
  const packed = gzip ? await through(plain, new CompressionStream('gzip')) : plain
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, await keyFor(password, salt, iterations), packed as BufferSource))
  const envelope: EncryptedBackup = { format: MAGIC, version: 1, kdf: 'PBKDF2-SHA256', iterations, salt: b64(salt), iv: b64(iv), gzip, data: b64(sealed) }
  return JSON.stringify(envelope)
}

/** The backup JSON inside; throws WrongPasswordError when the password doesn't open it. */
export async function decryptBackup(envelope: EncryptedBackup, password: string): Promise<string> {
  const key = await keyFor(password, unb64(envelope.salt), envelope.iterations || ITERATIONS)
  let packed: Uint8Array
  try {
    packed = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(envelope.iv) as BufferSource }, key, unb64(envelope.data) as BufferSource))
  } catch {
    throw new WrongPasswordError()
  }
  const plain = envelope.gzip ? await through(packed, new DecompressionStream('gzip')) : packed
  return new TextDecoder().decode(plain)
}
