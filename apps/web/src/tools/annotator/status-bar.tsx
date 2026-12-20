import { bounds, union } from "./geometry"
import { useStore } from "./store"
import { useCursor, useView } from "./view"

export function StatusBar() {
  const zoom = useView((v) => Math.round(v.scale * 100))
  const cursor = useCursor()
  const selection = useStore((s) => s.selection)
  const nodes = useStore((s) => s.scene.nodes)
  const crop = useStore((s) => s.scene.crop)
  const picked = nodes.filter((n) => selection.includes(n.id))
  const b = union(picked.map(bounds))
  return (
    <footer className="flex h-7 shrink-0 items-center gap-4 border-t bg-background px-3 text-xs text-muted-foreground tabular-nums">
      <span className="w-12">{zoom}%</span>
      <span className="w-28">
        {cursor ? `${Math.round(cursor.x)}, ${Math.round(cursor.y)}` : "—"}
      </span>
      <span className="flex-1 truncate">
        {picked.length
          ? `${picked.length} selected${b ? ` · ${Math.round(b.w)} × ${Math.round(b.h)}` : ""}`
          : `${nodes.length} layer${nodes.length === 1 ? "" : "s"}`}
      </span>
      <span className="hidden truncate sm:inline">
        {crop ? `Crop ${crop.w} × ${crop.h} · ` : ""}Space + drag to pan · Ctrl/Cmd + scroll to zoom
      </span>
    </footer>
  )
}
