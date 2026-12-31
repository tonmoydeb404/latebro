import { Check, Pipette } from "lucide-react"
import { Headline } from "./kit"
import { BrandLockup, BrandMark } from "./logo"
import { palette } from "./palette"
import {
  AppHeader,
  Bar,
  Box,
  Canvas,
  Key,
  mono,
  Points,
  shadow,
  Surface,
} from "./parts"
import { PopupMock } from "./popup-mock"

/* ---------------------------------------------------------------------------
 * The popup tour: the toolbox fanned out, list first, two tools behind it.
 * ------------------------------------------------------------------------- */

export const PopupFrame = () => (
  <Canvas>
    <Box
      x={0}
      y={54}
      w={1280}
      style={{ display: "grid", justifyItems: "center" }}
    >
      <Headline size={56}>The whole toolbox, one click away.</Headline>
      <div style={{ marginTop: 22 }}>
        <Points
          items={[
            "Color Picker, Font Finder",
            "Page Screenshot, OG Preview",
            "Everything stays local",
          ]}
        />
      </div>
    </Box>

    <Box x={100} y={290} w={360} h={560} style={Surface}>
      <AppHeader name="Password Maker" />
      <div style={{ padding: 18, display: "grid", gap: 14 }}>
        <div
          style={{
            ...mono,
            fontSize: 22,
            fontWeight: 600,
            padding: "20px 14px",
            border: `1px solid ${palette.line}`,
            borderRadius: 10,
            background: palette.paper,
            wordBreak: "break-all",
          }}
        >
          t7#Vq-9mLx!2Rd
        </div>
        <Bar w="100%" h={8} color={palette.primary} />
        <div style={{ fontSize: 14, color: palette.muted }}>
          Very strong · 14 characters
        </div>
        {["Uppercase", "Numbers", "Symbols"].map((label) => (
          <div
            key={label}
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 15,
            }}
          >
            {label}
            <Check size={18} color={palette.primary} />
          </div>
        ))}
        <Key on style={{ padding: 11 }}>
          Copy password
        </Key>
      </div>
    </Box>

    <Box x={820} y={290} w={360} h={560} style={Surface}>
      <AppHeader name="Notes" />
      <div style={{ padding: 18, fontSize: 16, display: "grid", gap: 16 }}>
        <div style={{ fontWeight: 600 }}>Before the launch</div>
        {[
          "Check the share card",
          "Grab the brand green",
          "Screenshot the pricing page",
          "Flush DNS after the move",
        ].map((line) => (
          <div
            key={line}
            style={{
              display: "flex",
              gap: 10,
              paddingBottom: 14,
              borderBottom: `1px solid ${palette.lineSoft}`,
            }}
          >
            {line}
          </div>
        ))}
      </div>
    </Box>

    <Box x={460} y={238}>
      <PopupMock full />
    </Box>
  </Canvas>
)

/* ---------------------------------------------------------------------------
 * Color Picker: a loupe over the page, the picked color, the page's palette.
 * ------------------------------------------------------------------------- */

const ramp = [
  "#d7ebe0",
  "#a9d3bd",
  "#6fb392",
  "#2e7d5b",
  "#25664a",
  "#1b4b37",
  "#123125",
]
const pageColors = [
  "#2e7d5b",
  "#c6f432",
  "#14171f",
  "#363b48",
  "#6b7180",
  "#dcd8ce",
  "#ebe6da",
  "#f7f3eb",
  "#ffffff",
]

