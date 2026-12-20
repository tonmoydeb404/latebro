import type { ComponentType } from "react"
import { fontMono, fontSans, palette } from "./palette"

type Props = {
  size?: number
  className?: string
}

/**
 * Inline copy of the Latebro mark (public/logo.svg, also the popup's Logo) —
 * the lime tile with the slanted L and the prompt arrow fused into one
 * glyph. Colors are fixed, so it looks the same in light and dark mode, and
 * it survives PNG export without any runtime image fetching.
 */
export function BrandMark({ size = 32, className }: Props) {
  return (
    <svg
      viewBox="0 0 512 512"
      fill="none"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    >
      <rect x="8" y="8" width="496" height="496" rx="104" fill={palette.lime} />
      <g
        stroke="#14171f"
        strokeWidth="60"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M196 112L158 328H354" />
        <path d="M282 256L354 328L282 400" />
      </g>
    </svg>
  )
}

/** Logo lockup: mark + wordmark, sized in px, with an optional tag chip. */ export const BrandLockup =
  ({
    markSize = 40,
    fontSize = 28,
    color = palette.ink,
    tag,
  }: {
    markSize?: number
    fontSize?: number
    color?: string
    tag?: string
  }) => (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: markSize * 0.32,
      }}
    >
      <BrandMark size={markSize} />
      <span
        style={{
          fontFamily: fontSans,
          fontSize,
          fontWeight: 700,
          letterSpacing: "-0.02em",
          color,
          lineHeight: 1,
        }}
      >
        Latebro
      </span>
      {tag ? (
        <span
          style={{
            fontFamily: fontMono,
            fontSize: fontSize * 0.4,
            fontWeight: 600,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "#14171f",
            background: palette.lime,
            borderRadius: 999,
            padding: `${fontSize * 0.16}px ${fontSize * 0.48}px`,
            lineHeight: 1.2,
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          {tag}
        </span>
      ) : null}
    </div>
  )

/**
 * Transparent-background PNG frame: the mark at one exact size. Used by the
 * Brand icons section — every icon exports at its declared dimensions with
 * transparency preserved (no paper background).
 */
export const makeLogoFrame = (size: number): ComponentType =>
  function LogoFrame() {
    return (
      <div style={{ width: size, height: size, background: "transparent" }}>
        <BrandMark size={size} />
      </div>
    )
  }
