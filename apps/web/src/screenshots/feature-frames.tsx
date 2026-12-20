import { Check, Camera } from "lucide-react"
import type { ReactNode } from "react"
import { BrandMark } from "./logo"
import { fontMono, fontSans, palette } from "./palette"
import { FeatureLayout } from "./kit"
import { PopupMock } from "./popup-mock"

/* ---------------------------------------------------------------------------
 * Shared browser-window mock — the page the tools run on.
 * ------------------------------------------------------------------------- */

const BrowserWindow = ({
  url,
  children,
  width = 520,
  height = 380,
}: {
  url: string
  children: ReactNode
  width?: number
  height?: number
}) => (
  <div
    style={{
      width,
      height,
      borderRadius: 12,
      border: `1px solid ${palette.line}`,
      background: palette.white,
      overflow: "hidden",
      boxShadow: "0 32px 64px -32px rgba(20,23,31,0.35)",
    }}
  >
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "12px 14px",
        borderBottom: `1px solid ${palette.line}`,
        background: palette.card,
      }}
    >
      <span style={{ display: "flex", gap: 6 }}>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            style={{
              width: 10,
              height: 10,
              borderRadius: 999,
              background: palette.line,
            }}
          />
        ))}
      </span>
      <span
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: 30,
          borderRadius: 999,
          border: `1px solid ${palette.line}`,
          background: palette.paper,
          fontFamily: fontMono,
          fontSize: 13,
          color: palette.muted,
        }}
      >
        {url}
      </span>
      <BrandMark size={26} />
    </div>
    {children}
  </div>
)

/** Skeleton text lines filling a mock page. */
const TextLines = ({
  widths,
  gap = 10,
  marginTop = 18,
}: {
  widths: number[]
  gap?: number
  marginTop?: number
}) => (
  <div style={{ marginTop, display: "grid", gap, width: "100%" }}>
    {widths.map((w, i) => (
      <span
        key={i}
        style={{
          width: w,
          height: 12,
          borderRadius: 6,
          background: palette.secondary,
        }}
      />
    ))}
  </div>
)

/** Floating results card layered over the browser window. */
const FloatCard = ({
  label,
  children,
  width = 250,
  offset = { right: 0, bottom: 0 },
}: {
  label: string
  children: ReactNode
  width?: number
  offset?: { right: number; bottom: number }
}) => (
  <div
    style={{
      position: "absolute",
      right: offset.right,
      bottom: offset.bottom,
      width,
      borderRadius: 12,
      border: `1px solid ${palette.line}`,
      background: palette.card,
      boxShadow: "0 24px 48px -24px rgba(20,23,31,0.4)",
      padding: "16px 18px",
    }}
  >
    <p
      style={{
        margin: 0,
        fontFamily: fontMono,
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        color: palette.muted,
      }}
    >
      {label}
    </p>
    {children}
  </div>
)

/* ---------------------------------------------------------------------------
 * The extension popup.
 * ------------------------------------------------------------------------- */

/** The extension popup tour — the popup at its real size. */
export const PopupFrame = () => (
  <FeatureLayout
    kicker="The extension"
    headline="The whole toolbox, one click away."
    lede="Click the Latebro icon and the tools that read the page sit at the top: Color Picker, Font Finder, Page Screenshot and Open Graph Preview. Everything else opens full-size on the website."
    bullets={[
      "Page tools first — they are why the extension exists",
      "Hands input over to the full-size website tool",
      "Light and dark, remembered on your device",
      "Everything stays on your computer",
    ]}
  >
    <PopupMock />
  </FeatureLayout>
)

/* ---------------------------------------------------------------------------
 * Color Picker.
 * ------------------------------------------------------------------------- */

