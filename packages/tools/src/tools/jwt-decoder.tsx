import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { Textarea } from "@workspace/ui/components/textarea";
import { DATE_CLAIMS, TJwt, decodeJwt, isHmacAlg, relativeTime, verifyHmac } from "@workspace/tools/lib/jwt";
import { openFullView, readHandoff } from "@workspace/tools/lib/site";
import { TToolProps } from "@workspace/tools/types/tool";
import { Check, Copy, ExternalLink } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type Verify = "idle" | "ok" | "bad" | "error";

const CopyBlock = ({ label, value, tall }: { label: string; value: string; tall: boolean }) => {
  const [done, setDone] = useState(false);
  return (
    <div className={`space-y-1 ${tall ? "flex min-h-0 flex-1 flex-col" : ""}`}>
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <Button
          size="xs"
          variant="outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              setDone(true);
              setTimeout(() => setDone(false), 1200);
            } catch {
              /* clipboard unavailable */
            }
          }}
        >
          {done ? <Check className="size-3" /> : <Copy className="size-3" />}
          {done ? "Copied" : "Copy"}
        </Button>
      </div>
      <Textarea
        value={value}
        readOnly
        aria-label={label}
        className={`font-mono text-xs ${tall ? "min-h-40 flex-1 resize-none" : "min-h-[100px]"}`}
      />
    </div>
  );
};

const formatClaim = (v: unknown): string =>
  typeof v === "string" ? v : JSON.stringify(v);

const ClaimsTable = ({ payload }: { payload: Record<string, unknown> }) => {
  const entries = Object.entries(payload);
  if (!entries.length) return <p className="text-sm text-muted-foreground">No claims.</p>;
  return (
    <div className="overflow-hidden rounded-md border">
      <table className="w-full text-xs">
        <thead className="bg-muted/50 text-left">
          <tr>
            <th className="px-2 py-1.5 font-medium">Claim</th>
            <th className="px-2 py-1.5 font-medium">Value</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([k, v]) => {
            const isDate = DATE_CLAIMS.includes(k) && typeof v === "number";
            return (
              <tr key={k} className="border-t align-top">
                <td className="px-2 py-1.5 font-mono">{k}</td>
                <td className="break-all px-2 py-1.5 font-mono">
                  {formatClaim(v)}
                  {isDate && (
                    <div className="font-sans text-muted-foreground">
                      {new Date((v as number) * 1000).toLocaleString()} (
                      {relativeTime(v as number)})
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const ExpiryBadge = ({ payload }: { payload: Record<string, unknown> }) => {
  const exp = payload.exp;
  const nbf = payload.nbf;
  if (typeof exp !== "number") {
    return <Badge variant="secondary">No expiry claim (exp)</Badge>;
  }
  const now = Date.now() / 1000;
  if (exp < now) {
    return (
      <Badge variant="destructive">Expired {relativeTime(exp)}</Badge>
    );
  }
  if (typeof nbf === "number" && nbf > now) {
    return <Badge variant="secondary">Not valid yet, starts {relativeTime(nbf)}</Badge>;
  }
  return (
    <Badge variant="outline" className="border-green-600 text-green-600">
      Not expired, expires {relativeTime(exp)}
    </Badge>
  );
};

const SignaturePanel = ({ jwt }: { jwt: TJwt }) => {
  const alg = jwt.header.alg;
  const [secret, setSecret] = useState("");
  const [state, setState] = useState<Verify>("idle");

  useEffect(() => setState("idle"), [jwt, secret]);

  if (!isHmacAlg(alg)) {
    return (
      <div className="space-y-1 rounded-md border p-3 text-sm">
        <div className="font-medium">Signature not verified</div>
        <p className="text-xs text-muted-foreground">
          {alg === "none" || alg === undefined
            ? "This token is unsigned or has no algorithm, so its contents cannot be trusted."
            : `Verification of ${String(alg)} tokens (RS/ES/PS and others, which need a public key) is not supported here. Only HS256, HS384 and HS512 can be checked.`}{" "}
          The decoded data above is shown without any proof that it is genuine.
        </p>
      </div>
    );
  }

  const run = async () => {
    try {
      setState((await verifyHmac(jwt, secret)) ? "ok" : "bad");
    } catch {
      setState("error");
    }
  };

  return (
    <div className="space-y-2 rounded-md border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">Verify signature</span>
        <Badge variant="secondary">{alg}</Badge>
        {state === "ok" && (
          <Badge variant="outline" className="border-green-600 text-green-600">
            Signature verified
          </Badge>
        )}
        {state === "bad" && <Badge variant="destructive">Signature does not match</Badge>}
        {state === "error" && <Badge variant="destructive">Could not verify</Badge>}
        {state === "idle" && <Badge variant="secondary">Not verified</Badge>}
      </div>
      <Label htmlFor="jwt-secret" className="text-xs">
        Secret (plain text, as used to sign)
      </Label>
      <div className="flex gap-2">
        <Input
          id="jwt-secret"
          type="password"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          placeholder="your-256-bit-secret"
          autoComplete="off"
        />
        <Button onClick={run} disabled={!secret}>
          Verify
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Checked locally with the Web Crypto API. The secret never leaves this browser.
      </p>
    </div>
  );
};

export const JWTDecoder = ({ mode = "popup" }: TToolProps) => {
  const isPage = mode === "page";
  const [token, setToken] = useState(() => readHandoff());

  const result = useMemo(() => {
    if (!token.trim()) return { jwt: null, error: "" };
    try {
      return { jwt: decodeJwt(token), error: "" };
    } catch (e) {
      return { jwt: null, error: e instanceof Error ? e.message : "Invalid JWT." };
    }
  }, [token]);
  const { jwt, error } = result;

  const tokenField = (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="jwt-token">JWT Token</Label>
        {!isPage && (
          <Button size="xs" variant="outline" onClick={() => openFullView("jwt-decoder", token)}>
            <ExternalLink className="size-3" />
            Open full view
          </Button>
        )}
      </div>
      <Textarea
        id="jwt-token"
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="Paste your JWT token here..."
        spellCheck={false}
        className={`font-mono text-xs ${isPage ? "min-h-28" : "min-h-[100px]"}`}
      />
      <p className="text-xs text-muted-foreground">
        Decoded in your browser. Decoding does not prove a token is genuine; verify the signature
        below.
      </p>
    </div>
  );

  const body = jwt && (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <ExpiryBadge payload={jwt.payload} />
      </div>
      <div className={isPage ? "grid gap-4 md:grid-cols-2" : "space-y-3"}>
        <CopyBlock label="Header" value={JSON.stringify(jwt.header, null, 2)} tall={false} />
        <CopyBlock label="Payload" value={JSON.stringify(jwt.payload, null, 2)} tall={false} />
      </div>
      <div className="space-y-1">
        <Label>Claims</Label>
        <ClaimsTable payload={jwt.payload} />
      </div>
      <SignaturePanel jwt={jwt} />
    </>
  );

  return (
    <div className={isPage ? "mx-auto h-full max-w-5xl space-y-4 overflow-y-auto pr-1" : "space-y-4"}>
      {tokenField}
      {error && <div className="text-sm text-red-500">{error}</div>}
      {body}
    </div>
  );
};
