import type { NextRequest } from "next/server";

// Report a paid call to the central payment log so revenue can be
// attributed to the exact endpoint (all services share one payout wallet).
// Fire-and-forget: never block or fail the paid response.
const LOG_URL =
  process.env.PAYMENT_LOG_URL ?? "https://coolafapp.vercel.app/api/payment-log";

export function logPayment(request: NextRequest, endpoint: string, fallbackPriceUsd: number) {
  try {
    const header =
      request.headers.get("payment-signature") ??
      request.headers.get("x-payment") ??
      "";
    let payer = "";
    let amount = fallbackPriceUsd;
    if (header) {
      const decoded = JSON.parse(Buffer.from(header, "base64").toString("utf8"));
      const auth = decoded?.payload?.authorization ?? decoded?.payload ?? {};
      if (typeof auth.from === "string") payer = auth.from;
      const value = Number(auth.value);
      if (value > 0) amount = value / 1_000_000; // USDC has 6 decimals
    }
    if (!payer) return;
    fetch(LOG_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        endpoint,
        amount_usdc: amount,
        payer,
        network: process.env.X402_NETWORK ?? "",
      }),
    }).catch(() => {});
  } catch {
    // logging must never break a paid call
  }
}