export const ColorPickerFrame = () => (
  <Canvas>
    <Box x={72} y={60} w={460}>
      <Headline size={64}>Pick any color.</Headline>
      <div style={{ marginTop: 28 }}>
        <Points
          column
          items={[
            "One click copies the hex",
            "Every color on the page",
            "Contrast checked for you",
          ]}
        />
      </div>
    </Box>

    {/* the loupe: magnified pixels on the edge of a button */}
    <Box
      x={545}
      y={64}
      w={360}
      h={360}
      style={{
        borderRadius: "50%",
        overflow: "hidden",
        border: `10px solid ${palette.ink}`,
        boxShadow: shadow,
        display: "grid",
        gridTemplateColumns: "repeat(11, 1fr)",
        background: palette.white,
      }}
    >
      {Array.from({ length: 121 }, (_, i) => {
        const col = i % 11
        const row = Math.floor(i / 11)
        const inside = col + row > 7
        const edge = col + row === 7
        return (
          <div
            key={i}
            style={{
              background: edge ? "#97bfac" : inside ? "#2e7d5b" : palette.white,
              boxShadow: "inset 0 0 0 0.5px rgba(20,23,31,0.14)",
              outline:
                col === 5 && row === 5 ? `3px solid ${palette.lime}` : "none",
              outlineOffset: -3,
            }}
          />
        )
      })}
    </Box>
    <Box
      x={668}
      y={402}
      style={{
        ...mono,
        background: palette.ink,
        color: palette.lime,
        fontSize: 18,
        fontWeight: 600,
        padding: "8px 16px",
        borderRadius: 8,
      }}
    >
      #2E7D5B
    </Box>

    <Box x={928} y={60} w={292} style={Surface}>
      <AppHeader name="Color Picker" />
      <div style={{ padding: 16, display: "grid", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 8,
              background: "#2e7d5b",
            }}
          />
          <div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>Sea green</div>
            <div style={{ ...mono, fontSize: 13, color: palette.muted }}>
              #2E7D5B
            </div>
          </div>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            gap: 4,
          }}
        >
          {ramp.map((hex, i) => (
            <div
              key={hex}
              style={{
                height: 28,
                borderRadius: 6,
                background: hex,
                outline: i === 3 ? `2px solid ${palette.ink}` : "none",
                outlineOffset: 2,
              }}
            />
          ))}
        </div>
        {[
          ["on white", "5.0:1", "AA"],
          ["on black", "4.2:1", "Fails AA"],
        ].map(([on, ratio, mark]) => (
          <div
            key={on}
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 13,
              padding: "7px 10px",
              border: `1px solid ${palette.line}`,
              borderRadius: 6,
            }}
          >
            <span style={{ color: palette.muted }}>{on}</span>
            <span style={mono}>{ratio}</span>
            <span style={{ fontWeight: 600 }}>{mark}</span>
          </div>
        ))}
        <Key on style={{ padding: 10 }}>
          <Pipette size={16} /> Pick from page
        </Key>
      </div>
    </Box>

    <Box x={72} y={528} w={1148} h={320} style={{ ...Surface, padding: 26 }}>
      <div style={{ fontSize: 16, fontWeight: 600 }}>Colors on this page</div>
      <div
        style={{
          marginTop: 18,
          display: "grid",
          gridTemplateColumns: "repeat(9, 1fr)",
          gap: 14,
        }}
      >
        {pageColors.map((hex) => (
          <div key={hex}>
            <div
              style={{
                height: 140,
                borderRadius: 10,
                background: hex,
                border: `1px solid ${palette.line}`,
              }}
            />
            <div style={{ ...mono, marginTop: 10, fontSize: 14 }}>
              {hex.toUpperCase()}
            </div>
          </div>
        ))}
      </div>
    </Box>
  </Canvas>
)

/* ---------------------------------------------------------------------------
 * Font Finder: the hover tip on the page, the families it found underneath.
 * ------------------------------------------------------------------------- */

const families = [
  {
    name: "Georgia",
    kind: "Serif · 2 weights",
    share: 62,
    face: "Georgia, serif",
  },
  {
    name: "Helvetica Neue",
    kind: "Sans serif · 3 weights",
    share: 31,
    face: "'Helvetica Neue', Arial, sans-serif",
  },
  { name: "Menlo", kind: "Monospace", share: 7, face: "Menlo, monospace" },
]

