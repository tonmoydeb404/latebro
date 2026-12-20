import { ClientOnly } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

function Toggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const dark = resolvedTheme === "dark"
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title="Toggle theme (D)"
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  )
}

/** The real theme is only known on the client, so render there only. */
export function ThemeButton() {
  return (
    <ClientOnly fallback={<div className="size-9" />}>
      <Toggle />
    </ClientOnly>
  )
}
