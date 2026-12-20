"use client"

import { CheckOption } from "@workspace/tools/components/check-option"
import {
  TPassphraseOptions,
  TPasswordOptions,
  TResult,
  TSecretFormat,
  TSecretOptions,
  generatePassphrase,
  generatePassword,
  generateSecret,
  strengthOf,
} from "@workspace/tools/lib/password-generator-core"
import { useCopy } from "@workspace/tools/lib/use-copy"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import { Slider } from "@workspace/ui/components/slider"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { cn } from "@workspace/ui/lib/utils"
import { Check, Copy, RefreshCw } from "lucide-react"
import { useState } from "react"

type Kind = "password" | "passphrase" | "secret"

type TState = {
  kind: Kind
  pw: TPasswordOptions
  pp: TPassphraseOptions
  secret: TSecretOptions
}

const STORE_KEY = "latebro:password-generator"

const DEFAULTS: TState = {
  kind: "password",
  pw: { length: 20, upper: true, lower: true, numbers: true, symbols: true },
  pp: { words: 7, separator: "-", capitalize: true, addNumber: true },
  secret: { format: "hex", bytes: 32 },
}

const clamp = (n: unknown, min: number, max: number, fallback: number) =>
  typeof n === "number" && Number.isFinite(n)
    ? Math.min(max, Math.max(min, Math.round(n)))
    : fallback

const bool = (v: unknown, fallback: boolean) =>
  typeof v === "boolean" ? v : fallback

const SEPARATORS = ["-", ".", "_", " "]
const FORMATS: TSecretFormat[] = ["hex", "base64", "uuid"]

/** Reads saved choices, ignoring anything malformed. */
const loadState = (): TState => {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return DEFAULTS
    const s = JSON.parse(raw) as Record<string, unknown>
    const d = DEFAULTS
    const pw = (s.pw ?? {}) as Partial<TPasswordOptions>
    const pp = (s.pp ?? {}) as Partial<TPassphraseOptions>
    const sec = (s.secret ?? {}) as Partial<TSecretOptions>
    const next: TState = {
      kind:
        (["password", "passphrase", "secret"] as const).find(
          (k) => k === s.kind
        ) ?? d.kind,
      pw: {
        length: clamp(pw.length, 8, 64, d.pw.length),
        upper: bool(pw.upper, d.pw.upper),
        lower: bool(pw.lower, d.pw.lower),
        numbers: bool(pw.numbers, d.pw.numbers),
        symbols: bool(pw.symbols, d.pw.symbols),
      },
      pp: {
        words: clamp(pp.words, 3, 10, d.pp.words),
        separator: SEPARATORS.includes(pp.separator ?? "")
          ? (pp.separator as string)
          : d.pp.separator,
        capitalize: bool(pp.capitalize, d.pp.capitalize),
        addNumber: bool(pp.addNumber, d.pp.addNumber),
      },
      secret: {
        format: FORMATS.includes(sec.format as TSecretFormat)
          ? (sec.format as TSecretFormat)
          : d.secret.format,
        bytes: clamp(sec.bytes, 8, 32, d.secret.bytes),
      },
    }
    if (!(next.pw.upper || next.pw.lower || next.pw.numbers || next.pw.symbols))
      next.pw = d.pw
    return next
  } catch {
    return DEFAULTS
  }
}

const saveState = (s: TState) => {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(s))
  } catch {
    /* storage unavailable: choices just won't be remembered */
  }
}

const make = (s: TState): TResult =>
  s.kind === "password"
    ? generatePassword(s.pw)
    : s.kind === "passphrase"
      ? generatePassphrase(s.pp)
      : generateSecret(s.secret)

/** Digits and symbols get their own tone so a password is easy to read out. */
const Chars = ({ value }: { value: string }) => (
  <>
    {Array.from(value).map((c, i) =>
      /[0-9]/.test(c) ? (
        <span key={i} aria-hidden className="text-primary">
          {c}
        </span>
      ) : /[^A-Za-z]/.test(c) ? (
        <span key={i} aria-hidden className="text-muted-foreground">
          {c}
        </span>
      ) : (
        <span key={i} aria-hidden>
          {c}
        </span>
      )
    )}
  </>
)

const Row = ({
  label,
  value,
  children,
}: {
  label: string
  value?: string
  children: React.ReactNode
}) => (
  <div className="flex flex-col gap-2">
    <div className="flex items-baseline justify-between gap-2">
      <Label>{label}</Label>
      {value && (
        <span className="font-mono text-sm text-muted-foreground tabular-nums">
          {value}
        </span>
      )}
    </div>
    {children}
  </div>
)

const groupClass = "w-full"
const itemClass = "flex-1"

