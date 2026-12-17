import { createContext } from 'react'

export const HiddenFieldsContext = createContext<Set<string>>(new Set())
