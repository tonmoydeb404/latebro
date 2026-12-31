/**
 * The first store shot. It shows the pull in one glance: an ordinary page, the
 * popup open over it, and the answers already pinned to the things you would
 * want to grab from that page.
 */
import { Camera, Check } from "lucide-react"
import type { ReactNode } from "react"
import { Headline } from "./kit"
import { BrandMark } from "./logo"
import { palette } from "./palette"
import { Bar, Box, Canvas, mono, Points, shadow, Surface } from "./parts"
import { PopupMock } from "./popup-mock"

const Answer = ({
  x,
  y,
  children,
}: {
  x: number
  y: number
  children: ReactNode
}) => (
  <Box
    x={x}
    y={y}
    style={{
      display: "flex",
      alignItems: "center",
      gap: 10,
      background: palette.ink,
      color: palette.paper,
      borderRadius: 10,
      padding: "12px 16px",
      fontSize: 17,
      fontWeight: 600,
      whiteSpace: "nowrap",
      boxShadow: shadow,
    }}
  >
    {children}
  </Box>
)

export const HeroFrame = () => (
  <Canvas>
    <Box
      x={0}
      y={40}
      w={1280}
      style={{ display: "grid", justifyItems: "center" }}
    >
      <Headline size={60}>Free tools that run in your browser.</Headline>
      <div style={{ marginTop: 20 }}>
        <Points
          items={[
            "Right on the page you're on",
            "Nothing is uploaded",
            "No account, no ads",
          ]}
        />
      </div>
    </Box>

    {/* the page you are on, running off the bottom edge */}
    <Box
      x={56}
      y={196}
      w={1168}
      h={660}
      style={{ ...Surface, background: palette.white }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          height: 54,
          padding: "0 16px",
          background: palette.card,
          borderBottom: `1px solid ${palette.line}`,
        }}
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            style={{
              width: 11,
              height: 11,
              borderRadius: 11,
              background: palette.line,
            }}
          />
        ))}
        <span
          style={{
            ...mono,
            flex: 1,
            marginLeft: 8,
            padding: "6px 16px",
            borderRadius: 999,
            background: palette.paper,
            fontSize: 14,
            color: palette.muted,
          }}
        >
          example.com/launch
        </span>
        <span
          style={{
            display: "flex",
            padding: 4,
            borderRadius: 9,
            background: palette.accentWash,
            outline: `2px solid ${palette.primary}`,
          }}
        >
          <BrandMark size={28} />
        </span>
      </div>
    </Box>

    <Box
      x={120}
      y={318}
      style={{
        fontSize: 58,
        fontWeight: 700,
        letterSpacing: "-0.03em",
        whiteSpace: "nowrap",
        outline: `2px dashed ${palette.primary}`,
        outlineOffset: 10,
      }}
    >
      Ship it Friday
    </Box>
    <Box x={120} y={426} style={{ display: "grid", gap: 14 }}>
      <Bar w={520} />
      <Bar w={460} />
    </Box>
    <Box
      x={120}
      y={500}
      style={{
        background: palette.primary,
        color: palette.card,
        borderRadius: 8,
        padding: "16px 34px",
        fontSize: 19,
        fontWeight: 600,
      }}
    >
      Get started
    </Box>
    <Box
      x={120}
      y={620}
      w={640}
      h={240}
      style={{ background: palette.paper, borderRadius: 12 }}
    />

    <Answer x={532} y={318}>
      <span style={{ fontSize: 24, fontFamily: "Georgia, serif" }}>Aa</span>
      system-ui · 58px · 700
    </Answer>
    <Answer x={320} y={505}>
      <span
        style={{
          width: 22,
          height: 22,
          borderRadius: 6,
          background: palette.primary,
          border: `2px solid ${palette.paper}`,
        }}
      />
      <span style={mono}>#2E7D5B</span>
      <Check size={18} color={palette.lime} />
    </Answer>
    <Answer x={484} y={700}>
      <Camera size={20} color={palette.lime} />
      launch-page.png · full page
    </Answer>

    <Box x={830} y={256}>
      <PopupMock full />
    </Box>
  </Canvas>
)
