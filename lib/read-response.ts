import type { ExtractedPage } from "./extract";

// ---------------------------------------------------------------------------
// Shared response shaping for /api/read and /api/read-lite.
//
// Matches the Bazaar scrape-shelf leader shape (halowerk /extract):
//   POST {url, format, max_chars}
//     format: "markdown" (default) | "text" | "html"
//     max_chars: truncate returned content, with a truncated flag
//   Firecrawl-compatible mode:
//     POST {url, formats: ["markdown"]} -> read data.markdown and
//     data.metadata ({title, description, sourceURL, wordCount, ...})
//
// Additive only: the original fields (url, title, excerpt, markdown,
// wordCount) are always present, so existing callers keep working.
// Metadata is never fabricated — unknown values are null.
// ---------------------------------------------------------------------------

export type ReadFormat = "markdown" | "text" | "html";

export interface ReadOptions {
  format: ReadFormat;
  formats: ReadFormat[] | null;
  maxChars: number | null;
}

const FORMATS: ReadFormat[] = ["markdown", "text", "html"];

/** Parse + validate the optional leader-shape fields. Throws on bad input. */
export function parseReadOptions(body: unknown): ReadOptions {
  const b = (body ?? {}) as Record<string, unknown>;

  let format: ReadFormat = "markdown";
  if (b.format !== undefined) {
    if (typeof b.format !== "string" || !FORMATS.includes(b.format as ReadFormat)) {
      throw new Error('format must be one of "markdown", "text", "html"');
    }
    format = b.format as ReadFormat;
  }

  let formats: ReadFormat[] | null = null;
  if (b.formats !== undefined) {
    if (
      !Array.isArray(b.formats) ||
      b.formats.length === 0 ||
      b.formats.some(
        (f) => typeof f !== "string" || !FORMATS.includes(f as ReadFormat),
      )
    ) {
      throw new Error(
        'formats must be a non-empty array drawn from "markdown", "text", "html"',
      );
    }
    formats = [...new Set(b.formats as ReadFormat[])];
    // Firecrawl-style callers name the format(s) they want; the first one
    // is the primary content type when format was not given explicitly.
    if (b.format === undefined) format = formats[0];
  }

  const rawMax = b.max_chars ?? b.maxChars;
  let maxChars: number | null = null;
  if (rawMax !== undefined) {
    if (
      typeof rawMax !== "number" ||
      !Number.isInteger(rawMax) ||
      rawMax < 1
    ) {
      throw new Error("max_chars must be a positive integer");
    }
    maxChars = rawMax;
  }

  return { format, formats, maxChars };
}

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Shape an extracted page into the leader-compatible response body. */
export function shapeReadResponse(
  page: ExtractedPage,
  options: ReadOptions,
): Record<string, unknown> {
  const full: Record<ReadFormat, string> = {
    markdown: page.markdown,
    text: page.text ?? stripTags(page.html ?? page.markdown),
    html: page.html ?? page.markdown,
  };

  let truncated = false;
  const cut = (value: string): string => {
    if (options.maxChars !== null && value.length > options.maxChars) {
      truncated = true;
      return value.slice(0, options.maxChars);
    }
    return value;
  };
  const content: Record<ReadFormat, string> = {
    markdown: cut(full.markdown),
    text: cut(full.text),
    html: cut(full.html),
  };

  const wordCount = content.markdown.split(/\s+/).filter(Boolean).length;
  const metadata = {
    title: page.title || null,
    description: page.excerpt ?? null,
    sourceURL: page.url,
    wordCount,
    byline: page.byline ?? null,
    siteName: page.siteName ?? null,
    publishedTime: page.publishedTime ?? null,
    format: options.format,
    truncated,
  };

  const response: Record<string, unknown> = {
    // Original fields — always present (backward compatible).
    url: page.url,
    title: page.title,
    excerpt: page.excerpt,
    markdown: content.markdown,
    wordCount,
    // Leader-shape additions.
    format: options.format,
    content: content[options.format],
    byline: page.byline ?? null,
    truncated,
    metadata,
  };
  if (options.format === "text") response.text = content.text;
  if (options.format === "html") response.html = content.html;
  if (truncated) response.originalWordCount = page.wordCount;

  if (options.formats) {
    const data: Record<string, unknown> = { metadata };
    for (const f of options.formats) data[f] = content[f];
    response.success = true;
    response.data = data;
  }

  return response;
}
