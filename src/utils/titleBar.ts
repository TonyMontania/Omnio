import { isTauriHost } from './ipc-shim'

// Windows and Linux run without the OS frame and draw their own title
// bar; macOS keeps its native one, and phones and the browser build have
// no window to frame.
export function usesCustomTitleBar(): boolean {
  const ua = navigator.platform || navigator.userAgent
  return isTauriHost() && !/Mac/i.test(ua) && !/Android/i.test(navigator.userAgent)
}
