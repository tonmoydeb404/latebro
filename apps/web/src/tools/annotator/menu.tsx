import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
} from "@workspace/ui/components/context-menu"

import { copySelection as copyPng, downloadSelection } from "./actions"
import { keyParts } from "./shortcuts"
import {
  copySelection,
  cutSelection,
  deleteSelection,
  duplicate,
  hasClip,
  patchNodes,
  pasteClip,
  reorder,
  setRenaming,
  useStore,
} from "./store"

const K = ({ combo }: { combo: string }) => (
  <ContextMenuShortcut>{keyParts(combo).join(" ")}</ContextMenuShortcut>
)

/** Right-click menu for the canvas and the layers list. */
export function NodeMenuContent() {
  const selection = useStore((s) => s.selection)
  const nodes = useStore((s) => s.scene.nodes)
  const first = nodes.find((n) => n.id === selection[0])
  const has = selection.length > 0
  return (
    <ContextMenuContent className="w-60">
      <ContextMenuItem disabled={!has} onSelect={copySelection}>
        Copy <K combo="mod+c" />
      </ContextMenuItem>
      <ContextMenuItem disabled={!has} onSelect={cutSelection}>
        Cut <K combo="mod+x" />
      </ContextMenuItem>
      <ContextMenuItem disabled={!hasClip()} onSelect={() => pasteClip()}>
        Paste <K combo="mod+v" />
      </ContextMenuItem>
      <ContextMenuItem disabled={!has} onSelect={() => duplicate()}>
        Duplicate <K combo="mod+d" />
      </ContextMenuItem>
      <ContextMenuItem disabled={!has} variant="destructive" onSelect={deleteSelection}>
        Delete <K combo="delete" />
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem disabled={!has} onSelect={() => reorder("front")}>
        Bring to front <K combo="mod+shift+]" />
      </ContextMenuItem>
      <ContextMenuItem disabled={!has} onSelect={() => reorder("forward")}>
        Bring forward <K combo="mod+]" />
      </ContextMenuItem>
      <ContextMenuItem disabled={!has} onSelect={() => reorder("backward")}>
        Send backward <K combo="mod+[" />
      </ContextMenuItem>
      <ContextMenuItem disabled={!has} onSelect={() => reorder("back")}>
        Send to back <K combo="mod+shift+[" />
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem
        disabled={!has}
        onSelect={() => patchNodes(selection, { locked: !first?.locked })}
      >
        {first?.locked ? "Unlock" : "Lock"} <K combo="mod+l" />
      </ContextMenuItem>
      <ContextMenuItem
        disabled={!has}
        onSelect={() => patchNodes(selection, { visible: !first?.visible })}
      >
        {first?.visible === false ? "Show" : "Hide"} <K combo="mod+shift+h" />
      </ContextMenuItem>
      <ContextMenuItem disabled={!has} onSelect={() => first && setRenaming(first.id)}>
        Rename <K combo="f2" />
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem disabled={!has} onSelect={downloadSelection}>
        Export selection
      </ContextMenuItem>
      <ContextMenuItem disabled={!has} onSelect={copyPng}>
        Copy as PNG <K combo="mod+shift+c" />
      </ContextMenuItem>
    </ContextMenuContent>
  )
}
