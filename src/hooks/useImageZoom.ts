import { useEffect, useState } from 'react'

export interface ZoomState {
  images: { src: string; label?: string; caption?: string }[]
  index: number
}

/**
 * Any <img class="zoomable"> opens the lightbox; images sharing a
 * `data-zoom-group` can be walked with the arrow keys. Images whose own
 * view handles zooming set `data-zoom-handled="1"`.
 */
export function useImageZoom() {
  const [zoomState, setZoomState] = useState<ZoomState | null>(null)

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (!target || target.tagName !== 'IMG') return
      const img = target as HTMLImageElement
      if (!img.classList.contains('zoomable')) return
      if (img.dataset.zoomHandled === '1') return
      e.preventDefault()
      e.stopPropagation()
      const group = img.dataset.zoomGroup
      let siblings: HTMLImageElement[] = [img]
      if (group) {
        siblings = Array.from(document.querySelectorAll<HTMLImageElement>(`img.zoomable[data-zoom-group="${CSS.escape(group)}"]`))
      }
      const startIndex = Math.max(0, siblings.indexOf(img))
      const images = siblings.map((s) => ({
        src: s.currentSrc || s.src,
        label: s.dataset.zoomLabel,
        caption: s.dataset.zoomCaption || s.alt || undefined,
      }))
      setZoomState({ images, index: startIndex })
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  return { zoomState, setZoomState }
}
