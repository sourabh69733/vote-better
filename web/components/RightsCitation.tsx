import { rightsReferences } from "@/lib/rights-references";

export default function RightsCitation({ ids }: { ids: readonly string[] }) {
  return (
    <div className="r-refs">
      {ids.map((id) => {
        const reference = rightsReferences[id];
        if (!reference) throw new Error("Unknown rights citation");
        return (
          <a key={id} href={reference.url} target="_blank" rel="noopener noreferrer"
            title={reference.locator + ". Source checked " + reference.checkedAt} className="r-ref">
            {reference.label} <span aria-hidden="true">↗</span>
          </a>
        );
      })}
    </div>
  );
}
