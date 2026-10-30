import { useEffect, useState } from 'react'

// The one-line status message at the bottom of the window. Hides itself
// after two seconds; any component can also show one without props by
// dispatching `omnio-toast` with the text in `event.detail`.
export function useToast() {
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2000)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const onToast = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail
      if (detail) setToast(detail)
    }
    window.addEventListener('omnio-toast', onToast)
    return () => window.removeEventListener('omnio-toast', onToast)
  }, [])

  return { toast, setToast }
}
