import { logPayment } from "@/lib/payment-log";
import { NextRequest, NextResponse } from "next/server";
import { withX402, x402ResourceServer } from "@x402/next";
import { HTTPFacilitatorClient } from "@x402/core/server";
import type { Network } from "@x402/core/types";
import { ExactEvmScheme } from "@x402/evm/exact/server";
import {
  bazaarResourceServerExtension,
  declareDiscoveryExtension,
} from "@x402/extensions/bazaar";
import { createFacilitatorConfig } from "@coinbase/x402";
import { extractPage } from "@/lib/extract";
import { searchWithTavily } from "@/lib/tavily";
import { RESEARCH_BUNDLE_DESCRIPTION } from "@/lib/services-catalog";

// ---------------------------------------------------------------------------
// Research Bundle hero — web search + source reading in ONE call.
//   RESEARCH_BUNDLE_PRICE  Price per bundle (default "$0.01")
// Body: { query, max_sources? (default 5, max 8) }
// Tavily basic depth only (1 credit guardrail), then each top source is
// read through the same extract pipeline as Web Read. No LLM synthesis —
// that is the $0.50 /api/research endpoint. Per-source extraction failures
// degrade that source (snippet kept, excerpt null); total failure returns
// 502 so withX402 does NOT settle payment.
// ---------------------------------------------------------------------------
const payTo = process.env.PAY_TO_ADDRESS as `0x${string}` | undefined;
const network = (process.env.X402_NETWORK ?? "eip155:84532") as Network;
const facilitatorUrl =
  process.env.FACILITATOR_URL ?? "https://x402.org/facilitator";
const price = process.env.RESEARCH_BUNDLE_PRICE ?? "$0.01";

const useCdp = Boolean(
  process.env.CDP_API_KEY_ID && process.env.CDP_API_KEY_SECRET,
);
const facilitatorClient = useCdp
  ? new HTTPFacilitatorClient(createFacilitatorConfig())
  : new HTTPFacilitatorClient({ url: facilitatorUrl });

const EXCERPT_CHARS = 2000;

async function handler(request: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON" }, { status: 400 });
  }

  const query = (body as { query?: unknown })?.query;
  if (typeof query !== "string" || !query.trim()) {
    return NextResponse.json(
      { error: "Missing required field: query" },
      { status: 400 },
    );
  }
  const rawMax = (body as { max_sources?: unknown })?.max_sources;
  const maxSources =
    typeof rawMax === "number" && Number.isFinite(rawMax)
      ? Math.min(8, Math.max(1, Math.floor(rawMax)))
      : 5;

  let results;
  try {
    const search = await searchWithTavily(query.trim(), {
      depth: "basic",
      maxResults: maxSources,
    });
    results = search.results.slice(0, maxSources);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Search failed";
    // 502 so withX402 does NOT settle payment for a failed bundle.
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const settled = await Promise.allSettled(
    results.map((r) => extractPage(r.url)),
  );
  const sources = results.map((r, i) => {
    const outcome = settled[i];
    if (outcome.status === "fulfilled") {
      return {
        title: outcome.value.title || r.title,
        url: r.url,
        snippet: r.content,
        markdownExcerpt: outcome.value.markdown.slice(0, EXCERPT_CHARS),
      };
    }
    // Degrade per-source: keep the search snippet, no excerpt.
    return {
      title: r.title,
      url: r.url,
      snippet: r.content,
      markdownExcerpt: null,
      error:
        outcome.reason instanceof Error
          ? outcome.reason.message
          : "Extraction failed",
    };
  });

  const usable = sources.some((s) => s.markdownExcerpt || s.snippet);
  if (!usable) {
    return NextResponse.json(
      { error: "No source could be read" },
      { status: 502 },
    );
  }

  await logPayment(request, "webreader/research-bundle", 0.01);
  return NextResponse.json({
    query: query.trim(),
    sources,
    generatedAt: new Date().toISOString(),
  });
}

const routes = {
  "/api/research-bundle": {
    accepts: {
      scheme: "exact" as const,
      payTo: payTo as `0x${string}`,
      price,
      network,
    },
    description: RESEARCH_BUNDLE_DESCRIPTION,
    serviceName: "Research Bundle",
    tags: [
      "research bundle",
      "web search",
      "search and read",
      "web research",
      "source bundle",
      "current evidence",
    ],
    mimeType: "application/json",
    extensions: declareDiscoveryExtension({
      input: { query: "x402 agent payments adoption 2026", max_sources: 5 },
      inputSchema: {
        properties: {
          query: {
            type: "string",
            description: "The topic or question to gather current sources on.",
          },
          max_sources: {
            type: "integer",
            description:
              "How many top sources to search and read (default 5, max 8).",
          },
        },
        required: ["query"],
      },
      bodyType: "json",
      output: {
        example: {
          query: "x402 agent payments adoption 2026",
          sources: [
            {
              title: "Example source title",
              url: "https://example.com/article",
              snippet: "Search snippet for the source…",
              markdownExcerpt: "# Example source\n\nExtracted Markdown…",
            },
          ],
          generatedAt: "2026-12-17T19:45:00.000Z",
        },
      },
    }),
  },
};

const resourceServer = new x402ResourceServer(facilitatorClient)
  .register(network, new ExactEvmScheme())
  .registerExtension(bazaarResourceServerExtension);

export const POST = payTo
  ? withX402(handler, routes, resourceServer)
  : handler;

// Unpaid GET returns the same 402 challenge; a paid GET reaches this hint
// and is NOT charged (405 does not settle).
async function getHint(): Promise<NextResponse> {
  return NextResponse.json(
    {
      error:
        "Use POST. An unpaid POST returns the x402 payment challenge for this endpoint.",
    },
    { status: 405 },
  );
}

export const GET = payTo
  ? withX402(getHint, routes, resourceServer)
  : getHint;

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers":
        "Content-Type, Authorization, PAYMENT-SIGNATURE, X-PAYMENT",
      "Access-Control-Expose-Headers":
        "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    },
  });
}
