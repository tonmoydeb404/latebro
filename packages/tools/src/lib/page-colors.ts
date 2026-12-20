import type { TRawPageColor } from "@workspace/tools/types/page-bridge";

/**
 * Page-side color collector. Runs inside the page (content scripts and
 * injected panels), tallying the computed colors the page actually paints
 * with. Pure DOM work, no extension APIs.
 */
export const collectPageColors = (): TRawPageColor[] => {
  const tally = new Map<string, number>();
  const add = (css: string, use: string) => {
    if (!css || css === "none" || css === "transparent") return;
    const k = `${use}|${css}`;
    tally.set(k, (tally.get(k) ?? 0) + 1);
  };
  const els = document.querySelectorAll("*");
  const max = Math.min(els.length, 8000);
  for (let i = 0; i < max; i++) {
    const el = els[i]!;
    if (/^(SCRIPT|STYLE|NOSCRIPT|META|LINK|HEAD|TEMPLATE)$/.test(el.tagName))
      continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    const hasText = [...el.childNodes].some(
      (n) => n.nodeType === 3 && (n.textContent ?? "").trim()
    );
    if (hasText) add(cs.color, "text");
    add(cs.backgroundColor, "background");
    for (const side of ["Top", "Right", "Bottom", "Left"] as const) {
      const w = parseFloat(cs[`border${side}Width`]);
      if (w > 0 && cs[`border${side}Style`] !== "none") {
        add(cs[`border${side}Color`], "border");
        break;
      }
    }
    if (el instanceof SVGElement) {
      add(cs.fill, "svg");
      add(cs.stroke, "svg");
    }
  }
  return [...tally].map(([k, count]) => {
    const i = k.indexOf("|");
    return {
      use: k.slice(0, i) as TRawPageColor["use"],
      css: k.slice(i + 1),
      count,
    };
  });
};
