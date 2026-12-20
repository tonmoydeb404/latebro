import {
  parseCurl,
  tryParseJson,
  uniqueHeaders,
} from "@workspace/tools/lib/curl-converter-parse"
import { TARGETS, generate, type TTarget } from "@workspace/tools/lib/curl-converter-generate"
import { readHandoff } from "@workspace/tools/lib/site"
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Combobox } from "@workspace/ui/components/combobox"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import {
  ClipboardPaste,
  Copy,
  Download,
  Plus,
  Trash2,
  TriangleAlert,
} from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { CodeEditor } from "~/components/code-editor"
import { HeaderActions } from "~/components/header-actions"
import { downloadText } from "~/lib/download"
import { usePersisted } from "~/lib/use-persisted"

const SAMPLE = `curl -X POST 'https://api.example.com/v1/users' \\
  -H 'Authorization: Bearer YOUR_TOKEN' \\
  -H 'Content-Type: application/json' \\
  -d '{"name":"Ada","role":"admin"}'`

const MONACO_LANG: Record<TTarget, string> = {
  fetch: "javascript",
  axios: "javascript",
  node: "javascript",
  python: "python",
  php: "php",
  go: "go",
  json: "json",
}

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]

type Row = { name: string; value: string }

const shq = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`

function buildCurl(method: string, url: string, headers: Row[], body: string) {
  if (!url.trim()) return ""
  const parts = ["curl"]
  const hasBody = body.trim() !== ""
  if (method !== "GET" || hasBody) {
    if (!(method === "POST" && hasBody)) parts.push("-X", method)
  }
  parts.push(shq(url.trim()))
  for (const h of headers)
    if (h.name.trim()) parts.push("-H", shq(`${h.name.trim()}: ${h.value}`))
  if (hasBody) parts.push("--data-raw", shq(body))
  return parts.join(" \\\n  ").replace(/^curl \\\n {2}/, "curl ")
}

function useWide() {
  const [wide, setWide] = useState(
    () => window.matchMedia("(min-width: 1024px)").matches
  )
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)")
    const on = () => setWide(mq.matches)
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return wide
}

export function CurlTool() {
  const wide = useWide()
  const [input, setInput] = usePersisted<string>("latebro:curl:input", "")
  const [target, setTarget] = usePersisted<TTarget>("latebro:curl:target", "fetch")
  const [source, setSource] = usePersisted<string>("latebro:curl:source", "paste")

  const [method, setMethod] = usePersisted("latebro:curl:method", "GET")
  const [url, setUrl] = usePersisted("latebro:curl:url", "")
  const [headers, setHeaders] = usePersisted<Row[]>("latebro:curl:headers", [
    { name: "", value: "" },
  ])
  const [body, setBody] = usePersisted("latebro:curl:body", "")

  const [handoff] = useState(() => readHandoff())
  const [seeded, setSeeded] = useState(false)
  if (handoff && !seeded) {
    setSeeded(true)
    setInput(handoff)
    setSource("paste")
  }

  const built = useMemo(
    () => buildCurl(method, url, headers, body),
    [method, url, headers, body]
  )
  const active = source === "build" ? built : input
  const parsed = useMemo(() => parseCurl(active), [active])

  const code = useMemo(() => {
    if (!parsed.ok) return ""
    try {
      return generate(parsed.request, target)
    } catch (e) {
      return `// ${e instanceof Error ? e.message : "Could not generate code"}`
    }
  }, [parsed, target])

  const options = useMemo(
    () => TARGETS.map((t) => ({ value: t.id, label: t.label })),
    []
  )
  const ext = TARGETS.find((t) => t.id === target)?.ext ?? "txt"

  const copy = async (text: string, what: string) => {
    await navigator.clipboard.writeText(text)
    toast.success(`${what} copied`)
  }

  const paste = async () => {
    try {
      const clip = await navigator.clipboard.readText()
      if (clip) {
        setInput(clip)
        setSource("paste")
      }
    } catch {
      toast.error("Allow clipboard access to paste, or press Ctrl/Cmd+V in the editor.")
    }
  }

  const setRow = (i: number, patch: Partial<Row>) =>
    setHeaders(headers.map((h, j) => (j === i ? { ...h, ...patch } : h)))

  const errorMessage = !parsed.ok && parsed.error ? parsed.error : ""

  const left = (
    <Tabs
      value={source}
      onValueChange={setSource}
      className="h-full min-h-0 gap-0"
    >
      <div className="flex h-11 shrink-0 items-center justify-between border-b px-3">
        <TabsList>
          <TabsTrigger value="paste">cURL command</TabsTrigger>
          <TabsTrigger value="build">Build a request</TabsTrigger>
        </TabsList>
        {source === "paste" && !input && (
          <Button variant="link" size="xs" onClick={() => setInput(SAMPLE)}>
            Try a sample
          </Button>
        )}
      </div>
      <TabsContent value="paste" className="min-h-0">
        <CodeEditor
          value={input}
          onChange={setInput}
          language="shell"
          wordWrap
          placeholder="Paste a curl command, e.g. from your browser's Copy as cURL"
        />
      </TabsContent>
      <TabsContent value="build" className="min-h-0">
        <ResizablePanelGroup orientation="vertical">
          <ResizablePanel defaultSize={65} minSize={30}>
            <ScrollArea className="h-full">
              <div className="space-y-5 p-4">
                <div className="grid grid-cols-[7.5rem_1fr] gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="curl-method">Method</Label>
                    <Select value={method} onValueChange={setMethod}>
                      <SelectTrigger id="curl-method" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {METHODS.map((m) => (
                          <SelectItem key={m} value={m}>
                            {m}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="curl-url">URL</Label>
                    <Input
                      id="curl-url"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://api.example.com/v1/users"
                      spellCheck={false}
                    />
                  </div>
                </div>

                <fieldset className="space-y-2">
                  <legend className="mb-2 text-sm font-medium">Headers</legend>
                  {headers.map((h, i) => (
                    <div key={i} className="flex gap-2">
                      <Input
                        aria-label={`Header ${i + 1} name`}
                        value={h.name}
                        onChange={(e) => setRow(i, { name: e.target.value })}
                        placeholder="Content-Type"
                        spellCheck={false}
                      />
                      <Input
                        aria-label={`Header ${i + 1} value`}
                        value={h.value}
                        onChange={(e) => setRow(i, { value: e.target.value })}
                        placeholder="application/json"
                        spellCheck={false}
                      />
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Remove header ${i + 1}`}
                            onClick={() =>
                              setHeaders(
                                headers.length > 1
                                  ? headers.filter((_, j) => j !== i)
                                  : [{ name: "", value: "" }]
                              )
                            }
                          >
                            <Trash2 />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Remove header</TooltipContent>
                      </Tooltip>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setHeaders([...headers, { name: "", value: "" }])}
                  >
                    <Plus /> Add header
                  </Button>
                </fieldset>
              </div>
            </ScrollArea>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={35} minSize={15}>
            <div className="flex h-full flex-col">
              <div className="flex h-8 shrink-0 items-center justify-between border-b px-3 text-xs">
                <span className="font-medium">Body</span>
                <span className="text-muted-foreground">
                  Optional. Sent as raw data.
                </span>
              </div>
              <div className="min-h-0 flex-1">
                <CodeEditor
                  value={body}
                  onChange={setBody}
                  language="json"
                  placeholder='{"name": "Ada"}'
                />
              </div>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </TabsContent>
    </Tabs>
  )

  const req = parsed.ok ? parsed.request : null
  const jsonBody = req ? tryParseJson(req.body) : null
  const bodyText =
    jsonBody !== null ? JSON.stringify(jsonBody, null, 2) : (req?.body ?? "")

  const summary = (
    <ScrollArea className="h-full">
      <div className="space-y-4 p-4">
        {!req ? (
          <p className="text-sm text-muted-foreground">
            {source === "build"
              ? "Enter a URL to see the request."
              : "The parsed request appears here."}
          </p>
        ) : (
          <>
            <div className="flex items-baseline gap-2">
              <Badge variant="secondary" className="font-mono">
                {req.method}
              </Badge>
              <span className="min-w-0 font-mono text-sm break-all">{req.url}</span>
            </div>
            {(req.insecure || req.followRedirects || req.compressed || req.auth) && (
              <div className="flex flex-wrap gap-1.5">
                {req.auth && <Badge variant="outline">Basic auth: {req.auth.user}</Badge>}
                {req.followRedirects && <Badge variant="outline">Follows redirects</Badge>}
                {req.compressed && <Badge variant="outline">Compressed</Badge>}
                {req.insecure && <Badge variant="outline">Insecure TLS</Badge>}
              </div>
            )}
            {uniqueHeaders(req).length > 0 && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-1/3">Header</TableHead>
                    <TableHead>Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {uniqueHeaders(req).map(([n, v]) => (
                    <TableRow key={n}>
                      <TableCell className="font-medium">{n}</TableCell>
                      <TableCell className="font-mono text-xs break-all whitespace-normal">
                        {v}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {req.form && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-1/3">Form field</TableHead>
                    <TableHead>Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {req.form.map((f, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{f.name}</TableCell>
                      <TableCell className="font-mono text-xs break-all whitespace-normal">
                        {f.file ? `(file) ${f.value}` : f.value}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {req.body !== undefined && (
              <div className="space-y-1.5">
                <h3 className="text-sm font-medium">
                  Body{jsonBody !== null && " (JSON)"}
                </h3>
                <pre className="max-h-48 overflow-auto rounded-md border bg-muted/40 p-3 font-mono text-xs">
                  {bodyText || "(empty)"}
                </pre>
              </div>
            )}
            {req.warnings.length > 0 && (
              <Alert>
                <TriangleAlert />
                <AlertTitle>Worth a look</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc space-y-0.5 pl-4">
                    {req.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
          </>
        )}
      </div>
    </ScrollArea>
  )

  const right = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b px-3">
        <Label htmlFor="curl-lang" className="text-muted-foreground">
          Convert to
        </Label>
        <Combobox
          id="curl-lang"
          options={options}
          value={target}
          onValueChange={(v) => setTarget(v as TTarget)}
          searchPlaceholder="Search languages"
          className="w-56"
        />
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            disabled={!code}
            onClick={() => copy(code, "Code")}
          >
            <Copy /> Copy
          </Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Download code"
                disabled={!code}
                onClick={() => downloadText(`request.${ext}`, code)}
              >
                <Download />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Download as request.{ext}</TooltipContent>
          </Tooltip>
        </div>
      </div>
      {errorMessage && (
        <Alert variant="destructive" className="rounded-none border-x-0 border-t-0">
          <TriangleAlert />
          <AlertTitle>Can&apos;t read this command</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}
      <ResizablePanelGroup orientation="vertical" className="min-h-0 flex-1">
        <ResizablePanel defaultSize={62} minSize={25}>
          <CodeEditor
            value={code}
            language={MONACO_LANG[target]}
            readOnly
            wordWrap
            placeholder="Converted code appears here"
          />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={38} minSize={15}>
          <div className="flex h-full flex-col border-t-0">
            <div className="flex h-8 shrink-0 items-center justify-between border-b px-3 text-xs">
              <span className="font-medium">Parsed request</span>
              {source === "build" && built && (
                <Button
                  variant="link"
                  size="xs"
                  className="h-auto p-0 text-xs"
                  onClick={() => copy(built, "curl command")}
                >
                  Copy curl command
                </Button>
              )}
            </div>
            <div className="min-h-0 flex-1">{summary}</div>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )

  return (
    <div className="flex h-full min-h-0 flex-col">
      <HeaderActions>
        <Button variant="ghost" size="sm" onClick={paste}>
          <ClipboardPaste /> Paste curl
        </Button>
        {source === "build" && (
          <Button
            variant="outline"
            size="sm"
            disabled={!built}
            onClick={() => copy(built, "curl command")}
          >
            <Copy /> Copy curl
          </Button>
        )}
      </HeaderActions>
      <ResizablePanelGroup
        orientation={wide ? "horizontal" : "vertical"}
        className="min-h-0 flex-1"
      >
        <ResizablePanel defaultSize={45} minSize={25}>
          {left}
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={55} minSize={25}>
          {right}
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