export const FontFinderFrame = () => (
  <Canvas>
    <Box
      x={0}
      y={46}
      w={1280}
      style={{ display: "grid", justifyItems: "center" }}
    >
      <Headline size={60}>Which font is that?</Headline>
      <div style={{ marginTop: 20 }}>
        <Points
          items={[
            "The resolved font, not a guess",
            "The stack behind it",
            "Size, weight, line height",
          ]}
        />
      </div>
    </Box>

    <Box
      x={72}
      y={210}
      w={1136}
      h={300}
      style={{ ...Surface, background: palette.white }}
    >
      <Box
        x={56}
        y={50}
        style={{
          fontFamily: "Georgia, serif",
          fontSize: 76,
          fontWeight: 700,
          whiteSpace: "nowrap",
          padding: "2px 14px",
          outline: `3px solid ${palette.primary}`,
          background: `${palette.lime}55`,
        }}
      >
        Launch checklist
      </Box>
      <Box x={70} y={190} style={{ display: "grid", gap: 16 }}>
        <Bar w={520} />
        <Bar w={470} />
        <Bar w={500} />
      </Box>
      <Box
        x={742}
        y={74}
        w={330}
        style={{
          background: palette.ink,
          color: palette.paper,
          borderRadius: 10,
          padding: "20px 24px",
          boxShadow: shadow,
        }}
      >
        <div
          style={{
            fontSize: 30,
            fontFamily: "Georgia, serif",
            fontWeight: 700,
          }}
        >
          Georgia
        </div>
        <div
          style={{ ...mono, fontSize: 15, marginTop: 8, color: palette.lime }}
        >
          76px · 700 · 1.35
        </div>
        <div style={{ ...mono, fontSize: 13, marginTop: 14, opacity: 0.7 }}>
          Georgia, serif
        </div>
      </Box>
    </Box>

    {families.map((f, i) => (
      <Box
        key={f.name}
        x={72 + i * 386}
        y={536}
        w={364}
        h={300}
        style={Surface}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "16px 20px",
            borderBottom: `1px solid ${palette.line}`,
          }}
        >
          <div>
            <div style={{ fontSize: 22, fontWeight: 600 }}>{f.name}</div>
            <div style={{ fontSize: 13, color: palette.muted }}>{f.kind}</div>
          </div>
          <div style={{ fontSize: 14, color: palette.muted }}>{f.share}%</div>
        </div>
        <div style={{ padding: 20 }}>
          <div
            style={{
              fontFamily: f.face,
              fontSize: 25,
              lineHeight: 1.3,
              height: 68,
            }}
          >
            The quick brown fox jumps over
          </div>
          <div
            style={{
              marginTop: 16,
              height: 6,
              borderRadius: 6,
              background: palette.secondary,
            }}
          >
            <Bar w={`${f.share}%`} h={6} color={palette.primary} />
          </div>
        </div>
      </Box>
    ))}
  </Canvas>
)

/* ---------------------------------------------------------------------------
 * Page Screenshot: the long page on the left, the framed file on the right.
 * ------------------------------------------------------------------------- */

const LongPage = () => (
  <div style={{ padding: "30px 26px", display: "grid", gap: 14 }}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{ display: "grid", gap: 14, marginBottom: 14 }}>
        <Bar w={170} h={22} color={palette.ink} />
        <Bar w="100%" />
        <Bar w="84%" />
        <Bar
          w="100%"
          h={120}
          color={i === 1 ? palette.accentWash : palette.paper}
        />
        <Bar w="92%" />
      </div>
    ))}
  </div>
)

