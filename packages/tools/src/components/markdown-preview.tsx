import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Marked } from "marked"
import { createElement, useMemo, type ReactNode } from "react"

const md = new Marked({ gfm: true, breaks: false, async: false })

const HEADING = [
  "text-2xl font-semibold tracking-tight mt-5 mb-2",
  "text-xl font-semibold tracking-tight mt-5 mb-2",
  "text-lg font-semibold mt-4 mb-1.5",
  "text-base font-semibold mt-4 mb-1",
  "text-sm font-semibold mt-3 mb-1",
  "text-sm font-semibold text-muted-foreground mt-3 mb-1",
]

/**
 * Turns Markdown into React elements through a tag allow-list. Nothing from
 * the page is ever injected as HTML, and images are not loaded (no requests).
 */
const toReact = (node: Node, key: string): ReactNode => {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent
  if (node.nodeType !== Node.ELEMENT_NODE) return null
  const el = node as Element
  const tag = el.tagName.toLowerCase()
  const kids = Array.from(el.childNodes).map((c, i) =>
    toReact(c, `${key}.${i}`)
  )

  if (/^h[1-6]$/.test(tag)) {
    return createElement(
      tag,
      { key, className: HEADING[Number(tag[1]) - 1] },
      kids
    )
  }
  switch (tag) {
    case "p":
      return (
        <p key={key} className="my-2 leading-relaxed">
          {kids}
        </p>
      )
    case "ul":
    case "ol":
      return createElement(
        tag,
        {
          key,
          className: `my-2 space-y-1 pl-5 ${tag === "ul" ? "list-disc" : "list-decimal"}`,
        },
        kids
      )
    case "li":
      return <li key={key}>{kids}</li>
    case "blockquote":
      return (
        <blockquote
          key={key}
          className="my-3 border-l-2 pl-3 text-muted-foreground"
        >
          {kids}
        </blockquote>
      )
    case "pre":
      return (
        <pre
          key={key}
          className="my-3 overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs"
        >
          {kids}
        </pre>
      )
    case "code":
      return (
        <code
          key={key}
          className={
            el.parentElement?.tagName === "PRE"
              ? "font-mono"
              : "rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]"
          }
        >
          {kids}
        </code>
      )
    case "em":
      return <em key={key}>{kids}</em>
    case "strong":
      return (
        <strong key={key} className="font-semibold">
          {kids}
        </strong>
      )
    case "del":
      return <del key={key}>{kids}</del>
    case "br":
      return <br key={key} />
    case "hr":
      return <hr key={key} className="my-4 border-border" />
    case "a":
      return (
        <span
          key={key}
          title={el.getAttribute("href") ?? undefined}
          className="text-primary underline underline-offset-2"
        >
          {kids}
        </span>
      )
    case "img":
      return (
        <span
          key={key}
          className="my-1 inline-block rounded border border-dashed px-1.5 py-0.5 text-xs text-muted-foreground"
        >
          Image: {el.getAttribute("alt") || "no alt text"}
        </span>
      )
    case "input":
      return (
        <span key={key} className="mr-1 font-mono text-xs">
          {el.hasAttribute("checked") ? "[x]" : "[ ]"}
        </span>
      )
    case "table":
      return (
        <div key={key} className="my-3 rounded-md border">
          <Table>{kids}</Table>
        </div>
      )
    case "thead":
      return <TableHeader key={key}>{kids}</TableHeader>
    case "tbody":
      return <TableBody key={key}>{kids}</TableBody>
    case "tr":
      return <TableRow key={key}>{kids}</TableRow>
    case "th":
      return <TableHead key={key}>{kids}</TableHead>
    case "td":
      return <TableCell key={key}>{kids}</TableCell>
    default:
      // Unknown or unsafe tags: keep the text, drop the element.
      return <span key={key}>{kids}</span>
  }
}

export const MarkdownPreview = ({ markdown }: { markdown: string }) => {
  const tree = useMemo(() => {
    const html = md.parse(markdown) as string
    const doc = new DOMParser().parseFromString(html, "text/html")
    return Array.from(doc.body.childNodes).map((n, i) => toReact(n, String(i)))
  }, [markdown])
  return <div className="text-sm">{tree}</div>
}
