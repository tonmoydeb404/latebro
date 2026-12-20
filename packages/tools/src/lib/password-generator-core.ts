/** Short, distinct, easy-to-type words for passphrases. */
export const WORDS: readonly string[] = [
  "able",
  "acid",
  "acorn",
  "actor",
  "adapt",
  "agent",
  "alarm",
  "album",
  "alert",
  "alien",
  "alpha",
  "amber",
  "anchor",
  "angle",
  "ankle",
  "apple",
  "april",
  "arbor",
  "arena",
  "armor",
  "arrow",
  "atlas",
  "atom",
  "attic",
  "audio",
  "autumn",
  "avoid",
  "awake",
  "bacon",
  "badge",
  "baker",
  "balance",
  "bamboo",
  "banjo",
  "barn",
  "basil",
  "basket",
  "beach",
  "beacon",
  "beard",
  "bench",
  "berry",
  "bicycle",
  "bison",
  "blade",
  "blanket",
  "blast",
  "blend",
  "bloom",
  "blue",
  "boat",
  "bonus",
  "book",
  "border",
  "bottle",
  "brave",
  "bread",
  "breeze",
  "brick",
  "bridge",
  "bright",
  "bronze",
  "brook",
  "brush",
  "bubble",
  "bucket",
  "buddy",
  "cabin",
  "cable",
  "cactus",
  "camel",
  "camera",
  "candle",
  "canoe",
  "canvas",
  "canyon",
  "carbon",
  "cargo",
  "carpet",
  "castle",
  "cedar",
  "cellar",
  "chair",
  "chalk",
  "charm",
  "cherry",
  "chess",
  "chief",
  "cider",
  "circle",
  "city",
  "clay",
  "clever",
  "cliff",
  "clock",
  "cloud",
  "clover",
  "coast",
  "cobalt",
  "cocoa",
  "coffee",
  "comet",
  "coral",
  "cotton",
  "cousin",
  "crane",
  "crater",
  "crayon",
  "creek",
  "crisp",
  "crown",
  "crystal",
  "cube",
  "curve",
  "daisy",
  "dance",
  "dawn",
  "delta",
  "denim",
  "desert",
  "diary",
  "diamond",
  "dinner",
  "dolphin",
  "donkey",
  "dragon",
  "dream",
  "drift",
  "drum",
  "eagle",
  "earth",
  "echo",
  "eclipse",
  "elbow",
  "ember",
  "engine",
  "ethic",
  "fabric",
  "falcon",
  "family",
  "farm",
  "feather",
  "fence",
  "ferry",
  "fiddle",
  "field",
  "finch",
  "flame",
  "flute",
  "forest",
  "fossil",
  "fox",
  "frost",
  "galaxy",
  "garden",
  "garlic",
  "gentle",
  "ginger",
  "glacier",
  "glove",
  "golden",
  "grape",
  "gravel",
  "guitar",
  "hammer",
  "harbor",
  "hazel",
  "heart",
  "helmet",
  "herb",
  "hill",
  "honey",
  "horizon",
  "hotel",
  "humble",
  "island",
  "ivory",
  "jacket",
  "jaguar",
  "jelly",
  "jewel",
  "jigsaw",
  "jungle",
  "kettle",
  "kernel",
  "kitten",
  "ladder",
  "lagoon",
  "lantern",
  "laser",
  "lemon",
  "library",
  "lilac",
  "linen",
  "lizard",
  "lotus",
  "lumber",
  "magnet",
  "mango",
  "maple",
  "marble",
  "meadow",
  "melody",
  "mirror",
  "monkey",
  "moon",
  "mosaic",
  "mountain",
  "nectar",
  "needle",
  "nickel",
  "noble",
  "north",
  "nutmeg",
  "oasis",
  "ocean",
  "olive",
  "onion",
  "opal",
  "orange",
  "orbit",
  "orchid",
  "otter",
  "oyster",
  "paddle",
  "palace",
  "panda",
  "paper",
  "parrot",
  "pebble",
  "pepper",
  "piano",
  "pillow",
  "pilot",
  "planet",
  "plum",
  "pocket",
  "polar",
  "pony",
  "prairie",
  "pretty",
  "pumpkin",
  "puzzle",
  "quartz",
  "quiet",
  "rabbit",
  "radar",
  "rain",
  "raven",
  "ribbon",
  "river",
  "robin",
  "rocket",
  "saddle",
  "saffron",
  "sailor",
  "salmon",
  "sand",
  "scarf",
  "shadow",
  "silver",
  "sketch",
  "spark",
  "spice",
  "spruce",
  "summer",
  "sunset",
]

