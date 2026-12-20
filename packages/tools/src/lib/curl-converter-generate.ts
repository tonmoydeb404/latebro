import { headerValue, tryParseJson, uniqueHeaders, type TCurlRequest } from "./curl-converter-parse";

export type TTarget = "fetch" | "axios" | "node" | "python" | "php" | "go" | "json";

export const TARGETS: { id: TTarget; label: string; ext: string }[] = [
  { id: "fetch", label: "JavaScript (fetch)", ext: "js" },
  { id: "axios", label: "JavaScript (axios)", ext: "js" },
  { id: "node", label: "Node.js (fetch)", ext: "mjs" },
  { id: "python", label: "Python (requests)", ext: "py" },
  { id: "php", label: "PHP (cURL)", ext: "php" },
  { id: "go", label: "Go (net/http)", ext: "go" },
  { id: "json", label: "JSON (parsed request)", ext: "json" },
];

const q = (s: string) => JSON.stringify(s); // valid double-quoted literal in JS, Python and Go
const phpQ = (s: string) => `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
const indent = (text: string, pad: string) =>
  text.split("\n").map((l, i) => (i === 0 ? l : pad + l)).join("\n");

const jsonLiteral = (v: unknown, pad = "") => indent(JSON.stringify(v, null, 2), pad);

const basicToken = (a: NonNullable<TCurlRequest["auth"]>) => `${a.user}:${a.password}`;

/** Same data as the request but as a plain, easy to read object. */
const toNormalised = (r: TCurlRequest) => {
  const json = tryParseJson(r.body);
  const out: Record<string, unknown> = { method: r.method, url: r.url };
  const hs = uniqueHeaders(r);
  if (hs.length) out.headers = Object.fromEntries(hs);
  if (r.auth) out.basicAuth = { username: r.auth.user, password: r.auth.password };
  if (json !== null) out.body = json;
  else if (r.body !== undefined) out.body = r.body;
  if (r.form) out.form = r.form.map((f) => ({ name: f.name, [f.file ? "file" : "value"]: f.value }));
  if (r.followRedirects) out.followRedirects = true;
  if (r.insecure) out.insecure = true;
  if (r.compressed) out.compressed = true;
  return out;
};

const jsHeaders = (r: TCurlRequest): string => {
  const hs = [...uniqueHeaders(r)];
  // multipart must set its own boundary
  const filtered = r.form ? hs.filter(([n]) => n.toLowerCase() !== "content-type") : hs;
  if (!filtered.length) return "";
  return `  headers: {\n${filtered.map(([n, v]) => `    ${q(n)}: ${q(v)},`).join("\n")}\n  },\n`;
};

const jsFormBlock = (r: TCurlRequest, node: boolean): string => {
  const lines = ["const form = new FormData();"];
  for (const f of r.form ?? []) {
    if (f.file) {
      lines.push(
        node
          ? `form.append(${q(f.name)}, await openAsBlob(${q(f.value)}), ${q(f.value.split(/[\\/]/).pop() ?? f.value)});`
          : `form.append(${q(f.name)}, fileInput.files[0]); // file: ${f.value}`
      );
    } else lines.push(`form.append(${q(f.name)}, ${q(f.value)});`);
  }
  return lines.join("\n") + "\n\n";
};

const jsBody = (r: TCurlRequest): string => {
  if (r.form) return "  body: form,\n";
  if (r.body === undefined) return "";
  const json = tryParseJson(r.body);
  const ct = (headerValue(r, "content-type") ?? "").toLowerCase();
  if (json !== null && ct.includes("json")) return `  body: JSON.stringify(${jsonLiteral(json, "  ")}),\n`;
  return `  body: ${q(r.body)},\n`;
};

