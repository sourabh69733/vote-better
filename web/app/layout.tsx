import type { Metadata, Viewport } from "next";
import QuestListener from "@/components/quests/QuestListener";
import ReportLink from "@/components/ReportLink";
import SiteNav from "@/components/SiteNav";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { DESCRIPTION, MARK_CHECK, SITE_URL } from "@/lib/site";
import "./globals.css";
import "@/components/site.css";

// Plus Jakarta Sans for reading. Bricolage Grotesque is for headings on pages not yet in the Ballot look: without a
// preload, only a page that still uses it downloads it.
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display-face", axes: ["opsz"], preload: false });
const body = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-body-face" });

export const metadata: Metadata = {
  // With no public address set, Next.js picks one for the preview images itself.
  ...(process.env.NEXT_PUBLIC_SITE_URL ? { metadataBase: new URL(SITE_URL) } : {}),
  title: "Vote Better",
  description: DESCRIPTION,
  applicationName: "Vote Better",
  // No title or description here, so a link preview takes them from the page itself. The preview image comes
  // from the nearest opengraph-image file. A page that sets openGraph would lose all of these.
  openGraph: { type: "website", siteName: "Vote Better", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#f3efe2" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Browser extensions can add attributes to <html> before React hydrates it.
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-canvas text-ink font-sans">
        {/* Header */}
        <header className="site site-head">
          <div className="site-in">
            <Link href="/" className="site-name">
              <svg viewBox="0 0 64 64" className="site-mark" aria-hidden="true">
                <rect width="64" height="64" fill="currentColor" />
                <path d={MARK_CHECK} transform="translate(11.52 11.52) scale(1.7067)" fill="none" stroke="var(--b-sheet)" strokeWidth="3.6" />
              </svg>
              Vote Better
            </Link>
            <SiteNav links={[
              { href: "/seats", label: "Seats" },
              { href: "/elections", label: "Elections" },
              { href: "/how-it-works", label: "How it works" },
              { href: "/constitution", label: "Constitution" },
              { href: "/quests", label: "Quests" },
              ...(process.env.NODE_ENV === "development" ? [{ href: "/mps", label: "MPs" }] : []),
              { href: "/about", label: "About" },
            ]} />
          </div>
        </header>

        {/* Main Content */}
        <QuestListener />
        <main className="flex-1">{children}</main>

        {/* Footer */}
        <footer className="site site-foot">
          <div className="site-in">
            <p>Open source · Not affiliated with any political party</p>
            <nav aria-label="About this site">
              <Link href="/about">Data sources</Link>
              <ReportLink>Contact and corrections</ReportLink>
              <Link href="/privacy">Privacy</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
