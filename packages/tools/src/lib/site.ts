/**
 * Website base URL used by "Open full view" (the extension popup opens the
 * web app). Set VITE_WEB_URL at build time; see the .env.example files in each app.
 */
export const SITE_URL: string =
  (import.meta.env.VITE_WEB_URL as string | undefined) ||
  "http://localhost:3000";

/** Hash payloads stay in the browser (never sent to a server). Keep them small. */
const MAX_HANDOFF_LENGTH = 8000;

export const toolUrl = (key: string, input?: string) => {
  const base = `${SITE_URL.replace(/\/$/, "")}/tools/${key}`;
  if (input && input.length <= MAX_HANDOFF_LENGTH) {
    return `${base}#d=${encodeURIComponent(input)}`;
  }
  return base;
};

/**
 * In-app handoff (e.g. Smart Paste -> JSON Formatter). It is NOT consumed on
 * read (React StrictMode runs state initialisers twice); the shells clear it
 * with clearPendingInput() when the user navigates somewhere else.
 */
let pendingInput: string | null = null;
export const setPendingInput = (input: string) => {
  pendingInput = input;
};
export const clearPendingInput = () => {
  pendingInput = null;
};

/**
 * Input handed to a tool: first from an in-app handoff (any mode), otherwise
 * from the URL hash (website page opened from the extension popup).
 */
export const readHandoff = (): string => {
  if (pendingInput !== null) return pendingInput;
  const match = window.location.hash.match(/^#d=(.*)$/);
  if (!match) return "";
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return "";
  }
};

/** Opens the website version of a tool in a new tab (works in popup and web). */
export const openFullView = (key: string, input?: string) => {
  window.open(toolUrl(key, input), "_blank", "noopener,noreferrer");
};
