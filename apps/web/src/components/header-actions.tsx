import { createContext, useContext, type ReactNode } from "react"
import { createPortal } from "react-dom"

/**
 * Lets a tool put its own controls (Format, Copy, Export...) into the header,
 * next to the title, so the page itself can be all workspace.
 */
export const HeaderActionsContext = createContext<HTMLElement | null>(null)

export function HeaderActions({ children }: { children: ReactNode }) {
  const el = useContext(HeaderActionsContext)
  return el ? createPortal(children, el) : null
}
