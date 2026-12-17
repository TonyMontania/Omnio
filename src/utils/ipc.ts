import type { IpcChannel, IpcArgs, IpcResult } from '../types/ipc-contract'

export function invoke<K extends IpcChannel>(
  channel: K,
  ...args: IpcArgs<K>
): Promise<IpcResult<K>> {
  return window.ipcRenderer.invoke(channel, ...args) as Promise<IpcResult<K>>
}

export type {
  IpcContract, IpcChannel, IpcArgs, IpcResult,
  Envelope, SimpleResult,
  UpdatesCheckResult, UpdatesInstallKind, UpdatesDownloadResult,
  ItemExportResult, ImageDownloadResult, AssetBlobEntry, AssetBlobSaveResult,
  DataSaveResult, DataLoadResult, BackupRow,
  BrokenAssetRow, AuditBrokenAssetsResult,
  StorageCopyDataToResult, StorageCleanOrphanResult, StorageRenameAllResult,
  StorageImportAssetsResult, StorageCleanupArtifactsResult,
  SteamLibraryResult, FetcherHitsEnvelope, FetcherObjectEnvelope,
  LrclibResult, AnidbResult, PcgwSearchResult, PcgwSavePathsResult,
  DiscogsCollectionResult,
} from '../types/ipc-contract'
