import { createFileRoute } from "@tanstack/react-router"

import { StaticPage } from "~/components/static-page"
import { brand } from "~/lib/brand"
import ScreenshotsView from "~/screenshots"

export const Route = createFileRoute("/_home/screenshots")({
  head: () => {
    const title = `Store Screenshots | ${brand.name}`
    const description =
      "Pixel-perfect promo assets for the Latebro store listings. Download Chrome Web Store and Firefox Add-ons screenshots and tiles at their exact required dimensions."
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    }
  },
  component: ScreenshotsPage,
})

/**
 * The store asset press kit: every promo image the Chrome Web Store, Firefox
 * Add-ons and the website's Open Graph need, rendered as live frames that
 * export as PNGs at their exact required dimensions. Not linked from the
 * nav — reached by URL, like the CamTuner screenshots page.
 */
function ScreenshotsPage() {
  return (
    <StaticPage>
      <header className="max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Store screenshots
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-pretty text-muted-foreground">
          Pixel-perfect promo assets for the {brand.name} store listings and
          link previews. Every frame below exports as a PNG at its declared
          dimensions — exactly what each uploader expects. Nothing in the frames
          is a real screenshot of your data; all samples are fake.
        </p>
      </header>

      <div className="mt-10">
        <ScreenshotsView />
      </div>
    </StaticPage>
  )
}
