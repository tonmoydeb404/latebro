import { randomInt } from "@workspace/tools/lib/password-generator-core"

export type LoremUnit = "paragraphs" | "sentences" | "words" | "items"

const WORDS =
  "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum curabitur pretium tincidunt lacus nunc eget odio vivamus fermentum semper porta praesent mauris ligula blandit pharetra vestibulum suscipit nam libero tempore cum soluta nobis eleifend option congue nihil imperdiet doming placerat facer possim assum".split(
    " "
  )

const word = () => WORDS[randomInt(WORDS.length)]

function sentence(first: boolean): string {
  if (first) return "Lorem ipsum dolor sit amet, consectetur adipiscing elit."
  const n = 6 + randomInt(10)
  const out: string[] = []
  for (let i = 0; i < n; i++) out.push(word())
  if (n > 8) out.splice(3 + randomInt(n - 6), 0, out.splice(2, 1)[0] + ",")
  const s = out.join(" ")
  return s[0].toUpperCase() + s.slice(1) + "."
}

function paragraph(first: boolean): string {
  const n = 3 + randomInt(4)
  return Array.from({ length: n }, (_, i) => sentence(first && i === 0)).join(
    " "
  )
}

export function generateLorem(
  unit: LoremUnit,
  count: number,
  startWithLorem: boolean,
  html: boolean
): string {
  const n = Math.max(1, count)
  if (unit === "words") {
    const w: string[] = []
    if (startWithLorem) w.push("lorem", "ipsum", "dolor", "sit", "amet")
    while (w.length < n) w.push(word())
    const s = w.slice(0, n).join(" ")
    return s[0].toUpperCase() + s.slice(1) + "."
  }
  if (unit === "sentences") {
    const s = Array.from({ length: n }, (_, i) =>
      sentence(startWithLorem && i === 0)
    )
    return html ? `<p>${s.join(" ")}</p>` : s.join(" ")
  }
  if (unit === "items") {
    const items = Array.from({ length: n }, (_, i) => {
      const s = sentence(startWithLorem && i === 0)
      return s
    })
    return html
      ? `<ul>\n${items.map((i) => `  <li>${i}</li>`).join("\n")}\n</ul>`
      : items.map((i) => `- ${i}`).join("\n")
  }
  const ps = Array.from({ length: n }, (_, i) =>
    paragraph(startWithLorem && i === 0)
  )
  return html ? ps.map((p) => `<p>${p}</p>`).join("\n") : ps.join("\n\n")
}
