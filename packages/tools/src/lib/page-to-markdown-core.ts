import { Readability } from "@mozilla/readability";
import TurndownService from "turndown";
import { gfm } from "@workspace/tools/lib/turndown-gfm";

export type MarkdownMode = "article" | "full" | "selection";

export type MarkdownOptions = {
  /** Page URL: relative links and images are resolved against it. */
  url?: string;
  title?: string;
  mode: MarkdownMode;
  frontMatter: boolean;
  images: boolean;
};

export type MarkdownResult = {
  markdown: string;
  title: string;
  byline: string | null;
  words: number;
  /** Set when article mode could not find an article and fell back to the full page. */
  fellBack: boolean;
};

const parse = (html: string, url?: string): Document => {
  const doc = new DOMParser().parseFromString(html, "text/html");
  if (url) {
    // Lets `a.href` / `img.src` resolve relative URLs to absolute ones.
    const base = doc.createElement("base");
    base.href = url;
    doc.head.prepend(base);
  }
  return doc;
};

const absolutize = (root: ParentNode) => {
  root.querySelectorAll("a[href]").forEach((a) => {
    const href = a.getAttribute("href") ?? "";
    if (href.startsWith("#") || /^javascript:/i.test(href)) return;
    a.setAttribute("href", (a as HTMLAnchorElement).href);
  });
  root.querySelectorAll("img").forEach((img) => {
    // Lazy-loaded images keep the real URL in data-* attributes.
    const src =
      img.getAttribute("src")?.startsWith("data:") || !img.getAttribute("src")
        ? img.getAttribute("data-src") ||
          img.getAttribute("data-original") ||
          img.getAttribute("src") ||
          ""
        : img.getAttribute("src")!;
    if (src) img.setAttribute("src", new URL(src, img.baseURI).href);
  });
};

const makeService = (images: boolean) => {
  const td = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    emDelimiter: "*",
    hr: "---",
  });
  td.use(gfm);
  td.remove(["script", "style", "noscript", "template", "iframe"]);
  if (!images) td.addRule("noImages", { filter: "img", replacement: () => "" });
  // Fenced blocks keep their language from class="language-x" / "lang-x".
  td.addRule("fencedLang", {
    filter: (n) => n.nodeName === "PRE" && !!n.querySelector("code"),
    replacement: (_c, n) => {
      const code = (n as HTMLElement).querySelector("code")!;
      const lang =
        /(?:language|lang)-([\w+#-]+)/.exec(
          `${code.className} ${(n as HTMLElement).className}`
        )?.[1] ?? "";
      return `\n\n\`\`\`${lang}\n${code.textContent?.replace(/\n$/, "")}\n\`\`\`\n\n`;
    },
  });
  return td;
};

const yamlString = (s: string) => JSON.stringify(s);

export function htmlToMarkdown(
  html: string,
  opts: MarkdownOptions
): MarkdownResult {
  const doc = parse(html, opts.url);
  let title = opts.title || doc.title || "";
  let byline: string | null = null;
  let fellBack = false;
  let body: Element | null = null;

  if (opts.mode === "article") {
    const article = new Readability(doc.cloneNode(true) as Document, {
      // Keep class names: code fences read their language from them.
      keepClasses: true,
    }).parse();
    if (article?.content) {
      title = article.title || title;
      byline = article.byline ?? null;
      body = parse(article.content, opts.url).body;
    } else {
      fellBack = true;
    }
  }
  if (!body) {
    body = doc.body;
  }

  absolutize(body);
  let markdown = makeService(opts.images).turndown(body.innerHTML).trim();
  markdown = markdown.replace(/\n{3,}/g, "\n\n");

  if (opts.frontMatter) {
    const lines = ["---", `title: ${yamlString(title)}`];
    if (opts.url) lines.push(`source: ${yamlString(opts.url)}`);
    if (byline) lines.push(`author: ${yamlString(byline.trim())}`);
    lines.push(`saved: ${new Date().toISOString().slice(0, 10)}`, "---", "");
    markdown = `${lines.join("\n")}\n${markdown}`;
  }

  const words = markdown.split(/\s+/).filter(Boolean).length;
  return { markdown, title, byline, words, fellBack };
}

export const markdownFileName = (title: string) =>
  `${
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "page"
  }.md`;
