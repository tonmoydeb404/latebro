import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "wxt"
import { brand } from "./lib/brand"

/**
 * Chrome refuses to inject a script holding Unicode noncharacters ("It isn't
 * UTF-8 encoded"), and some parsers in the editor bundle contain them. Written
 * as escapes they mean the same thing.
 */
const escapeNoncharacters = {
  name: "latebro:escape-noncharacters",
  generateBundle(_: unknown, bundle: Record<string, object>) {
    for (const file of Object.values(bundle) as { code?: string }[]) {
      file.code = file.code?.replace(
        /[\uFDD0-\uFDEF\uFFFE\uFFFF]/g,
        (c) => `\\u${c.charCodeAt(0).toString(16)}`
      )
    }
  },
}

export default defineConfig({
  modules: ["@wxt-dev/module-react", "@wxt-dev/auto-icons"],
  // MV3 everywhere (Firefox defaults to MV2 in WXT).
  manifestVersion: 3,
  dev: { server: { port: 3001 } },
  vite: () => ({
    plugins: [tailwindcss(), escapeNoncharacters],
    build: {
      rolldownOptions: {
        // Tailwind gives no source map for CSS imported as a string (the
        // injected windows), which only affects maps of that CSS text.
        onwarn(warning, warn) {
          if (
            warning.code === "SOURCEMAP_BROKEN" &&
            warning.plugin?.startsWith("@tailwindcss/vite")
          )
            return
          warn(warning)
        },
      },
    },
  }),
  // Artifact names come from brand.json: <slug>-<version>-<browser>.zip
  zip: {
    artifactTemplate: `${brand.slug}-{{version}}-{{browser}}.zip`,
    sourcesTemplate: `${brand.slug}-{{version}}-sources.zip`,
  },
  manifest: {
    name: brand.appName,
    description: brand.extension.description,
    // activeTab + scripting: inspect the current tab on click only, no
    // broad host permissions (no "read all sites" warning). browsingData:
    // the DNS Flush tool clears the HTTP cache (no hosts involved).
    // contextMenus: right-click "Add to note" clips selections into the
    // popup's Notes tool (handed over via "storage").
    permissions: [
      "storage",
      "activeTab",
      "scripting",
      "downloads",
      "browsingData",
      "contextMenus",
    ],
    // Lets the extension talk to the companion web app (see .env.example).
    commands: {
      "capture-page": {
        suggested_key: { default: "Alt+Shift+S" },
        description: "Capture the full page as an image",
      },
      "pick-color": {
        suggested_key: { default: "Alt+Shift+C" },
        description: "Pick a color from the page",
      },
    },
    host_permissions: [
      import.meta.env.VITE_WEB_URL
        ? `${import.meta.env.VITE_WEB_URL}/*`
        : "http://localhost:3000/*",
    ],
  },
  autoIcons: {
    enabled: true,
    baseIconPath: "./assets/icon.svg",
  },
  hooks: {
    // Firefox needs a stable add-on id (and, for new AMO submissions, the
    // declared data-collection key). The id comes from brand.json.
    "build:manifestGenerated"(wxt, manifest) {
      if (wxt.config.browser !== "firefox") return
      ;(manifest as Record<string, unknown>).browser_specific_settings = {
        gecko: {
          id: brand.extension.geckoId,
          strict_min_version: "140.0",
          data_collection_permissions: { required: ["none"] },
        },
      }
    },
  },
})
