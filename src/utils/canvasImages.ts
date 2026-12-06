// Helpers for the images Omnio draws on a canvas to share: covers loaded
// as images, and the colours of the theme in use.

/** The app's current look: a dark background or not, and its accent colour. */
export function appTheme(): { dark: boolean; accent: string } {
  const app = document.querySelector('.app') ?? document.body
  const style = getComputedStyle(app)
  const m = style.backgroundColor.match(/\d+/g)
  const dark = !m || m.length < 3 ? true : (Number(m[0]) * 299 + Number(m[1]) * 587 + Number(m[2]) * 114) / 1000 < 128
  return { dark, accent: style.getPropertyValue('--accent').trim() || '#c9a227' }
}

/** An image ready to draw, or null when it can't be loaded. */
export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}