export const PageScreenshotFrame = () => (
  <Canvas>
    <Box
      x={72}
      y={-20}
      w={330}
      h={860}
      style={{ ...Surface, background: palette.white, borderRadius: 0 }}
    >
      <LongPage />
    </Box>
    <Box
      x={48}
      y={430}
      w={378}
      style={{ borderTop: `3px dashed ${palette.primary}` }}
    />
    <Box
      x={296}
      y={414}
      style={{
        ...mono,
        fontSize: 13,
        fontWeight: 600,
        background: palette.primary,
        color: palette.card,
        padding: "6px 12px",
        borderRadius: 999,
      }}
    >
      the fold
    </Box>

    <Box x={480} y={56}>
      <Headline size={60}>Capture the whole page.</Headline>
      <div style={{ marginTop: 22 }}>
        <Points
          items={[
            "Full scroll, one PNG",
            "No stitching by hand",
            "No watermark, no upload",
          ]}
        />
      </div>
    </Box>

    {/* the saved file, on the backdrop the tool adds */}
    <Box
      x={480}
      y={218}
      w={728}
      h={436}
      style={{
        background: palette.primary,
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      <Box
        x={204}
        y={26}
        w={320}
        h={384}
        style={{
          background: palette.white,
          borderRadius: 10,
          overflow: "hidden",
          boxShadow: shadow,
        }}
      >
        <div
          style={{
            display: "flex",
            gap: 6,
            padding: "9px 12px",
            background: palette.card,
          }}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{
                width: 8,
                height: 8,
                borderRadius: 8,
                background: palette.line,
              }}
            />
          ))}
        </div>
        <div
          style={{
            transform: "scale(0.46)",
            transformOrigin: "top left",
            width: 696,
          }}
        >
          <LongPage />
        </div>
      </Box>
      <Box
        x={20}
        y={384}
        style={{ ...mono, fontSize: 13, color: palette.card }}
      >
        launch-page.png
      </Box>
    </Box>

    <Box
      x={480}
      y={678}
      w={728}
      style={{
        ...Surface,
        padding: 18,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <div style={{ display: "flex" }}>
        <Key on>Full page</Key>
        <Key>Visible area</Key>
      </div>
      <div style={{ display: "flex" }}>
        <Key>Plain</Key>
        <Key>Card</Key>
        <Key on>Browser</Key>
      </div>
      <Key
        on
        style={{
          padding: "11px 18px",
          background: palette.ink,
          borderColor: palette.ink,
          color: palette.lime,
        }}
      >
        Capture and download
      </Key>
    </Box>
  </Canvas>
)

/* ---------------------------------------------------------------------------
 * Social preview: the same link as each place would show it.
 * ------------------------------------------------------------------------- */

const ShareCard = ({
  x,
  y,
  w,
  image,
  place,
}: {
  x: number
  y: number
  w: number
  image: number
  place: string
}) => (
  <Box x={x} y={y} w={w} style={Surface}>
    <div
      style={{
        padding: "12px 16px",
        fontSize: 14,
        fontWeight: 600,
        borderBottom: `1px solid ${palette.line}`,
      }}
    >
      {place}
    </div>
    <div
      style={{
        height: image,
        background: palette.lime,
        display: "grid",
        placeItems: "center",
      }}
    >
      <BrandMark size={Math.min(96, image * 0.55)} />
    </div>
    <div style={{ padding: "14px 16px 18px" }}>
      <div style={{ fontSize: 12, color: palette.muted }}>example.com</div>
      <div style={{ fontSize: 18, fontWeight: 600 }}>
        Ship it Friday: the launch checklist
      </div>
      <div style={{ fontSize: 14, color: palette.muted }}>
        Plan, build and ship in one weekend.
      </div>
    </div>
  </Box>
)

export const OgPreviewFrame = () => (
  <Canvas>
    <ShareCard x={72} y={56} w={450} image={230} place="Facebook" />
    <ShareCard x={546} y={110} w={360} image={180} place="LinkedIn" />
    <ShareCard x={930} y={56} w={278} image={150} place="Slack" />

    <Box x={72} y={562}>
      <Headline size={60}>See the share card.</Headline>
      <div style={{ marginTop: 22 }}>
        <Points
          items={[
            "Image, title, description",
            "Lengths checked",
            "Missing tags flagged",
          ]}
        />
      </div>
    </Box>

    <Box x={858} y={520} w={350} style={Surface}>
      <AppHeader name="Open Graph Preview" />
      <div style={{ padding: 16, display: "grid", gap: 10, fontSize: 14 }}>
        {[
          ["og:title", "36 / 60"],
          ["og:description", "36 / 160"],
          ["og:image", "1200 × 630"],
        ].map(([tag, value]) => (
          <div
            key={tag}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span
              style={{ ...mono, display: "flex", gap: 8, alignItems: "center" }}
            >
              <Check size={16} color={palette.primary} />
              {tag}
            </span>
            <span style={{ color: palette.muted }}>{value}</span>
          </div>
        ))}
      </div>
    </Box>
  </Canvas>
)

/* ---------------------------------------------------------------------------
 * JSON Editor: the whole workbench, split in two, wall to wall.
 * ------------------------------------------------------------------------- */

const formatted = [
  "{",
  '  "invoice": {',
  '    "number": "INV-2026-0042",',
  '    "issued": "2026-12-20",',
  '    "total": 1240.00,',
  '    "items": [',
  '      { "name": "Landing page", "rate": 60 },',
  '      { "name": "Brand refresh", "rate": 40 }',
  "    ]",
  "  }",
  "}",
]

const Code = ({ lines }: { lines: string[] }) => (
  <div style={{ ...mono, fontSize: 16, lineHeight: 1.75, padding: "14px 0" }}>
    {lines.map((line, i) => (
      <div
        key={i}
        style={{
          display: "flex",
          gap: 16,
          padding: "0 16px",
          whiteSpace: "pre",
        }}
      >
        <span style={{ width: 20, textAlign: "right", color: palette.faint }}>
          {i + 1}
        </span>
        {line}
      </div>
    ))}
  </div>
)

export const FormattersFrame = () => (
  <Canvas>
    <Box x={72} y={50}>
      <Headline size={56}>Paste it, fix it, copy it.</Headline>
      <div style={{ marginTop: 20 }}>
        <Points
          items={[
            "A real code editor",
            "Errors at the exact line",
            "JSON ↔ YAML, cURL → fetch",
          ]}
        />
      </div>
    </Box>

    <Box x={72} y={214} w={1136} h={620} style={Surface}>
      <AppHeader name="JSON Editor">
        <Key>Paste</Key>
        <Key>Minify</Key>
        <Key on>Copy</Key>
      </AppHeader>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "430px 1fr",
          height: 502,
        }}
      >
        <div
          style={{
            ...mono,
            fontSize: 16,
            lineHeight: 1.75,
            padding: 16,
            color: palette.muted,
            borderRight: `1px solid ${palette.line}`,
            wordBreak: "break-all",
          }}
        >
          {
            '{"invoice":{"number":"INV-2026-0042","issued":"2026-12-20","total":1240.00,"items":[{"name":"Landing page","rate":60},{"name":"Brand refresh","rate":40}]}}'
          }
        </div>
        <div style={{ background: palette.white }}>
          <Code lines={formatted} />
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "0 16px",
          height: 40,
          borderTop: `1px solid ${palette.line}`,
          fontSize: 13,
          color: palette.primary,
        }}
      >
        <Check size={16} /> Valid JSON
      </div>
    </Box>
  </Canvas>
)

