import { NextResponse } from "next/server";

// Free, unpaid health probe for agents and directories. Never paywalled.
// Heroes first; availability target 99.5%; failed paid calls return 502
// before settlement, so failures are never charged.
const ORIGIN = "https://x402-web-reader.vercel.app";

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    status: "ok",
    service: "WebReader",
    heroes: [
      {
        slug: "read-lite",
        name: "Web Read",
        price: process.env.READ_LITE_PRICE ?? "$0.005",
        url: `${ORIGIN}/api/read-lite`,
      },
      {
        slug: "research-bundle",
        name: "Research Bundle",
        price: process.env.RESEARCH_BUNDLE_PRICE ?? "$0.01",
        url: `${ORIGIN}/api/research-bundle`,
      },
    ],
    availabilityTarget: "99.5%",
    noChargeOnFailure: true,
    timestamp: new Date().toISOString(),
  });
}

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
