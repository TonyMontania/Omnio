export interface PinLock {
  salt: string
  hash: string
  iterations: number
}

const ITERATIONS = 150_000

export const PIN_TRIES = 5
export const PIN_COOLDOWN_MS = 30_000

export const isValidPin = (pin: string) => /^\d{4,8}$/.test(pin)

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

async function derive(pin: string, salt: Uint8Array, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations }, key, 256)
  return toBase64(new Uint8Array(bits))
}

export async function createPinLock(pin: string, iterations = ITERATIONS): Promise<PinLock> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return { salt: toBase64(salt), hash: await derive(pin, salt, iterations), iterations }
}

export async function checkPin(pin: string, lock: PinLock): Promise<boolean> {
  if (!isValidPin(pin)) return false
  const hash = await derive(pin, fromBase64(lock.salt), lock.iterations)
  let diff = hash.length ^ lock.hash.length
  for (let i = 0; i < hash.length; i++) diff |= hash.charCodeAt(i) ^ (lock.hash.charCodeAt(i) || 0)
  return diff === 0
}
