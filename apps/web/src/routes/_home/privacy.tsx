import { createFileRoute } from "@tanstack/react-router"

import { brand } from "~/lib/brand"
import { LegalPage, Section } from "~/components/legal-page"

export const Route = createFileRoute("/_home/privacy")({
  head: () => {
    const title = `Privacy Policy | ${brand.name}`
    const description =
      "Latebro collects nothing. Tools run in your browser and nothing you paste or open is uploaded. No accounts, no analytics, no ads."
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    }
  },
  component: PrivacyPolicy,
})

function PrivacyPolicy() {
  return (
    <LegalPage
      title="Privacy Policy"
      lead="Latebro tools run entirely in your browser. There is no account, no analytics and nothing uploaded. This page says exactly what that means."
      updated="December 20, 2026"
    >
      <Section title="The short version">
        <ul>
          <li>
            Nothing you type, paste or open in a tool is uploaded. The tools run
            in your tab; there is no server on the other end.
          </li>
          <li>
            This website sets no cookies, runs no analytics and loads nothing
            from third-party CDNs.
          </li>
          <li>
            Tools remember your settings and work in your browser&apos;s local
            storage, on your device only.
          </li>
          <li>
            The browser extension reads a page only when you run a tool on it,
            and it collects no data.
          </li>
        </ul>
      </Section>

      <Section title="What the website collects">
        <p>Nothing.</p>
        <p>
          The site ships as static files and every tool runs client-side in your
          tab. Your input never reaches a server, because there is no server in
          the loop. There is no sign-in, no analytics service, no tracking
          pixels, no advertising, and no fonts or scripts fetched from a CDN.
        </p>
      </Section>

      <Section title="What stays on your device">
        <p>
          Some tools remember things between visits so you don&apos;t retype
          them: the scratchpad&apos;s drafts, the expense log, your invoice
          details, a color you picked. They save to your browser&apos;s local
          storage under keys starting with <strong>latebro:</strong>, which only
          this site can read.
        </p>
        <p>
          That data stays on that device and in that browser until you remove it
          — through a tool&apos;s own delete action, or by clearing the
          site&apos;s data in your browser settings. Nothing is synced or backed
          up anywhere else, so once it is cleared, it is gone.
        </p>
      </Section>

      <Section title="The browser extension">
        <p>The extension works on your device. Its permissions, one by one:</p>
        <ul>
          <li>
            <strong>Read the current tab</strong> (activeTab, scripting) — a
            page tool reads the page you clicked it on, when you run it, and
            only that page. It asks for no broad &ldquo;read all websites&rdquo;
            permission.
          </li>
          <li>
            <strong>Storage</strong> — keeps your notes and settings between
            sessions, on your device.
          </li>
          <li>
            <strong>Downloads</strong> — saves files you generate, like page
            screenshots and invoices, through your browser&apos;s normal
            download flow. Files go to your computer, not to us.
          </li>
          <li>
            <strong>Clear the cache</strong> (browsingData) — the DNS Flush tool
            clears your HTTP cache when you click it.
          </li>
          <li>
            <strong>Context menu</strong> — the right-click &ldquo;Add to
            note&rdquo; item that clips a selection into the Notes tool.
          </li>
          <li>
            <strong>This website</strong> — one host permission, used only to
            hand input from the popup to a tool on this site.
          </li>
        </ul>
        <p>
          The extension sends no data anywhere and declares to the browser that
          it collects none.
        </p>
      </Section>

      <Section title="Third parties">
        <p>
          There are none in the tools. The only network requests that happen are
          the ones you ask for: your browser downloads the site&apos;s files
          when you visit, and extension builds from the project&apos;s GitHub
          Releases when you install or update. Those requests carry code and
          files, not your data.
        </p>
        <p>
          The whole project is open source on{" "}
          <a
            href={brand.social.github}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          , so every claim on this page is something you can check against the
          code.
        </p>
      </Section>

      <Section title="Changes to this policy">
        <p>
          If what this page says ever changes, the change will be described here
          with a new date. The code stays public, so the page can be checked
          against what actually ships.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Questions about privacy? Email{" "}
          <a href={`mailto:${brand.developer.email}`}>
            {brand.developer.email}
          </a>
          .
        </p>
      </Section>
    </LegalPage>
  )
}
