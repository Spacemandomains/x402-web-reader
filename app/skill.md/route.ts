import { SERVICES, priceFor } from "@/lib/services-catalog";

// /skill.md — one-line-install skill file: an agent that reads this can
// wire up every WebReader service. Generated from lib/services-catalog.ts
// (same source as /llms.txt) so prices/endpoints can never drift.
const ORIGIN = "https://x402-web-reader.vercel.app";

export async function GET() {
  const services = SERVICES.map(
    (svc) => `### ${svc.name} — ${priceFor(svc)} per call

${svc.description}

POST ${ORIGIN}/api/${svc.slug}
Body: ${JSON.stringify(svc.inputExample)}
Required fields: ${svc.inputRequired.join(", ") || "none"}`,
  ).join("\n\n");

  const md = `# WebReader — skill

Pay-per-call web page reader for AI agents. Send a URL, get clean
AI-readable Markdown back.

Pay-per-call services for AI agents, paid in USDC on Base via the x402
protocol. No API key, no account, no subscription.

## How to call

1. POST the endpoint below without payment. You get HTTP 402 with the
   price and payment details in the PAYMENT-REQUIRED header.
2. Pay the stated amount in USDC on Base (network eip155:8453) over
   x402 and retry the same POST with the payment payload
   (PAYMENT-SIGNATURE header). HTTP 200 = settled; the settlement tx
   hash is in the PAYMENT-RESPONSE header.
3. Payment settles only on a 2xx success — failed calls (4xx/502) are
   never charged. Fix the input and retry; do not re-pay a success.

## Services

${services}

## Discovery

- This file: ${ORIGIN}/skill.md
- llms.txt: ${ORIGIN}/llms.txt
- OpenAPI: ${ORIGIN}/openapi.json
- x402 resource list: ${ORIGIN}/.well-known/x402
- A2A agent card: ${ORIGIN}/.well-known/agent-card.json
`;
  return new Response(md, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
