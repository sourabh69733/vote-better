import { Archivo } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import "./a.css";

// Direction A, "Ballot": paper, black ink and a printed slip. One extra face, a condensed grotesque for titles.
// Everything you read is set in the site's own text face.
const head = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--rfa-head" });

export default function DirectionA({ children }: { children: ReactNode }) {
  return (
    <div className={`rfa ${head.variable}`}>
      <header className="rfa-top">
        <Link href="/mockups/refresh/a" className="rfa-logo"><span aria-hidden="true">✓</span> Vote Better</Link>
        <nav aria-label="Main">
          <Link href="/mockups/refresh/a">Find my seat</Link>
          <Link href="/mockups/refresh/a/election">Goa 2027</Link>
        </nav>
      </header>
      {children}
      <footer className="rfa-foot">Not an official ECI document. Not affiliated with any political party. Every figure names its source.</footer>
    </div>
  );
}
