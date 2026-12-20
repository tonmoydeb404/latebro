import { CheckOption } from "@workspace/tools/components/check-option"
import { MarkdownPreview } from "@workspace/tools/components/markdown-preview"
import { usePageBridge } from "@workspace/tools/lib/page-bridge"
import {
  MarkdownMode,
  MarkdownResult,
  htmlToMarkdown,
  markdownFileName,
} from "@workspace/tools/lib/page-to-markdown-core"
import { useCopy } from "@workspace/tools/lib/use-copy"
import type { TPageHtml } from "@workspace/tools/types/page-bridge"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Label } from "@workspace/ui/components/label"
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { Textarea } from "@workspace/ui/components/textarea"
import { Check, Copy, Download, FileText, Loader2, Wand2 } from "lucide-react"
import { useCallback, useEffect, useState } from "react"

const DOC_HEIGHT = "h-[170px]"

type Options = { mode: MarkdownMode; frontMatter: boolean; images: boolean }

const MODES: { value: MarkdownMode; label: string; hint: string }[] = [
  { value: "article", label: "Just the article", hint: "Skips menus and ads" },
  { value: "full", label: "The whole page", hint: "Everything you can see" },
  {
    value: "selection",
    label: "Only what I selected",
    hint: "Highlight text on the page first",
  },
]

const sameOptions = (a: Options, b: Options) =>
  a.mode === b.mode && a.frontMatter === b.frontMatter && a.images === b.images

export const PageToMarkdown = () => {
  const bridge = usePageBridge()
  const { copied, copy } = useCopy()

  const [page, setPage] = useState<TPageHtml | null>(null)
  const [options, setOptions] = useState<Options>({
    mode: "article",
    frontMatter: false,
    images: true,
  })
  const [result, setResult] = useState<MarkdownResult | null>(null)
  const [madeWith, setMadeWith] = useState<Options | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Read the page once, only to show its title and whether text is selected.
  useEffect(() => {
    if (!bridge) return
    bridge
      .getPageHtml()
      .then((p) => {
        setPage(p)
        if (p.selectionHtml) setOptions((o) => ({ ...o, mode: "selection" }))
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Could not read the page.")
      )
  }, [bridge])

  /** Converting happens only here, on the button, never while typing or clicking options. */
  const convert = useCallback(async () => {
    if (!bridge) return
    setBusy(true)
    setError(null)
    try {
      const fresh = await bridge.getPageHtml()
      setPage(fresh)
      await new Promise((r) => setTimeout(r, 0)) // let the spinner paint first
      const html =
        options.mode === "selection" ? fresh.selectionHtml : fresh.html
      if (!html?.trim()) {
        setResult(null)
        setError(
          options.mode === "selection"
            ? "Nothing is selected on the page. Highlight some text, then press Convert again."
            : "No readable text found on this page."
        )
        return
      }
      setResult(
        htmlToMarkdown(html, {
          url: fresh.url,
          title: fresh.title,
          ...options,
        })
      )
      setMadeWith(options)
    } catch (e) {
      setResult(null)
      setError(e instanceof Error ? e.message : "Could not read the page.")
    } finally {
      setBusy(false)
    }
  }, [bridge, options])

  if (!bridge) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileText />
          </EmptyMedia>
          <EmptyTitle>Needs the Latebro extension</EmptyTitle>
          <EmptyDescription>
            Page to Markdown converts the page you are viewing.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const download = () => {
    if (!result) return
    const url = URL.createObjectURL(
      new Blob([result.markdown], { type: "text/markdown" })
    )
    const a = document.createElement("a")
    a.href = url
    a.download = markdownFileName(result.title)
    a.click()
    URL.revokeObjectURL(url)
  }

  const hasSelection = !!page?.selectionHtml
  const stale = !!result && !!madeWith && !sameOptions(madeWith, options)
  const isCopied = !!result && copied === result.markdown

  return (
    <div className="space-y-4">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">This page</p>
        <p className="truncate text-sm font-semibold">
          {page?.title || page?.url || "Reading the page..."}
        </p>
      </div>

      <section aria-label="Options" className="space-y-3 rounded-lg border bg-card p-3">
        <RadioGroup
          value={options.mode}
          onValueChange={(v) =>
            setOptions((o) => ({ ...o, mode: v as MarkdownMode }))
          }
          aria-label="What to convert"
          className="gap-2"
        >
          {MODES.map((m) => {
            const disabled = m.value === "selection" && !hasSelection
            return (
              <div key={m.value} className="flex items-start gap-2.5">
                <RadioGroupItem
                  id={`mode-${m.value}`}
                  value={m.value}
                  disabled={disabled}
                  className="mt-0.5 size-5"
                />
                <Label
                  htmlFor={`mode-${m.value}`}
                  className="flex flex-col items-start gap-0 text-sm leading-snug font-medium"
                >
                  {m.label}
                  <span className="text-xs font-normal text-muted-foreground">
                    {m.hint}
                  </span>
                </Label>
              </div>
            )
          })}
        </RadioGroup>
        <div className="space-y-2 border-t pt-3">
          <CheckOption
            checked={options.images}
            onCheckedChange={(images) => setOptions((o) => ({ ...o, images }))}
            label="Include pictures"
          />
          <CheckOption
            checked={options.frontMatter}
            onCheckedChange={(frontMatter) =>
              setOptions((o) => ({ ...o, frontMatter }))
            }
            label="Add the page title and link at the top"
          />
        </div>
      </section>

      <Button size="lg" className="w-full" onClick={convert} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Wand2 />}
        {busy ? "Converting..." : result ? "Convert again" : "Convert this page"}
      </Button>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {result ? (
        <section aria-label="Result" className="space-y-3">
          <Tabs defaultValue="preview">
            <TabsList>
              <TabsTrigger value="preview">How it looks</TabsTrigger>
              <TabsTrigger value="source">Markdown text</TabsTrigger>
            </TabsList>
            <TabsContent value="preview" className="mt-2">
              <ScrollArea
                className={`${DOC_HEIGHT} rounded-md border bg-card px-4 py-2`}
              >
                <MarkdownPreview markdown={result.markdown} />
              </ScrollArea>
            </TabsContent>
            <TabsContent value="source" className="mt-2">
              <Textarea
                readOnly
                spellCheck={false}
                value={result.markdown}
                aria-label="Markdown text"
                className={`${DOC_HEIGHT} resize-none font-mono text-xs leading-relaxed`}
              />
            </TabsContent>
          </Tabs>
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => copy(result.markdown)}>
              {isCopied ? <Check /> : <Copy />}
              {isCopied ? "Copied" : "Copy"}
            </Button>
            <Button variant="outline" className="flex-1" onClick={download}>
              <Download />
              Save as file
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {stale
              ? "You changed the options. Press Convert again to update."
              : `${result.words.toLocaleString()} words${result.fellBack ? " · no article found, so the whole page was used" : ""}`}
          </p>
        </section>
      ) : (
        !error && (
          <p className="text-center text-sm text-muted-foreground">
            Choose what you want, then press Convert.
          </p>
        )
      )}
    </div>
  )
}
