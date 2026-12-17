import { useEffect } from 'react'

const ID = 'omnio-custom-css'

export function useCustomCss(css: string) {
  useEffect(() => {
    let tag = document.getElementById(ID) as HTMLStyleElement | null
    if (!css.trim()) { tag?.remove(); return }
    if (!tag) {
      tag = document.createElement('style')
      tag.id = ID
    }
    document.head.appendChild(tag)
    tag.textContent = css
  }, [css])
}