/** Uniform random integer in [0, max) using crypto.getRandomValues (rejection sampling). */
export const randomInt = (max: number): number => {
  if (max <= 0 || max > 0xffffffff) throw new Error("max out of range")
  const limit = Math.floor(0x100000000 / max) * max
  const buf = new Uint32Array(1)
  do {
    crypto.getRandomValues(buf)
  } while (buf[0] >= limit)
  return buf[0] % max
}

const pick = <T>(list: readonly T[] | string): T | string =>
  list[randomInt(list.length)]

const shuffle = (chars: string[]): string[] => {
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars
}

export const SETS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?",
} as const

export type TPasswordOptions = {
  length: number
  upper: boolean
  lower: boolean
  numbers: boolean
  symbols: boolean
}

export type TPassphraseOptions = {
  words: number
  separator: string
  capitalize: boolean
  addNumber: boolean
}

export type TResult = { value: string; entropy: number }

export const generatePassword = (o: TPasswordOptions): TResult => {
  const sets = (["upper", "lower", "numbers", "symbols"] as const)
    .filter((k) => o[k])
    .map((k) => SETS[k])
  if (!sets.length) return { value: "", entropy: 0 }
  const pool = sets.join("")
  const chars: string[] = sets.map((s) => pick(s) as string)
  while (chars.length < o.length) chars.push(pick(pool) as string)
  const value = shuffle(chars)
    .slice(0, Math.max(o.length, sets.length))
    .join("")
  return { value, entropy: value.length * Math.log2(pool.length) }
}

export const generatePassphrase = (o: TPassphraseOptions): TResult => {
  const parts: string[] = []
  for (let i = 0; i < o.words; i++) {
    const w = pick(WORDS) as string
    parts.push(o.capitalize ? w[0].toUpperCase() + w.slice(1) : w)
  }
  let entropy = o.words * Math.log2(WORDS.length)
  let value = parts.join(o.separator)
  if (o.addNumber) {
    value += o.separator + String(randomInt(100))
    entropy += Math.log2(100)
  }
  return { value, entropy }
}

export type TSecretFormat = "hex" | "base64" | "uuid"

export type TSecretOptions = {
  format: TSecretFormat
  /** Random bytes behind hex/base64 values (ignored for uuid). */
  bytes: number
}

export const generateSecret = (o: TSecretOptions): TResult => {
  if (o.format === "uuid") {
    // Version 4 layout: 122 random bits, 6 fixed.
    return { value: crypto.randomUUID(), entropy: 122 }
  }
  const buf = new Uint8Array(o.bytes)
  crypto.getRandomValues(buf)
  const value =
    o.format === "hex"
      ? Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("")
      : btoa(String.fromCharCode(...buf))
  return { value, entropy: o.bytes * 8 }
}

export type TStrength = {
  label: string
  /** Filled segments out of 4. */
  level: 0 | 1 | 2 | 3 | 4
  percent: number
  className: string
}

/** Entropy estimate for randomly generated secrets (not for user-chosen ones). */
export const strengthOf = (entropy: number): TStrength => {
  if (entropy <= 0)
    return { label: "None", level: 0, percent: 0, className: "bg-muted" }
  if (entropy < 40)
    return { label: "Weak", level: 1, percent: 25, className: "bg-destructive" }
  if (entropy < 60)
    return {
      label: "Fair",
      level: 2,
      percent: 50,
      className: "bg-muted-foreground",
    }
  if (entropy < 80)
    return { label: "Good", level: 3, percent: 75, className: "bg-primary" }
  return { label: "Strong", level: 4, percent: 100, className: "bg-primary" }
}
