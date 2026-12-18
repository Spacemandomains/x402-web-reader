// ============================================================================
// SERVICES CATALOG — WebReader's paid services, for discovery files only.
//
// The /llms.txt sheet and the /.well-known/agent-card.json A2A card are
// generated from this list (mirroring CryptoIntel's lib/agent-config.ts
// pattern) so the discovery files can never drift from each other. The
// paid routes themselves (app/api/*/route.ts) keep their own x402 config;
// prices here mirror those routes' env vars and defaults.
// ============================================================================

export interface CatalogService {
  slug: string;
  name: string;
  description: string;
  priceEnv: string;
  defaultPrice: string;
  inputExample: Record<string, unknown>;
  inputRequired: string[];
  tags: string[];
}

/**
 * Read-Lite's x402 resource description — the exact string carried in its
 * 402 challenge (app/api/read-lite/route.ts imports this too).
 * Leads with the exact buyer query "Scrape a web page to Markdown", names return fields (title, excerpt, wordCount) and coverage. 477 characters, inside
 * under the ~270-char CDP limit (see the Nov 24 Token Verdict lesson —
 * longer descriptions break CDP payment verification). NOTE: the live
 * string is 396 characters and settles fine (Dec 14, 2026) — the proven
 * ceiling is ~500, not ~270.
 */
export const READ_LITE_DESCRIPTION =
  "URL to markdown API: scrape a web page to Markdown, scrape URL to markdown, webpage to markdown converter: POST {url, format: markdown|text|html, max_chars} or Firecrawl-compatible {url, formats:[\"markdown\"]} and read data.markdown + data.metadata. Returns clean LLM-ready Markdown, plain text or HTML main content with title, excerpt, byline, siteName, publishedTime, wordCount and truncated flag; ads/navigation stripped. $0.002 per call, no API key; failed fetches are not charged.";

/**
 * Deal Verdict's x402 resource description — the exact string carried in
 * its 402 challenge (app/api/deal-verdict/route.ts imports this too).
 * Winning pattern (Dec 14, 2026): query variants repeated ("price check",
 * "good deal", "fake discount", "compare prices", "lowest price"), named
 * return fields, use-case, errors-not-charged. 499 characters.
 */
export const DEAL_VERDICT_DESCRIPTION =
  "Price check API for shopping agents: is this price a good deal, or a fake discount? Send product + price you found (optional compareAtPrice 'was' price); get deal verdict (real_deal, fake_discount, overpriced, fair), lowestFound (price, sourceUrl, store), typicalPrice, savingsVsTypical, sourceCount and cited per-store prices from live retailer/web sources - never invented. Compare prices, find the lowest price before your agent buys. $0.01 per call, no API key; insufficient data is not charged.";

/**
 * Read's x402 resource description — exact string in its 402 challenge
 * (app/api/read/route.ts imports this). Same extraction pipeline as
 * read-lite; repositioned Dec 15, 2026 to the "Read Web Page" /
 * article-extraction shelf read-lite doesn't occupy, at $0.002.
 * 482 characters.
 */
export const READ_DESCRIPTION =
  "Read web page API: read a web page and extract article text as clean Markdown - web page reader and article extraction API: POST {url, format: markdown|text|html, max_chars} or Firecrawl-compatible {url, formats:[\"markdown\"]} and read data.markdown + data.metadata. Returns main-content Markdown, plain text or HTML with title, excerpt, byline, siteName, publishedTime, wordCount, truncated flag; ads/navigation stripped. $0.002 per call, no API key; failed fetches are not charged.";

/**
 * Research's x402 resource description — exact string in its 402
 * challenge (app/api/research/route.ts imports this). 496 characters.
 */
export const RESEARCH_DESCRIPTION =
  "Deep research API: ask a research question, get a finished, sourced research briefing - web research with citations, not raw results. Searches the web, reads up to 8 sources, synthesizes a Markdown research report with inline citations and a source list. Returns question, briefing, sources (title, url), sourceCount, wordCount. Use for market research, due diligence, fact-checking, or any question your agent must answer with sources. $0.50 per call, no API key; failed research is not charged.";

export const SERVICES: CatalogService[] = [
  {
    slug: "read-lite",
    name: "WebReader Lite — Scrape a Web Page to Markdown",
    description: READ_LITE_DESCRIPTION,
    priceEnv: "READ_LITE_PRICE",
    defaultPrice: "$0.002",
    inputExample: { url: "https://example.com", format: "markdown", max_chars: 500 },
    inputRequired: ["url"],
    tags: ["x402", "web-reader", "read-web-page", "fetch-url", "web-scraping", "scrape-url-to-markdown", "markdown", "firecrawl-compatible", "paid-api"],
  },
  {
    slug: "deal-verdict",
    name: "Deal Verdict — Deal Check for Shopping Agents",
    description: DEAL_VERDICT_DESCRIPTION,
    priceEnv: "DEAL_VERDICT_PRICE",
    defaultPrice: "$0.01",
    inputExample: { product: "Apple AirPods Pro 2", price: 189 },
    inputRequired: ["product", "price"],
    tags: ["x402", "deal-check", "price-check", "shopping-agent", "black-friday", "cyber-monday", "fake-discount", "price-comparison", "paid-api"],
  },
  {
    slug: "read",
    name: "WebReader — Read a Web Page",
    description: READ_DESCRIPTION,
    priceEnv: "PRICE",
    defaultPrice: "$0.002",
    inputExample: { url: "https://example.com" },
    inputRequired: ["url"],
    tags: ["x402", "web-reader", "read-web-page", "fetch-url", "web-scraping", "markdown", "paid-api"],
  },
  {
    slug: "research",
    name: "WebReader Research — Sourced Research Briefing",
    description: RESEARCH_DESCRIPTION,
    priceEnv: "RESEARCH_PRICE",
    defaultPrice: "$0.50",
    inputExample: {
      question:
        "What is the x402 protocol, and how do AI agents use it to pay for services?",
    },
    inputRequired: ["question"],
    tags: ["x402", "web-research", "research-briefing", "web-search", "paid-api"],
  },
];

export function priceFor(svc: CatalogService): string {
  return process.env[svc.priceEnv] ?? svc.defaultPrice;
}
