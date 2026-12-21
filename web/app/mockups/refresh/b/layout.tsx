import Link from "next/link";
import type { ReactNode } from "react";
import "./b.css";

// Direction B, "Board": every seat is a tile. Uses the site's own two faces, so it adds no font weight.
export default function DirectionB({ children }: { children: ReactNode }) {
  return (
    <div className="rfb">
      <header className="rfb-top">
        <Link href="/mockups/refresh/b" className="rfb-logo"><span aria-hidden="true">✓</span>Vote Better</Link>
        <Link href="/mockups/refresh/b/election" className="rfb-pill">Find my tile</Link>
      </header>
      {children}
      <footer className="rfb-foot">Open source · Not affiliated with any political party · Every number has a source</footer>
      <nav className="rfb-tabs" aria-label="Main">
        <Link href="/mockups/refresh/b"><span aria-hidden="true">⌂</span>Home</Link>
        <Link href="/mockups/refresh/b/election"><span aria-hidden="true">▦</span>Boards</Link>
        <Link href="/mockups/refresh/b#play"><span aria-hidden="true">★</span>Passport</Link>
      </nav>
    </div>
  );
}
