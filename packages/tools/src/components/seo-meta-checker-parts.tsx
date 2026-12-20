import type { ReactElement } from "react"
import type {
  CheckItem,
  CheckLevel,
} from "@workspace/tools/lib/seo-meta-checker-core"
import type {
  TagGroup,
  TagLevel,
} from "@workspace/tools/lib/seo-inspector-core"
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@workspace/ui/components/table"
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react"

export const LEVEL_ICON: Record<CheckLevel, ReactElement> = {
  pass: <CheckCircle2 className="size-4 text-success" aria-label="Pass" />,
  warn: (
    <AlertTriangle className="size-4 text-warning" aria-label="Review" />
  ),
  fail: <XCircle className="size-4 text-destructive" aria-label="Fix" />,
  info: <Info className="size-4 text-info" aria-label="Note" />,
}

/** Checks, worst first. The caller sorts; this just draws them. */
export const Checklist = ({
  items,
  empty,
}: {
  items: CheckItem[]
  empty: string
}) =>
  items.length === 0 ? (
    <p className="text-sm text-muted-foreground">{empty}</p>
  ) : (
    <ul className="divide-y rounded-lg border">
      {items.map((c) => (
        <li key={c.id} className="flex items-start gap-3 px-3 py-2">
          <span className="mt-1 shrink-0">{LEVEL_ICON[c.level]}</span>
          <div className="min-w-0 text-sm">
            <div className="font-medium">{c.label}</div>
            <div className="text-xs break-words text-muted-foreground">
              {c.detail}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )

const TagIcon = ({ level }: { level: TagLevel }) =>
  level === "none" ? null : LEVEL_ICON[level]

/** Tags found on the page, grouped. One compact row per tag. */
export const TagTable = ({ groups }: { groups: TagGroup[] }) => (
  <div className="space-y-4">
    {groups.map((g) => (
      <section key={g.id} aria-label={g.label} className="space-y-2">
        <h3 className="text-xs font-medium text-muted-foreground">{g.label}</h3>
        <div className="overflow-hidden rounded-lg border">
          <Table className="table-fixed text-xs">
            <TableBody>
              {g.rows.map((r) => (
                <TableRow key={r.key} className="align-top">
                  <TableCell className="w-[120px] py-2 pr-2 font-mono break-words whitespace-normal text-muted-foreground">
                    {r.key}
                  </TableCell>
                  <TableCell className="min-w-0 py-2 whitespace-normal">
                    {r.value ? (
                      <div className="line-clamp-3 break-all">{r.value}</div>
                    ) : (
                      <div className="text-muted-foreground">Not set</div>
                    )}
                    {r.hint && (
                      <div className="mt-1 text-muted-foreground">{r.hint}</div>
                    )}
                  </TableCell>
                  <TableCell className="w-8 py-2 pl-0">
                    <TagIcon level={r.level} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    ))}
  </div>
)