const ColorPickerMock = () => (
  <div style={{ position: "relative", width: 560, height: 420 }}>
    <div style={{ position: "absolute", top: 0, left: 0 }}>
      <BrowserWindow url="example.com/launch">
        <div style={{ padding: "26px 32px" }}>
          <div
            style={{
              display: "inline-block",
              background: `${palette.lime}55`,
              outline: `2.5px solid ${palette.primary}`,
              borderRadius: 6,
              padding: "8px 12px",
              fontFamily: fontSans,
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: "-0.02em",
              color: palette.ink,
            }}
          >
            Ship it Friday
          </div>
          <TextLines widths={[420, 380, 340]} />
          <div style={{ marginTop: 24, display: "flex", gap: 10 }}>
            {["Get started", "Learn more"].map((label, i) => (
              <span
                key={label}
                style={{
                  fontFamily: fontSans,
                  fontSize: 14,
                  fontWeight: 600,
                  padding: "9px 18px",
                  borderRadius: 8,
                  ...(i === 0
                    ? { background: palette.primary, color: palette.card }
                    : {
                        border: `1px solid ${palette.line}`,
                        color: palette.muted,
                      }),
                }}
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      </BrowserWindow>
      {/* eyedropper cue over the highlighted heading */}
      <svg
        width="34"
        height="34"
        viewBox="0 0 24 24"
        fill="none"
        style={{ position: "absolute", top: 118, left: 96 }}
        aria-hidden="true"
      >
        <path
          d="m2 22 1-1h3l9-9M3 21v-3l9-9m6.4-3.4 2-2a1.8 1.8 0 0 1 2.8 2.8l-2 2L18 12l-1 1-6-6 1-1 4.4-3.4Z"
          stroke="#14171f"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={palette.lime}
        />
      </svg>
    </div>

    <FloatCard label="Picked color" width={240}>
      <div
        style={{
          marginTop: 10,
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <span
          style={{
            width: 34,
            height: 34,
            borderRadius: 8,
            background: palette.primary,
            outline: `1px solid ${palette.line}`,
          }}
        />
        <span
          style={{
            fontFamily: fontMono,
            fontSize: 16,
            fontWeight: 600,
          }}
        >
          #2E7D5B
        </span>
      </div>
      <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
        {[
          { on: "on white", ratio: "5.0 : 1", badge: "AA", pass: true },
          { on: "on black", ratio: "4.2 : 1", badge: "AA-L", pass: true },
        ].map((row) => (
          <div
            key={row.on}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontFamily: fontMono,
              fontSize: 13,
              color: palette.muted,
              whiteSpace: "nowrap",
            }}
          >
            <span style={{ width: 64 }}>{row.on}</span>
            <span style={{ color: palette.ink, fontWeight: 600 }}>
              {row.ratio}
            </span>
            <span
              style={{
                marginLeft: "auto",
                fontSize: 11,
                fontWeight: 700,
                color: "#14171f",
                background: row.pass ? palette.lime : palette.secondary,
                borderRadius: 999,
                padding: "3px 8px",
              }}
            >
              {row.badge}
            </span>
          </div>
        ))}
      </div>
      <p
        style={{
          margin: "12px 0 0",
          fontFamily: fontSans,
          fontSize: 13,
          color: palette.faint,
        }}
      >
        6 colors on this page
      </p>
    </FloatCard>
  </div>
)

/** Color Picker — the first page tool. */
export const ColorPickerFrame = () => (
  <FeatureLayout
    kicker="Color Picker · reads the page"
    headline="Pick any color on any page."
    lede="Click a pixel and the color is yours: the exact value, the palette it came from and the contrast it passes — without leaving the page."
    bullets={[
      "One click copies the hex",
      "See every color the page uses",
      "Contrast against white and black, checked for you",
      "Runs while you browse; nothing is uploaded",
    ]}
  >
    <ColorPickerMock />
  </FeatureLayout>
)

/* ---------------------------------------------------------------------------
 * Font Finder.
 * ------------------------------------------------------------------------- */

const FontFinderMock = () => (
  <div style={{ position: "relative", width: 560, height: 420 }}>
    <div style={{ position: "absolute", top: 0, left: 0 }}>
      <BrowserWindow url="example.com/docs">
        <div style={{ padding: "26px 32px" }}>
          <div
            style={{
              display: "inline-block",
              background: `${palette.lime}55`,
              outline: `2.5px solid ${palette.primary}`,
              borderRadius: 6,
              padding: "8px 14px",
              fontFamily: fontSans,
              fontSize: 26,
              fontWeight: 600,
              letterSpacing: "-0.02em",
              color: palette.ink,
            }}
          >
            Launch checklist
          </div>
          <TextLines widths={[430, 400, 420, 360]} />
          <TextLines widths={[300]} marginTop={16} />
        </div>
      </BrowserWindow>
    </div>

    <FloatCard label="Font Finder" width={260}>
      <div
        style={{
          marginTop: 10,
          display: "flex",
          alignItems: "center",
          gap: 14,
        }}
      >
        <span
          style={{
            fontFamily: fontSans,
            fontSize: 44,
            fontWeight: 600,
            lineHeight: 1,
            color: palette.ink,
          }}
        >
          Aa
        </span>
        <div>
          <p
            style={{
              margin: 0,
              fontFamily: fontSans,
              fontSize: 18,
              fontWeight: 600,
            }}
          >
            Inter
          </p>
          <p
            style={{
              margin: "2px 0 0",
              fontFamily: fontMono,
              fontSize: 12.5,
              color: palette.muted,
            }}
          >
            resolved, not a guess
          </p>
        </div>
      </div>
      <div style={{ marginTop: 14, display: "grid", gap: 7 }}>
        {["Inter", "system-ui", "sans-serif"].map((family, i) => (
          <div
            key={family}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontFamily: fontMono,
              fontSize: 13,
              color: i === 0 ? palette.ink : palette.faint,
              fontWeight: i === 0 ? 600 : 400,
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                background: i === 0 ? palette.lime : palette.line,
                outline: i === 0 ? `1px solid ${palette.ink}` : "none",
              }}
            />
            {family}
          </div>
        ))}
      </div>
      <p
        style={{
          margin: "12px 0 0",
          paddingTop: 10,
          borderTop: `1px solid ${palette.lineSoft}`,
          fontFamily: fontMono,
          fontSize: 13,
          color: palette.muted,
        }}
      >
        26px · 600 · 1.2
      </p>
    </FloatCard>
  </div>
)

/** Font Finder — the second page tool. */
export const FontFinderFrame = () => (
  <FeatureLayout
    kicker="Font Finder · reads the page"
    headline="Know which fonts a page really uses."
    lede="Point at any text and Font Finder names the family that actually rendered, the stack behind it, and the exact size, weight and line height."
    bullets={[
      "The resolved font, not a guess",
      "The full fallback stack, step by step",
      "Size, weight and line height at a glance",
      "Computed locally, instantly",
    ]}
  >
    <FontFinderMock />
  </FeatureLayout>
)

/* ---------------------------------------------------------------------------
 * Page Screenshot.
 * ------------------------------------------------------------------------- */

const PageScreenshotMock = () => (
  <div style={{ position: "relative", width: 560, height: 420 }}>
    {/* dashed full-page outline wrapping the browser window */}
    <div
      style={{
        position: "absolute",
        top: -14,
        left: -14,
        right: 64,
        bottom: -14,
        border: `2.5px dashed ${palette.primary}`,
        borderRadius: 18,
      }}
    />
    <span
      style={{
        position: "absolute",
        top: -32,
        left: 4,
        fontFamily: fontMono,
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: palette.primary,
        background: palette.card,
        border: `1px solid ${palette.line}`,
        borderRadius: 999,
        padding: "5px 12px",
      }}
    >
      full page · beyond the fold
    </span>
    <div style={{ position: "absolute", top: 0, left: 0 }}>
      <BrowserWindow url="example.com/launch" height={380}>
        <div style={{ padding: "22px 32px" }}>
          <span
            style={{
              display: "inline-block",
              borderRadius: 6,
              background: palette.secondary,
              width: 220,
              height: 26,
            }}
          />
          <TextLines widths={[430, 400, 420]} />
          <TextLines widths={[300, 380, 340]} marginTop={16} />
          <TextLines widths={[400, 360]} marginTop={16} />
        </div>
      </BrowserWindow>
    </div>

    <FloatCard label="Page Screenshot" width={250}>
      <div
        style={{
          marginTop: 10,
          display: "flex",
          alignItems: "center",
          gap: 10,
          fontFamily: fontSans,
          fontSize: 15,
          fontWeight: 600,
          color: "#14171f",
          background: palette.lime,
          borderRadius: 8,
          padding: "10px 14px",
        }}
      >
        <Camera className="size-4" aria-hidden="true" />
        Capture full page
      </div>
      <div
        style={{
          marginTop: 12,
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontFamily: fontMono,
          fontSize: 13,
          color: palette.muted,
        }}
      >
        <Check
          className="size-4"
          style={{ color: palette.success }}
          aria-hidden="true"
        />
        launch-page.png
      </div>
      <p
        style={{
          margin: "6px 0 0",
          fontFamily: fontMono,
          fontSize: 12.5,
          color: palette.faint,
        }}
      >
        1440 × 3,840 · one PNG
      </p>
    </FloatCard>
  </div>
)

/** Page Screenshot — the third page tool. */
export const PageScreenshotFrame = () => (
  <FeatureLayout
    kicker="Page Screenshot · reads the page"
    headline="Capture the whole page, not just the screen."
    lede="One capture takes the full scroll — header, footer and everything between — and saves it as a single PNG in your downloads."
    bullets={[
      "Full-page capture, top to bottom",
      "Saved as one PNG, no stitching by hand",
      "No watermark, no upload",
      "Built for long, scroll-heavy pages",
    ]}
  >
    <PageScreenshotMock />
  </FeatureLayout>
)

/* ---------------------------------------------------------------------------
 * Open Graph Preview.
 * ------------------------------------------------------------------------- */

const OgPreviewMock = () => (
  <div style={{ position: "relative", width: 560, height: 420 }}>
    <div style={{ position: "absolute", top: 12, left: 0 }}>
      <BrowserWindow url="example.com/launch" height={360}>
        <div style={{ padding: "24px 32px" }}>
          <span
            style={{
              display: "inline-block",
              borderRadius: 6,
              background: palette.secondary,
              width: 260,
              height: 24,
            }}
          />
          <TextLines widths={[420, 390, 340]} />
          <div style={{ marginTop: 22, display: "grid", gap: 10 }}>
            <span
              style={{
                fontFamily: fontMono,
                fontSize: 13,
                color: palette.muted,
                background: palette.paper,
                border: `1px solid ${palette.line}`,
                borderRadius: 6,
                padding: "10px 14px",
              }}
            >
              &lt;meta property=&quot;og:title&quot; …&gt;
            </span>
            <span
              style={{
                fontFamily: fontMono,
                fontSize: 13,
                color: palette.muted,
                background: palette.paper,
                border: `1px solid ${palette.line}`,
                borderRadius: 6,
                padding: "10px 14px",
              }}
            >
              &lt;meta property=&quot;og:image&quot; …&gt;
            </span>
          </div>
        </div>
      </BrowserWindow>
    </div>

    {/* the share card the tool renders */}
    <div
      style={{
        position: "absolute",
        right: 0,
        bottom: 0,
        width: 320,
        borderRadius: 12,
        border: `1px solid ${palette.line}`,
        background: palette.white,
        boxShadow: "0 24px 48px -24px rgba(20,23,31,0.4)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          height: 132,
          background: palette.lime,
          display: "grid",
          placeItems: "center",
        }}
      >
        <BrandMark size={72} />
      </div>
      <div style={{ padding: "14px 16px 16px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontFamily: fontMono,
            fontSize: 12,
            color: palette.faint,
          }}
        >
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 4,
              background: palette.lime,
              outline: `1px solid ${palette.line}`,
            }}
          />
          example.com
        </div>
        <p
          style={{
            margin: "6px 0 0",
            fontFamily: fontSans,
            fontSize: 16,
            fontWeight: 600,
            lineHeight: 1.3,
            color: palette.ink,
          }}
        >
          Ship it Friday — the launch checklist
        </p>
        <p
          style={{
            margin: "4px 0 0",
            fontFamily: fontSans,
            fontSize: 13.5,
            lineHeight: 1.4,
            color: palette.muted,
          }}
        >
          Plan, build and ship your side project in one weekend.
        </p>
        <div
          style={{
            marginTop: 12,
            display: "flex",
            gap: 6,
            fontFamily: fontMono,
            fontSize: 11.5,
            color: palette.muted,
          }}
        >
          {["title 41/60", "description 68/160"].map((chip) => (
            <span
              key={chip}
              style={{
                border: `1px solid ${palette.line}`,
                borderRadius: 999,
                padding: "4px 10px",
                background: palette.card,
              }}
            >
              {chip} ✓
            </span>
          ))}
        </div>
      </div>
    </div>
  </div>
)

