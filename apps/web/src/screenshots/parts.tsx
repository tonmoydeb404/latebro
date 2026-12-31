/**
 * Small pieces the store shots share. Every shot composes its own layout from
 * these; only the type, the surfaces and the app header are common.
 */
import type { CSSProperties, ReactNode } from "react"
import { BrandMark } from "./logo"
import { fontMono, fontSans, palette } from "./palette"

export const shadow = "0 32px 64px -32px rgba(20,23,31,0.35)"

export const Canvas = ({
  children,
  background = palette.paper,
}: {
  children: ReactNode
  background?: string
}) => (
  <div
    style={{
      width: 1280,
      height: 800,
      position: "relative",
      overflow: "hidden",
      background,
      color: palette.ink,
      fontFamily: fontSans,
      lineHeight: 1.35,
      textAlign: "left",
    }}
  >
    {children}
  </div>
)

export const Box = ({
  x,
  y,
  w,
  h,
  children,
  style,
}: {
  x: number
  y: number
  w?: number
  h?: number
  children?: ReactNode
  style?: CSSProperties
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      boxSizing: "border-box",
      ...style,
    }}
  >
    {children}
  </div>
)

export const Surface: CSSProperties = {
  background: palette.card,
  border: `1px solid ${palette.line}`,
  borderRadius: 12,
  boxShadow: shadow,
  overflow: "hidden",
}

/** The selling points, laid out in whatever direction the shot needs. */
export const Points = ({
  items,
  column = false,
  color = palette.ink,
}: {
  items: string[]
  column?: boolean
  color?: string
}) => (
  <div
    style={{
      display: "flex",
      flexDirection: column ? "column" : "row",
      gap: column ? 14 : 30,
    }}
  >
    {items.map((item) => (
      <div
        key={item}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          fontSize: 19,
          fontWeight: 500,
          color,
          whiteSpace: "nowrap",
        }}
      >
        <span
          style={{
            width: 9,
            height: 9,
            borderRadius: 2,
            background: palette.lime,
            outline: `1px solid ${palette.ink}`,
          }}
        />
        {item}
      </div>
    ))}
  </div>
)

/** The header both the popup and the website tools wear: mark / tool name. */
export const AppHeader = ({
  name,
  children,
  size = 15,
}: {
  name: string
  children?: ReactNode
  size?: number
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 10,
      height: size * 3.4,
      padding: `0 ${size}px`,
      borderBottom: `1px solid ${palette.line}`,
      fontSize: size,
      fontWeight: 600,
      whiteSpace: "nowrap",
    }}
  >
    <BrandMark size={size * 1.7} />
    <span style={{ color: palette.faint }}>/</span>
    <span style={{ flex: 1 }}>{name}</span>
    {children}
  </div>
)

/** A button or toggle as the app draws them. */
export const Key = ({
  children,
  on = false,
  style,
}: {
  children: ReactNode
  on?: boolean
  style?: CSSProperties
}) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      padding: "7px 14px",
      borderRadius: 6,
      border: `1px solid ${on ? palette.primary : palette.line}`,
      background: on ? palette.primary : palette.card,
      color: on ? palette.card : palette.ink,
      fontSize: 14,
      fontWeight: 600,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </span>
)

export const Bar = ({
  w,
  h = 12,
  color = palette.secondary,
}: {
  w: number | string
  h?: number
  color?: string
}) => (
  <div style={{ width: w, height: h, borderRadius: 6, background: color }} />
)

export const mono: CSSProperties = { fontFamily: fontMono }
