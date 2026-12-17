export function appTheme(): { dark: boolean; accent: string } {
  const app = document.querySelector('.app') ?? document.body
  const style = getComputedStyle(app)
  const m = style.backgroundColor.match(/\d+/g)
  const dark = !m || m.length < 3 ? true : (Number(m[0]) * 299 + Number(m[1]) * 587 + Number(m[2]) * 114) / 1000 < 128
  return { dark, accent: style.getPropertyValue('--accent').trim() || '#c9a227' }
}

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}
