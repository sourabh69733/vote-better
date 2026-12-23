import type { Metadata, Viewport } from "next";
import QuestListener from "@/components/quests/QuestListener";
import ReportLink from "@/components/ReportLink";
import SiteNav from "@/components/SiteNav";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { DESCRIPTION, SITE_URL } from "@/lib/site";
import "./globals.css";

// Bricolage Grotesque for headings and big numbers, Plus Jakarta Sans for reading.
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display-face", axes: ["opsz"] });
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

export const viewport: Viewport = { themeColor: "#f7f6f0" };

const footerLink = "inline-flex min-h-11 items-center text-sm font-semibold text-link hover:underline";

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
        <header className="sticky top-0 z-50 border-b border-line bg-canvas/90 backdrop-blur-md">
          <div className="relative mx-auto flex h-16 w-full sm:h-[72px] max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-8">
            <Link href="/" className="flex shrink-0 items-center gap-2.5 group">
              <span className="grid h-9 w-9 -rotate-6 place-items-center rounded-xl bg-ink text-xl font-black text-pop transition-transform group-hover:rotate-0" aria-hidden="true">✓</span>
              <span className="font-display whitespace-nowrap text-xl font-bold tracking-[-0.025em] text-ink">
                Vote Better
              </span>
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
        <footer className="mt-10 border-t border-line py-7">
          <div className="mx-auto w-full max-w-[1320px] px-4 text-xs text-subtle sm:px-6 lg:px-8">
            <p>Open source · Not affiliated with any political party</p>
            <nav aria-label="About this site" className="mt-1 flex flex-wrap gap-x-6">
              <Link href="/about" className={footerLink}>Data sources</Link>
              <ReportLink className={footerLink}>Contact and corrections</ReportLink>
              <Link href="/privacy" className={footerLink}>Privacy</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