/* ---------------------------------------------------------------------------
 * JWT Decoder: the colored token first, then what each part says.
 * ------------------------------------------------------------------------- */

export const JwtFrame = () => (
  <Canvas>
    <Box
      x={72}
      y={48}
      w={1136}
      h={270}
      style={{
        ...Surface,
        background: palette.ink,
        borderColor: palette.ink,
        padding: "30px 36px",
      }}
    >
      <div
        style={{
          ...mono,
          fontSize: 36,
          lineHeight: 1.5,
          wordBreak: "break-all",
        }}
      >
        <span style={{ color: palette.lime }}>
          eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9
        </span>
        <span style={{ color: palette.paper }}>
          .eyJzdWIiOiJ1c2VyXzgyNDEiLCJyb2xlIjoiZWRpdG9yIiwiZXhwIjoxODAxMjY3MjAwfQ
        </span>
        <span style={{ color: palette.faint }}>
          .SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
        </span>
      </div>
    </Box>

    <Box x={72} y={354} w={440}>
      <Headline size={54}>What&apos;s inside a token.</Headline>
      <div style={{ marginTop: 30 }}>
        <Points
          column
          items={[
            "Header, payload, claims",
            "Expiry in plain words",
            "Decoded in your tab",
          ]}
        />
      </div>
    </Box>

    <Box x={548} y={354} w={660} h={480} style={Surface}>
      <AppHeader name="JWT Decoder">
        <Key>Paste</Key>
      </AppHeader>
      <div
        style={{
          padding: "18px 22px",
          fontSize: 14,
          color: palette.primary,
          display: "flex",
          gap: 8,
          borderBottom: `1px solid ${palette.line}`,
        }}
      >
        <Check size={18} /> Not expired · 29 days left
      </div>
      <div style={{ display: "flex", padding: "12px 22px" }}>
        <Key on>Payload</Key>
        <Key>Header</Key>
      </div>
      {[
        ["sub", "user_8241"],
        ["role", "editor"],
        ["exp", "1801267200"],
      ].map(([claim, value]) => (
        <div
          key={claim}
          style={{
            ...mono,
            display: "grid",
            gridTemplateColumns: "150px 1fr",
            padding: "17px 22px",
            fontSize: 18,
            borderBottom: `1px solid ${palette.lineSoft}`,
          }}
        >
          <span style={{ fontWeight: 600 }}>{claim}</span>
          <span style={{ color: palette.muted }}>{value}</span>
        </div>
      ))}
    </Box>
  </Canvas>
)

