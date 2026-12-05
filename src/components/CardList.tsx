import { useEffect, useRef, type ReactNode } from 'react'
import { attachCardGridNav } from '../utils/cardGridNav'

/** The box that holds item cards, with arrow-key navigation between them. */
export default function CardList({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => (ref.current ? attachCardGridNav(ref.current) : undefined), [])
  return <div ref={ref} className={className}>{children}</div>
}
