import { TToolProps } from "@workspace/tools/types/tool";
import { ComponentType, lazy } from "react";

// Tools are lazy-loaded so the popup only pays for the tool being opened.
const tools: Record<string, ComponentType<TToolProps>> = {
  "password-generator": lazy(() =>
    import("./password-generator").then((m) => ({ default: m.PasswordGenerator }))
  ),
  "lorem-ipsum-generator": lazy(() =>
    import("./lorem-ipsum-generator").then((m) => ({
      default: m.LoremIpsumGenerator,
    }))
  ),
  "jwt-decoder": lazy(() =>
    import("./jwt-decoder").then((m) => ({ default: m.JWTDecoder }))
  ),
  "json-formatter": lazy(() =>
    import("./json-formatter").then((m) => ({ default: m.JSONFormatter }))
  ),
  "yaml-formatter": lazy(() =>
    import("./yaml-formatter").then((m) => ({ default: m.YAMLFormatter }))
  ),
  "xml-formatter": lazy(() =>
    import("./xml-formatter").then((m) => ({ default: m.XMLFormatter }))
  ),
  "fake-data-generator": lazy(() =>
    import("./fake-data-generator").then((m) => ({
      default: m.FakeDataGenerator,
    }))
  ),
  "csv-viewer": lazy(() =>
    import("./csv-viewer").then((m) => ({ default: m.CSVViewer }))
  ),
  "excel-viewer": lazy(() =>
    import("./excel-viewer").then((m) => ({ default: m.ExcelViewer }))
  ),
  "curl-converter": lazy(() =>
    import("./curl-converter").then((m) => ({ default: m.CurlConverter }))
  ),
  "diff-checker": lazy(() =>
    import("./diff-checker").then((m) => ({ default: m.DiffChecker }))
  ),
  "clipboard-scratchpad": lazy(() =>
    import("./clipboard-scratchpad").then((m) => ({ default: m.ClipboardScratchpad }))
  ),
  "page-screenshot": lazy(() =>
    import("./page-screenshot").then((m) => ({ default: m.PageScreenshot }))
  ),
  "font-inspector": lazy(() =>
    import("./font-inspector").then((m) => ({ default: m.FontInspector }))
  ),
  "color-picker": lazy(() =>
    import("./color-picker").then((m) => ({ default: m.ColorPicker }))
  ),
  "page-to-markdown": lazy(() =>
    import("./page-to-markdown").then((m) => ({ default: m.PageToMarkdown }))
  ),
  "dns-flush": lazy(() =>
    import("./dns-flush").then((m) => ({ default: m.DnsFlush }))
  ),
  "seo-meta-checker": lazy(() =>
    import("./seo-meta-checker").then((m) => ({ default: m.SEOMetaChecker }))
  ),
  "business-calculators": lazy(() =>
    import("./business-calculators").then((m) => ({ default: m.BusinessCalculators }))
  ),
  "invoice-generator": lazy(() =>
    import("./invoice-generator").then((m) => ({ default: m.InvoiceGenerator }))
  ),
};

export default tools;
