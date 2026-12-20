import { useNavigate } from "@tanstack/react-router"
import { clearPendingInput } from "@workspace/tools/lib/site"
import { Button } from "@workspace/ui/components/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command"
import { Badge } from "@workspace/ui/components/badge"
import { Kbd } from "@workspace/ui/components/kbd"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"
import { House, Menu } from "lucide-react"
import { useEffect, useState } from "react"

import { Logo } from "~/components/logo"
import { brand } from "~/lib/brand"
import { groupTools } from "~/lib/categories"
import { isExtensionTool } from "~/lib/extension"

const isMac = () =>
  typeof navigator !== "undefined" && /mac/i.test(navigator.platform)

/** Searchable tool list in a left sheet. Opens with the button, ⌘K / Ctrl+K or "/". */
export function ToolSwitcher({ activeKey }: { activeKey: string }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null
      const typing =
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el?.isContentEditable ||
        !!el?.closest(".monaco-editor")
      if (
        (e.key === "k" && (e.metaKey || e.ctrlKey)) ||
        (e.key === "/" && !typing)
      ) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const go = (to: "/" | string) => {
    clearPendingInput()
    setOpen(false)
    if (to === "/") navigate({ to: "/" })
    else navigate({ to: "/tools/$key", params: { key: to } })
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open tool list"
          title="All tools (⌘K)"
        >
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-full gap-0 p-0 sm:max-w-sm">
        <SheetHeader className="border-b p-4">
          <SheetTitle className="flex items-center gap-2">
            <span className="text-signal grid size-7 place-items-center rounded-md bg-foreground">
              <Logo className="w-4" />
            </span>
            {brand.name}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Search and open any tool.
          </SheetDescription>
        </SheetHeader>
        <Command className="min-h-0 flex-1 rounded-none bg-transparent">
          <CommandInput placeholder="Search tools" />
          <CommandList className="max-h-none flex-1">
            <CommandEmpty>No tool found.</CommandEmpty>
            <CommandGroup>
              <CommandItem value="home" onSelect={() => go("/")}>
                <House />
                Home
              </CommandItem>
            </CommandGroup>
            {groupTools().map(([category, list]) => (
              <CommandGroup key={category} heading={category}>
                {list.map((t) => {
                  const Icon = t.icon
                  return (
                    <CommandItem
                      key={t.key}
                      value={`${t.name} ${t.category} ${t.description}`}
                      onSelect={() => go(t.key)}
                      data-checked={t.key === activeKey}
                    >
                      <Icon />
                      {t.name}
                      {isExtensionTool(t) && (
                        <Badge variant="secondary" className="ml-auto">
                          Extension
                        </Badge>
                      )}
                      {t.key === activeKey && (
                        <span className="ml-2 text-xs text-muted-foreground first:ml-auto">
                          open
                        </span>
                      )}
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
        <div className="flex items-center gap-2 border-t px-4 py-2.5 text-xs text-muted-foreground">
          <Kbd>{isMac() ? "⌘" : "Ctrl"}</Kbd>
          <Kbd>K</Kbd>
          <span>anywhere to open this list</span>
        </div>
      </SheetContent>
    </Sheet>
  )
}
