import { parse as shellParse } from "shell-quote";

export type TFormField = { name: string; value: string; file?: boolean };

export type TCurlRequest = {
  url: string;
  method: string;
  /** Ordered, case preserved. Later duplicates override earlier ones in generators. */
  headers: [string, string][];
  /** Raw body text (already joined and encoded), if any. */
  body?: string;
  /** Multipart fields from -F. */
  form?: TFormField[];
  auth?: { user: string; password: string };
  insecure: boolean;
  followRedirects: boolean;
  compressed: boolean;
  warnings: string[];
};

/** Flags that consume a value but have no effect on the generated request. */
const IGNORED_WITH_VALUE = new Set([
  "-o", "--output", "-m", "--max-time", "--connect-timeout", "--retry", "-x", "--proxy",
  "--cacert", "--cert", "-E", "--key", "--resolve", "-w", "--write-out", "--limit-rate",
  "--max-redirs", "-T", "--upload-file", "-c", "--cookie-jar", "-D", "--dump-header",
  "--proxy-user", "-U", "--interface", "--retry-delay", "--retry-max-time", "-K", "--config",
  "--http-version", "--tlsv1.2", "--user-agent-ignore", "-y", "--speed-time", "-Y", "--speed-limit",
  "--keepalive-time", "--dns-servers", "--unix-socket", "--cert-type", "--pass", "--capath",
]);

/** Flags that take no value and are safe to ignore. */
const IGNORED_BOOL = new Set([
  "-s", "--silent", "-S", "--show-error", "-v", "--verbose", "-i", "--include", "-f", "--fail",
  "-#", "--progress-bar", "-O", "--remote-name", "-g", "--globoff", "--http1.1", "--http2",
  "--http1.0", "-0", "-1", "-2", "-3", "-4", "-6", "--ipv4", "--ipv6", "--no-keepalive",
  "-N", "--no-buffer", "--tcp-nodelay", "--fail-with-body", "--raw", "--path-as-is",
  "--tr-encoding", "--no-progress-meter", "--netrc", "-n", "--post301", "--post302", "--post303",
  "--tlsv1.2", "--tlsv1.3", "--tlsv1.0", "--tlsv1.1", "-q", "--disable", "--styled-output", "--location-trusted",
  "--anyauth", "--basic", "--digest", "--ntlm", "--negotiate",
]);

const SHORT_WITH_VALUE = "XHdFubAeomxTcDwUKEyY";

const ANSI_C_ESCAPES: Record<string, string> = {
  n: "\n", t: "\t", r: "\r", a: "\x07", b: "\b", f: "\f", v: "\v", e: "\x1b", "\\": "\\", "'": "'", '"': '"', "?": "?",
};

const decodeAnsiC = (s: string): string =>
  s.replace(
    /\\(x[0-9a-fA-F]{1,2}|u[0-9a-fA-F]{1,4}|U[0-9a-fA-F]{1,8}|[0-7]{1,3}|[\s\S])/g,
    (_m, e: string) => {
      if (e[0] === "x" && e.length > 1) return String.fromCharCode(parseInt(e.slice(1), 16));
      if (e[0] === "u" && e.length > 1) return String.fromCharCode(parseInt(e.slice(1), 16));
      if (e[0] === "U" && e.length > 1) return String.fromCodePoint(parseInt(e.slice(1), 16));
      if (/^[0-7]+$/.test(e)) return String.fromCharCode(parseInt(e, 8));
      return ANSI_C_ESCAPES[e] ?? `\\${e}`;
    }
  );

/** Re-quotes $'...' strings as plain single-quoted strings, which shell-quote understands. */
const normaliseAnsiC = (cmd: string): string =>
  cmd.replace(/\$'((?:\\[\s\S]|[^'\\])*)'/g, (_m, body: string) => {
    const decoded = decodeAnsiC(body);
    return `'${decoded.replace(/'/g, `'\\''`)}'`;
  });

/** Splits a command into words. Stops at the first shell operator (pipe, redirect, etc.). */
export const tokenizeCurl = (input: string): { words: string[]; stoppedAt?: string } => {
  const cleaned = normaliseAnsiC(
    input
      .replace(/\\\r?\n/g, " ") // bash line continuation
      .replace(/\^\r?\n/g, " ") // cmd.exe line continuation
      .replace(/`\r?\n/g, " ") // PowerShell line continuation
      .trim()
  );
  const parsed = shellParse(cleaned, (key) => `$${key}`);
  const words: string[] = [];
  let stoppedAt: string | undefined;
  for (const p of parsed) {
    if (typeof p === "string") words.push(p);
    else if ("pattern" in p) words.push(p.pattern);
    else if ("comment" in p) break;
    else if ("op" in p) {
      stoppedAt = p.op;
      break;
    }
  }
  return { words, stoppedAt };
};

