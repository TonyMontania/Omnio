export function parentOf(fullPath: string): string | undefined {
  const idx = Math.max(fullPath.lastIndexOf('/'), fullPath.lastIndexOf('\\'))
  if (idx <= 0) return undefined
  return fullPath.slice(0, idx)
}