/** Open Graph Preview — the popup's share-card checker. */
export const OgPreviewFrame = () => (
  <FeatureLayout
    kicker="Open Graph Preview · in the popup"
    headline="See a link the way feeds will show it."
    lede="Open the popup on any page and check its share card: the image, the title and the description, with lengths flagged before you post the link anywhere."
    bullets={[
      "The card social apps will draw, in one glance",
      "Title and description lengths checked",
      "Missing tags are called out, not guessed",
      "Runs in the popup; nothing is sent anywhere",
    ]}
  >
    <OgPreviewMock />
  </FeatureLayout>
)

/* ---------------------------------------------------------------------------
 * Website tools.
 * ------------------------------------------------------------------------- */

type Token = { text: string; color?: string; weight?: number }

const codeLines: Token[][] = [
  [{ text: "{" }],
  [{ text: '  "invoice": ', color: palette.ink, weight: 600 }, { text: "{" }],
  [
    { text: '    "number": ', color: palette.ink, weight: 600 },
    { text: '"INV-2026-0042",', color: palette.info },
  ],
  [
    { text: '    "issued": ', color: palette.ink, weight: 600 },
    { text: '"2026-12-20",', color: palette.info },
  ],
  [
    { text: '    "total": ', color: palette.ink, weight: 600 },
    { text: "1240.00,", color: palette.success },
  ],
  [
    { text: '    "currency": ', color: palette.ink, weight: 600 },
    { text: '"USD",', color: palette.info },
  ],
  [{ text: '    "items": ', color: palette.ink, weight: 600 }, { text: "[" }],
  [
    { text: "      { ", color: palette.faint },
    { text: '"name": ', color: palette.ink, weight: 600 },
    { text: '"Landing page", ', color: palette.info },
    { text: '"rate": ', color: palette.ink, weight: 600 },
    { text: "60 ", color: palette.success },
    { text: "}," },
  ],
  [
    { text: "      { ", color: palette.faint },
    { text: '"name": ', color: palette.ink, weight: 600 },
    { text: '"Brand refresh", ', color: palette.info },
    { text: '"rate": ', color: palette.ink, weight: 600 },
    { text: "40 ", color: palette.success },
    { text: "}" },
  ],
  [{ text: "    ]" }],
  [{ text: "  }" }],
  [{ text: "}" }],
]

