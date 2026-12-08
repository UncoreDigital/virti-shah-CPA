import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import SiteShell from "@/components/SiteShell";
import { getSiteUrl } from "@/lib/site-url";
import { Analytics } from "@vercel/analytics/next";

const playfair = localFont({
  src: "./fonts/playfair-display-latin.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-playfair",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "300 700",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
  adjustFontFallback: "Arial",
});

export const metadata: Metadata = {
  title: {
    default: "Virti Shah CPA | Audit, Tax, Bookkeeping & CAS for CPA Firms",
    template: "%s | Virti Shah CPA",
  },
  description:
    "Virti Shah CPA provides scalable audit, tax, bookkeeping and CAS capacity for CPA and accounting firms, with CPA, EA and CA leadership, three-tier quality review and integrated workflows.",
  keywords: [
    "outsourced accounting",
    "offshore accounting",
    "bookkeeping",
    "tax preparation",
    "audit support",
    "CPA outsourcing",
    "HUD audit",
    "CIRA audit",
    "NFP audit",
    "EBP audit",
  ],
  metadataBase: new URL(getSiteUrl()),
  icons: {
    icon: "/assets/favicon.png",
    shortcut: "/assets/favicon.png",
    apple: "/assets/favicon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable}`}>
      <body>
        <SiteShell>{children}</SiteShell>
        <Analytics />
      </body>
    </html>
  );
}
