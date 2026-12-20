import { colord } from "colord";
import { XMLValidator } from "fast-xml-parser";
import { parse as parseYaml } from "yaml";

export type TDetectType =
  | "json"
  | "json-ld"
  | "yaml"
  | "xml"
  | "html"
  | "jwt"
  | "base64"
  | "url-encoded"
  | "url"
  | "timestamp"
  | "iso-date"
  | "uuid"
  | "ulid"
  | "sql"
  | "curl"
  | "hash"
  | "csv"
  | "color";

export type TDetection = {
  type: TDetectType;
  /** Short human label, e.g. "JSON". */
  label: string;
  /** Registry key of the tool that handles it, or null when none fits. */
  toolKey: string | null;
  /** True when the tool is page-only: open it via the website full view. */
  fullView?: boolean;
  /** 0..1 */
  confidence: number;
  /** One line explaining what was detected. */
  preview: string;
  /** Text to hand to the tool (defaults to the trimmed input). */
  input?: string;
  /** Colour details for swatch display. */
  color?: { hex: string; rgb: string; hsl: string };
};

const MAX_ANALYSE = 200_000;

const truncate = (s: string, n = 80) => {
  const one = s.replace(/\s+/g, " ");
  return one.length > n ? `${one.slice(0, n)}...` : one;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const decodeB64Bytes = (s: string): Uint8Array | null => {
  try {
    const norm = s.replace(/-/g, "+").replace(/_/g, "/");
    const padded = norm + "=".repeat((4 - (norm.length % 4)) % 4);
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
};

const decodeUtf8 = (bytes: Uint8Array): string | null => {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
};

const printableRatio = (s: string) => {
  if (!s.length) return 0;
  let ok = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (c === 9 || c === 10 || c === 13 || (c >= 32 && c !== 127 && !(c >= 128 && c < 160)))
      ok++;
  }
  return ok / [...s].length;
};

const describeJson = (v: unknown): string => {
  if (Array.isArray(v)) return `JSON array with ${plural(v.length, "item")}`;
  if (v && typeof v === "object")
    return `JSON object with ${plural(Object.keys(v).length, "key")}`;
  return "JSON value";
};

const detectJson = (t: string): TDetection | null => {
  if (!/^[{[]/.test(t)) return null;
  try {
    const v = JSON.parse(t);
    return {
      type: "json",
      label: "JSON",
      toolKey: "json-formatter",
      confidence: 0.98,
      preview: describeJson(v),
    };
  } catch {
    return null;
  }
};

const detectJsonLd = (t: string): TDetection | null => {
  const m = t.match(
    /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i
  );
  if (!m) return null;
  const body = m[1].trim();
  try {
    const v = JSON.parse(body) as Record<string, unknown>;
    const kind = !Array.isArray(v) && typeof v["@type"] === "string" ? ` (${v["@type"]})` : "";
    return {
      type: "json-ld",
      label: "JSON-LD",
      toolKey: "json-formatter",
      confidence: 0.96,
      preview: `JSON-LD structured data${kind} inside a script tag`,
      input: body,
    };
  } catch {
    return null;
  }
};

const detectJwt = (t: string): TDetection | null => {
  if (!/^eyJ[\w-]+\.[\w-]+\.[\w-]*$/.test(t)) return null;
  const [h, p] = t.split(".");
  const hb = decodeB64Bytes(h);
  const pb = decodeB64Bytes(p);
  if (!hb || !pb) return null;
  try {
    const header = JSON.parse(decodeUtf8(hb) ?? "") as Record<string, unknown>;
    JSON.parse(decodeUtf8(pb) ?? "");
    return {
      type: "jwt",
      label: "JWT",
      toolKey: "jwt-decoder",
      confidence: 0.99,
      preview: `JSON Web Token${typeof header.alg === "string" ? `, algorithm ${header.alg}` : ""}`,
    };
  } catch {
    return null;
  }
};

const detectXmlHtml = (t: string): TDetection[] => {
  if (!/^</.test(t) || !/>$/.test(t)) return [];
  const isHtml =
    !/^<\?xml/i.test(t) &&
    /^\s*<!doctype html|<(html|head|body|div|span|p|script|meta|link|ul|li|table|h[1-6]|img)\b/i.test(t);
  const valid = XMLValidator.validate(t) === true;
  if (valid && !isHtml) {
    const root = t.match(/<([A-Za-z_][\w:.-]*)/)?.[1] ?? "?";
    return [
      {
        type: "xml",
        label: "XML",
        toolKey: "xml-formatter",
        confidence: 0.93,
        preview: `Well-formed XML, root element <${root}>`,
      },
    ];
  }
  if (isHtml) {
    return [
      {
        type: "html",
        label: "HTML",
        toolKey: "xml-formatter",
        confidence: valid ? 0.85 : 0.7,
        preview: valid
          ? "HTML markup that is also well-formed XML"
          : "HTML markup (the XML formatter may need well-formed tags)",
      },
    ];
  }
  return [];
};

const detectBase64 = (t: string): TDetection | null => {
  if (t.length < 8 || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(t)) return null;
  if (/^[0-9a-fA-F]+$/.test(t) || /^\d+$/.test(t)) return null;
  if (t.replace(/=+$/, "").length % 4 === 1) return null;
  if (!/[=0-9+/_-]|[A-Z].*[a-z]|[a-z].*[A-Z]/.test(t)) return null;
  const bytes = decodeB64Bytes(t);
  if (!bytes || !bytes.length) return null;
  const text = decodeUtf8(bytes);
  if (text === null || printableRatio(text) < 0.95) return null;
  const confidence = t.length % 4 === 0 || t.endsWith("=") ? 0.78 : 0.6;
  return {
    type: "base64",
    label: "Base64",
    toolKey: "base64",
    confidence,
    preview: `Decodes to text: "${truncate(text, 60)}"`,
  };
};

const detectUrl = (t: string): TDetection[] => {
  const out: TDetection[] = [];
  if (/%[0-9A-Fa-f]{2}/.test(t) && !/\s/.test(t.replace(/\n/g, "")) ) {
    let decoded = "";
    try {
      decoded = decodeURIComponent(t);
    } catch {
      decoded = "";
    }
    if (decoded && decoded !== t) {
      out.push({
        type: "url-encoded",
        label: "Percent-encoded",
        toolKey: "url-encoder",
        confidence: 0.82,
        preview: `Decodes to: "${truncate(decoded, 70)}"`,
      });
    }
  }
  if (/^https?:\/\/[^\s]+$/i.test(t)) {
    let hasQuery = false;
    let host = "";
    try {
      const u = new URL(t);
      hasQuery = u.search.length > 1;
      host = u.host;
    } catch {
      return out;
    }
    out.push({
      type: "url",
      label: "URL",
      toolKey: "url-encoder",
      confidence: hasQuery ? 0.86 : 0.7,
      preview: hasQuery
        ? `URL on ${host} with query parameters, can be parsed or encoded`
        : `URL on ${host}`,
    });
  }
  return out;
};

const detectTime = (t: string): TDetection[] => {
  const out: TDetection[] = [];
  if (/^\d{10}$|^\d{13}$/.test(t)) {
    const ms = t.length === 13 ? Number(t) : Number(t) * 1000;
    const d = new Date(ms);
    const y = d.getUTCFullYear();
    if (y >= 2000 && y <= 2100) {
      out.push({
        type: "timestamp",
        label: "Unix timestamp",
        toolKey: "timestamp-converter",
        confidence: 0.85,
        preview: `${t.length === 13 ? "Milliseconds" : "Seconds"} since epoch = ${d.toISOString()}`,
      });
    }
  }
  if (
    /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/.test(t)
  ) {
    const d = new Date(t.replace(" ", "T"));
    if (!Number.isNaN(d.getTime())) {
      out.push({
        type: "iso-date",
        label: "ISO date",
        toolKey: "timestamp-converter",
        confidence: 0.85,
        preview: `Date/time, Unix ${Math.floor(d.getTime() / 1000)}`,
      });
    }
  }
  return out;
};

const detectIds = (t: string): TDetection | null => {
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t)) {
    const v = t[14];
    return {
      type: "uuid",
      label: "UUID",
      toolKey: "uuid-generator",
      confidence: 0.98,
      preview: `UUID${/[1-8]/.test(v) ? ` version ${v}` : ""}`,
    };
  }
  if (/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i.test(t) && /[A-Za-z]/.test(t)) {
    return {
      type: "ulid",
      label: "ULID",
      toolKey: "uuid-generator",
      confidence: 0.88,
      preview: "ULID (26 characters, time-sortable)",
    };
  }
  return null;
};

const detectHash = (t: string): TDetection | null => {
  if (!/^[0-9a-fA-F]+$/.test(t)) return null;
  if (/^\d+$/.test(t)) return null;
  const names: Record<number, string> = {
    32: "MD5",
    40: "SHA-1",
    64: "SHA-256",
    128: "SHA-512",
  };
  const name = names[t.length];
  if (!name) return null;
  return {
    type: "hash",
    label: "Hash",
    toolKey: "hash-generator",
    confidence: 0.84,
    preview: `${t.length} hex characters, looks like ${name}`,
  };
};

const detectSql = (t: string): TDetection | null => {
  const head = t.replace(/^(--[^\n]*\n|\/\*[\s\S]*?\*\/|\s)+/, "");
  const m = head.match(/^(select|insert|update|delete|create|alter|drop|with|merge|truncate)\b/i);
  if (!m) return null;
  const kw = m[1].toLowerCase();
  const rest = head.toLowerCase();
  const ok =
    (kw === "select" && /\bfrom\b|\bas\b|^select\s+[\w*]/.test(rest) && (/\bfrom\b/.test(rest) || /;\s*$/.test(rest))) ||
    (kw === "insert" && /\binto\b/.test(rest)) ||
    (kw === "update" && /\bset\b/.test(rest)) ||
    (kw === "delete" && /\bfrom\b/.test(rest)) ||
    (/^(create|alter|drop|truncate)$/.test(kw) && /\b(table|index|view|database|schema|column)\b/.test(rest)) ||
    (kw === "with" && /\bselect\b/.test(rest)) ||
    (kw === "merge" && /\binto\b/.test(rest));
  if (!ok) return null;
  return {
    type: "sql",
    label: "SQL",
    toolKey: "sql-formatter",
    confidence: 0.82,
    preview: `${kw.toUpperCase()} statement`,
  };
};

const detectCurl = (t: string): TDetection | null => {
  if (!/^curl(\s|$)/i.test(t)) return null;
  const url = t.match(/https?:\/\/[^\s'"\\]+/)?.[0];
  return {
    type: "curl",
    label: "cURL command",
    toolKey: "curl-converter",
    confidence: 0.97,
    preview: url ? `cURL request to ${truncate(url, 60)}` : "cURL command",
  };
};

const detectCsv = (t: string): TDetection | null => {
  const lines = t.split(/\r?\n/).filter((l) => l.trim().length);
  if (lines.length < 2) return null;
  const sample = lines.slice(0, 20);
  const delims: [string, string][] = [
    ["\t", "TSV"],
    [",", "CSV"],
    [";", "CSV (semicolon)"],
    ["|", "CSV (pipe)"],
  ];
  for (const [d, label] of delims) {
    const counts = sample.map((l) => l.split(d).length - 1);
    const first = counts[0];
    if (first < 1) continue;
    const consistent = counts.filter((c) => c === first).length / counts.length;
    if (consistent >= 0.8) {
      return {
        type: "csv",
        label,
        toolKey: "csv-viewer",
        fullView: true,
        confidence: 0.66 + Math.min(first, 4) * 0.02,
        preview: `${plural(lines.length, "row")}, ${plural(first + 1, "column")} (opens in the full-page CSV viewer)`,
      };
    }
  }
  return null;
};

const detectColor = (t: string): TDetection | null => {
  const isHex = /^#?([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(t);
  const isFn = /^(rgba?|hsla?)\(\s*[^)]+\)$/i.test(t);
  if (!isHex && !isFn) return null;
  // A bare 6 or 8 digit hex without # that is purely numeric is more likely a number.
  if (isHex && !t.startsWith("#") && (/^\d+$/.test(t) || t.length !== 6)) return null;
  const c = colord(t.startsWith("#") || !isHex ? t : `#${t}`);
  if (!c.isValid()) return null;
  return {
    type: "color",
    label: "Colour",
    toolKey: null,
    confidence: t.startsWith("#") || isFn ? 0.92 : 0.45,
    preview: "CSS colour value",
    color: { hex: c.toHex(), rgb: c.toRgbString(), hsl: c.toHslString() },
  };
};

const detectYaml = (t: string): TDetection | null => {
  const lines = t.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("#"));
  if (!lines.length) return null;
  const kv = lines.filter((l) => /^\s*(-\s+)?[\w."'/-][^:]*:(\s|$)/.test(l)).length;
  const list = lines.filter((l) => /^\s*-\s+\S/.test(l)).length;
  const structured = kv >= 2 || list >= 2 || (lines.length === 1 && kv === 1 && /:\s+\S/.test(lines[0]) && !/^\w+:\/\//.test(lines[0]));
  if (!structured) return null;
  if (/^[<{[]/.test(t.trim())) return null;
  try {
    const v = parseYaml(t);
    if (v === null || typeof v !== "object") return null;
    return {
      type: "yaml",
      label: "YAML",
      toolKey: "yaml-formatter",
      confidence: lines.length > 1 ? 0.62 : 0.5,
      preview: Array.isArray(v)
        ? `YAML list with ${plural(v.length, "item")}`
        : `YAML mapping with ${plural(Object.keys(v).length, "key")}`,
    };
  } catch {
    return null;
  }
};

/** Detect every plausible format of `input`, best match first. */
export const detect = (input: string): TDetection[] => {
  const t = input.slice(0, MAX_ANALYSE).trim();
  if (!t) return [];
  const results: TDetection[] = [];
  const push = (d: TDetection | null) => d && results.push(d);

  const json = detectJson(t);
  push(json);
  push(detectJsonLd(t));
  push(detectJwt(t));
  detectXmlHtml(t).forEach(push);
  const single = !/\s/.test(t);
  if (single) {
    detectTime(t).forEach(push);
    push(detectIds(t));
    push(detectHash(t));
    push(detectBase64(t));
  } else {
    detectTime(t).forEach(push);
  }
  detectUrl(t).forEach(push);
  push(detectCurl(t));
  push(detectSql(t));
  push(detectColor(t));
  if (!json) {
    push(detectYaml(t));
  }
  push(detectCsv(t));

  return results.sort((a, b) => b.confidence - a.confidence);
};

/** Best single guess, or null when nothing matches. */
export const detectBest = (input: string): TDetection | null => detect(input)[0] ?? null;