const EditorMock = () => (
  <div
    style={{
      width: 540,
      borderRadius: 12,
      border: `1px solid ${palette.line}`,
      background: palette.card,
      overflow: "hidden",
      boxShadow: "0 32px 64px -32px rgba(20,23,31,0.35)",
    }}
  >
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "12px 16px",
        borderBottom: `1px solid ${palette.line}`,
        background: palette.card,
      }}
    >
      <span
        style={{
          fontFamily: fontMono,
          fontSize: 15,
          fontWeight: 600,
          color: palette.ink,
          background: palette.paper,
          border: `1px solid ${palette.line}`,
          borderRadius: 6,
          padding: "6px 12px",
        }}
      >
        invoice-api.json
      </span>
      <span
        style={{
          fontFamily: fontMono,
          fontSize: 13,
          fontWeight: 600,
          color: palette.muted,
          padding: "6px 10px",
          borderRadius: 6,
        }}
      >
        output.yaml
      </span>
    </div>

    <div
      style={{
        padding: "18px 0",
        fontFamily: fontMono,
        fontSize: 17,
        lineHeight: 1.65,
      }}
    >
      {codeLines.map((line, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            gap: 18,
            padding: "0 18px",
            background: i === 2 ? palette.accentWash : "transparent",
            whiteSpace: "pre",
          }}
        >
          <span style={{ color: palette.faint, width: 22, textAlign: "right" }}>
            {i + 1}
          </span>
          <span>
            {line.map((token, j) => (
              <span
                key={j}
                style={{
                  color: token.color ?? palette.muted,
                  fontWeight: token.weight ?? 400,
                }}
              >
                {token.text}
              </span>
            ))}
          </span>
        </div>
      ))}
    </div>

    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "12px 18px",
        borderTop: `1px solid ${palette.line}`,
        fontFamily: fontMono,
        fontSize: 14,
        color: palette.muted,
      }}
    >
      <span
        style={{
          width: 9,
          height: 9,
          borderRadius: 999,
          background: palette.success,
        }}
      />
      Valid JSON · 12 lines · formatted with 2-space indent
    </div>
  </div>
)

