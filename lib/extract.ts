import { Readability } from "@mozilla/readability";
import { JSDOM } from "jsdom";
import TurndownService from "turndown";
import { extractWithFirecrawl, firecrawlConfigured } from "./firecrawl";

export interface ExtractedPage {
  url: string;
  title: string;
  excerpt: string | null;
  markdown: string;
  wordCount: number;
  /** Plain-text main content (leader-shape format: "text"). */
  text?: string;
  /** Main-content HTML (leader-shape format: "html"). */
  html?: string;
  /** Author byline when the page/extractor provides one, else null. */
  byline?: string | null;
  siteName?: string | null;
  publishedTime?: string | null;
}

const MAX_BYTES = 5_000_000; // 5 MB page cap
const FETCH_TIMEOUT_MS = 15_000;

/** Reject URLs that could reach private/internal addresses. */
export function assertPublicUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http and https URLs are supported");
  }
  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    /^169\.254\./.test(host)
  ) {
    throw new Error("Private or local addresses are not allowed");
  }
  return url;
}

const turndown = new TurndownService({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
  bulletListMarker: "-",
});
// Drop elements that never carry article content.
turndown.remove(["script", "style", "noscript", "iframe", "form", "nav"]);

/**
 * Fetch a web page and return its main content as clean Markdown
 * that an AI agent can read. (Local pipeline: fetch + Readability.)
 */
async function extractLocally(rawUrl: string): Promise<ExtractedPage> {
  const url = assertPublicUrl(rawUrl);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  let html: string;
  let finalUrl = url.toString();
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "user-agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 WebReader/1.0",
        accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) {
      throw new Error(`Upstream page returned HTTP ${res.status}`);
    }
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("html")) {
      throw new Error(`Unsupported content type: ${contentType || "unknown"}`);
    }
    const text = await res.text();
    if (text.length > MAX_BYTES) {
      throw new Error("Page is too large to process");
    }
    html = text;
    finalUrl = res.url || finalUrl;
  } finally {
    clearTimeout(timer);
  }

  const dom = new JSDOM(html, { url: finalUrl });
  const doc = dom.window.document;
  // Page metadata from meta tags only — never fabricated, null when absent.
  const meta = (...selectors: string[]): string | null => {
    for (const selector of selectors) {
      const value = doc
        .querySelector(selector)
        ?.getAttribute("content")
        ?.trim();
      if (value) return value;
    }
    return null;
  };
  const pageMeta = {
    description: meta(
      'meta[name="description"]',
      'meta[property="og:description"]',
    ),
    byline: meta('meta[name="author"]', 'meta[property="article:author"]'),
    siteName: meta('meta[property="og:site_name"]'),
    publishedTime: meta(
      'meta[property="article:published_time"]',
      'meta[name="date"]',
    ),
  };

  const reader = new Readability(doc);
  const article = reader.parse();

  if (article && article.content) {
    const markdown = turndown.turndown(article.content).trim();
    const words = markdown.split(/\s+/).filter(Boolean).length;
    return {
      url: finalUrl,
      title: article.title || doc.title || "",
      excerpt: article.excerpt ?? pageMeta.description,
      markdown,
      wordCount: words,
      text: (article.textContent ?? "").replace(/\s+/g, " ").trim(),
      html: article.content,
      byline: article.byline ?? pageMeta.byline,
      siteName: article.siteName ?? pageMeta.siteName,
      publishedTime: article.publishedTime ?? pageMeta.publishedTime,
    };
  }

  // Fallback: no article structure found — return the page's visible text.
  const fallbackText = (doc.body?.textContent ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!fallbackText) {
    throw new Error("Could not extract readable content from this page");
  }
  return {
    url: finalUrl,
    title: doc.title || "",
    excerpt: pageMeta.description,
    markdown: fallbackText,
    wordCount: fallbackText.split(/\s+/).filter(Boolean).length,
    text: fallbackText,
    html: doc.body?.innerHTML ?? "",
    byline: pageMeta.byline,
    siteName: pageMeta.siteName,
    publishedTime: pageMeta.publishedTime,
  };
}

/**
 * Read a page: local extractor first (free). When Firecrawl is configured
 * (FIRECRAWL_API_KEY set), it rescues reads the local pipeline cannot do:
 * outright failures (JavaScript-heavy or blocked pages) and near-empty
 * results such as "enable JavaScript" shells. A rescued read settles the
 * caller's payment instead of returning a 502.
 */
export async function extractPage(rawUrl: string): Promise<ExtractedPage> {
  let localError: unknown;
  try {
    const page = await extractLocally(rawUrl);
    if (page.wordCount >= 10 || !firecrawlConfigured()) {
      return page;
    }
    // Near-empty local result — try to rescue it, but never fail a read
    // that technically worked if Firecrawl cannot do better.
    try {
      const rescued = await extractWithFirecrawl(new URL(page.url));
      return rescued.wordCount > page.wordCount ? rescued : page;
    } catch {
      return page;
    }
  } catch (err) {
    localError = err;
  }
  if (firecrawlConfigured()) {
    return extractWithFirecrawl(assertPublicUrl(rawUrl));
  }
  throw localError;
}
