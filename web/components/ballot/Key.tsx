import Link from "next/link";
import type { ReactNode } from "react";

// A long word such as Churachandpur is set a little smaller, so a key on a narrow phone does not break it.
const longest = (name: string) => Math.max(...name.split(/[\s-]+/).map((word) => word.length));

// One white key per seat: its number, its name and one fact printed on it. The key is a link, so a board of keys
// is also the plain list of seats, without JavaScript.
export default function Key({ href, number, name, current, counting, children, note }: {
  href: string; number: number; name: string; current?: boolean; counting?: boolean; children: ReactNode; note?: ReactNode;
}) {
  return (
    <Link href={href} prefetch={false} className="b-key" data-slug={href.split("/").at(-1)} data-state={counting ? "counting" : undefined} aria-current={current ? "true" : undefined}>
      <span className="n">{number}</span>
      <span className={longest(name) > 12 ? "name long" : "name"}>{name}</span>
      <span className="line">{children}</span>
      {note && <span className="again">{note}</span>}
    </Link>
  );
}
