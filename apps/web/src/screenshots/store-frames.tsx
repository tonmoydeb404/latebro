import { BrandMark, BrandLockup } from "./logo"
import { Bullets, Chip, Frame, Glow, Headline, Lede } from "./kit"
import { fontMono, fontSans, palette } from "./palette"
import { PopupMock } from "./popup-mock"

/** Primary store screenshot — 1280x800 (16:10). */
export const HeroFrame = () => (
  <Frame width={1280} height={800}>
    <Glow style={{ top: -420, left: -320 }} />
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 64,
        padding: "0 84px",
        position: "relative",
        flex: 1,
      }}
    >
      <div
        style={{
          width: 500,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <BrandLockup markSize={44} fontSize={30} tag="Open source" />
        <Headline size={58} style={{ marginTop: 32 }}>
          Free tools that run in your browser.
        </Headline>
        <Lede size={20} style={{ marginTop: 18, maxWidth: 450 }}>
          21 small tools for formatting, decoding, converting and drafting — in
          a popup and on a full website. Nothing you paste or open ever leaves
          your device.
        </Lede>
        <div style={{ marginTop: 30 }}>
          <Bullets
            size={19}
            gap={14}
            items={[
              "Formatters, decoders and generators",
              "CSV and Excel open as real tables",
              "Color Picker, Font Finder, Page Screenshot",
              "No account, no ads, open source",
            ]}
          />
        </div>
        <div
          style={{
            marginTop: 34,
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontFamily: fontSans,
            fontSize: 17,
            fontWeight: 600,
            color: palette.muted,
          }}
        >
          <span
            style={{
              background: palette.lime,
              color: "#14171f",
              borderRadius: 999,
              padding: "7px 16px",
              fontSize: 16,
              fontWeight: 700,
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            100% local
          </span>
          Chrome · Firefox · Nothing is uploaded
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
        <PopupMock />
      </div>
    </div>
  </Frame>
)

/** Small promo tile — 440x280, shown in store lists and search results. */
export const SmallTileFrame = () => (
  <Frame width={440} height={280} style={{ flexDirection: "column" }}>
    <Glow style={{ top: -280, right: -200, width: 620, height: 620 }} />
    <div
      style={{
        position: "relative",
        flex: 1,
        display: "flex",
        flexDirection: "column",
        padding: "34px 38px 30px",
      }}
    >
      <BrandLockup markSize={34} fontSize={23} tag="Open source" />
      <Headline size={31} style={{ marginTop: 24, maxWidth: 230 }}>
        Free tools that run in your browser.
      </Headline>
      <div
        style={{
          marginTop: "auto",
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontFamily: fontSans,
          fontSize: 14.5,
          fontWeight: 600,
          color: palette.muted,
        }}
      >
        <span
          style={{
            background: palette.lime,
            color: "#14171f",
            borderRadius: 999,
            padding: "5px 12px",
            fontWeight: 700,
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          100% local
        </span>
        Chrome · Firefox
      </div>
    </div>
    {/* The brand tile, whole — never cropped, so the mark reads at tile size */}
    <div
      style={{
        position: "absolute",
        top: 76,
        right: 34,
        filter: "drop-shadow(0 16px 28px rgba(20,23,31,0.22))",
      }}
    >
      <BrandMark size={124} />
    </div>
  </Frame>
)

/** Marquee promo tile — 1400x560, for featured-banner placements. */
export const MarqueeTileFrame = () => (
  <Frame width={1400} height={560} background={palette.deep}>
    <Glow style={{ top: -320, right: 420, width: 820, height: 820 }} />
    <div
      style={{
        position: "relative",
        flex: 1,
        display: "flex",
        alignItems: "center",
        gap: 72,
        padding: "0 96px",
      }}
    >
      <div style={{ width: 660, display: "flex", flexDirection: "column" }}>
        <BrandLockup
          markSize={42}
          fontSize={28}
          color={palette.paperOnDark}
          tag="Open source"
        />
        <Headline
          size={60}
          color={palette.paperOnDark}
          style={{ marginTop: 34 }}
        >
          The whole toolbox, one click away.
        </Headline>
        <Lede
          size={21}
          color={palette.mutedOnDark}
          style={{ marginTop: 20, maxWidth: 560 }}
        >
          21 free tools for JSON, CSV, tokens, invoices and more — in a popup
          and on the web. Nothing you paste or open is ever uploaded.
        </Lede>
        <div
          style={{
            marginTop: 36,
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          {["21 tools", "Chrome & Firefox", "No account", "100% local"].map(
            (chip) => (
              <span
                key={chip}
                style={{
                  fontFamily: fontMono,
                  fontSize: 16,
                  fontWeight: 600,
                  lineHeight: 1,
                  padding: "11px 18px",
                  borderRadius: 999,
                  border: `1px solid ${palette.deepLine}`,
                  color: palette.paperOnDark,
                }}
              >
                {chip}
              </span>
            )
          )}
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
        <PopupMock />
      </div>
    </div>
  </Frame>
)

/**
 * Open Graph image — 1200x630. Export it as apps/web/public/og.png (the
 * path brand.json already points to).
 */
export const OgFrame = () => (
  <Frame width={1200} height={630}>
    <Glow style={{ top: -380, left: -300 }} />
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 48,
        padding: "56px 72px",
        position: "relative",
        flex: 1,
      }}
    >
      <div style={{ width: 620, flexShrink: 0 }}>
        <BrandLockup markSize={40} fontSize={26} tag="Open source" />
        <Headline size={54} style={{ marginTop: 28 }}>
          Free tools that run in your browser.
        </Headline>
        <Lede size={19} style={{ marginTop: 16, maxWidth: 520 }}>
          Formatters, decoders, viewers and generators — running entirely in
          your browser. Nothing is uploaded.
        </Lede>
        <div
          style={{
            marginTop: 26,
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          {["JSON", "YAML", "JWT", "CSV", "Excel", "Invoices"].map((chip) => (
            <Chip key={chip}>{chip}</Chip>
          ))}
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
        <PopupMock />
      </div>
    </div>
  </Frame>
)
