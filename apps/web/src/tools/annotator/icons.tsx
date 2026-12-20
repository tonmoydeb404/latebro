import {
  Circle,
  Crop,
  Highlighter,
  ImageIcon,
  ListOrdered,
  Minus,
  MousePointer2,
  MoveUpRight,
  PencilLine,
  Square,
  Type,
} from "lucide-react"

import type { Kind, ToolId } from "./types"

type IconProps = React.SVGProps<SVGSVGElement>

/**
 * Blur / hide sensitive info: a rounded square holding a 3x3 mosaic whose
 * blocks fade, drawn on the same 24px grid and 2px stroke as lucide.
 */
export function BlurIcon(props: IconProps) {
  const o = [1, 0.35, 0.7, 0.5, 1, 0.3, 0.8, 0.4, 1]
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="3" y="3" width="18" height="18" rx="4" />
      {o.map((op, i) => (
        <rect
          key={i}
          x={7 + (i % 3) * 3.4}
          y={7 + Math.floor(i / 3) * 3.4}
          width="3"
          height="3"
          rx="0.5"
          fill="currentColor"
          stroke="none"
          opacity={op}
        />
      ))}
    </svg>
  )
}

export type IconType = React.ComponentType<IconProps>

export const KIND_ICON: Record<Kind, IconType> = {
  image: ImageIcon,
  rect: Square,
  ellipse: Circle,
  line: Minus,
  arrow: MoveUpRight,
  text: Type,
  step: ListOrdered,
  pen: PencilLine,
  highlight: Highlighter,
  pixelate: BlurIcon,
}

export interface ToolMeta {
  label: string
  key: string
  icon: IconType
  tip?: string
  /** Plain-language hint shown in the sidebar while the tool is active. */
  hint: string
  shortcutId: string
}

export const TOOL_META: Record<ToolId, ToolMeta> = {
  select: {
    label: "Select",
    key: "V",
    icon: MousePointer2,
    hint: "Click a layer to edit it, or drag on empty space to select several.",
    shortcutId: "t-select",
  },
  crop: { label: "Crop", key: "C", icon: Crop, hint: "Drag to choose the area to keep.", shortcutId: "t-crop" },
  arrow: { label: "Arrow", key: "A", icon: MoveUpRight, hint: "Click and drag to draw an arrow. Hold Shift for straight angles.", shortcutId: "t-arrow" },
  rect: { label: "Rectangle", key: "R", icon: Square, hint: "Click and drag to draw a rectangle. Hold Shift for a square.", shortcutId: "t-rect" },
  ellipse: { label: "Ellipse", key: "O", icon: Circle, hint: "Click and drag to draw an ellipse. Hold Shift for a circle.", shortcutId: "t-ellipse" },
  line: { label: "Line", key: "L", icon: Minus, hint: "Click and drag to draw a line. Hold Shift for straight angles.", shortcutId: "t-line" },
  text: { label: "Text", key: "T", icon: Type, hint: "Click where the text goes, then type. Press Esc when done.", shortcutId: "t-text" },
  step: { label: "Step number", key: "N", icon: ListOrdered, hint: "Click to drop numbered markers: 1, 2, 3…", shortcutId: "t-step" },
  pen: { label: "Pen", key: "P", icon: PencilLine, hint: "Click and drag to draw freehand.", shortcutId: "t-pen" },
  highlight: { label: "Highlighter", key: "H", icon: Highlighter, hint: "Drag over text to highlight it.", shortcutId: "t-hl" },
  pixelate: {
    label: "Blur",
    key: "B",
    icon: BlurIcon,
    tip: "Blur / hide sensitive info",
    hint: "Drag over passwords, emails or faces to hide them. The blur is baked into the exported image.",
    shortcutId: "t-blur",
  },
}
