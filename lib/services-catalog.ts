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
 * Web Read hero description (read-lite route) — exact string in its 402
 * challenge. Formula: live signal + task + when to use + returns +
 * when not + price. 498 characters (≤500).
 */
export const READ_LITE_DESCRIPTION =
  "Live web read API: scrape any URL to clean Markdown in one call. Use when your agent needs a page's real content before answering, citing, or monitoring it. POST {url, format?, max_chars?} (Firecrawl-compatible formats:[\"markdown\"] too); returns data.markdown + metadata: title, excerpt, byline, siteName, publishedTime, wordCount, truncated. Not for search or synthesis — use Research Bundle to find sources, Research for a finished briefing. $0.005/call, no API key; failed fetches never charged.";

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
 * Read description — exact string in its 402 challenge. Same Web Read
 * hero extraction as read-lite, same $0.005 price. 478 characters.
 */
export const READ_DESCRIPTION =
  "Live web page reader API: read any article URL as clean Markdown in one call. Use when your agent needs the main text of a page it already has the link to. POST {url, format?, max_chars?} (Firecrawl-compatible formats:[\"markdown\"] too); returns data.markdown + metadata: title, excerpt, byline, siteName, publishedTime, wordCount, truncated. Not for finding pages — use Research Bundle to search + read sources in one call. $0.005/call, no API key; failed fetches never charged.";

/**
 * Research's x402 resource description — exact string in its 402
 * challenge (app/api/research/route.ts imports this). 496 characters.
 */
export const RESEARCH_DESCRIPTION =
  "Deep research API: ask a research question, get a finished, sourced research briefing - web research with citations, not raw results. Searches the web, reads up to 8 sources, synthesizes a Markdown research report with inline citations and a source list. Returns question, briefing, sources (title, url), sourceCount, wordCount. Use for market research, due diligence, fact-checking, or any question your agent must answer with sources. $0.50 per call, no API key; failed research is not charged.";

/**
 * Research Bundle hero description — exact string in its 402 challenge
 * (app/api/research-bundle/route.ts imports this). Formula: live signal
 * + task + when to use + returns + when not + price. 448 chars.
 */
export const RESEARCH_BUNDLE_DESCRIPTION =
  "Live research bundle API: web search + source reading in one call. Use when your agent needs current evidence on a topic without wiring a search API and a scraper separately. POST {query, max_sources?} (default 5, max 8); returns query, generatedAt, and sources[] with title, url, snippet, and a Markdown excerpt per source. Not a finished briefing — no synthesis; use Research ($0.50) for that. $0.01/call, no API key; total failure never charged.";

/** Heroes first (Web Read, Research Bundle), supporting tools below. */
export const SERVICES: CatalogService[] = [
  {
    slug: "read-lite",
    name: "Web Read — URL to Markdown",
    description: READ_LITE_DESCRIPTION,
    priceEnv: "READ_LITE_PRICE",
    defaultPrice: "$0.005",
    inputExample: { url: "https://example.com", format: "markdown", max_chars: 500 },
    inputRequired: ["url"],
    tags: ["x402", "web-reader", "read-web-page", "fetch-url", "web-scraping", "scrape-url-to-markdown", "markdown", "firecrawl-compatible", "paid-api"],
  },
  {
    slug: "research-bundle",
    name: "Research Bundle — Search + Read Sources",
    description: RESEARCH_BUNDLE_DESCRIPTION,
    priceEnv: "RESEARCH_BUNDLE_PRICE",
    defaultPrice: "$0.01",
    inputExample: { query: "x402 agent payments adoption 2026", max_sources: 5 },
    inputRequired: ["query"],
    tags: ["x402", "research-bundle", "web-search", "web-research", "search-and-read", "source-bundle", "paid-api"],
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
    defaultPrice: "$0.005",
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
