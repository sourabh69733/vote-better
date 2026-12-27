import { formatTime, type DeclaredElection } from "@/lib/declared";

// Where counting-day figures come from, when they were read, and what will replace them.
export default function DeclaredNote({ source, url, time, label }: { source: DeclaredElection["source"]; url: string; time: string; label: "Read" | "Last changed here" }) {
  return (
    <p className="d-small mt-4">
      From <a href={url} target="_blank" rel="noopener noreferrer">{source.publisher}, {source.title.toLowerCase()} ↗</a>. {label} {formatTime(time)}. {source.disclaimer} ECI takes these pages down some months after the count. This site will replace these figures with the statistical report once it is out.
    </p>
  );
}
