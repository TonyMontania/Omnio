import { isTauriHost } from './ipc-shim'

export function usesCustomTitleBar(): boolean {
  const ua = navigator.platform || navigator.userAgent
  return isTauriHost() && !/Mac/i.test(ua) && !/Android/i.test(navigator.userAgent)
}
