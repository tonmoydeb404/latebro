import {
  generatePassphrase,
  WORDS,
} from "@workspace/tools/lib/password-generator-core"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Progress } from "@workspace/ui/components/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Kbd } from "@workspace/ui/components/kbd"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { Slider } from "@workspace/ui/components/slider"
import { Switch } from "@workspace/ui/components/switch"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { Copy, RefreshCw, Trash2 } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { HeaderActions } from "~/components/header-actions"
import {
  generatePasswordValue,
  generateSecretValue,
  strength,
  type SecretFormat,
} from "~/lib/password-gen"
import { usePersisted } from "~/lib/use-persisted"

type Mode = "password" | "passphrase" | "secret"
type HistoryItem = { value: string; mode: Mode }

const MAX_HISTORY = 12

function OptionRow({
  id,
  label,
  checked,
  onChange,
}: {
  id: string
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(v) => onChange(v === true)}
      />
      <Label htmlFor={id}>{label}</Label>
    </div>
  )
}

export function PasswordTool() {
  const [mode, setMode] = usePersisted<Mode>(
    "latebro:password:mode",
    "password"
  )
  const [length, setLength] = usePersisted("latebro:password:length", 20)
  const [upper, setUpper] = usePersisted("latebro:password:upper", true)
  const [lower, setLower] = usePersisted("latebro:password:lower", true)
  const [numbers, setNumbers] = usePersisted("latebro:password:numbers", true)
  const [symbols, setSymbols] = usePersisted("latebro:password:symbols", true)
  const [noLookalikes, setNoLookalikes] = usePersisted(
    "latebro:password:nolook",
    false
  )
  const [words, setWords] = usePersisted("latebro:password:words", 5)
  const [separator, setSeparator] = usePersisted("latebro:password:sep", "-")
  const [capitalize, setCapitalize] = usePersisted(
    "latebro:password:cap",
    false
  )
  const [addNumber, setAddNumber] = usePersisted("latebro:password:num", false)
  const [format, setFormat] = usePersisted<SecretFormat>(
    "latebro:password:format",
    "hex"
  )
  const [bytes, setBytes] = usePersisted("latebro:password:bytes", 32)

  const [nonce, setNonce] = useState(0)
  const [history, setHistory] = useState<HistoryItem[]>([])

  const { value, entropy } = useMemo(() => {
    void nonce
    if (mode === "password")
      return generatePasswordValue({
        length,
        upper,
        lower,
        numbers,
        symbols,
        noLookalikes,
      })
    if (mode === "passphrase")
      return generatePassphrase({ words, separator, capitalize, addNumber })
    return generateSecretValue(format, bytes)
  }, [
    nonce,
    mode,
    length,
    upper,
    lower,
    numbers,
    symbols,
    noLookalikes,
    words,
    separator,
    capitalize,
    addNumber,
    format,
    bytes,
  ])

  const regenerate = useCallback(() => {
    if (value)
      setHistory((h) =>
        [{ value, mode }, ...h.filter((x) => x.value !== value)].slice(
          0,
          MAX_HISTORY
        )
      )
    setNonce((n) => n + 1)
  }, [value, mode])

  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success("Copied")
    } catch {
      toast.error("Could not copy. Select the text and press Ctrl/Cmd+C.")
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "r" || e.metaKey || e.ctrlKey || e.altKey)
        return
      const t = e.target as HTMLElement | null
      if (
        t &&
        (t.closest("input, textarea, [contenteditable]") || t.isContentEditable)
      )
        return
      e.preventDefault()
      regenerate()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [regenerate])

  const noSet = mode === "password" && !value
  const s = strength(entropy)
  const bits = Math.round(entropy)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <HeaderActions>
        <Button variant="outline" size="sm" onClick={regenerate}>
          <RefreshCw /> Regenerate <Kbd>R</Kbd>
        </Button>
        <Button size="sm" onClick={() => copy(value)} disabled={!value}>
          <Copy /> Copy
        </Button>
      </HeaderActions>

      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_20rem] lg:overflow-hidden">
        <div className="flex min-h-0 flex-col gap-6 p-4 sm:p-6 lg:overflow-y-auto">
          <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
            <TabsList>
              <TabsTrigger value="password">Password</TabsTrigger>
              <TabsTrigger value="passphrase">Passphrase</TabsTrigger>
              <TabsTrigger value="secret">Secret</TabsTrigger>
            </TabsList>
          </Tabs>

          <section aria-label="Generated value" className="space-y-3">
            <div
              className="min-h-24 rounded-lg border bg-card p-4 font-mono text-2xl leading-relaxed break-all sm:text-3xl"
              aria-live="polite"
            >
              {value || (
                <span className="text-base text-muted-foreground">
                  Turn on at least one character set to generate a password.
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Progress
                value={s.percent}
                className="max-w-48"
                aria-label="Strength"
              />
              <span className="text-sm font-medium">{s.label}</span>
              <span className="text-sm text-muted-foreground tabular-nums">
                {bits} bits of entropy
              </span>
            </div>
          </section>

          {mode === "password" && (
            <div className="max-w-xl space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="pw-length">Length</Label>
                  <span className="text-sm tabular-nums">{length}</span>
                </div>
                <Slider
                  id="pw-length"
                  min={6}
                  max={64}
                  step={1}
                  value={[length]}
                  onValueChange={([v]) => setLength(v)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <OptionRow
                  id="pw-up"
                  label="Uppercase A-Z"
                  checked={upper}
                  onChange={setUpper}
                />
                <OptionRow
                  id="pw-lo"
                  label="Lowercase a-z"
                  checked={lower}
                  onChange={setLower}
                />
                <OptionRow
                  id="pw-nu"
                  label="Numbers 0-9"
                  checked={numbers}
                  onChange={setNumbers}
                />
                <OptionRow
                  id="pw-sy"
                  label="Symbols !@#$"
                  checked={symbols}
                  onChange={setSymbols}
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="pw-look"
                  checked={noLookalikes}
                  onCheckedChange={setNoLookalikes}
                />
                <Label htmlFor="pw-look">
                  Exclude look-alikes (0 O o 1 l I |)
                </Label>
              </div>
              {noSet && (
                <p className="text-sm text-destructive">
                  No character set selected.
                </p>
              )}
            </div>
          )}

          {mode === "passphrase" && (
            <div className="max-w-xl space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="pp-words">Words</Label>
                  <span className="text-sm tabular-nums">{words}</span>
                </div>
                <Slider
                  id="pp-words"
                  min={3}
                  max={12}
                  step={1}
                  value={[words]}
                  onValueChange={([v]) => setWords(v)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pp-sep">Separator</Label>
                <Input
                  id="pp-sep"
                  className="w-32"
                  maxLength={3}
                  value={separator}
                  onChange={(e) => setSeparator(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="pp-cap"
                  checked={capitalize}
                  onCheckedChange={setCapitalize}
                />
                <Label htmlFor="pp-cap">Capitalise each word</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="pp-num"
                  checked={addNumber}
                  onCheckedChange={setAddNumber}
                />
                <Label htmlFor="pp-num">Append a number</Label>
              </div>
              <p className="text-sm text-muted-foreground">
                Drawn from a list of {WORDS.length} words.
              </p>
            </div>
          )}

          {mode === "secret" && (
            <div className="max-w-xl space-y-5">
              <div className="space-y-2">
                <Label htmlFor="sec-format">Format</Label>
                <Select
                  value={format}
                  onValueChange={(v) => setFormat(v as SecretFormat)}
                >
                  <SelectTrigger id="sec-format" className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hex">Hex</SelectItem>
                    <SelectItem value="base64">Base64</SelectItem>
                    <SelectItem value="base64url">Base64url</SelectItem>
                    <SelectItem value="uuid">UUID v4</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {format !== "uuid" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="sec-bytes">Random bytes</Label>
                    <span className="text-sm tabular-nums">{bytes}</span>
                  </div>
                  <Slider
                    id="sec-bytes"
                    min={8}
                    max={128}
                    step={1}
                    value={[bytes]}
                    onValueChange={([v]) => setBytes(v)}
                  />
                </div>
              )}
            </div>
          )}

          <p className="mt-auto text-sm text-muted-foreground">
            Generated in your browser with crypto.getRandomValues. Nothing is
            sent or stored.
          </p>
        </div>

        <aside
          aria-label="Session history"
          className="flex min-h-0 flex-col border-t lg:border-t-0 lg:border-l"
        >
          <div className="flex h-12 shrink-0 items-center justify-between px-4">
            <h2 className="text-sm font-medium">This session</h2>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Clear history"
                  onClick={() => setHistory([])}
                  disabled={!history.length}
                >
                  <Trash2 />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Clear history</TooltipContent>
            </Tooltip>
          </div>
          {history.length === 0 ? (
            <p className="px-4 pb-6 text-sm text-muted-foreground">
              Values you regenerate away from appear here until you leave the
              page. They are never saved.
            </p>
          ) : (
            <ScrollArea className="min-h-0 flex-1">
              <ul className="space-y-1 px-2 pb-4">
                {history.map((h) => (
                  <li
                    key={h.value}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted"
                  >
                    <span
                      className="min-w-0 flex-1 truncate font-mono text-sm"
                      title={h.value}
                    >
                      {h.value}
                    </span>
                    <Badge variant="secondary">{h.mode}</Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Copy this value"
                      onClick={() => copy(h.value)}
                    >
                      <Copy />
                    </Button>
                  </li>
                ))}
              </ul>
            </ScrollArea>
          )}
        </aside>
      </div>
    </div>
  )
}
