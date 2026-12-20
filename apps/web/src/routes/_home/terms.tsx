import { createFileRoute } from "@tanstack/react-router"

import { brand } from "~/lib/brand"
import { LegalPage, Section } from "~/components/legal-page"

export const Route = createFileRoute("/_home/terms")({
  head: () => {
    const title = `Terms of Use | ${brand.name}`
    const description =
      "Terms for using Latebro: free, open-source tools provided as-is, with no warranty. Your data stays on your device."
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    }
  },
  component: TermsOfUse,
})

function TermsOfUse() {
  const licenseUrl = `${brand.social.github}/blob/main/LICENSE`
  return (
    <LegalPage
      title="Terms of Use"
      lead="Latebro is free, open-source software. These terms are short because the deal is simple: the tools are yours to use, with no warranty and no liability on our side."
      updated="December 20, 2026"
    >
      <Section title="The short version">
        <ul>
          <li>
            The website and the browser extension are free, including for
            commercial work.
          </li>
          <li>They are provided as-is, with no warranty of any kind.</li>
          <li>
            You are responsible for what you make with the tools and for the
            data you process in them.
          </li>
          <li>
            Your content never reaches us, so we cannot lose it, leak it or
            recover it.
          </li>
        </ul>
      </Section>

      <Section title="The service">
        <p>
          Latebro is a set of utility tools published as a website and a browser
          extension. The source code is available under the{" "}
          <a href={licenseUrl} target="_blank" rel="noopener noreferrer">
            MIT License
          </a>
          . You can read it, audit it, fork it and self-host it under that
          license.
        </p>
      </Section>

      <Section title="Using Latebro">
        <p>
          You may use the tools for personal or commercial work. You are
          responsible for what you produce with them — an invoice, a document,
          generated data — and for checking it before you rely on it. Do not use
          Latebro for anything unlawful.
        </p>
      </Section>

      <Section title="Your content">
        <p>
          Everything you enter or open in a tool stays on your device. We never
          receive it, which means two things: it cannot leak from us, because we
          never have it; and we cannot restore it, because we never had it.
        </p>
        <p>
          Keep your own backups. Clearing your browser&apos;s storage for this
          site deletes saved work permanently.
        </p>
      </Section>

      <Section title="No warranty">
        <p>
          Latebro is provided &ldquo;as is&rdquo;, without warranty of any kind,
          express or implied — including the warranties of merchantability,
          fitness for a particular purpose and non-infringement. Tools can have
          bugs, and calculations, conversions and generated documents can be
          wrong. Verify anything important before you depend on it.
        </p>
      </Section>

      <Section title="Limitation of liability">
        <p>
          To the extent permitted by law, the authors and copyright holders are
          not liable for any claim, damages or other liability arising from, out
          of or in connection with the software or its use. This is the same
          limitation written into the{" "}
          <a href={licenseUrl} target="_blank" rel="noopener noreferrer">
            MIT license
          </a>{" "}
          the project ships under.
        </p>
      </Section>

      <Section title="Changes and availability">
        <p>
          The tools change, improve and occasionally disappear, without notice
          and without obligation. Because the project is open source, a version
          that worked for you can be pinned or self-hosted.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Questions about these terms? Email{" "}
          <a href={`mailto:${brand.developer.email}`}>
            {brand.developer.email}
          </a>
          .
        </p>
      </Section>
    </LegalPage>
  )
}