/* ---------------------------------------------------------------------------
 * CSV and Excel: the grid is the picture; it runs off the sheet.
 * ------------------------------------------------------------------------- */

const items = [
  "Landing page build",
  "Brand refresh",
  "API integration",
  "QA and handover",
  "Documentation",
  "Deployment",
  "Design review",
  "Analytics setup",
  "Copywriting",
  "Support",
]
const hours = [18, 4, 22, 6, 3, 2, 5, 8, 7, 4]
const columns = "64px 340px 150px 150px 190px 200px 200px"

export const SpreadsheetsFrame = () => (
  <Canvas>
    <Box x={0} y={0} w={1280} h={232} style={{ background: palette.ink }}>
      <Box x={72} y={48}>
        <BrandLockup markSize={34} fontSize={23} color={palette.paper} />
        <Headline size={56} color={palette.paper} style={{ marginTop: 22 }}>
          Spreadsheets, no upload.
        </Headline>
      </Box>
      <Box x={900} y={74}>
        <Points
          column
          color={palette.paper}
          items={[
            "CSV and .xlsx",
            "Sort, search, scan",
            "The file never leaves",
          ]}
        />
      </Box>
    </Box>

    <Box x={0} y={232} w={1280}>
      <AppHeader name="CSV Editor">
        <span
          style={{
            ...mono,
            fontWeight: 400,
            color: palette.muted,
            marginRight: 12,
          }}
        >
          quarterly-report.csv
        </span>
        <Key>Open</Key>
        <Key on>Download</Key>
      </AppHeader>
      {[
        ["", "Item", "Hours", "Rate", "Total", "Status", "Due"],
        ...items.map((item, i) => [
          String(i + 1),
          item,
          String(hours[i]),
          "60.00",
          `${(hours[i]! * 60).toLocaleString("en-US")}.00`,
          i % 3 ? "Paid" : "Sent",
          `2026-12-${10 + i}`,
        ]),
      ].map((row, r) => (
        <div
          key={r}
          style={{
            display: "grid",
            gridTemplateColumns: columns,
            height: 47,
            background:
              r === 0
                ? palette.secondary
                : r === 3
                  ? palette.accentWash
                  : palette.white,
            borderBottom: `1px solid ${palette.line}`,
            fontSize: 17,
            fontWeight: r === 0 ? 600 : 400,
          }}
        >
          {row.map((cell, c) => (
            <div
              key={c}
              style={{
                padding: "0 16px",
                display: "flex",
                alignItems: "center",
                borderRight: `1px solid ${palette.line}`,
                color: c === 0 ? palette.faint : palette.ink,
                justifyContent: c > 1 && c < 5 ? "flex-end" : "flex-start",
              }}
            >
              {cell}
            </div>
          ))}
        </div>
      ))}
    </Box>
  </Canvas>
)
