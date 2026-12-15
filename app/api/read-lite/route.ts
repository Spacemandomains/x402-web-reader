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
import { parseReadOptions, shapeReadResponse } from "@/lib/read-response";
import { READ_LITE_DESCRIPTION } from "@/lib/services-catalog";

// ---------------------------------------------------------------------------
// WebReader Lite — the high-volume loop tier of /api/read.
// Configuration mirrors app/api/read/route.ts (same wallet, network, and
// facilitator selection), with its own price:
//   READ_LITE_PRICE  Price per lite read (default "$0.001")
// Same extraction pipeline as /api/read (Readability + Turndown, Firecrawl
// fallback when configured) — URL in, clean Markdown out, nothing else:
// no search, no synthesis, no extra providers.
// ---------------------------------------------------------------------------
const payTo = process.env.PAY_TO_ADDRESS as `0x${string}` | undefined;
const network = (process.env.X402_NETWORK ?? "eip155:84532") as Network;
const facilitatorUrl =
  process.env.FACILITATOR_URL ?? "https://x402.org/facilitator";
const price = process.env.READ_LITE_PRICE ?? "$0.001";

const useCdp = Boolean(
  process.env.CDP_API_KEY_ID && process.env.CDP_API_KEY_SECRET,
);
const facilitatorClient = useCdp
  ? new HTTPFacilitatorClient(createFacilitatorConfig())
  : new HTTPFacilitatorClient({ url: facilitatorUrl });

async function handler(request: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON" }, { status: 400 });
  }

  const url = (body as { url?: unknown })?.url;
  if (typeof url !== "string" || !url) {
    return NextResponse.json(
      { error: "Missing required field: url" },
      { status: 400 },
    );
  }

  let options;
  try {
    options = parseReadOptions(body);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid options" },
      { status: 400 },
    );
  }

  try {
    const page = await extractPage(url);
    await logPayment(request, "webreader/read-lite", 0.001);
    return NextResponse.json(shapeReadResponse(page, options));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Extraction failed";
    // 502 (not <400) so withX402 does NOT settle payment for failed reads.
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

// Paywalled exactly like /api/read: unpaid calls get HTTP 402; payment
// settles only when the read succeeds. The Bazaar discovery extension is
// declared so catalogs can index this service too.
const routes = {
  "/api/read-lite": {
    accepts: {
      scheme: "exact" as const,
      payTo: payTo as `0x${string}`,
      price,
      network,
    },
    description: READ_LITE_DESCRIPTION,
    serviceName: "URL to Markdown — Scrape Web Page to Markdown",
    tags: ["url to markdown", "scrape url to markdown", "web scraping", "webpage to markdown", "html to markdown", "fetch url"],
    mimeType: "application/json",
    extensions: declareDiscoveryExtension({
      input: { url: "https://example.com", format: "markdown", max_chars: 500 },
      inputSchema: {
        properties: {
          url: {
            type: "string",
            description:
              "The web page URL to fetch and convert to Markdown.",
          },
          format: {
            type: "string",
            enum: ["markdown", "text", "html"],
            description:
              'Content format to return: "markdown" (default), "text" (plain text) or "html" (main-content HTML).',
          },
          formats: {
            type: "array",
            items: { type: "string", enum: ["markdown", "text", "html"] },
            description:
              'Firecrawl-compatible mode: send formats:["markdown"] and read data.markdown and data.metadata from the response.',
          },
          max_chars: {
            type: "integer",
            description:
              "Truncate returned content to this many characters; response carries truncated:true when applied.",
          },
        },
        required: ["url"],
      },
      bodyType: "json",
      output: {
        example: {
          url: "https://example.com",
          title: "Example Domain",
          excerpt: "This domain is for use in documentation examples.",
          markdown:
            "# Example Domain\n\nThis domain is for use in documentation examples without needing permission.",
          wordCount: 12,
          format: "markdown",
          content:
            "# Example Domain\n\nThis domain is for use in documentation examples without needing permission.",
          byline: null,
          truncated: false,
          metadata: {
            title: "Example Domain",
            description: "This domain is for use in documentation examples.",
            sourceURL: "https://example.com",
            wordCount: 12,
            byline: null,
            siteName: null,
            publishedTime: null,
            format: "markdown",
            truncated: false,
          },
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

// Directory probers often probe with GET or HEAD instead of POST. An
// unpaid GET returns the same 402 payment challenge; a paid GET reaches
// this hint and is NOT charged (405 does not settle).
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

// CORS preflight for browser-based agents (mirrors CryptoIntel's
// corsPreflight): never paywalled, and the global headers in
// next.config.ts expose PAYMENT-REQUIRED / PAYMENT-RESPONSE on the
// actual 402 / settled responses so a browser agent can read them.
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
