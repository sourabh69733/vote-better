import Link from "next/link";

const NAMES = { a: "A · Ballot", b: "B · Board", c: "C · Stories" } as const;

// The strip that says "this is a mockup" and moves between the three screens of one direction.
export default function MockBar({ direction, screen }: { direction: keyof typeof NAMES; screen: "home" | "election" | "seat" }) {
  const base = `/mockups/refresh/${direction}`;
  const screens = [["home", base, "Home"], ["election", `${base}/election`, "Election"], ["seat", `${base}/seat/11-panaji`, "Seat"]] as const;
  return (
    <nav className="rf-bar" aria-label="Mockup screens">
      <Link href="/mockups/refresh" className="rf-bar-back"><span aria-hidden="true">←</span> All</Link>
      <span className="rf-bar-name">{NAMES[direction]}</span>
      <span className="rf-bar-links">
        {screens.map(([key, href, label]) => <Link key={key} href={href} aria-current={key === screen ? "page" : undefined}>{label}</Link>)}
      </span>
    </nav>
  );
}
