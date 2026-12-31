import { XMLValidator } from "fast-xml-parser"

/**
 * Re-indents XML by changing only the whitespace between tags. Declarations,
 * comments, CDATA, doctypes and any element holding text stay exactly as
 * written, so formatting never changes what the document says.
 */

export type XmlProblem = { message: string; line: number; column: number }

export const findXmlProblem = (input: string): XmlProblem | null => {
  const res = XMLValidator.validate(input)
  if (res === true) return null
  const { msg, line, col } = res.err
  // Tags still open at the end come back as a raw list: "Invalid '[...]' found."
  const unclosed = msg.startsWith("Invalid '[")
    ? [...msg.matchAll(/"([^"]+)"/g)].pop()?.[1]
    : undefined
  if (!unclosed) return { message: msg, line, column: col }
  const lines = input.split("\n")
  return {
    message: `Missing closing tag </${unclosed}>.`,
    line: lines.length,
    column: lines[lines.length - 1]!.length + 1,
  }
}

type Element = {
  open: string
  close: string
  start: number
  end: number
  kids: (Element | string)[]
}

const TOKEN =
  /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE(?:[^[>]|\[[\s\S]*?\])*>|<(?:"[^"]*"|'[^']*'|[^<>"'])*>|[^<]+/gi

const parse = (input: string): Element => {
  const root: Element = {
    open: "",
    close: "",
    start: 0,
    end: input.length,
    kids: [],
  }
  const stack = [root]
  for (const m of input.matchAll(TOKEN)) {
    const token = m[0]
    const parent = stack[stack.length - 1]!
    if (token.startsWith("</")) {
      parent.close = token
      parent.end = m.index + token.length
      stack.pop()
    } else if (/^<[^!?]/.test(token)) {
      const el: Element = {
        open: token,
        close: "",
        start: m.index,
        end: m.index + token.length,
        kids: [],
      }
      parent.kids.push(el)
      if (!token.endsWith("/>")) stack.push(el)
    } else parent.kids.push(token)
  }
  return root
}

/** `indent: ""` minifies. Throws if the XML is not well formed. */
export const formatXml = (input: string, indent: string): string => {
  const problem = findXmlProblem(input)
  if (problem) {
    throw new Error(
      `${problem.message} (line ${problem.line}, column ${problem.column})`
    )
  }
  const newline = indent ? "\n" : ""
  const blank = (k: Element | string) => typeof k === "string" && !k.trim()
  const holdsText = (k: Element | string) =>
    typeof k === "string" &&
    !!k.trim() &&
    (!k.startsWith("<") || k.startsWith("<![CDATA["))

  const print = (node: Element | string, depth: number): string => {
    if (typeof node === "string") return node
    if (
      node.kids.some(holdsText) ||
      /xml:space\s*=\s*["']preserve["']/.test(node.open)
    )
      return input.slice(node.start, node.end)
    const kids = node.kids.filter((k) => !blank(k))
    if (!kids.length) return node.open + node.close
    const pad = indent.repeat(depth + 1)
    const body = kids.map((k) => pad + print(k, depth + 1)).join(newline)
    return `${node.open}${newline}${body}${newline}${indent.repeat(depth)}${node.close}`
  }

  return parse(input)
    .kids.filter((k) => !blank(k))
    .map((k) => print(k, 0))
    .join(newline)
}
