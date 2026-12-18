const READ_LITE_PRICE = process.env.READ_LITE_PRICE ?? "$0.005";
const RESEARCH_BUNDLE_PRICE = process.env.RESEARCH_BUNDLE_PRICE ?? "$0.01";
const PRICE = process.env.PRICE ?? "$0.005";
const DEAL_VERDICT_PRICE = process.env.DEAL_VERDICT_PRICE ?? "$0.01";
const RESEARCH_PRICE = process.env.RESEARCH_PRICE ?? "$0.50";

const codeBlock = {
  background: "#eef2f7",
  border: "1px solid #d7dee8",
  borderRadius: 8,
  padding: 16,
  overflowX: "auto" as const,
  color: "#14202e",
};

export default function Home() {
  return (
    <main
      style={{
        maxWidth: 760,
        margin: "0 auto",
        padding: "64px 24px 96px",
        lineHeight: 1.6,
      }}
    >
      <h1 style={{ fontSize: 40, margin: "0 0 8px" }}>WebReader</h1>
      <p style={{ fontSize: 20, color: "#52606d", margin: "0 0 32px" }}>
        Two bundled heroes for AI agents: read any page, or search + read
        sources in one call.
      </p>

      <p style={{ margin: "0 0 32px", display: "flex", gap: 8 }}>
        <a href="https://x402-list.com/services/webreader?utm_source=badge&utm_medium=referral&utm_campaign=embed">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://x402-list.com/badge/webreader.svg"
            alt="WebReader listed on x402-list"
            height="28"
          />
        </a>
        <a href="https://x402-list.com/services/webreader?utm_source=badge&utm_medium=referral&utm_campaign=embed">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://x402-list.com/badge/webreader.svg?data=uptime"
            alt="WebReader uptime on x402-list"
            height="28"
          />
        </a>
      </p>

      <p>
        Pay per call in USDC on Base via the{" "}
        <a
          href="https://x402.org"
          style={{ color: "#0b5cad" }}
          target="_blank"
          rel="noreferrer"
        >
          x402 protocol
        </a>
        . No API key, no account, no subscription. 99.5% availability
        target; failed calls return 502 and are never charged. Free health
        probe: <code>GET /api/probe</code>.
      </p>

      <h2 style={{ marginTop: 40 }}>
        Hero 1 — Web Read ({READ_LITE_PRICE}/call)
      </h2>
      <p>
        Any URL in, clean AI-readable Markdown out — ads, popups, and layout
        markup stripped. Use it when your agent needs a page&apos;s real
        content before answering, citing, or monitoring it.
      </p>
      <pre style={codeBlock}>
        {`POST /api/read-lite
Content-Type: application/json

{ "url": "https://example.com/some-article", "format": "markdown", "max_chars": 500 }`}
      </pre>
      <p>
        Returns <code>data.markdown</code> + metadata (title, excerpt,
        byline, siteName, publishedTime, wordCount, truncated).
        Firecrawl-compatible <code>formats:["markdown"]</code> works too.
        The same extraction is also at <code>POST /api/read</code> (
        {PRICE}/call).
      </p>

      <h2 style={{ marginTop: 40 }}>
        Hero 2 — Research Bundle ({RESEARCH_BUNDLE_PRICE}/call)
      </h2>
      <p>
        Web search + source reading in one call. Send a topic; get the top
        sources back with snippets and Markdown excerpts — current evidence
        without wiring a search API and a scraper separately. No synthesis:
        your agent does the thinking.
      </p>
      <pre style={codeBlock}>
        {`POST /api/research-bundle
Content-Type: application/json

{ "query": "x402 agent payments adoption 2026", "max_sources": 5 }`}
      </pre>
      <p>
        Returns <code>query</code>, <code>generatedAt</code>, and{" "}
        <code>sources[]</code> with title, url, snippet, and a Markdown
        excerpt per source (default 5 sources, max 8).
      </p>

      <h2 style={{ marginTop: 40 }}>Supporting tools</h2>
      <p>
        <strong>Deal Verdict</strong> ({DEAL_VERDICT_PRICE}/call) —{" "}
        <code>POST /api/deal-verdict</code> with a product and the price you
        found; returns a verdict (real_deal, fake_discount, overpriced,
        fair) with the lowest price found and every source cited. Not
        enough price data = failed call, never charged.
      </p>
      <p>
        <strong>Research</strong> ({RESEARCH_PRICE}/call) —{" "}
        <code>POST /api/research</code> with a question; returns a finished,
        sourced briefing in Markdown with inline citations. Use it when you
        want the answer written, not just the sources.
      </p>

      <h2 style={{ marginTop: 40 }}>How payment works</h2>
      <p>
        Call without payment and you&apos;ll get an HTTP 402 with payment
        instructions; pay in USDC on Base, retry, and the result is yours.
        Payment settles only on success — failures are never charged.
      </p>
    </main>
  );
}
