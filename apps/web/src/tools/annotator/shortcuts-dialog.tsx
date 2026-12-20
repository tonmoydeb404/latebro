import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@workspace/ui/components/dialog"
import { Kbd } from "@workspace/ui/components/kbd"

import { TOOL_META } from "./icons"
import { keyParts, SHORTCUTS } from "./shortcuts"

const ICON_BY_ID = Object.fromEntries(Object.values(TOOL_META).map((m) => [m.shortcutId, m.icon]))

function ShortcutIcon({ id }: { id: string }) {
  const I = ICON_BY_ID[id]
  return I ? <I className="size-4 text-muted-foreground" /> : null
}

const GROUPS = ["Tools", "Edit", "Arrange", "View", "Export", "Mouse"] as const

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">Keyboard shortcuts</DialogTitle>
        <DialogDescription className="sr-only">Search every shortcut.</DialogDescription>
        <Command className="max-h-[70vh]">
          <CommandInput placeholder="Search shortcuts…" />
          <CommandList className="max-h-[60vh]">
            <CommandEmpty>No shortcut matches.</CommandEmpty>
            {GROUPS.map((g) => (
              <CommandGroup key={g} heading={g}>
                {SHORTCUTS.filter((s) => s.group === g).map((s) => (
                  <CommandItem key={s.id} value={`${s.label} ${s.keys.join(" ")} ${g}`} className="justify-between">
                    <span className="flex items-center gap-2">
                      <ShortcutIcon id={s.id} />
                      {s.label}
                    </span>
                    <span className="flex items-center gap-2">
                      {s.keys.length === 0 && <Kbd>Tool key twice</Kbd>}
                      {s.keys.slice(0, 2).map((k, i) => (
                        <span key={k} className="flex items-center gap-1">
                          {i > 0 && <span className="text-xs text-muted-foreground">or</span>}
                          {keyParts(k).map((p, j) => (
                            <Kbd key={j}>{p}</Kbd>
                          ))}
                        </span>
                      ))}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
