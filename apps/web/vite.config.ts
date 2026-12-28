import tailwindcss from "@tailwindcss/vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import { nitro } from "nitro/vite"
import viteReact from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  server: { port: 3000 },
  resolve: { tsconfigPaths: true },
  // react-data-grid's CSS uses light-dark(), which Lightning CSS (the Vite 8
  // default CSS minifier) mis-minifies. Keeping the target at esnext leaves
  // the syntax untouched (esbuild minify would need the esbuild package).
  build: { cssTarget: "esnext" },
  plugins: [
    tailwindcss(),
    // TanStack Start must come before the React plugin.
    tanstackStart(),
    // Deployment target: picks up the Vercel preset automatically when
    // building on Vercel (VERCEL=1), node-server output otherwise.
    nitro(),
    viteReact(),
  ],
})
