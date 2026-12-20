import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { Slider } from "@workspace/ui/components/slider"
import { Switch } from "@workspace/ui/components/switch"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { Copy, RefreshCw } from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { HeaderActions } from "~/components/header-actions"
import { generateLorem, type LoremUnit } from "~/lib/lorem-gen"
import { usePersisted } from "~/lib/use-persisted"

const MAX: Record<LoremUnit, number> = {
  paragraphs: 30,
  sentences: 100,
  words: 1000,
  items: 50,
}

export function LoremTool() {
  const [unit, setUnit] = usePersisted<LoremUnit>(
    "latebro:lorem:unit",
    "paragraphs"
  )
  const [count, setCount] = usePersisted("latebro:lorem:count", 3)
  const [start, setStart] = usePersisted("latebro:lorem:start", true)
  const [html, setHtml] = usePersisted("latebro:lorem:html", false)
  const [nonce, setNonce] = useState(0)

  const n = Math.min(Math.max(1, count || 1), MAX[unit])
  const text = useMemo(() => {
    void nonce
    return generateLorem(unit, n, start, html)
  }, [unit, n, start, html, nonce])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success("Copied")
    } catch {
      toast.error("Could not copy. Select the text and press Ctrl/Cmd+C.")
    }
  }

  const words = text
    .replace(/<[^>]+>/g, " ")
    .trim()
    .split(/\s+/).length

  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      <HeaderActions>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setNonce((x) => x + 1)}
        >
          <RefreshCw /> Shuffle
        </Button>
        <Button size="sm" onClick={copy}>
          <Copy /> Copy
        </Button>
      </HeaderActions>

      <div className="shrink-0 space-y-5 border-b p-4 md:w-72 md:overflow-y-auto md:border-r md:border-b-0">
        <div className="space-y-2">
          <Label id="lorem-unit">Generate</Label>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            aria-labelledby="lorem-unit"
            value={unit}
            onValueChange={(v) => {
              if (v) {
                setUnit(v as LoremUnit)
                setCount(Math.min(count, MAX[v as LoremUnit]))
              }
            }}
            className="flex-wrap"
          >
            <ToggleGroupItem value="paragraphs">Paragraphs</ToggleGroupItem>
            <ToggleGroupItem value="sentences">Sentences</ToggleGroupItem>
            <ToggleGroupItem value="words">Words</ToggleGroupItem>
            <ToggleGroupItem value="items">List items</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="space-y-2">
          <Label htmlFor="lorem-count">Count</Label>
          <div className="flex items-center gap-3">
            <Input
              id="lorem-count"
              type="number"
              min={1}
              max={MAX[unit]}
              className="w-20"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            />
            <Slider
              aria-label="Count"
              min={1}
              max={Math.min(MAX[unit], 50)}
              value={[Math.min(n, 50)]}
              onValueChange={([v]) => setCount(v)}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="lorem-start" checked={start} onCheckedChange={setStart} />
          <Label htmlFor="lorem-start">Start with &ldquo;Lorem ipsum&rdquo;</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="lorem-html"
            checked={html}
            onCheckedChange={setHtml}
            disabled={unit === "words"}
          />
          <Label htmlFor="lorem-html">Wrap in HTML tags</Label>
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">
          {words} words, {text.length} characters
        </p>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <article
          className={
            html
              ? "mx-auto max-w-prose p-6 font-mono text-sm leading-relaxed whitespace-pre-wrap"
              : "mx-auto max-w-prose space-y-4 p-6 text-base leading-relaxed whitespace-pre-line"
          }
          aria-label="Generated text"
        >
          {text}
        </article>
      </ScrollArea>
    </div>
  )
}
