import type { Metadata } from "next";
import "./globals.css";
import { site } from "@/lib/content";

const url = "https://b1labsfun.my.id";
const description = `${site.tagline} ${site.description} Delegate research, writing, code, data and workflows to specialist agents.`;

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: `${site.name} · ${site.title}`, template: `%s · ${site.name}` },
  description,
  keywords: ["B1", "autonomous intelligence", "AI agents", "agent platform", "AI workflow", "developer API"],
  alternates: { canonical: "/" },
  icons: { icon: [{ url: "/assets/favicon.svg", type: "image/svg+xml" }, { url: "/assets/favicon.png", sizes: "64x64", type: "image/png" }], apple: "/assets/apple-touch-icon.png" },
  openGraph: {
    type: "website",
    url,
    siteName: site.name,
    title: `${site.name} · ${site.title}`,
    description,
    images: [{ url: "/assets/og.jpg", width: 1200, height: 630, alt: "B1 Autonomous Intelligence Platform" }],
  },
  twitter: {
    card: "summary_large_image",
    site: site.xHandle,
    creator: site.xHandle,
    title: `${site.name} · ${site.title}`,
    description,
    images: ["/assets/og.jpg"],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-ink antialiased">{children}</body>
    </html>
  );
}
