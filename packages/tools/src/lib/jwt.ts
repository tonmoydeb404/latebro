export type TJwt = {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signingInput: string;
  signature: string;
};

const b64urlToBytes = (s: string): Uint8Array => {
  const norm = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(norm + "=".repeat((4 - (norm.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

const parseSegment = (seg: string, name: string): Record<string, unknown> => {
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(b64urlToBytes(seg)));
  } catch {
    throw new Error(`The ${name} is not valid Base64URL-encoded JSON.`);
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`The ${name} must be a JSON object.`);
  }
  return value as Record<string, unknown>;
};

/** Decodes (does not verify) a JWT. Throws an Error with a readable message. */
export const decodeJwt = (raw: string): TJwt => {
  const token = raw.trim().replace(/^bearer\s+/i, "");
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("A JWT has three dot-separated parts (header.payload.signature).");
  }
  return {
    header: parseSegment(parts[0], "header"),
    payload: parseSegment(parts[1], "payload"),
    signingInput: `${parts[0]}.${parts[1]}`,
    signature: parts[2],
  };
};

const HMAC_HASH: Record<string, string> = {
  HS256: "SHA-256",
  HS384: "SHA-384",
  HS512: "SHA-512",
};

export const isHmacAlg = (alg: unknown): alg is keyof typeof HMAC_HASH =>
  typeof alg === "string" && alg in HMAC_HASH;

/** Verifies an HS256/384/512 signature with a UTF-8 secret. */
export const verifyHmac = async (jwt: TJwt, secret: string): Promise<boolean> => {
  const alg = jwt.header.alg;
  if (!isHmacAlg(alg)) throw new Error("Unsupported algorithm.");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: HMAC_HASH[alg] },
    false,
    ["verify"]
  );
  const sig = b64urlToBytes(jwt.signature);
  return crypto.subtle.verify(
    "HMAC",
    key,
    sig as BufferSource,
    new TextEncoder().encode(jwt.signingInput)
  );
};

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

/** "in 2 hours" / "3 days ago" for a unix-seconds claim. */
export const relativeTime = (unixSeconds: number, nowMs = Date.now()): string => {
  const diff = unixSeconds - nowMs / 1000;
  const abs = Math.abs(diff);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000],
    ["month", 2592000],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
    ["second", 1],
  ];
  for (const [unit, secs] of units) {
    if (abs >= secs || unit === "second") {
      return rtf.format(Math.round(diff / secs), unit);
    }
  }
  return "";
};

export const DATE_CLAIMS = ["exp", "iat", "nbf", "auth_time"];
