import type { SyntheticEvent } from 'react'

// Group covers that are square and opaque (a logo on its own colored
// tile) fill their card; anything else, including square images with a
// transparent background, stays whole with a margin and a blurred
// backdrop (see .folder-art.logo in cards.css).
export function markSquareCover(e: SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget
  const tile = img.parentElement
  const ratio = img.naturalWidth / Math.max(1, img.naturalHeight)
  if (!tile || ratio <= 0.96 || ratio >= 1.04) return
  // Read the pixels from a separate copy so a blocked read can't affect
  // the visible image; when the corners can't be checked, keep the margin.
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
