import { Button } from "@workspace/ui/components/button"
import { Moon, Sun } from "lucide-react"
import type { ReactNode } from "react"

import { Logo } from "../entrypoints/popup/logo"
import { useTheme } from "../entrypoints/popup/theme"
import { brand } from "./brand"

const PageHeader = ({
  theme,
  onToggleTheme,
}: {
  theme: "light" | "dark"
  onToggleTheme: () => void
}) => (
  <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-background px-4">
    <Logo className="size-7 shrink-0" />
    <h1 className="font-semibold tracking-tight">{brand.appName}</h1>
    <Button
      variant="ghost"
      size="icon"
      className="ml-auto"
      onClick={onToggleTheme}
      title={theme === "light" ? "Dark mode" : "Light mode"}
    >
      {theme === "light" ? <Moon /> : <Sun />}
      <span className="sr-only">
        {theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
      </span>
    </Button>
  </header>
)

/**
 * Chrome for the extension's full-tab pages (welcome, what's new): the
 * popup's 48px header, a narrow reading column, and the light/dark toggle
 * sharing the popup's theme choice.
 */
export function PageShell({ children }: { children: ReactNode }) {
  const { theme, toggle } = useTheme()
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <PageHeader theme={theme} onToggleTheme={toggle} />
      <main className="mx-auto w-full max-w-md flex-1 px-6 py-12">{children}</main>
    </div>
  )
}
