/**
 * In a raw XML document createElement() makes elements that never render, and
 * React inspects one as soon as it loads. So this must be imported before
 * React. It patches only the extension's own view of the page.
 */
if (
  typeof document !== "undefined" &&
  !(document.createElement("div") instanceof HTMLElement)
) {
  document.createElement = ((tag: string, options?: ElementCreationOptions) =>
    document.createElementNS(
      "http://www.w3.org/1999/xhtml",
      tag,
      options
    )) as typeof document.createElement
}
