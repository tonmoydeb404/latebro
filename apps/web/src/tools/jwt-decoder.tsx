import { readHandoff } from "@workspace/tools/lib/site"
import {
  decodeJwt,
  isHmacAlg,
  relativeTime,
  verifyHmac,
  type TJwt,
} from "@workspace/tools/lib/jwt"
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import {
  CircleAlert,
  CircleCheck,
  CircleX,
  ClipboardPaste,
  Clock,
  Copy,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { CodeEditor } from "~/components/code-editor"
import { HeaderActions } from "~/components/header-actions"
import { usePersisted } from "~/lib/use-persisted"

// HS256, secret "latebro-demo", expires in 2100.
const SAMPLE =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsImFkbWluIjp0cnVlLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6NDEwMjQ0NDgwMH0.GSnvACiJtD78s8di-8zTHR8g7HgS6iKlq5ASaLwsQ1o"

type Decoded =
  | { kind: "empty" }
  | { kind: "error"; message: string; part?: "header" | "payload" | "signature" }
  | { kind: "ok"; jwt: TJwt; parts: [string, string, string] }

function decode(raw: string): Decoded {
  const token = raw.trim().replace(/^bearer\s+/i, "")
  if (!token) return { kind: "empty" }
  if (/\s/.test(token))
    return {
      kind: "error",
      message:
        "The token contains whitespace. Remove spaces or line breaks inside it.",
    }
  const parts = token.split(".")
  if (parts.length === 5)
    return {
      kind: "error",
      message:
        "This has five parts, so it looks like an encrypted JWT (JWE). Only signed tokens (JWS) with three parts can be decoded.",
    }
  if (parts.length !== 3)
    return {
      kind: "error",
      message: `A JWT has three dot-separated parts (header.payload.signature), but this has ${parts.length}.`,
    }
  if (!parts[0] || !parts[1])
    return {
      kind: "error",
      message: `The ${parts[0] ? "payload" : "header"} part is empty.`,
      part: parts[0] ? "payload" : "header",
    }
  if (!/^[A-Za-z0-9_-]*$/.test(parts[2]))
    return {
      kind: "error",
      message: "The signature is not valid Base64URL (A-Z, a-z, 0-9, - and _).",
      part: "signature",
    }
  try {
    return {
      kind: "ok",
      jwt: decodeJwt(token),
      parts: parts as [string, string, string],
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not decode."
    return {
      kind: "error",
      message,
      part: message.includes("header") ? "header" : "payload",
    }
  }
}

type Status = "valid" | "expired" | "pending" | "unlimited"

function statusOf(payload: Record<string, unknown>, nowSec: number): Status {
  const nbf = typeof payload.nbf === "number" ? payload.nbf : undefined
  const exp = typeof payload.exp === "number" ? payload.exp : undefined
  if (exp !== undefined && exp <= nowSec) return "expired"
  if (nbf !== undefined && nbf > nowSec) return "pending"
  if (exp === undefined) return "unlimited"
  return "valid"
}

const CLAIM_LABEL: Record<string, string> = {
  exp: "Expires",
  iat: "Issued",
  nbf: "Not before",
  auth_time: "Authenticated",
}

const when = (sec: number) => {
  const d = new Date(sec * 1000)
  return Number.isNaN(d.getTime())
    ? "Invalid date"
    : d.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "medium",
      })
}

const relative = (_claim: string, sec: number, nowMs: number) => {
  const rel = relativeTime(sec, nowMs)
  return rel.charAt(0).toUpperCase() + rel.slice(1)
}

const SEGMENT_STYLE = [
  "text-primary",
  "text-chart-4",
  "text-muted-foreground",
] as const

