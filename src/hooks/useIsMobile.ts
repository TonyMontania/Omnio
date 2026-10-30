import { useEffect, useState } from 'react'

/** Widths up to this use the phone layout (bottom bar, single column). */
export const MOBILE_QUERY = '(max-width: 720px)'

/** True while the window is phone-sized; follows resizes and rotation. */
export function useIsMobile(): boolean {
  const [mobile, setMobile] = useState(() => typeof matchMedia === 'function' && matchMedia(MOBILE_QUERY).matches)
  useEffect(() => {
    if (typeof matchMedia !== 'function') return
    const mq = matchMedia(MOBILE_QUERY)
    const onChange = () => setMobile(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return mobile
}
