// The phone side of a sync: read both libraries, merge them, write the
// result to both devices, then swap the image files either side lacks.
// The caller reloads the library from disk afterwards.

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

/** Why a sync failed, for the message the user sees. */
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

/** Checks the address and code without changing anything; returns the PC's name. */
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
    // Settings aren't part of `merged`, so neither side's are touched.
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

/** A random 6-digit code for the PC to show. */
export function newSyncCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000
  return String(n).padStart(6, '0')
}

/** True inside the Android app, where the phone side of sync applies. */
export function isPhoneApp(): boolean {
  return /Android/i.test(navigator.userAgent)
}
