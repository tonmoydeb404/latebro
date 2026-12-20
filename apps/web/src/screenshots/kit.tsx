import type { CSSProperties, ReactNode } from "react"
import { fontMono, fontSans, palette } from "./palette"

/** Uppercase feature kicker above headlines. */
export const Kicker = ({ children }: { children: ReactNode }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      fontFamily: fontMono,
      fontSize: 14,
      fontWeight: 600,
      letterSpacing: "0.12em",
      textTransform: "uppercase",
      lineHeight: 1,
      color: palette.primary,
      padding: "8px 14px",
      borderRadius: 6,
      border: `1px solid ${palette.line}`,
      background: palette.card,
    }}
  >
    <span
      style={{
        width: 8,
        height: 8,
        borderRadius: 2,
        background: palette.lime,
        outline: `1px solid ${palette.ink}`,
      }}
    />
    {children}
  </span>
)

export const Headline = ({
  children,
  size = 54,
  color = palette.ink,
  style,
}: {
  children: ReactNode
  size?: number
  color?: string
  style?: CSSProperties
}) => (
  <h2
    style={{
      fontFamily: fontSans,
      fontSize: size,
      fontWeight: 700,
      letterSpacing: "-0.03em",
      lineHeight: 1.05,
      color,
      margin: 0,
      textWrap: "balance",
      ...style,
    }}
  >
    {children}
  </h2>
)

export const Lede = ({
  children,
  size = 20,
  color = palette.muted,
  style,
}: {
  children: ReactNode
  size?: number
  color?: string
  style?: CSSProperties
}) => (
  <p
    style={{
      fontFamily: fontSans,
      fontSize: size,
      lineHeight: 1.5,
      color,
      margin: 0,
      ...style,
    }}
  >
    {children}
  </p>
)

export const Bullets = ({
  items,
  gap = 14,
  size = 19,
  color = palette.ink,
}: {
  items: string[]
  gap?: number
  size?: number
  color?: string
}) => (
  <ul
    style={{ display: "grid", gap, margin: 0, padding: 0, listStyle: "none" }}
  >
    {items.map((item) => (
      <li
        key={item}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          fontFamily: fontSans,
          fontSize: size,
          fontWeight: 500,
          color,
          lineHeight: 1.25,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            flexShrink: 0,
            width: 14,
            height: 14,
            display: "grid",
            placeItems: "center",
          }}
        >
          {/* The logo's prompt arrow, as a check */}
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path
              d="M2 8L5.4 11.4L12 3"
              stroke={palette.primary}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        {item}
      </li>
    ))}
  </ul>
)

/** Small mono chip, e.g. file formats under a headline. */
export const Chip = ({
  children,
  tone = "outline",
}: {
  children: ReactNode
  tone?: "outline" | "lime" | "dark"
}) => (
  <span
    style={{
      fontFamily: fontMono,
      fontSize: 16,
      fontWeight: 600,
      lineHeight: 1,
      padding: "10px 16px",
      borderRadius: 999,
      whiteSpace: "nowrap",
      ...(tone === "lime"
        ? {
            background: palette.lime,
            color: "#14171f",
          }
        : tone === "dark"
          ? {
              background: palette.deep,
              color: palette.paperOnDark,
            }
          : {
              border: `1px solid ${palette.line}`,
              color: palette.muted,
              background: palette.card,
            }),
    }}
  >
    {children}
  </span>
)

/** Standard frame root — opaque, exact px, always light. */
export const Frame = ({
  width,
  height,
  children,
  background = palette.paper,
  style,
}: {
  width: number
  height: number
  children: ReactNode
  background?: string
  style?: CSSProperties
}) => (
  <div
    style={{
      width,
      height,
      background,
      color: palette.ink,
      fontFamily: fontSans,
      position: "relative",
      overflow: "hidden",
      display: "flex",
      ...style,
    }}
  >
    {children}
  </div>
)

/** Subtle radial wash for large empty areas. */
export const Glow = ({
  style,
  tone = palette.lime,
}: {
  style?: CSSProperties
  tone?: string
}) => (
  <span
    aria-hidden="true"
    style={{
      position: "absolute",
      width: 900,
      height: 900,
      borderRadius: "50%",
      background: `radial-gradient(circle, ${tone}29 0%, transparent 62%)`,
      pointerEvents: "none",
      ...style,
    }}
  />
)

/** Shared left-copy / right-visual layout for the 1280x800 feature frames. */
export const FeatureLayout = ({
  kicker,
  headline,
  lede,
  bullets,
  children,
}: {
  kicker: string
  headline: ReactNode
  lede?: string
  bullets: string[]
  children: ReactNode
}) => (
  <Frame width={1280} height={800}>
    <Glow style={{ bottom: -460, left: -360 }} />
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 72,
        padding: "0 84px",
        position: "relative",
        flex: 1,
      }}
    >
      <div style={{ width: 480, flexShrink: 0 }}>
        <Kicker>{kicker}</Kicker>
        <Headline size={54} style={{ marginTop: 28 }}>
          {headline}
        </Headline>
        {lede ? (
          <Lede size={20} style={{ marginTop: 20, maxWidth: 420 }}>
            {lede}
          </Lede>
        ) : null}
        <div style={{ marginTop: lede ? 32 : 36 }}>
          <Bullets items={bullets} size={20} gap={17} />
        </div>
      </div>
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {children}
      </div>
    </div>
  </Frame>
)