const genFetch = (r: TCurlRequest, node: boolean): string => {
  let headers = jsHeaders(r);
  if (r.auth) {
    const tok = node
      ? `Buffer.from(${q(basicToken(r.auth))}).toString("base64")`
      : `btoa(${q(basicToken(r.auth))})`;
    const line = `    "Authorization": "Basic " + ${tok},\n`;
    headers = headers
      ? headers.replace("  headers: {\n", `  headers: {\n${line}`)
      : `  headers: {\n${line}  },\n`;
  }
  const notes: string[] = [];
  if (r.insecure) notes.push(node ? "// -k: run with NODE_TLS_REJECT_UNAUTHORIZED=0 to skip certificate checks." : "// -k: browsers cannot skip certificate validation.");
  if (!node && headerValue(r, "cookie")) notes.push("// Browsers do not allow setting the Cookie header; use credentials: \"include\" instead.");
  if (r.compressed) notes.push("// --compressed: fetch decompresses responses automatically.");
  const parts: string[] = [];
  if (node && r.form?.some((f) => f.file)) parts.push('import { openAsBlob } from "node:fs";\n\n');
  if (notes.length) parts.push(notes.join("\n") + "\n");
  if (r.form) parts.push(jsFormBlock(r, node));
  const method = `  method: ${q(r.method)},\n`;
  parts.push(
    `const response = await fetch(${q(r.url)}, {\n${method}${headers}${jsBody(r)}${r.followRedirects ? "" : ""}});\n`
  );
  const ct = (headerValue(r, "accept") ?? "").toLowerCase();
  parts.push(
    ct.includes("json")
      ? "\nif (!response.ok) throw new Error(`HTTP ${response.status}`);\nconst data = await response.json();\nconsole.log(data);\n"
      : "\nif (!response.ok) throw new Error(`HTTP ${response.status}`);\nconst data = await response.text();\nconsole.log(data);\n"
  );
  return parts.join("");
};

const genAxios = (r: TCurlRequest): string => {
  const json = tryParseJson(r.body);
  const ct = (headerValue(r, "content-type") ?? "").toLowerCase();
  const lines: string[] = [];
  lines.push(`  method: ${q(r.method.toLowerCase())},`);
  lines.push(`  url: ${q(r.url)},`);
  const hs = (r.form ? uniqueHeaders(r).filter(([n]) => n.toLowerCase() !== "content-type") : uniqueHeaders(r));
  if (hs.length) lines.push(`  headers: {\n${hs.map(([n, v]) => `    ${q(n)}: ${q(v)},`).join("\n")}\n  },`);
  if (r.auth) lines.push(`  auth: { username: ${q(r.auth.user)}, password: ${q(r.auth.password)} },`);
  if (r.form) lines.push("  data: form,");
  else if (r.body !== undefined) {
    lines.push(json !== null && ct.includes("json") ? `  data: ${jsonLiteral(json, "  ")},` : `  data: ${q(r.body)},`);
  }
  if (r.insecure) lines.push("  httpsAgent: new https.Agent({ rejectUnauthorized: false }),");
  const pre: string[] = [];
  const imp = [`import axios from "axios";`];
  if (r.insecure) imp.push(`import https from "node:https";`);
  if (r.form?.some((f) => f.file)) imp.push(`import { createReadStream } from "node:fs";`);
  if (r.form) {
    pre.push("const form = new FormData();");
    for (const f of r.form) {
      pre.push(f.file ? `form.append(${q(f.name)}, createReadStream(${q(f.value)}));` : `form.append(${q(f.name)}, ${q(f.value)});`);
    }
  }
  return `${imp.join("\n")}\n\n${pre.length ? pre.join("\n") + "\n\n" : ""}const response = await axios({\n${lines.join("\n")}\n});\nconsole.log(response.data);\n`;
};

// ---- Python ----

const pyLiteral = (v: unknown, level = 0): string => {
  const pad = "    ".repeat(level + 1);
  const end = "    ".repeat(level);
  if (v === null) return "None";
  if (v === true) return "True";
  if (v === false) return "False";
  if (typeof v === "number") return String(v);
  if (typeof v === "string") return q(v);
  if (Array.isArray(v)) {
    if (!v.length) return "[]";
    return `[\n${v.map((x) => pad + pyLiteral(x, level + 1)).join(",\n")},\n${end}]`;
  }
  const entries = Object.entries(v as Record<string, unknown>);
  if (!entries.length) return "{}";
  return `{\n${entries.map(([k, x]) => `${pad}${q(k)}: ${pyLiteral(x, level + 1)}`).join(",\n")},\n${end}}`;
};

