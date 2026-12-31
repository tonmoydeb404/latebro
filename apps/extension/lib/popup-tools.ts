import {
  Braces,
  CodeXml,
  Calculator,
  Camera,
  FileCode2,
  FileDown,
  FileSpreadsheet,
  FileText,
  Fingerprint,
  GitCompare,
  Notebook,
  Phone,
  Pipette,
  Receipt,
  RefreshCw,
  ScanSearch,
  SquarePen,
  Table,
  Terminal,
  Type,
  Unlock,
  UsersRound,
  type LucideIcon,
} from "lucide-react"

/**
 * What the popup lists. Names and one-liners follow the website (it renames a
 * few shared tools), copied here so the extension does not import from
 * apps/web.
 *
 * "popup" tools run inside the popup. "site" tools open their website page.
 */
export type PopupEntry = {
  key: string
  name: string
  description: string
  icon: LucideIcon
  kind: "popup" | "site"
  /** The website has a richer version of this popup tool. */
  hasWebsiteVersion?: boolean
}

export const POPUP_ENTRIES: PopupEntry[] = [
  // Page tools first: they need the extension, so they are why it is here.
  {
    key: "color-picker",
    name: "Color Picker",
    description: "Click anything on a web page to get its color",
    icon: Pipette,
    kind: "popup",
  },
  {
    key: "font-inspector",
    name: "Font Finder",
    description: "Find out which fonts a web page is using",
    icon: Type,
    kind: "popup",
  },
  {
    key: "page-screenshot",
    name: "Page Screenshot",
    description: "Save the whole web page as one picture",
    icon: Camera,
    kind: "popup",
  },
  {
    key: "page-to-markdown",
    name: "Page to Markdown",
    description: "Copy this page's text as a clean, simple document (Markdown)",
    icon: FileDown,
    kind: "popup",
  },
  {
    key: "dns-flush",
    name: "DNS Flush",
    description: "Clear cached DNS so a moved site loads right",
    icon: RefreshCw,
    kind: "popup",
  },
  {
    key: "password-generator",
    name: "Password Maker",
    description: "Make strong passwords you can copy in one click",
    icon: Fingerprint,
    kind: "popup",
    hasWebsiteVersion: true,
  },
  {
    key: "clipboard-scratchpad",
    name: "Notes",
    description: "Jot things down. Notes stay on your computer",
    icon: Notebook,
    kind: "popup",
    hasWebsiteVersion: true,
  },
  {
    key: "seo-meta-checker",
    name: "Open Graph Preview",
    description: "See how this page looks when shared online",
    icon: ScanSearch,
    kind: "popup",
    hasWebsiteVersion: true,
  },
  {
    key: "lorem-ipsum-generator",
    name: "Lorem Ipsum Generator",
    description: "Make filler text for your designs",
    icon: FileText,
    kind: "popup",
    hasWebsiteVersion: true,
  },
  // Website only.
  {
    key: "json-formatter",
    name: "JSON Formatter",
    description: "Tidy up and check JSON data",
    icon: FileCode2,
    kind: "site",
  },
  {
    key: "yaml-formatter",
    name: "YAML Formatter",
    description: "Tidy up and check YAML data",
    icon: Braces,
    kind: "site",
  },
  {
    key: "xml-formatter",
    name: "XML Formatter",
    description: "Tidy up and check XML data",
    icon: CodeXml,
    kind: "site",
  },
  {
    key: "jwt-decoder",
    name: "Token Reader",
    description: "Read what is inside a login token",
    icon: Unlock,
    kind: "site",
  },
  {
    key: "curl-converter",
    name: "cURL Converter",
    description: "Turn a cURL command into code",
    icon: Terminal,
    kind: "site",
  },
  {
    key: "diff-checker",
    name: "Diff Checker",
    description: "Compare two texts and see what changed",
    icon: GitCompare,
    kind: "site",
  },
  {
    key: "fake-data-generator",
    name: "Fake Data Generator",
    description: "Make sample names, emails and addresses",
    icon: UsersRound,
    kind: "site",
  },
  {
    key: "phone-number-generator",
    name: "Phone Number Generator",
    description: "Make sample phone numbers for any country",
    icon: Phone,
    kind: "site",
  },
  {
    key: "csv-viewer",
    name: "CSV Viewer",
    description: "Open CSV files as an easy-to-read table",
    icon: Table,
    kind: "site",
  },
  {
    key: "excel-viewer",
    name: "Excel Viewer",
    description: "Open Excel files without Excel",
    icon: FileSpreadsheet,
    kind: "site",
  },
  {
    key: "business-calculators",
    name: "Rate & Profit Calculator",
    description: "Work out your hourly rate and profit",
    icon: Calculator,
    kind: "site",
  },
  {
    key: "invoice-generator",
    name: "Invoice & Quote Generator",
    description: "Make an invoice or quote as a PDF",
    icon: Receipt,
    kind: "site",
  },
  {
    key: "image-annotator",
    name: "Image Annotator",
    description: "Draw arrows and notes on a screenshot",
    icon: SquarePen,
    kind: "site",
  },
]

export const findEntry = (key: string) =>
  POPUP_ENTRIES.find((e) => e.key === key)

export const POPUP_TOOL_KEYS = POPUP_ENTRIES.filter(
  (e) => e.kind === "popup"
).map((e) => e.key)

// ---- Recently used --------------------------------------------------------

export const RECENT_KEY = "latebro:recent-tools"
export const RECENT_MAX = 4

/** Last tools opened (popup or website), newest first. Never throws. */
export const readRecent = (): string[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]")
    if (!Array.isArray(raw)) return []
    return raw
      .filter((k): k is string => typeof k === "string" && !!findEntry(k))
      .slice(0, RECENT_MAX)
  } catch {
    return []
  }
}

export const pushRecent = (key: string): string[] => {
  const next = [key, ...readRecent().filter((k) => k !== key)].slice(
    0,
    RECENT_MAX
  )
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {
    // storage unavailable: recents are a convenience only
  }
  return next
}
