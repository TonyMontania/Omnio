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
