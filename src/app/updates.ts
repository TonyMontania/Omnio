// Sourced from package.json so About can't drift from the packaged version.
export const APP_VERSION = __APP_VERSION__

// A newer release found by the update check, with the asset that
// matches how this copy of Omnio was installed.
export interface UpdateInfo {
  current: string
  latest: string
  htmlUrl?: string
  publishedAt?: string
  notes?: string
  matchedAssetUrl?: string
  matchedAssetName?: string
  matchedAssetSha256?: string
}

// Progress of the in-app update, from download to install.
export type DownloadState =
  | { phase: 'idle' }
  | { phase: 'downloading'; received: number; total: number }
  | { phase: 'done'; path: string; size: number; verified: boolean; notice?: string }
  | { phase: 'installing'; path: string }
  | { phase: 'error'; message: string; path?: string }

// Builds that `updates:apply` can install and restart on their own.
export const AUTO_UPDATE_KINDS = new Set(['win-nsis', 'win-msi', 'win-portable', 'mac-arm64', 'mac-x64', 'linux-appimage', 'linux-deb', 'linux-rpm', 'android-apk'])
