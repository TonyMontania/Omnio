import { createContext } from 'react'

export const DetailDeleteContext = createContext<(() => void) | null>(null)