const encodeForm = (s: string) =>
  encodeURIComponent(s).replace(/%20/g, "+").replace(/[!'()*~]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

const urlencodeData = (arg: string, warnings: string[]): string => {
  if (arg.includes("@") && !arg.startsWith("=") && /^[^=]*@/.test(arg)) {
    warnings.push(`--data-urlencode "${arg}" reads from a file; the file content is not available here.`);
    return arg;
  }
  const eq = arg.indexOf("=");
  if (eq === -1) return encodeForm(arg);
  const name = arg.slice(0, eq);
  const value = encodeForm(arg.slice(eq + 1));
  return name ? `${name}=${value}` : value;
};

export const parseCurl = (input: string): { ok: true; request: TCurlRequest } | { ok: false; error: string } => {
  if (!input.trim()) return { ok: false, error: "" };
  let tokens: { words: string[]; stoppedAt?: string };
  try {
    tokens = tokenizeCurl(input);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not read the command." };
  }
  const words = tokens.words;
  if (!words.length) return { ok: false, error: "No command found." };
  // Allow a leading "$" or "sudo".
  let start = 0;
  while (start < words.length && words[start] !== "curl" && /^(\$|sudo|>)$/.test(words[start])) start++;
  if (words[start] !== "curl") {
    return { ok: false, error: 'The command should start with "curl".' };
  }

  const warnings: string[] = [];
  if (tokens.stoppedAt) {
    warnings.push(`Ignored everything after the shell operator "${tokens.stoppedAt}".`);
  }

  let url = "";
  let explicitMethod = "";
  let head = false;
  let getMode = false;
  const headers: [string, string][] = [];
  const dataParts: string[] = [];
  let jsonBody: string | undefined;
  const form: TFormField[] = [];
  let auth: TCurlRequest["auth"];
  let cookie = "";
  let insecure = false;
  let followRedirects = false;
  let compressed = false;

  const setHeaderIfMissing = (name: string, value: string) => {
    if (!headers.some(([n]) => n.toLowerCase() === name.toLowerCase())) headers.push([name, value]);
  };

  const apply = (flag: string, value: string | undefined) => {
    switch (flag) {
      case "-X": case "--request": explicitMethod = (value ?? "").toUpperCase(); break;
      case "-H": case "--header": {
        const v = value ?? "";
        const i = v.indexOf(":");
        if (i > 0) headers.push([v.slice(0, i).trim(), v.slice(i + 1).trim()]);
        else if (v.endsWith(";")) headers.push([v.slice(0, -1).trim(), ""]);
        else warnings.push(`Header "${v}" has no colon and was ignored.`);
        break;
      }
      case "-d": case "--data": case "--data-ascii": case "--data-binary": case "--data-raw": {
        const v = value ?? "";
        if (flag !== "--data-raw" && v.startsWith("@")) {
          warnings.push(`${flag} ${v} reads a file; replace the placeholder with the file content.`);
        }
        dataParts.push(v);
        break;
      }
      case "--data-urlencode": dataParts.push(urlencodeData(value ?? "", warnings)); break;
      case "--json": jsonBody = jsonBody === undefined ? (value ?? "") : jsonBody + (value ?? ""); break;
      case "-F": case "--form": case "--form-string": {
        const v = value ?? "";
        const eq = v.indexOf("=");
        if (eq === -1) { warnings.push(`Form field "${v}" has no "=" and was ignored.`); break; }
        const name = v.slice(0, eq);
        let val = v.slice(eq + 1);
        const isFile = flag !== "--form-string" && (val.startsWith("@") || val.startsWith("<"));
        if (isFile) val = val.slice(1);
        val = val.replace(/;(type|filename|headers)=.*$/i, "");
        form.push({ name, value: val, file: isFile });
        break;
      }
      case "-u": case "--user": {
        const v = value ?? "";
        const i = v.indexOf(":");
        auth = i === -1 ? { user: v, password: "" } : { user: v.slice(0, i), password: v.slice(i + 1) };
        break;
      }
      case "-b": case "--cookie":
        if ((value ?? "").includes("=")) cookie = cookie ? `${cookie}; ${value}` : (value ?? "");
        else warnings.push(`Cookie file "${value}" cannot be read; only inline cookies (name=value) are supported.`);
        break;
      case "-A": case "--user-agent": headers.push(["User-Agent", value ?? ""]); break;
      case "-e": case "--referer": headers.push(["Referer", (value ?? "").replace(/;auto$/, "")]); break;
      case "-r": case "--range": headers.push(["Range", `bytes=${value ?? ""}`]); break;
      case "-G": case "--get": getMode = true; break;
      case "-I": case "--head": head = true; break;
      case "--compressed": compressed = true; break;
      case "-L": case "--location": followRedirects = true; break;
      case "-k": case "--insecure": insecure = true; break;
      case "--url": url = value ?? ""; break;
      default:
        if (IGNORED_WITH_VALUE.has(flag) || IGNORED_BOOL.has(flag)) break;
        warnings.push(`Unsupported option ${flag} was ignored.`);
    }
  };

  const takesValue = (flag: string) =>
    ["-X", "--request", "-H", "--header", "-d", "--data", "--data-ascii", "--data-binary", "--data-raw",
      "--data-urlencode", "--json", "-F", "--form", "--form-string", "-u", "--user", "-b", "--cookie",
      "-A", "--user-agent", "-e", "--referer", "-r", "--range", "--url"].includes(flag) || IGNORED_WITH_VALUE.has(flag);

  for (let i = start + 1; i < words.length; i++) {
    const w = words[i];
    if (w === "--") continue;
    if (w.startsWith("--")) {
      const eq = w.indexOf("=");
      const flag = eq === -1 ? w : w.slice(0, eq);
      if (eq !== -1) apply(flag, w.slice(eq + 1));
      else if (takesValue(flag)) apply(flag, words[++i]);
      else apply(flag, undefined);
    } else if (w.startsWith("-") && w.length > 1) {
      // Combined short flags, e.g. -sSLk or -XPOST or -H'A: b'
      for (let c = 1; c < w.length; c++) {
        const f = `-${w[c]}`;
        if (SHORT_WITH_VALUE.includes(w[c])) {
          const rest = w.slice(c + 1);
          apply(f, rest !== "" ? rest : words[++i]);
          break;
        }
        apply(f, undefined);
      }
    } else if (!url) {
      url = w;
    } else {
      warnings.push(`Extra argument "${w}" was ignored (only one URL is supported).`);
    }
  }

  if (!url) return { ok: false, error: "No URL found in the command." };
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(url)) url = `http://${url}`;

  let body: string | undefined;
  const hasForm = form.length > 0;
  if (jsonBody !== undefined) {
    if (dataParts.length) warnings.push("Both --json and -d were given; only --json was used.");
    body = jsonBody;
    setHeaderIfMissing("Content-Type", "application/json");
    setHeaderIfMissing("Accept", "application/json");
  } else if (dataParts.length) {
    body = dataParts.join("&");
  }

  if (getMode && body !== undefined) {
    url += (url.includes("?") ? "&" : "?") + body;
    body = undefined;
  }
  if (hasForm && body !== undefined) {
    warnings.push("Both -F and -d were given; the form fields take precedence.");
    body = undefined;
  }

  if (cookie) headers.push(["Cookie", cookie]);

  let method = explicitMethod;
  if (!method) {
    method = head ? "HEAD" : body !== undefined || hasForm ? "POST" : "GET";
  }

  if (body !== undefined && jsonBody === undefined) {
    setHeaderIfMissing("Content-Type", "application/x-www-form-urlencoded");
  }

  return {
    ok: true,
    request: {
      url, method, headers, body, form: hasForm ? form : undefined, auth,
      insecure, followRedirects, compressed, warnings,
    },
  };
};

/** Returns pretty JSON text when the body is a JSON object/array, otherwise null. */
export const tryParseJson = (body: string | undefined): unknown | null => {
  if (!body) return null;
  const t = body.trim();
  if (!(t.startsWith("{") || t.startsWith("["))) return null;
  try {
    return JSON.parse(t);
  } catch {
    return null;
  }
};

export const headerValue = (req: TCurlRequest, name: string): string | undefined => {
  let found: string | undefined;
  for (const [n, v] of req.headers) if (n.toLowerCase() === name.toLowerCase()) found = v;
  return found;
};

/** Headers deduplicated case-insensitively, last value wins, order of first appearance kept. */
export const uniqueHeaders = (req: TCurlRequest): [string, string][] => {
  const map = new Map<string, [string, string]>();
  for (const [n, v] of req.headers) map.set(n.toLowerCase(), [map.get(n.toLowerCase())?.[0] ?? n, v]);
  return [...map.values()];
};
