import { Archivo, IBM_Plex_Mono } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import "./a.css";

// Direction A, "Ballot": paper, stamps and the voting machine. Two extra faces: a condensed
// grotesque for headlines and a mono for serial numbers and slips.
const head = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--rfa-head" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "600"], variable: "--rfa-mono" });

export default function DirectionA({ children }: { children: ReactNode }) {
  return (
    <div className={`rfa ${head.variable} ${mono.variable}`}>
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
