import type { ReactNode } from "react";

export const metadata = {
  metadataBase: new URL("https://x402-web-reader.vercel.app"),
  title: "WebReader — pay-per-call page reading for AI agents",
  description:
    "Send any URL, get clean AI-readable Markdown back. Paid per call via x402 in USDC on Base. No API key, no account.",
  openGraph: {
    title: "WebReader — pay-per-call page reading for AI agents",
    description:
      "Send any URL, get clean AI-readable Markdown back. Paid per call via x402 in USDC on Base. No API key, no account.",
    url: "https://x402-web-reader.vercel.app",
    siteName: "WebReader",
    type: "website",
    images: [
      {
        url: "https://x402-web-reader.vercel.app/og-image.png",
        width: 1200,
        height: 630,
        alt: "WebReader — Any web page in. Clean, AI-readable Markdown out.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "WebReader — pay-per-call page reading for AI agents",
    description:
      "Send any URL, get clean AI-readable Markdown back. Paid per call via x402 in USDC on Base. No API key, no account.",
    images: ["https://x402-web-reader.vercel.app/og-image.png"],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily:
            "system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif",
          background: "#0b0e14",
          color: "#e6e9ef",
        }}
      >
        {children}
      </body>
    </html>
  );
}