export function JwtDecoderTool() {
  const [token, setToken] = usePersisted<string>("latebro:jwt-decoder:token", "")
  const [secret, setSecret] = usePersisted<string>(
    "latebro:jwt-decoder:secret",
    ""
  )
  const [now, setNow] = useState(() => Date.now())

  const [handoff] = useState(() => readHandoff())
  const [seeded, setSeeded] = useState(false)
  if (handoff && !seeded) {
    setSeeded(true)
    setToken(handoff)
  }

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(id)
  }, [])

  const result = useMemo(() => decode(token), [token])
  const jwt = result.kind === "ok" ? result.jwt : null
  const alg = jwt ? String(jwt.header.alg ?? "none") : ""
  const hmac = jwt ? isHmacAlg(jwt.header.alg) : false

  // Re-check the signature whenever the token or secret changes. The result
  // is tagged with what it was computed for, so stale results are ignored.
  const verifyKey = jwt && hmac && secret ? `${token}\n${secret}` : ""
  const [outcome, setOutcome] = useState<{
    key: string
    state: "ok" | "bad" | "error"
  } | null>(null)
  useEffect(() => {
    if (!jwt || !verifyKey) return
    let live = true
    const done = (state: "ok" | "bad" | "error") =>
      live && setOutcome({ key: verifyKey, state })
    verifyHmac(jwt, secret)
      .then((ok) => done(ok ? "ok" : "bad"))
      .catch(() => done("error"))
    return () => {
      live = false
    }
  }, [jwt, verifyKey, secret])
  const verify = outcome && outcome.key === verifyKey ? outcome.state : "idle"

  const nowSec = Math.floor(now / 1000)
  const status = jwt ? statusOf(jwt.payload, nowSec) : null
  const headerJson = jwt ? JSON.stringify(jwt.header, null, 2) : ""
  const payloadJson = jwt ? JSON.stringify(jwt.payload, null, 2) : ""

  const dateClaims = jwt
    ? (["exp", "nbf", "iat", "auth_time"] as const).flatMap((k) => {
        const v = jwt.payload[k]
        return typeof v === "number" ? [[k, v] as const] : []
      })
    : []

  const copy = async (text: string, what: string) => {
    await navigator.clipboard.writeText(text)
    toast.success(`${what} copied`)
  }

  const paste = async () => {
    try {
      const clip = await navigator.clipboard.readText()
      if (clip) setToken(clip.trim())
    } catch {
      toast.error("Allow clipboard access to paste, or press Ctrl/Cmd+V in the field.")
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <HeaderActions>
        <Button variant="ghost" size="sm" onClick={paste}>
          <ClipboardPaste /> Paste
        </Button>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Copy payload JSON"
              disabled={!jwt}
              onClick={() => copy(payloadJson, "Payload")}
            >
              <Copy />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Copy payload JSON</TooltipContent>
        </Tooltip>
      </HeaderActions>

      <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
        <ResizablePanel defaultSize={40} minSize={28}>
          <ScrollArea className="h-full">
            <div className="space-y-6 p-4">
              <div className="space-y-2">
                <Label htmlFor="jwt-token">Token</Label>
                <Textarea
                  id="jwt-token"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste a JWT, e.g. eyJhbGciOi..."
                  spellCheck={false}
                  autoComplete="off"
                  aria-invalid={result.kind === "error"}
                  className="max-h-48 min-h-24 font-mono text-xs break-all"
                />
                {result.kind === "empty" && (
                  <p className="text-sm text-muted-foreground">
                    Nothing is sent anywhere. The token is decoded in this tab.{" "}
                    <Button
                      variant="link"
                      size="xs"
                      className="h-auto p-0"
                      onClick={() => setToken(SAMPLE)}
                    >
                      Try a sample (secret: latebro-demo)
                    </Button>
                  </p>
                )}
              </div>

              {result.kind === "error" && (
                <Alert variant="destructive">
                  <TriangleAlert />
                  <AlertTitle>Can&apos;t decode this token</AlertTitle>
                  <AlertDescription>{result.message}</AlertDescription>
                </Alert>
              )}

              {result.kind === "ok" && (
                <>
                  <section aria-label="Token parts" className="space-y-2">
                    <h2 className="text-sm font-medium">Anatomy</h2>
                    <p className="rounded-md border bg-muted/40 p-3 font-mono text-xs leading-relaxed break-all">
                      {result.parts.map((p, i) => (
                        <span key={i}>
                          <span className={SEGMENT_STYLE[i]}>{p}</span>
                          {i < 2 && (
                            <span className="text-foreground/40">.</span>
                          )}
                        </span>
                      ))}
                    </p>
                    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {["Header", "Payload", "Signature"].map((n, i) => (
                        <li key={n} className="flex items-center gap-1.5">
                          <span
                            className={`size-2 rounded-full bg-current ${SEGMENT_STYLE[i]}`}
                            aria-hidden
                          />
                          {n}
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section aria-label="Signature" className="space-y-2">
                    <h2 className="text-sm font-medium">Signature</h2>
                    {hmac ? (
                      <>
                        <Label htmlFor="jwt-secret" className="text-muted-foreground">
                          Secret ({alg})
                        </Label>
                        <Input
                          id="jwt-secret"
                          type="password"
                          value={secret}
                          onChange={(e) => setSecret(e.target.value)}
                          placeholder="Enter the shared secret to verify"
                          autoComplete="off"
                          spellCheck={false}
                        />
                        <div aria-live="polite" className="text-sm">
                          {verify === "idle" && (
                            <span className="text-muted-foreground">
                              Not verified yet. The secret stays in this tab.
                            </span>
                          )}
                          {verify === "ok" && (
                            <span className="flex items-center gap-1.5 text-primary">
                              <ShieldCheck className="size-4" /> Signature
                              verified
                            </span>
                          )}
                          {verify === "bad" && (
                            <span className="flex items-center gap-1.5 text-destructive">
                              <CircleX className="size-4" /> Signature does not
                              match this secret
                            </span>
                          )}
                          {verify === "error" && (
                            <span className="flex items-center gap-1.5 text-destructive">
                              <CircleAlert className="size-4" /> The signature
                              is not valid Base64URL
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {alg === "none"
                          ? "This token is unsigned (alg: none). Never trust it for authentication."
                          : `Verifying ${alg} needs a public key and isn't supported here. Only HS256, HS384 and HS512 can be checked.`}
                      </p>
                    )}
                  </section>
                </>
              )}
            </div>
          </ScrollArea>
        </ResizablePanel>

        <ResizableHandle withHandle />

        <ResizablePanel defaultSize={60} minSize={30}>
          {!jwt ? (
            <div className="grid h-full place-items-center p-6 text-center text-sm text-muted-foreground">
              <div className="max-w-xs space-y-3">
                <p>
                  Decoded header, payload and expiry appear here as soon as you
                  paste a token.
                </p>
                <Button variant="outline" size="sm" onClick={paste}>
                  <ClipboardPaste /> Paste from clipboard
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-0 flex-col">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-3">
                <StatusBadge status={status!} />
                <span className="text-sm text-muted-foreground">
                  Algorithm
                </span>
                <Badge variant="secondary" className="font-mono">
                  {alg}
                </Badge>
                {typeof jwt.header.typ === "string" && (
                  <Badge variant="outline" className="font-mono">
                    {jwt.header.typ}
                  </Badge>
                )}
                {alg === "none" && <Badge variant="destructive">unsigned</Badge>}
              </div>

              {dateClaims.length > 0 && (
                <div className="border-b">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-28">Claim</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Relative</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dateClaims.map(([k, v]) => (
                        <TableRow key={k}>
                          <TableCell>
                            <span className="font-medium">{CLAIM_LABEL[k]}</span>{" "}
                            <span className="font-mono text-xs text-muted-foreground">
                              {k}
                            </span>
                          </TableCell>
                          <TableCell>{when(v)}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {relative(k, v, now)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              {dateClaims.length === 0 && (
                <p className="flex items-center gap-2 border-b px-4 py-3 text-sm text-muted-foreground">
                  <Clock className="size-4" /> No exp, nbf or iat claims, so
                  this token has no time limits.
                </p>
              )}

              <Tabs defaultValue="payload" className="min-h-0 flex-1 gap-0">
                <div className="flex items-center justify-between border-b px-3 py-2">
                  <TabsList>
                    <TabsTrigger value="payload">Payload</TabsTrigger>
                    <TabsTrigger value="header">Header</TabsTrigger>
                  </TabsList>
                  <span className="hidden text-xs text-muted-foreground sm:inline">
                    Read only
                  </span>
                </div>
                <TabsContent value="payload" className="min-h-0">
                  <CodeEditor value={payloadJson} language="json" readOnly />
                </TabsContent>
                <TabsContent value="header" className="min-h-0">
                  <CodeEditor value={headerJson} language="json" readOnly />
                </TabsContent>
              </Tabs>
            </div>
          )}
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}

function StatusBadge({ status }: { status: Status }) {
  const map = {
    valid: {
      icon: CircleCheck,
      text: "Not expired",
      cls: "text-primary",
    },
    unlimited: {
      icon: CircleCheck,
      text: "No expiry",
      cls: "text-primary",
    },
    expired: {
      icon: CircleX,
      text: "Expired",
      cls: "text-destructive",
    },
    pending: {
      icon: Clock,
      text: "Not valid yet",
      cls: "text-destructive",
    },
  } as const
  const { icon: Icon, text, cls } = map[status]
  return (
    <span
      role="status"
      className={`flex items-center gap-1.5 text-base font-semibold ${cls}`}
    >
      <Icon className="size-5" /> {text}
    </span>
  )
}
