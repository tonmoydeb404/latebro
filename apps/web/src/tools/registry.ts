import { tools as sharedTools } from "@workspace/tools/db/tools"
import sharedComponents from "@workspace/tools/tools"
import type { TTool, TToolProps } from "@workspace/tools/types/tool"
import {
  FileCode2,
  Fingerprint,
  Notebook,
  Phone,
  UsersRound,
  ScanSearch,
  SquarePen,
} from "lucide-react"
import { lazy, type ComponentType } from "react"

/**
 * The website's tool registry.
 *
 * Starts from the shared registry (used by the extension too), applies
 * web-only renames, and adds tools that exist only on the website.
 * `webComponents` holds the redesigned, web-first tools; any key without one
 * falls back to the shared popup-sized tool until it is redesigned.
 */

const overrides: Record<string, Partial<TTool>> = {
  "csv-viewer": {
    name: "CSV Editor",
    description: "Open, edit and export CSV files in a full-page table",
  },
  "json-formatter": {
    name: "JSON Editor",
    description:
      "Edit, format, validate and convert JSON in a full code editor",
    icon: FileCode2,
  },
  "yaml-formatter": {
    name: "YAML Editor",
    description:
      "Edit, format, validate and convert YAML in a full code editor",
  },
  "xml-formatter": {
    name: "XML Editor",
    description: "Edit, format, validate and convert XML in a full code editor",
  },
  "fake-data-generator": {
    name: "Fake Data Generator",
    description:
      "Names, emails, addresses and more, exported as JSON, CSV or SQL",
    icon: UsersRound,
  },
  "clipboard-scratchpad": {
    name: "Notes",
    description: "Quick notes that stay in your browser",
    icon: Notebook,
    category: "Utility",
  },
  "password-generator": {
    name: "Password & Secret Generator",
    description: "Passwords, passphrases and API secrets, generated locally",
    icon: Fingerprint,
  },
  "seo-meta-checker": {
    name: "SEO & Social Preview",
    description: "Check meta tags and preview how a link looks when shared",
    icon: ScanSearch,
  },
}

const webOnly: TTool[] = [
  {
    key: "phone-number-generator",
    name: "Phone Number Generator",
    description: "Realistic fake phone numbers for any country and format",
    category: "Development",
    icon: Phone,
    color: "#000000",
  },
  {
    key: "image-annotator",
    name: "Image Annotator",
    description: "Mark up screenshots with arrows, boxes, text and numbers",
    category: "Utility",
    icon: SquarePen,
    color: "#000000",
  },
]

export const toolList: TTool[] = [
  ...sharedTools.map((t) => ({ ...t, ...overrides[t.key] })),
  ...webOnly,
]

export const findTool = (key: string) => toolList.find((t) => t.key === key)

type ToolComponent = ComponentType<TToolProps>

/**
 * Redesigned, web-first tools. Add an entry as each tool is rebuilt.
 * The `landing/*` entries are extension-only tools (`runtime: "page"`): on the
 * website they are landing pages that promote the extension.
 */
const webComponents: Record<string, ToolComponent> = {
  "json-formatter": lazy(() =>
    import("./data-editor").then((m) => ({ default: m.JsonEditorTool }))
  ),
  "yaml-formatter": lazy(() =>
    import("./data-editor").then((m) => ({ default: m.YamlEditorTool }))
  ),
  "xml-formatter": lazy(() =>
    import("./data-editor").then((m) => ({ default: m.XmlEditorTool }))
  ),
  "jwt-decoder": lazy(() =>
    import("./jwt-decoder").then((m) => ({ default: m.JwtDecoderTool }))
  ),
  "curl-converter": lazy(() =>
    import("./curl").then((m) => ({ default: m.CurlTool }))
  ),
  "fake-data-generator": lazy(() =>
    import("./fake-data").then((m) => ({ default: m.FakeDataTool }))
  ),
  "phone-number-generator": lazy(() =>
    import("./phone-number-generator").then((m) => ({
      default: m.PhoneNumberTool,
    }))
  ),
  "password-generator": lazy(() =>
    import("./password").then((m) => ({ default: m.PasswordTool }))
  ),
  "lorem-ipsum-generator": lazy(() =>
    import("./lorem").then((m) => ({ default: m.LoremTool }))
  ),
  "clipboard-scratchpad": lazy(() =>
    import("./notes").then((m) => ({ default: m.NotesTool }))
  ),
  "csv-viewer": lazy(() =>
    import("./csv-viewer").then((m) => ({ default: m.CsvViewerTool }))
  ),
  "excel-viewer": lazy(() =>
    import("./excel-viewer").then((m) => ({ default: m.ExcelViewerTool }))
  ),
  "seo-meta-checker": lazy(() =>
    import("./seo-preview").then((m) => ({ default: m.SeoPreviewTool }))
  ),
  "business-calculators": lazy(() =>
    import("./calculators").then((m) => ({ default: m.CalculatorsTool }))
  ),
  "invoice-generator": lazy(() =>
    import("./invoice").then((m) => ({ default: m.InvoiceTool }))
  ),
  "diff-checker": lazy(() =>
    import("./diff").then((m) => ({ default: m.DiffTool }))
  ),
  "color-picker": lazy(() =>
    import("./landing/color-picker-landing").then((m) => ({
      default: m.ColorPickerLanding,
    }))
  ),
  "font-inspector": lazy(() =>
    import("./landing/font-inspector-landing").then((m) => ({
      default: m.FontInspectorLanding,
    }))
  ),
  "page-screenshot": lazy(() =>
    import("./landing/page-screenshot-landing").then((m) => ({
      default: m.PageScreenshotLanding,
    }))
  ),
  "page-to-markdown": lazy(() =>
    import("./landing/page-to-markdown-landing").then((m) => ({
      default: m.PageMarkdownLanding,
    }))
  ),
  "dns-flush": lazy(() =>
    import("./landing/dns-flush-landing").then((m) => ({
      default: m.DnsFlushLanding,
    }))
  ),
  "image-annotator": lazy(() =>
    import("./image-annotator").then((m) => ({ default: m.ImageAnnotatorTool }))
  ),
}

export const toolComponents: Record<string, ToolComponent> = {
  ...sharedComponents,
  ...webComponents,
}
