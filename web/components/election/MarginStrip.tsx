import type { CSSProperties } from "react";

import { formatShort } from "@/lib/results";
import "@/components/data/data.css";

export interface MarginDot { key: string; name: string; margin: number; href?: string }

// Every seat in a state as one dot on a line of winning margins, the page's own seat as the big one. The compact line has
// no links: it sits inside a heading that opens the list of the same seats.
export default function MarginStrip({ dots, highlight, state, compact = false }: { dots: MarginDot[]; highlight?: string; state: string; compact?: boolean }) {
  if (!dots.length) return null;
  const row = [...dots].sort((a, b) => a.margin - b.margin);
  const max = Math.max(row[row.length - 1].margin, 1);
  const at = (margin: number) => (margin / max) * 100;
  const closest = row[0];
  const marked = row.find((dot) => dot.key === highlight);
  const title = (dot: MarginDot) => `${dot.name}: won by ${formatShort(dot.margin)} votes`;
  const label = `${row.length} seats in ${state} by winning margin, from ${formatShort(closest.margin)} votes in ${closest.name} to ${formatShort(max)}.${marked ? ` ${marked.name}: ${formatShort(marked.margin)}.` : ""}`;

  return (
    <span className="block" role={compact ? "img" : "group"} aria-label={label}>
      {marked && !compact && (
        <span className="d-strip-me block" style={{ left: `${at(marked.margin)}%`, transform: `translateX(-${at(marked.margin)}%)` }}>{marked.name}, {formatShort(marked.margin)}</span>
      )}
      <span className={`d-strip ${compact ? "small" : ""}`}>
        {row.map((dot, index) => {
          const x = at(dot.margin);
          if (dot === marked || compact || !dot.href) return <i key={dot.key} className={dot === marked ? "me" : undefined} style={{ left: `${x}%` }} title={title(dot)} />;
          const from = index ? (at(row[index - 1].margin) + x) / 2 : 0;
          const to = index < row.length - 1 ? (at(row[index + 1].margin) + x) / 2 : 100;
          // The dot's place inside a link that starts and ends halfway to its neighbours.
          const inside: CSSProperties = { left: to > from ? `${((x - from) / (to - from)) * 100}%` : 0 };
          return <a key={dot.key} href={dot.href} title={title(dot)} style={{ left: `${from}%`, width: `${to - from}%` }}><i style={inside} /></a>;
        })}
      </span>
      {!compact && <span className="d-ends"><span>Closer</span><span>Wider win, up to {formatShort(max)} votes</span></span>}
    </span>
  );
}