export const PasswordGenerator = () => {
  const [state, setState] = useState<TState>(loadState)
  const [result, setResult] = useState<TResult>(() => make(state))
  const { copied, copy } = useCopy()

  const apply = (next: TState) => {
    setState(next)
    setResult(make(next))
    saveState(next)
  }

  const { kind, pw, pp, secret } = state
  const strength = strengthOf(result.entropy)
  const isCopied = copied === result.value && result.value !== ""

  const sets = (["upper", "lower", "numbers", "symbols"] as const).filter(
    (k) => pw[k]
  )

  return (
    <div className="flex flex-col gap-6">
      <Tabs
        value={kind}
        onValueChange={(v) => apply({ ...state, kind: v as Kind })}
      >
        <TabsList variant="line" className="w-full">
          <TabsTrigger value="password">Password</TabsTrigger>
          <TabsTrigger value="passphrase">Passphrase</TabsTrigger>
          <TabsTrigger value="secret">Secret key</TabsTrigger>
        </TabsList>
      </Tabs>

      <section aria-label="Generated value" className="flex flex-col gap-3">
        <div className="flex h-28 items-center rounded-md border bg-muted/40 px-4 py-3">
          <p
            className="max-h-full w-full overflow-y-auto font-mono text-xl leading-8 font-medium break-all select-all"
            aria-label={result.value}
          >
            {kind === "password" ? (
              <Chars value={result.value} />
            ) : (
              result.value
            )}
          </p>
        </div>

        <div className="flex items-center gap-3" aria-live="polite">
          <div
            className="flex flex-1 gap-1"
            role="img"
            aria-label={`Strength: ${strength.label}`}
          >
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className={cn(
                  "h-1 flex-1 rounded-full bg-border",
                  n <= strength.level && strength.className
                )}
              />
            ))}
          </div>
          <span className="w-36 text-right text-sm text-muted-foreground tabular-nums">
            <span className="font-medium text-foreground">
              {strength.label}
            </span>
            {" · "}
            {Math.round(result.entropy)} bits
          </span>
        </div>

        <div className="flex gap-2">
          <Button
            size="lg"
            className="flex-1"
            onClick={() => copy(result.value)}
          >
            {isCopied ? <Check /> : <Copy />}
            {isCopied ? "Copied" : "Copy"}
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => apply(state)}
            aria-label="Make a new one"
          >
            <RefreshCw />
            New
          </Button>
        </div>
      </section>

      <section aria-label="Options" className="flex min-h-48 flex-col gap-4">
        {kind === "password" && (
          <>
            <Row label="Length" value={`${pw.length} characters`}>
              <Slider
                value={[pw.length]}
                onValueChange={(v) =>
                  apply({ ...state, pw: { ...pw, length: v[0] } })
                }
                min={8}
                max={64}
                step={1}
                aria-label="Password length"
              />
            </Row>
            <Row label="Include">
              <div className="grid grid-cols-1 gap-x-4 gap-y-2.5">
                {(
                  [
                    ["upper", "Capital letters (A-Z)"],
                    ["lower", "Small letters (a-z)"],
                    ["numbers", "Numbers (0-9)"],
                    ["symbols", "Symbols (!@#)"],
                  ] as const
                ).map(([k, label]) => (
                  <CheckOption
                    key={k}
                    label={label}
                    checked={pw[k]}
                    // Keep at least one kind ticked, or nothing can be made.
                    disabled={pw[k] && sets.length === 1}
                    onCheckedChange={(v) =>
                      apply({ ...state, pw: { ...pw, [k]: v } })
                    }
                  />
                ))}
              </div>
            </Row>
          </>
        )}

        {kind === "passphrase" && (
          <>
            <Row label="Words" value={`${pp.words}`}>
              <Slider
                value={[pp.words]}
                onValueChange={(v) =>
                  apply({ ...state, pp: { ...pp, words: v[0] } })
                }
                min={3}
                max={10}
                step={1}
                aria-label="Number of words"
              />
            </Row>
            <Row label="Between words">
              <ToggleGroup
                type="single"
                variant="outline"
                className={groupClass}
                value={pp.separator}
                onValueChange={(v) => {
                  if (v) apply({ ...state, pp: { ...pp, separator: v } })
                }}
              >
                <ToggleGroupItem
                  value="-"
                  className={itemClass}
                  aria-label="Dash"
                >
                  -
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="."
                  className={itemClass}
                  aria-label="Dot"
                >
                  .
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="_"
                  className={itemClass}
                  aria-label="Underscore"
                >
                  _
                </ToggleGroupItem>
                <ToggleGroupItem
                  value=" "
                  className={itemClass}
                  aria-label="Space"
                >
                  Space
                </ToggleGroupItem>
              </ToggleGroup>
            </Row>
            <Row label="Extras">
              <div className="grid grid-cols-1 gap-x-4 gap-y-2.5">
                <CheckOption
                  label="Capital first letters"
                  checked={pp.capitalize}
                  onCheckedChange={(v) =>
                    apply({ ...state, pp: { ...pp, capitalize: v } })
                  }
                />
                <CheckOption
                  label="Add a number"
                  checked={pp.addNumber}
                  onCheckedChange={(v) =>
                    apply({ ...state, pp: { ...pp, addNumber: v } })
                  }
                />
              </div>
            </Row>
          </>
        )}

        {kind === "secret" && (
          <>
            <Row label="Format">
              <ToggleGroup
                type="single"
                variant="outline"
                className={groupClass}
                value={secret.format}
                onValueChange={(v) => {
                  if (v)
                    apply({
                      ...state,
                      secret: { ...secret, format: v as TSecretFormat },
                    })
                }}
              >
                <ToggleGroupItem value="hex" className={itemClass}>
                  Hex
                </ToggleGroupItem>
                <ToggleGroupItem value="base64" className={itemClass}>
                  Base64
                </ToggleGroupItem>
                <ToggleGroupItem value="uuid" className={itemClass}>
                  UUID
                </ToggleGroupItem>
              </ToggleGroup>
            </Row>
            <Row
              label="Size"
              value={
                secret.format === "uuid" ? "Fixed" : `${secret.bytes} bytes`
              }
            >
              <Slider
                value={[secret.format === "uuid" ? 16 : secret.bytes]}
                disabled={secret.format === "uuid"}
                onValueChange={(v) =>
                  apply({ ...state, secret: { ...secret, bytes: v[0] } })
                }
                min={8}
                max={32}
                step={1}
                aria-label="Secret size in bytes"
              />
            </Row>
          </>
        )}
      </section>
    </div>
  )
}