const genPython = (r: TCurlRequest): string => {
  const json = tryParseJson(r.body);
  const ct = (headerValue(r, "content-type") ?? "").toLowerCase();
  const hs = r.form ? uniqueHeaders(r).filter(([n]) => n.toLowerCase() !== "content-type") : uniqueHeaders(r);
  const out: string[] = ["import requests", ""];
  if (hs.length) out.push(`headers = {\n${hs.map(([n, v]) => `    ${q(n)}: ${q(v)},`).join("\n")}\n}\n`);
  const args: string[] = [q(r.url)];
  if (hs.length) args.push("headers=headers");
  if (r.form) {
    out.push(
      `files = {\n${r.form
        .map((f) => (f.file ? `    ${q(f.name)}: open(${q(f.value)}, "rb"),` : `    ${q(f.name)}: (None, ${q(f.value)}),`))
        .join("\n")}\n}\n`
    );
    args.push("files=files");
  } else if (r.body !== undefined) {
    if (json !== null && ct.includes("json")) {
      out.push(`payload = ${pyLiteral(json)}\n`);
      args.push("json=payload");
    } else {
      out.push(`data = ${q(r.body)}\n`);
      args.push("data=data");
    }
  }
  if (r.auth) args.push(`auth=(${q(r.auth.user)}, ${q(r.auth.password)})`);
  if (r.insecure) args.push("verify=False");
  const fn = ["get", "post", "put", "patch", "delete", "head", "options"].includes(r.method.toLowerCase())
    ? `requests.${r.method.toLowerCase()}(${args.join(", ")})`
    : `requests.request(${q(r.method)}, ${args.join(", ")})`;
  out.push(`response = ${fn}`);
  out.push("print(response.status_code)", "print(response.text)", "");
  if (r.compressed) out.splice(1, 0, "# --compressed: requests handles gzip/deflate automatically.");
  return out.join("\n");
};

// ---- PHP ----

const genPhp = (r: TCurlRequest): string => {
  const hs = r.form ? uniqueHeaders(r).filter(([n]) => n.toLowerCase() !== "content-type") : uniqueHeaders(r);
  const opts: string[] = [
    `    CURLOPT_URL => ${phpQ(r.url)},`,
    "    CURLOPT_RETURNTRANSFER => true,",
    `    CURLOPT_CUSTOMREQUEST => ${phpQ(r.method)},`,
  ];
  if (r.method === "HEAD") opts.push("    CURLOPT_NOBODY => true,");
  if (r.followRedirects) opts.push("    CURLOPT_FOLLOWLOCATION => true,");
  if (r.compressed) opts.push('    CURLOPT_ENCODING => "",');
  if (r.insecure) opts.push("    CURLOPT_SSL_VERIFYPEER => false,", "    CURLOPT_SSL_VERIFYHOST => 0,");
  if (r.auth) opts.push(`    CURLOPT_USERPWD => ${phpQ(basicToken(r.auth))},`);
  if (hs.length) {
    opts.push(`    CURLOPT_HTTPHEADER => [\n${hs.map(([n, v]) => `        ${phpQ(`${n}: ${v}`)},`).join("\n")}\n    ],`);
  }
  if (r.form) {
    opts.push(
      `    CURLOPT_POSTFIELDS => [\n${r.form
        .map((f) => (f.file ? `        ${phpQ(f.name)} => new CURLFile(${phpQ(f.value)}),` : `        ${phpQ(f.name)} => ${phpQ(f.value)},`))
        .join("\n")}\n    ],`
    );
  } else if (r.body !== undefined) {
    opts.push(`    CURLOPT_POSTFIELDS => ${phpQ(r.body)},`);
  }
  return `<?php\n\n$ch = curl_init();\ncurl_setopt_array($ch, [\n${opts.join("\n")}\n]);\n\n$response = curl_exec($ch);\nif ($response === false) {\n    echo 'cURL error: ' . curl_error($ch);\n} else {\n    echo $response;\n}\ncurl_close($ch);\n`;
};

