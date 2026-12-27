import type { ReactNode } from "react";

import { Ballot } from "@/components/ballot/Ballot";
import "./reading.css";

// Shared pieces for the pages people read, in the Ballot look. The styles are plain CSS in reading.css, so client
// components inside these pages use the same class names without importing anything.
export function Reading({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <Ballot className={`reading ${className}`}>{children}</Ballot>;
}

export function Head({ kicker, title, children }: { kicker?: ReactNode; title: ReactNode; children?: ReactNode }) {
  return (
    <header>
      {kicker && <p className="r-kicker">{kicker}</p>}
      <h1 className="r-title">{title}</h1>
      {children}
    </header>
  );
}

// A part of the page with its heading. "text" is for paragraphs and lists, kept to a line that is easy to read.
export function Section({ id, title, children, text = true }: { id?: string; title: ReactNode; children: ReactNode; text?: boolean }) {
  return (
    <section className="r-sec" aria-labelledby={id}>
      <h2 id={id} className="r-h2">{title}</h2>
      <div className={text ? "r-text" : "r-body"}>{children}</div>
    </section>
  );
}
