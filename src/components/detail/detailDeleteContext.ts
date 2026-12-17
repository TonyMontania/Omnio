// Delete from a detail view's More actions menu. The router provides it
// once, so every library's detail view gets the option.

import { createContext } from 'react'

export const DetailDeleteContext = createContext<(() => void) | null>(null)