// ---- Go ----

const genGo = (r: TCurlRequest): string => {
  const imports = new Set(["fmt", "io", "net/http"]);
  const body: string[] = [];
  let reader = "nil";
  const json = tryParseJson(r.body);
  const hs = r.form ? uniqueHeaders(r).filter(([n]) => n.toLowerCase() !== "content-type") : uniqueHeaders(r);
  if (r.form) {
    imports.add("bytes").add("mime/multipart");
    body.push("\tvar buf bytes.Buffer", "\twriter := multipart.NewWriter(&buf)");
    for (const f of r.form) {
      if (f.file) {
        imports.add("os").add("log");
        body.push(
          "\t{",
          `\t\tfile, err := os.Open(${q(f.value)})`,
          "\t\tif err != nil {\n\t\t\tlog.Fatal(err)\n\t\t}",
          "\t\tdefer file.Close()",
          `\t\tpart, err := writer.CreateFormFile(${q(f.name)}, ${q(f.value.split(/[\\/]/).pop() ?? f.value)})`,
          "\t\tif err != nil {\n\t\t\tlog.Fatal(err)\n\t\t}",
          "\t\tio.Copy(part, file)",
          "\t}"
        );
      } else body.push(`\twriter.WriteField(${q(f.name)}, ${q(f.value)})`);
    }
    body.push("\twriter.Close()", "");
    reader = "&buf";
  } else if (r.body !== undefined) {
    imports.add("strings");
    const text = json !== null && /json/i.test(headerValue(r, "content-type") ?? "") ? JSON.stringify(json, null, 2) : r.body;
    body.push(text.includes("`") ? `\tpayload := strings.NewReader(${q(text)})` : `\tpayload := strings.NewReader(\`${text}\`)`, "");
    reader = "payload";
  }
  let client = "http.DefaultClient";
  const clientLines: string[] = [];
  if (r.insecure) {
    imports.add("crypto/tls");
    clientLines.push(
      "\tclient := &http.Client{Transport: &http.Transport{TLSClientConfig: &tls.Config{InsecureSkipVerify: true}}}"
    );
    client = "client";
  }
  const reqLines = [
    `\treq, err := http.NewRequest(${q(r.method)}, ${q(r.url)}, ${reader})`,
    "\tif err != nil {\n\t\tfmt.Println(err)\n\t\treturn\n\t}",
    ...hs.map(([n, v]) => `\treq.Header.Set(${q(n)}, ${q(v)})`),
    ...(r.form ? ["\treq.Header.Set(\"Content-Type\", writer.FormDataContentType())"] : []),
    ...(r.auth ? [`\treq.SetBasicAuth(${q(r.auth.user)}, ${q(r.auth.password)})`] : []),
  ];
  const sorted = [...imports].sort();
  return `package main\n\nimport (\n${sorted.map((i) => `\t${q(i)}`).join("\n")}\n)\n\nfunc main() {\n${body.join("\n")}${body.length ? "\n" : ""}${clientLines.join("\n")}${clientLines.length ? "\n" : ""}${reqLines.join("\n")}\n\n\tres, err := ${client}.Do(req)\n\tif err != nil {\n\t\tfmt.Println(err)\n\t\treturn\n\t}\n\tdefer res.Body.Close()\n\n\tout, err := io.ReadAll(res.Body)\n\tif err != nil {\n\t\tfmt.Println(err)\n\t\treturn\n\t}\n\tfmt.Println(res.Status)\n\tfmt.Println(string(out))\n}\n`;
};

export const generate = (r: TCurlRequest, target: TTarget): string => {
  switch (target) {
    case "fetch": return genFetch(r, false);
    case "node": return genFetch(r, true);
    case "axios": return genAxios(r);
    case "python": return genPython(r);
    case "php": return genPhp(r);
    case "go": return genGo(r);
    case "json": return JSON.stringify(toNormalised(r), null, 2);
  }
};
