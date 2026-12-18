import { NextResponse } from "next/server";
import {
  DEAL_VERDICT_DESCRIPTION,
  READ_DESCRIPTION,
  READ_LITE_DESCRIPTION,
  RESEARCH_BUNDLE_DESCRIPTION,
  RESEARCH_DESCRIPTION,
} from "@/lib/services-catalog";

// Machine-readable service description for x402 directories (x402scan
// reads /openapi.json first). Prices mirror the live routes' env config.
const ORIGIN = "https://x402-web-reader.vercel.app";

function usd(priceEnv: string | undefined, fallback: string): string {
  return (priceEnv ?? fallback).replace(/^\$/, "");
}

const readPrice = usd(process.env.PRICE, "$0.005");
const readLitePrice = usd(process.env.READ_LITE_PRICE, "$0.005");
const dealVerdictPrice = usd(process.env.DEAL_VERDICT_PRICE, "$0.01");
const researchPrice = usd(process.env.RESEARCH_PRICE, "$0.50");
const researchBundlePrice = usd(process.env.RESEARCH_BUNDLE_PRICE, "$0.01");

const paymentInfo = (amount: string) => ({
  protocols: ["x402"],
  price: { mode: "fixed", currency: "USD", amount },
});

const paymentRequiredResponse = {
  description:
    "Payment required. The response carries an x402 v2 payment challenge in the Payment-Required header: pay in USDC on Base (eip155:8453) and retry the POST with the payment payload. No API key or account is needed.",
};

const readInputSchema = {
  type: "object",
  properties: {
    url: {
      type: "string",
      description: "The web page URL to fetch and convert to Markdown.",
    },
    format: {
      type: "string",
      enum: ["markdown", "text", "html"],
      description:
        'Content format: "markdown" (default), "text" (plain text) or "html" (main-content HTML).',
    },
    formats: {
      type: "array",
      items: { type: "string", enum: ["markdown", "text", "html"] },
      description:
        'Firecrawl-compatible mode: send formats:["markdown"] and read data.markdown and data.metadata.',
    },
    max_chars: {
      type: "integer",
      description:
        "Truncate returned content to this many characters; truncated:true when applied.",
    },
  },
  required: ["url"],
};