/** Formatters & converters — website. */
export const FormattersFrame = () => (
  <FeatureLayout
    kicker="Formatters · website"
    headline="Paste it, fix it, copy it."
    lede="JSON, YAML and cURL open in a real code editor: formatted, validated and converted without a single upload."
    bullets={[
      "Full code editor with keyboard shortcuts",
      "Errors pointed at the exact line",
      "Convert JSON ↔ YAML, cURL → fetch or axios",
      "Sample data one click away",
    ]}
  >
    <EditorMock />
  </FeatureLayout>
)

/* ---------------------------------------------------------------------------
 * JWT decoder.
 * ------------------------------------------------------------------------- */

const claims: [string, string, string][] = [
  ["alg", "HS256", "header"],
  ["sub", "user_8241", "payload"],
  ["name", "Tonmoy Deb", "payload"],
  ["exp", "valid for 29 more days", "payload"],
]

const JwtMock = () => (
  <div style={{ width: 520, display: "grid", gap: 18 }}>
    <div
      style={{
        display: "flex",
        borderRadius: 10,
        border: `1px solid ${palette.line}`,
        overflow: "hidden",
        fontFamily: fontMono,
        fontSize: 13,
        lineHeight: 1.6,
        color: "#14171f",
        boxShadow: "0 24px 48px -24px rgba(20,23,31,0.35)",
      }}
    >
      <span
        style={{
          flex: 1.1,
          background: palette.info,
          padding: "12px 14px",
          wordBreak: "break-all",
        }}
      >
        eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9
      </span>
      <span
        style={{
          flex: 1.6,
          background: palette.lime,
          padding: "12px 14px",
          wordBreak: "break-all",
        }}
      >
        eyJzdWIiOiJ1c2VyXzgyNDEiLCJuYW1lIjoiVG9ubW95IERlYiJ9
      </span>
      <span
        style={{
          flex: 1,
          background: palette.secondary,
          padding: "12px 14px",
          wordBreak: "break-all",
          color: palette.muted,
        }}
      >
        SflKxwRJSmeKKM2P…
      </span>
    </div>

    <div
      style={{
        borderRadius: 10,
        border: `1px solid ${palette.line}`,
        background: palette.card,
        overflow: "hidden",
      }}
    >
      {claims.map(([key, value, seg], i) => (
        <div
          key={key}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "13px 18px",
            borderBottom:
              i < claims.length - 1 ? `1px solid ${palette.lineSoft}` : "none",
            fontFamily: fontSans,
            fontSize: 17,
          }}
        >
          <span
            style={{
              fontFamily: fontMono,
              fontSize: 13,
              fontWeight: 600,
              color: seg === "payload" ? "#14171f" : palette.paperOnDark,
              background: seg === "payload" ? palette.lime : palette.info,
              borderRadius: 999,
              padding: "3px 10px",
              width: 74,
              textAlign: "center",
              flexShrink: 0,
            }}
          >
            {seg}
          </span>
          <span
            style={{
              fontFamily: fontMono,
              fontWeight: 600,
              color: palette.ink,
              width: 56,
            }}
          >
            {key}
          </span>
          <span style={{ color: palette.muted }}>{value}</span>
        </div>
      ))}
    </div>
  </div>
)

