import { splitHighlight } from "~/lib/tool-search"

/**
 * Renders text with every query match marked, so results show why they
 * matched. With an empty query nothing is marked.
 */
export function Highlight({ text, query }: { text: string; query: string }) {
  return (
    <>
      {splitHighlight(text, query).map((part, i) =>
        part.hit ? (
          <mark key={i} className="rounded-[2px] bg-signal/40 text-inherit">
            {part.text}
          </mark>
        ) : (
          <span key={i}>{part.text}</span>
        )
      )}
    </>
  )
}
