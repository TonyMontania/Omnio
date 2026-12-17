import { countChanges, mergeLibraries, type SyncLibrary } from './mergeLibrary'

export interface SyncTarget { address: string; code: string }

export interface SyncSummary {
  added: number
  updated: number
  removed: number
  imagesDownloaded: number
  imagesUploaded: number
  imagesFailed: number
}

export type SyncErrorKind = 'wrong-code' | 'unreachable' | 'other'

export class SyncError extends Error {
  constructor(readonly kind: SyncErrorKind, message: string) {
    super(message)
  }
}

function asSyncError(e: unknown): SyncError {
  const message = typeof e === 'string' ? e : e instanceof Error ? e.message : String(e)
  if (message === 'wrong-code') return new SyncError('wrong-code', message)
  if (message === 'unreachable') return new SyncError('unreachable', message)
  return new SyncError('other', message)
}

export async function checkPc({ address, code }: SyncTarget): Promise<string> {
  try {
    const hello = await window.ipcRenderer.invoke('sync:remote', address, code, 'GET', '/hello') as { name?: string }
    return hello?.name ?? ''
  } catch (e) {
    throw asSyncError(e)
  }
}

export async function syncWithPc({ address, code }: SyncTarget): Promise<SyncSummary> {
  const ipc = window.ipcRenderer
  try {
    const local = (await ipc.invoke('data:load') ?? {}) as SyncLibrary
    const remote = await ipc.invoke('sync:remote', address, code, 'GET', '/library') as SyncLibrary
    const merged = mergeLibraries(local, remote)
    await ipc.invoke('sync:remote', address, code, 'PUT', '/library', merged)
    await ipc.invoke('data:save', merged)
    const images = await ipc.invoke('sync:assets', address, code) as { downloaded: number; uploaded: number; failed: number }
    return {
      ...countChanges(local, merged),
      imagesDownloaded: images.downloaded,
      imagesUploaded: images.uploaded,
      imagesFailed: images.failed,
    }
  } catch (e) {
    throw asSyncError(e)
  }
}

export function newSyncCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000
  return String(n).padStart(6, '0')
}

export function isPhoneApp(): boolean {
  return /Android/i.test(navigator.userAgent)
}
