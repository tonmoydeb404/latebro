/**
 * One tree model for JSON and XML documents, used by the document viewer.
 * JSON numbers and strings keep their source spelling, so large ids are never
 * rounded and nothing is rewritten behind the reader's back.
 */

export type DocKind = "json" | "xml"

export type DocNodeType =
  | "object"
  | "array"
  | "string"
  | "number"
  | "boolean"
  | "null"
  | "element"
  | "attribute"
  | "text"
  | "cdata"
  | "comment"
  | "instruction"

export type DocNode = {
  id: number
  type: DocNodeType
  /** Object key, array index, tag name or attribute name. */
  name: string
  /** Leaf value: the source literal for JSON, the text for XML. */
  value: string
  children: DocNode[]
  /** JSONPath for JSON, XPath for XML. */
  path: string
  parent: number | null
}

export const isContainer = (n: DocNode) =>
  n.type === "object" || n.type === "array" || n.type === "element"

// ---- JSON ------------------------------------------------------------------

const TOKEN = /\s*("(?:[^"\\]|\\.)*"|[{}[\]:,]|[^\s{}[\]:,"]+)/y

const childPath = (parent: string, key: string) =>
  /^[A-Za-z_$][\w$]*$/.test(key)
    ? `${parent}.${key}`
    : `${parent}[${JSON.stringify(key)}]`

/** Throws the native JSON.parse error for invalid input. */
export function parseJsonTree(text: string): DocNode {
  JSON.parse(text) // validate; the tokenizer below assumes well-formed input
  TOKEN.lastIndex = 0
  const next = () => TOKEN.exec(text)![1]!
  let id = 0

  const read = (
    token: string,
    name: string,
    path: string,
    parent: number | null
  ): DocNode => {
    const node: DocNode = {
      id: id++,
      type: "null",
      name,
      value: token,
      children: [],
      path,
      parent,
    }
    if (token === "{" || token === "[") {
      const array = token === "["
      const end = array ? "]" : "}"
      node.type = array ? "array" : "object"
      node.value = ""
      let t = next()
      while (t !== end) {
        let key = String(node.children.length)
        if (!array) {
          key = JSON.parse(t) as string
          next() // ":"
          t = next()
        }
        const sub = array ? `${path}[${key}]` : childPath(path, key)
        node.children.push(read(t, key, sub, node.id))
        t = next()
        if (t === ",") t = next()
      }
    } else if (token.startsWith('"')) node.type = "string"
    else if (token === "true" || token === "false") node.type = "boolean"
    else if (token !== "null") node.type = "number"
    return node
  }

  return read(next(), "", "$", null)
}

export function printJson(
  node: DocNode,
  opts: { indent: number; sort: boolean }
): string {
  const { indent, sort } = opts
  const colon = indent ? ": " : ":"
  const walk = (n: DocNode, depth: number): string => {
    if (n.type !== "object" && n.type !== "array") return n.value
    const [open, close] = n.type === "array" ? ["[", "]"] : ["{", "}"]
    if (!n.children.length) return open + close
    const kids =
      sort && n.type === "object"
        ? [...n.children].sort((a, b) => (a.name < b.name ? -1 : 1))
        : n.children
    const items = kids.map(
      (c) =>
        (n.type === "object" ? JSON.stringify(c.name) + colon : "") +
        walk(c, depth + 1)
    )
    if (!indent) return open + items.join(",") + close
    const pad = " ".repeat(indent * (depth + 1))
    const end = " ".repeat(indent * depth)
    return `${open}\n${pad}${items.join(`,\n${pad}`)}\n${end}${close}`
  }
  return walk(node, 0)
}

// ---- XML -------------------------------------------------------------------

