"use client";

import Link from "next/link";
import { useState } from "react";

const STAMPS = ["Find your tile", "Guess one number", "Read one result", "Open one source", "Share one card"];

// Guess a number before it is shown, and collect a stamp for it. The game is about the data:
// it never scores a politician, and progress stays in the browser.
export default function PlayB({ closest, source }: { closest: { name: string; slug: string; margin: number }; source: { url: string } }) {
  const [picked, setPicked] = useState<number | null>(null);
  const options = [closest.margin, closest.margin * 10, closest.margin * 100];
  return (
    <>
      <section className="rfb-card violet w3" aria-labelledby="guess-heading">
        <p className="rfb-label">Guess first</p>
        <h3 id="guess-heading" style={{ marginTop: 6 }}>The closest seat in Goa in 2022 was decided by how many votes?</h3>
        <div className="rfb-opts" role="group" aria-label="Your guess">
          {options.map((option) => (
            <button key={option} type="button" disabled={picked !== null} data-right={picked !== null && option === closest.margin} onClick={() => setPicked(option)}>
              {option.toLocaleString("en-IN")}
            </button>
          ))}
        </div>
        <p aria-live="polite" style={{ minHeight: "3em" }}>
          {picked !== null && (
            <>
              {picked === closest.margin ? "Yes. " : "Closer than that. "}<b>{closest.margin} votes</b> decided {closest.name}.{" "}
              <Link href={`/mockups/refresh/b/seat/${closest.slug}`} style={{ textDecoration: "underline", fontWeight: 800 }}>Open that seat</Link>
            </>
          )}
        </p>
        <p style={{ fontSize: ".78rem" }}>Source: <a href={source.url} style={{ textDecoration: "underline" }}>ECI, Goa 2022 report 10</a>.</p>
      </section>
      <section className="rfb-card w3" id="play" aria-labelledby="passport-heading">
        <p className="rfb-label">Your passport</p>
        <h3 id="passport-heading" style={{ marginTop: 6 }}>{picked === null ? "0" : "1"} of 5 stamps</h3>
        <ul className="rfb-stamps" aria-live="polite">
          {STAMPS.map((stamp, index) => {
            const done = index === 1 && picked !== null;
            return <li key={stamp} data-done={done}><i aria-hidden="true">✓</i>{stamp}<span className="rf-sr">{done ? ", stamped" : ", not yet"}</span></li>;
          })}
        </ul>
        <p style={{ fontSize: ".78rem", color: "var(--soft)" }}>Stamps are for things you learned. They stay in this browser.</p>
      </section>
    </>
  );
}
