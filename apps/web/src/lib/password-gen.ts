import { randomInt, SETS } from "@workspace/tools/lib/password-generator-core"

export type SecretFormat = "hex" | "base64" | "base64url" | "uuid"

export type PasswordOpts = {
  length: number
  upper: boolean
  lower: boolean
  numbers: boolean
  symbols: boolean
  noLookalikes: boolean
}

const LOOKALIKES = /[0OoIl1|]/g

export function generatePasswordValue(o: PasswordOpts) {
  const sets = (["upper", "lower", "numbers", "symbols"] as const)
    .filter((k) => o[k])
    .map((k) => (o.noLookalikes ? SETS[k].replace(LOOKALIKES, "") : SETS[k]))
    .filter(Boolean)
  if (!sets.length) return { value: "", entropy: 0 }
  const pool = sets.join("")
  const chars = sets.map((s) => s[randomInt(s.length)])
  while (chars.length < o.length) chars.push(pool[randomInt(pool.length)])
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  const value = chars.slice(0, Math.max(o.length, sets.length)).join("")
  return { value, entropy: value.length * Math.log2(pool.length) }
}

export function generateSecretValue(format: SecretFormat, bytes: number) {
  if (format === "uuid") return { value: crypto.randomUUID(), entropy: 122 }
  const buf = new Uint8Array(bytes)
  crypto.getRandomValues(buf)
  let value: string
  if (format === "hex") {
    value = Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("")
  } else {
    value = btoa(String.fromCharCode(...buf))
    if (format === "base64url")
      value = value.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
  }
  return { value, entropy: bytes * 8 }
}

export function strength(entropy: number) {
  if (entropy <= 0) return { label: "None", percent: 0 }
  if (entropy < 40) return { label: "Weak", percent: 25 }
  if (entropy < 60) return { label: "Fair", percent: 50 }
  if (entropy < 80) return { label: "Good", percent: 75 }
  return { label: "Strong", percent: 100 }
}
