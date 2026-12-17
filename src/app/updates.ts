export const APP_VERSION = __APP_VERSION__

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

export type DownloadState =
  | { phase: 'idle' }
  | { phase: 'downloading'; received: number; total: number }
  | { phase: 'done'; path: string; size: number; verified: boolean; notice?: string }
  | { phase: 'installing'; path: string }
  | { phase: 'error'; message: string; path?: string }

export const AUTO_UPDATE_KINDS = new Set(['win-nsis', 'win-msi', 'win-portable', 'mac-arm64', 'mac-x64', 'linux-appimage', 'linux-deb', 'linux-rpm', 'android-apk'])
