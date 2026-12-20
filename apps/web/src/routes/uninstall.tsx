import { Link, createFileRoute } from "@tanstack/react-router"

import { brand } from "~/lib/brand"
import { Section } from "~/components/legal-page"
import { StaticPage } from "~/components/static-page"

export const Route = createFileRoute("/uninstall")({
  head: () => {
    const title = `Uninstalled | ${brand.name}`
    const description = `The ${brand.name} extension was removed. Nothing was ever uploaded while you used it, and there is no account to delete.`
    return {
      meta: [
        { title },
        { name: "description", content: description },
        // Only ever opened by the browser after an uninstall, not by search.
        { name: "robots", content: "noindex" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    }
  },
  component: UninstalledPage,
})

/** Opened by the browser via runtime.setUninstallURL after the extension is removed. */
function UninstalledPage() {
  return (
    <StaticPage>
      <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
        Sorry to see you go
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-pretty text-muted-foreground">
        The {brand.name} extension has been removed from your browser. Nothing
        you pasted or opened was ever uploaded, and nothing about you was kept
        on a server. There was never a server.
      </p>

      <div className="[&>section:first-of-type]:mt-12">
        <Section title="What the browser removed">
          <p>
            Everything the extension kept — notes clipped from pages, your
            recent tools, your theme choice — lived in the browser&apos;s own
            extension storage. Removing the extension deleted it, along with
            any settings you had chosen in the popup. There is no account to
            delete, because there is no account.
          </p>
        </Section>

        <Section title="What may still be on this device">
          <p>
            If you used the tools on this website, some of them remember work
            in this site&apos;s local storage, under keys starting with{" "}
            <strong>latebro:</strong> — a scratchpad draft, an expense log,
            saved invoice details. That data never left your device, and it
            stays there until you remove it: delete entries inside each tool,
            or clear this site&apos;s data in your browser settings.
          </p>
        </Section>

        <Section title="Tell us what went wrong">
          <p>
            Missing a tool, or something that broke on a page you use? A
            one-line note is enough: open an issue on{" "}
            <a
              href={brand.social.github}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>{" "}
            or email{" "}
            <a href={`mailto:${brand.developer.email}`}>
              {brand.developer.email}
            </a>
            . It genuinely helps decide what gets built next.
          </p>
        </Section>
      </div>

      <p className="mt-10 text-muted-foreground">
        The website tools all work without the extension —{" "}
        <Link
          to="/"
          className="underline underline-offset-4 hover:text-foreground"
        >
          browse them here
        </Link>
        .
      </p>
    </StaticPage>
  )
}
