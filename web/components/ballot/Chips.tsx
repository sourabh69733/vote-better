// Plain chips, one of which is on. It holds no state, so it works inside any client component.
export default function Chips<T extends string>({ label, labelId, options, value, onChange, tight }: {
  label?: string; labelId?: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void; tight?: boolean;
}) {
  return (
    <div className={`b-chips ${tight ? "tight" : ""}`} role="group" aria-label={labelId ? undefined : label} aria-labelledby={labelId}>
      {options.map(([key, text]) => (
        <button key={key} type="button" className="b-chip" aria-pressed={key === value} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}
