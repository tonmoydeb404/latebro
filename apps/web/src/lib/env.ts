/** Public origin of the web app. Set VITE_WEB_URL in production. */
export const webUrl: string =
  import.meta.env.VITE_WEB_URL || "http://localhost:3000"