export async function GET() {
  return NextResponse.json({
    openapi: "3.1.0",
    info: {
      title: "WebReader",
      version: "1.0.0",
      description:
        "Bundled heroes for AI agents: Web Read — any URL to clean Markdown ($0.005); Research Bundle — web search + source reads in one call ($0.01). Supporting tools: Deal Verdict ($0.01), Research briefing ($0.50). Free probe at GET /api/probe. 99.5% availability target; failed calls never charged. Paid in USDC on Base via x402 — no API key, no account.",
      contact: { name: "WebReader", url: `${ORIGIN}/` },
    },
    servers: [{ url: ORIGIN }],
    paths: {
      "/api/read": {
        post: {
          operationId: "readPage",
          summary: "Fetch a web page as clean Markdown",
          description: READ_DESCRIPTION,
          security: [{ x402: [] }],
          "x-payment-info": paymentInfo(readPrice),
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: readInputSchema,
                example: { url: "https://example.com", format: "markdown", max_chars: 500 },
              },
            },
          },
          responses: {
            "200": {
              description:
                "Scraped main content (markdown/text/html) with title, excerpt, byline, siteName, publishedTime, wordCount, truncated flag and metadata; Firecrawl-compatible data.markdown + data.metadata when formats is sent.",
            },
            "402": paymentRequiredResponse,
            "502": {
              description:
                "The page could not be read. Failed calls are never charged.",
            },
          },
        },
      },
      "/api/read-lite": {
        post: {
          operationId: "readPageLite",
          summary: "Web Read hero: scrape a web page to Markdown",
          description: READ_LITE_DESCRIPTION,
          security: [{ x402: [] }],
          "x-payment-info": paymentInfo(readLitePrice),
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: readInputSchema,
                example: { url: "https://example.com", format: "markdown", max_chars: 500 },
              },
            },
          },
          responses: {
            "200": {
              description:
                "Scraped main content (markdown/text/html) with title, excerpt, byline, siteName, publishedTime, wordCount, truncated flag and metadata; Firecrawl-compatible data.markdown + data.metadata when formats is sent.",
            },
            "402": paymentRequiredResponse,
            "502": {
              description:
                "The page could not be read. Failed calls are never charged.",
            },
          },
        },
      },
      "/api/research-bundle": {
        post: {
          operationId: "researchBundle",
          summary: "Research Bundle hero: search + read sources in one call",
          description: RESEARCH_BUNDLE_DESCRIPTION,
          security: [{ x402: [] }],
          "x-payment-info": paymentInfo(researchBundlePrice),
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    query: { type: "string", description: "Topic or question to gather current sources on." },
                    max_sources: { type: "integer", description: "Top sources to search and read (default 5, max 8)." },
                  },
                  required: ["query"],
                },
                example: { query: "x402 agent payments adoption 2026", max_sources: 5 },
              },
            },
          },
          responses: {
            "200": { description: "query, generatedAt, and sources[] with title, url, snippet, markdownExcerpt." },
            "402": paymentRequiredResponse,
            "502": { description: "Search or all source reads failed. Failed calls are never charged." },
          },
        },
      },
      "/api/probe": {
        get: {
          operationId: "probe",
          summary: "Free health probe (unpaid)",
          description: "Returns status, hero endpoints with prices, 99.5% availability target, and noChargeOnFailure. No payment required.",
          responses: { "200": { description: "Service status and hero list." } },
        },
      },
      "/api/deal-verdict": {
        post: {
          operationId: "dealVerdict",
          summary: "Check whether a price is a real deal or a fake discount",
          description: DEAL_VERDICT_DESCRIPTION,
          security: [{ x402: [] }],
          "x-payment-info": paymentInfo(dealVerdictPrice),
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    product: {
                      type: "string",
                      description:
                        "The product name (or a product page URL) whose price should be checked.",
                    },
                    price: {
                      type: "number",
                      description: "The price the calling agent found, in USD.",
                    },
                    url: {
                      type: "string",
                      description:
                        "Optional: the product page URL where the price was found.",
                    },
                    compareAtPrice: {
                      type: "number",
                      description:
                        "Optional: the claimed original ('was') price, used to detect fake discounts.",
                    },
                  },
                  required: ["product", "price"],
                },
                example: { product: "Apple AirPods Pro 2", price: 189 },
              },
            },
          },
          responses: {
            "200": {
              description:
                "The verdict, lowest and typical prices found, and every source price cited with its URL.",
            },
            "400": {
              description: "Missing or invalid product / price. Never charged.",
            },
            "402": paymentRequiredResponse,
            "502": {
              description:
                "Not enough price data could be extracted to judge the deal. Failed calls are never charged.",
            },
          },
        },
      },
      "/api/research": {
        post: {
          operationId: "researchQuestion",
          summary: "Get a sourced research briefing",
          description: RESEARCH_DESCRIPTION,
          security: [{ x402: [] }],
          "x-payment-info": paymentInfo(researchPrice),
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    question: {
                      type: "string",
                      description:
                        "The research question to answer with a sourced briefing (500 characters max).",
                    },
                  },
                  required: ["question"],
                },
                example: {
                  question:
                    "What is the x402 protocol, and how do AI agents use it to pay for services?",
                },
              },
            },
          },
          responses: {
            "200": {
              description:
                "A sourced briefing in Markdown, with the source list and word count.",
            },
            "402": paymentRequiredResponse,
            "502": {
              description:
                "The research could not be completed. Failed calls are never charged.",
            },
          },
        },
      },
    },
    components: {
      securitySchemes: {
        x402: {
          type: "apiKey",
          in: "header",
          name: "PAYMENT-SIGNATURE",
          description:
            "x402 v2 payment payload. Call unpaid first to receive the 402 challenge in the Payment-Required response header, sign the USDC payment on Base, then retry with this header.",
        },
      },
    },
  });
}
