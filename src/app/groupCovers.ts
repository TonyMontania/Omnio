import type { SyntheticEvent } from 'react'

export function markSquareCover(e: SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget
  const tile = img.parentElement
  const ratio = img.naturalWidth / Math.max(1, img.naturalHeight)
  if (!tile || ratio <= 0.96 || ratio >= 1.04) return
  const probe = new Image()
  probe.crossOrigin = 'anonymous'
  probe.onload = () => tile.classList.toggle('fill', hasOpaqueCorners(probe))
  probe.src = img.currentSrc || img.src
}

function hasOpaqueCorners(img: HTMLImageElement): boolean {
  try {
    const size = 16
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return false
    ctx.drawImage(img, 0, 0, size, size)
    const corners = [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1]]
    return corners.every(([x, y]) => ctx.getImageData(x, y, 1, 1).data[3] >= 250)
  } catch {
    return false
  }
}
