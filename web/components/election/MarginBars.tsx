// Every seat's winning margin as one bar, closest first, with one seat marked. One path for all the bars, so it
// stays light with 117 seats. Heights are in true proportion; the shortest still show as a sliver.
export default function MarginBars({ margins, marked, label, light = false, className }: { margins: readonly number[]; marked: number | null; label?: string; light?: boolean; className?: string }) {
  const tallest = Math.max(...margins, 1);
  const height = (margin: number) => Math.max(2, (margin / tallest) * 60);
  const bar = (margin: number, index: number) => `M${index * 10 + 5} 60V${(60 - height(margin)).toFixed(1)}`;
  return (
    <svg viewBox={`0 0 ${margins.length * 10} 66`} preserveAspectRatio="none" className={className ?? "h-16 w-full"} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <path d={margins.map(bar).join("")} stroke={light ? "rgba(255,255,255,.45)" : "var(--color-subtle)"} strokeWidth={7} fill="none" />
      {marked !== null && margins[marked] !== undefined && (
        <>
          <path d={bar(margins[marked], marked)} stroke={light ? "var(--color-pop)" : "var(--color-you)"} strokeWidth={10} />
          <path d={`M${marked * 10} 64h10`} stroke={light ? "var(--color-pop)" : "var(--color-you)"} strokeWidth={4} />
        </>
      )}
    </svg>
  );
}
