import { useVirtualizer } from "@tanstack/react-virtual"
import { isContainer, type DocNode } from "@workspace/tools/lib/doc-tree"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { ChevronRight, Copy, Route } from "lucide-react"
import { useEffect, useRef } from "react"
import { TOKEN_CLASS } from "./colors"

const summary = (n: DocNode) => {
  const count = n.children.length
  if (n.type === "array")
    return `[ ${count} ${count === 1 ? "item" : "items"} ]`
  if (n.type === "object") return `{ ${count} ${count === 1 ? "key" : "keys"} }`
  const nodes = n.children.filter((c) => c.type !== "attribute").length
  return `${nodes} ${nodes === 1 ? "child" : "children"}`
}

const Label = ({ node }: { node: DocNode }) => {
  const { type, name, value } = node
  if (type === "element") return <span className={TOKEN_CLASS.key}>{name}</span>
  if (type === "comment")
    return <span className={TOKEN_CLASS.comment}>{value}</span>
  if (type === "text" || type === "cdata") return <span>{value}</span>
  const color =
    type === "string" || type === "attribute"
      ? TOKEN_CLASS.string
      : TOKEN_CLASS.literal
  return (
    <>
      {name !== "" && (
        <>
          <span className={TOKEN_CLASS.key}>
            {type === "attribute" ? `@${name}` : name}
          </span>
          <span className="text-muted-foreground">: </span>
        </>
      )}
      {!isContainer(node) && <span className={color}>{value}</span>}
    </>
  )
}

type Props = {
  rows: { node: DocNode; depth: number }[]
  open: Set<number>
  matches: Set<number>
  active: number | null
  onToggle: (id: number) => void
  onCopyValue: (node: DocNode) => void
  onCopyPath: (node: DocNode) => void
}

export const Tree = ({
  rows,
  open,
  matches,
  active,
  onToggle,
  onCopyValue,
  onCopyPath,
}: Props) => {
  const scroller = useRef<HTMLDivElement>(null)
  const virtual = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => 24,
    overscan: 20,
  })

  const activeIndex = rows.findIndex((r) => r.node.id === active)
  useEffect(() => {
    if (activeIndex >= 0)
      virtual.scrollToIndex(activeIndex, { align: "center" })
  }, [active, activeIndex, virtual])

  return (
    <div
      ref={scroller}
      className="scroll-thin h-full overflow-auto py-2 font-mono text-[13px]"
    >
      <div className="relative" style={{ height: virtual.getTotalSize() }}>
        {virtual.getVirtualItems().map((item) => {
          const { node, depth } = rows[item.index]!
          const parent = isContainer(node) && node.children.length > 0
          return (
            <div
              key={node.id}
              className={cn(
                "group absolute inset-x-0 flex h-6 items-center gap-1 pr-3 hover:bg-muted",
                matches.has(node.id) && "bg-accent",
                node.id === active && "ring-1 ring-ring ring-inset"
              )}
              style={{ top: item.start, paddingLeft: 12 + depth * 18 }}
              onClick={() => parent && onToggle(node.id)}
            >
              {parent ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-5"
                  aria-expanded={open.has(node.id)}
                  aria-label={open.has(node.id) ? "Collapse" : "Expand"}
                >
                  <ChevronRight
                    className={cn(open.has(node.id) && "rotate-90")}
                  />
                </Button>
              ) : (
                <span className="size-5 shrink-0" />
              )}
              <span
                className="min-w-0 truncate"
                title={node.value.slice(0, 500)}
              >
                <Label node={node} />
              </span>
              {isContainer(node) && (
                <span className="shrink-0 text-muted-foreground">
                  {summary(node)}
                </span>
              )}
              <span
                className="ml-auto hidden shrink-0 gap-1 group-focus-within:flex group-hover:flex"
                onClick={(e) => e.stopPropagation()}
              >
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => onCopyPath(node)}
                >
                  <Route /> Path
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => onCopyValue(node)}
                >
                  <Copy /> Value
                </Button>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
