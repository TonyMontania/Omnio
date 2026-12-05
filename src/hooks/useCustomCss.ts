import { useEffect } from 'react'

const ID = 'omnio-custom-css'

/** Puts the user's own CSS in a <style> tag after the app's stylesheets. */
export function useCustomCss(css: string) {
  useEffect(() => {
    let tag = document.getElementById(ID) as HTMLStyleElement | null
    if (!css.trim()) { tag?.remove(); return }
    if (!tag) {
      tag = document.createElement('style')
      tag.id = ID
    }
    // Last in <head>, so it wins over stylesheets Vite adds later.
    document.head.appendChild(tag)
    tag.textContent = css
  }, [css])
}