/** JWT decoder — website. */
export const JwtFrame = () => (
  <FeatureLayout
    kicker="Tokens · website"
    headline="See what's inside a token."
    lede="Paste a JSON Web Token and read its header, payload and expiry in a plain table — decoded right in your tab."
    bullets={[
      "Header, payload and claims in one table",
      "Expiry translated into human time",
      "Signature checked locally",
      "Nothing is sent anywhere to decode",
    ]}
  >
    <JwtMock />
  </FeatureLayout>
)

/* ---------------------------------------------------------------------------
 * Spreadsheet viewers.
 * ------------------------------------------------------------------------- */

const sheetRows: [string, string, string, string][] = [
  ["Landing page build", "18", "60.00", "1,080.00"],
  ["Brand refresh", "4", "40.00", "160.00"],
  ["API integration", "22", "60.00", "1,320.00"],
  ["QA & handover", "6", "45.00", "270.00"],
  ["Documentation", "3", "45.00", "135.00"],
  ["Deployment", "2", "60.00", "120.00"],
]

const SheetMock = () => (
  <div
    style={{
      width: 540,
      borderRadius: 12,
      border: `1px solid ${palette.line}`,
      background: palette.card,
      overflow: "hidden",
      boxShadow: "0 32px 64px -32px rgba(20,23,31,0.35)",
    }}
  >
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "12px 18px",
        borderBottom: `1px solid ${palette.line}`,
        fontFamily: fontMono,
        fontSize: 15,
        fontWeight: 600,
      }}
    >
      quarterly-report.csv
      <span
        style={{
          marginLeft: "auto",
          fontFamily: fontMono,
          fontSize: 12.5,
          fontWeight: 600,
          color: "#14171f",
          background: palette.lime,
          borderRadius: 999,
          padding: "4px 10px",
        }}
      >
        opened locally
      </span>
    </div>

    <table
      style={{
        width: "100%",
        borderCollapse: "collapse",
        fontFamily: fontSans,
        fontSize: 16,
      }}
    >
      <thead>
        <tr
          style={{
            background: palette.secondary,
            color: palette.ink,
            textAlign: "left",
          }}
        >
          {["Item", "Hours", "Rate", "Total"].map((head, i) => (
            <th
              key={head}
              style={{
                padding: "12px 16px",
                fontWeight: 600,
                borderBottom: `1px solid ${palette.line}`,
                textAlign: i > 0 ? "right" : "left",
                fontFamily: fontMono,
                fontSize: 13.5,
                color: palette.muted,
              }}
            >
              {head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sheetRows.map(([item, hours, rate, total], i) => (
          <tr
            key={item}
            style={{
              background:
                i === 2
                  ? `${palette.lime}33`
                  : i % 2 === 0
                    ? palette.card
                    : palette.paper,
            }}
          >
            <td
              style={{
                padding: "11px 16px",
                borderBottom: `1px solid ${palette.lineSoft}`,
                fontWeight: i === 2 ? 600 : 400,
              }}
            >
              {item}
            </td>
            {[hours, rate, total].map((value, j) => (
              <td
                key={j}
                style={{
                  padding: "11px 16px",
                  borderBottom: `1px solid ${palette.lineSoft}`,
                  textAlign: "right",
                  fontFamily: fontMono,
                  fontSize: 15,
                  color: j === 2 ? palette.ink : palette.muted,
                }}
              >
                {value}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>

    <div
      style={{
        padding: "12px 18px",
        borderTop: `1px solid ${palette.line}`,
        fontFamily: fontMono,
        fontSize: 14,
        color: palette.muted,
      }}
    >
      6 rows · sorted by Total ↓ · nothing was uploaded
    </div>
  </div>
)

/** CSV & Excel viewers — website. */
export const SpreadsheetsFrame = () => (
  <FeatureLayout
    kicker="Spreadsheets · website"
    headline="Open spreadsheets without uploading them."
    lede="CSV and Excel files open as a full-page table you can sort, search and read — the file never leaves your tab."
    bullets={[
      "CSV and .xlsx, both open in the browser",
      "Sort, search and scan big files fast",
      "Numbers and dates read like a spreadsheet should",
      "No account, no upload step",
    ]}
  >
    <SheetMock />
  </FeatureLayout>
)
