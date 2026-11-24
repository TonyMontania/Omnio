import { createContext } from 'react'

/** Field labels hidden in the open item's library (Settings → Library fields). */
export const HiddenFieldsContext = createContext<Set<string>>(new Set())
