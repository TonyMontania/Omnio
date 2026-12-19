import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { assetSrc, thumbSrc } from '../types'

interface ArtProps {
  srcs: (string | undefined)[]
  fallback?: ReactNode
  className?: string
  thumb?: number
  alt?: string
  lazy?: boolean
  /** A style for one of the pictures only, such as the framing the player set for their own portrait. */
  focus?: { src: string; style: CSSProperties }
}

export default function UnitArt({ srcs, fallback = null, className, thumb, alt = '', lazy = true, focus }: ArtProps) {
  const list = srcs.filter((s): s is string => !!s)
  const key = list.join('|')
  const [i, setI] = useState(0)
  useEffect(() => setI(0), [key])
  const src = list[i]
  if (!src) return <>{fallback}</>
  return (
    <img
      className={className}
      src={thumb ? thumbSrc(src, thumb) : assetSrc(src)}
      alt={alt}
      style={focus && focus.src === src ? focus.style : undefined}
      loading={lazy ? 'lazy' : undefined}
      referrerPolicy="no-referrer"
      onError={() => setI((n) => n + 1)}
    />
  )
}

export function GameIcon({ src, className, alt = '', title, fallback = null }: { src?: string; className?: string; alt?: string; title?: string; fallback?: ReactNode }) {
  const [broken, setBroken] = useState(false)
  useEffect(() => setBroken(false), [src])
  if (!src || broken) return <>{fallback}</>
  return <img className={className} src={assetSrc(src)} alt={alt} title={title} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
}
