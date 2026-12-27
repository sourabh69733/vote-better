import Link from "next/link";
import type { ReactNode } from "react";

import { Party } from "@/components/ballot/Ballot";
import "@/components/reading/reading.css";
import { formatDay, type Election } from "@/lib/elections";
import "./data.css";

// Shared pieces for the pages of figures, in the Ballot look. The styles are plain CSS in data.css, so client components
// use the same class names without importing anything.

export function Crumbs({ items }: { items: { href: string; label: string }[] }) {
  return (
    <nav className="d-crumbs" aria-label="Breadcrumb">
      {items.map((item, index) => (
        <span key={item.href}>{index > 0 && <span aria-hidden="true">/</span>}<Link href={item.href}>{item.label}</Link></span>
      ))}
    </nav>
  );
}

// A part of the page: its heading, and what is under it.
export function Part({ id, headingId, kicker, title, lead, children }: { id?: string; headingId: string; kicker?: ReactNode; title: ReactNode; lead?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="r-sec" aria-labelledby={headingId}>
      <div>
        {kicker && <p className="r-kicker">{kicker}</p>}
        <h2 id={headingId} className="r-h2">{title}</h2>
        {lead && <p className="d-lead">{lead}</p>}
      </div>
      <div className="r-body">{children}</div>
    </section>
  );
}

// The title face keeps the rupee sign in a second file of 87 KB. "rs" sets a figure's first letter in the text face.
export const rupee = (value: ReactNode) => (typeof value === "string" && value.startsWith("₹") ? "rs" : "");

// A value that is letters, such as "Not stated", is set a little smaller, and a long one as text.
const size = (value: ReactNode) => (typeof value !== "string" || !/[a-z]{4}/i.test(value.replace(/lakh|crore/, "")) ? "" : value.length > 22 ? "word long" : "word");

// Figures side by side.
export function Figures({ items, className = "" }: { items: (readonly [label: string, value: ReactNode, note?: ReactNode])[]; className?: string }) {
  return (
    <dl className={`d-figs ${className}`}>
      {items.map(([label, value, note]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className={`fig ${size(value)} ${rupee(value)}`}>{value}</dd>
          {note && <dd>{note}</dd>}
        </div>
      ))}
    </dl>
  );
}

// Data we have not collected. It says what is missing; it never shows a zero.
export function Gap({ title, children, className = "" }: { title: ReactNode; children?: ReactNode; className?: string }) {
  return <p className={`d-gap ${className}`}><strong>{title}</strong>{children ? <> {children}</> : null}</p>;
}

export function Button({ href, children, main }: { href: string; children: ReactNode; main?: boolean }) {
  return <Link href={href} className={`r-btn ${main ? "main" : ""}`}>{children}</Link>;
}

export function Bar({ percent }: { percent: number }) {
  return <span className="b-bar block" aria-hidden="true"><i style={{ width: `${Math.max(Math.min(percent, 100), 0.4)}%` }} /></span>;
}

// One seat in a list: its name, who won or what is known, and a figure.
export function SeatRow({ href, name, person, party, color, line, note, side }: { href: string; name: string; person?: string; party?: string; color?: string; line?: ReactNode; note?: ReactNode; side?: ReactNode }) {
  return (
    <Link href={href} className="d-row">
      <span>
        <span className="name">{name}</span>
        <span className="sub">{person ? <>{person}, <Party color={color!}>{party}</Party></> : line}</span>
        {note && <span className="again">{note}</span>}
      </span>
      {side && <span className="side">{side}</span>}
    </Link>
  );
}

// The sources of an election's dates, folded.
export function Sources({ sources, label, className = "" }: { sources: Election["sources"]; label: string; className?: string }) {
  return (
    <details className={`d-more ${className}`}>
      <summary>{label} ({sources.length})</summary>
      <ul className="d-lines mb-3">
        {sources.map((source) => (
          <li key={source.url + source.title}>
            <a href={source.url} target="_blank" rel="noopener noreferrer" className="tap">{source.title}</a>
            <span className="when block">{source.publisher} · checked {formatDay(source.checkedOn)}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