/** Needs a DOM (`DOMParser`), so it only runs in the browser. */
export function parseXmlTree(text: string): DocNode {
  const doc = new DOMParser().parseFromString(text, "application/xml")
  const error = doc.getElementsByTagName("parsererror")[0]
  if (error) {
    const message = error.querySelector("div")?.textContent ?? error.textContent
    throw new Error(message?.trim() || "Invalid XML")
  }
  let id = 0

  const make = (
    type: DocNodeType,
    name: string,
    value: string,
    path: string,
    parent: number | null
  ): DocNode => ({
    id: id++,
    type,
    name,
    value,
    path,
    parent,
    children: [],
  })

  const readElement = (
    el: Element,
    path: string,
    parent: number | null
  ): DocNode => {
    const node = make("element", el.tagName, "", path, parent)
    for (const a of Array.from(el.attributes))
      node.children.push(
        make("attribute", a.name, a.value, `${path}/@${a.name}`, node.id)
      )

    const total = new Map<string, number>()
    for (const c of Array.from(el.children))
      total.set(c.tagName, (total.get(c.tagName) ?? 0) + 1)
    const seen = new Map<string, number>()

    for (const c of Array.from(el.childNodes)) {
      if (c.nodeType === Node.ELEMENT_NODE) {
        const tag = (c as Element).tagName
        const nth = (seen.get(tag) ?? 0) + 1
        seen.set(tag, nth)
        const step = total.get(tag)! > 1 ? `${tag}[${nth}]` : tag
        node.children.push(
          readElement(c as Element, `${path}/${step}`, node.id)
        )
        continue
      }
      const value = c.nodeValue ?? ""
      if (c.nodeType === Node.TEXT_NODE && value.trim())
        node.children.push(
          make("text", "", value.trim(), `${path}/text()`, node.id)
        )
      else if (c.nodeType === Node.CDATA_SECTION_NODE)
        node.children.push(make("cdata", "", value, `${path}/text()`, node.id))
      else if (c.nodeType === Node.COMMENT_NODE)
        node.children.push(
          make("comment", "", value, `${path}/comment()`, node.id)
        )
      else if (c.nodeType === Node.PROCESSING_INSTRUCTION_NODE)
        node.children.push(
          make("instruction", c.nodeName, value, path, node.id)
        )
    }
    return node
  }

  const root = doc.documentElement
  return readElement(root, `/${root.tagName}`, null)
}

const escapeText = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const escapeAttr = (s: string) => escapeText(s).replace(/"/g, "&quot;")

/** `indent: 0` minifies. */
export function printXml(root: DocNode, indent: number): string {
  const walk = (n: DocNode, depth: number): string => {
    if (n.type === "text") return escapeText(n.value)
    if (n.type === "cdata") return `<![CDATA[${n.value}]]>`
    if (n.type === "comment") return `<!--${n.value}-->`
    if (n.type === "instruction") return `<?${n.name} ${n.value}?>`
    const attrs = n.children
      .filter((c) => c.type === "attribute")
      .map((a) => ` ${a.name}="${escapeAttr(a.value)}"`)
      .join("")
    const kids = n.children.filter((c) => c.type !== "attribute")
    if (!kids.length) return `<${n.name}${attrs}/>`
    // Text next to other nodes is whitespace-sensitive: keep it on one line.
    const inline = !indent || kids.some((c) => c.type === "text")
    const body = kids.map((c) => walk(c, inline ? 0 : depth + 1))
    if (inline) return `<${n.name}${attrs}>${body.join("")}</${n.name}>`
    const pad = " ".repeat(indent * (depth + 1))
    const end = " ".repeat(indent * depth)
    return `<${n.name}${attrs}>\n${pad}${body.join(`\n${pad}`)}\n${end}</${n.name}>`
  }
  return walk(root, 0)
}

/** XML as JSON: attributes are `@name`, repeated tags become arrays. */
export function xmlToJson(root: DocNode): string {
  const convert = (n: DocNode): unknown => {
    const out: Record<string, unknown> = Object.create(null)
    const add = (key: string, value: unknown) => {
      if (!(key in out)) out[key] = value
      else if (Array.isArray(out[key])) (out[key] as unknown[]).push(value)
      else out[key] = [out[key], value]
    }
    let text = ""
    for (const c of n.children) {
      if (c.type === "element") add(c.name, convert(c))
      else if (c.type === "attribute") add(`@${c.name}`, c.value)
      else if (c.type === "text" || c.type === "cdata") text += c.value
    }
    if (!Object.keys(out).length) return text
    if (text) add("#text", text)
    return out
  }
  return JSON.stringify({ [root.name]: convert(root) }, null, 2)
}
