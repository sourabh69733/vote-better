import type { RightsTopic } from "@/lib/protest-guide";
import RightsCitation from "./RightsCitation";

export default function RightsReading({ topics, expanded = false }: { topics: RightsTopic[]; expanded?: boolean }) {
  return <div className="border-b border-current">
    {topics.map((topic, index) => (
      <details key={topic.id} id={topic.id} open={expanded} className="r-open num">
        <summary>
          <span aria-hidden="true" className="n">{String(index + 1).padStart(2, "0")}</span>
          <span className="min-w-0">
            <span className="r-h3 block">{topic.title}</span>
            <span className="mt-0.5 block text-[.98rem] leading-normal">{topic.summary}</span>
          </span>
          <span aria-hidden="true" className="sign">+</span>
        </summary>
        <div className="space-y-3 pb-3 sm:pl-[38px]">
          {topic.paragraphs.map((paragraph, i) => <div key={i} className="max-w-[40rem]">
            <p>{paragraph.text}</p>
            <RightsCitation ids={paragraph.references} />
          </div>)}
        </div>
      </details>
    ))}
  </div>;
}
