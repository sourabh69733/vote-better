import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import "./ballot.css";

// The Ballot look's shared pieces. They draw with plain CSS from ballot.css, scoped under .ballot.
// Archivo, a condensed grotesque, is for titles and big numbers only. Everything you read is in the site's text face.
// Its stand-in while it loads is in ballot.css: the one Next.js makes is as wide as plain Archivo, so titles would rewrap.
const head = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--ballot-head", adjustFontFallback: false, fallback: ["Ballot Stand-in"] });

// A page, or part of one, in the Ballot look.
export function Ballot({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`ballot ${head.variable} ${className}`}>{children}</div>;
}

// A party as a small dot in its colour and its name. The name is always there: colour is never the only sign.
export function Party({ color, children }: { color: string; children: ReactNode }) {
  return <span className="b-party"><i className="b-dot" style={{ background: color }} aria-hidden="true" />{children}</span>;
}

// A printed result slip. It always says it is not official, because a slip can be shared without its page.
export function Slip({ title, place, children, after, source }: { title: string; place: ReactNode; children: ReactNode; after?: ReactNode; source: ReactNode }) {
  return (
    <div className="b-slip">
      <p className="b-slip-head"><b>{title}</b><span>Vote Better · not official</span></p>
      <p className="b-slip-place">{place}</p>
      <dl>{children}</dl>
      {after && <div className="b-slip-after">{after}</div>}
      <p className="b-src">{source}</p>
    </div>
  );
}

// One line of a slip: a label, an optional big figure, and what it is of.
export function SlipLine({ label, big, children, first }: { label: string; big?: ReactNode; children?: ReactNode; first?: boolean }) {
  return (
    <div className={first ? "first" : undefined}>
      <dt>{label}</dt>
      {big !== undefined && <dd className="big">{big}</dd>}
      {children !== undefined && <dd>{children}</dd>}
    </div>
  );
}

// News about the page in a line. Strong is for something that may make the page out of date.
export function Status({ title, children, strong, className = "" }: { title: ReactNode; children?: ReactNode; strong?: boolean; className?: string }) {
  return <p className={`b-status ${strong ? "strong" : ""} ${className}`}><b>{title}</b>{children ? <> {children}</> : null}</p>;
}

// A row that opens. The whole row is the control: a number if it has one, what it is, one figure, and a quiet arrow.
export function OpenRow({ n, main, side, children }: { n?: ReactNode; main: ReactNode; side: ReactNode; children: ReactNode }) {
  return (
    <details className={n === undefined ? "b-row bare" : "b-row"}>
      <summary>
        {n !== undefined && <span className="n">{n}</span>}
        <span className="who">{main}</span>
        <span className="side">{side}</span>
        <span className="arrow" aria-hidden="true" />
      </summary>
      <div className="b-row-body">{children}</div>
    </details>
  );
}
