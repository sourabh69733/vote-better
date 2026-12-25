import type { ReactNode } from "react";

// A phone story, 9 by 16, drawn at 360 by 640. It says where the numbers are from, because it travels without its page.
export default function StoryCard({ title, children, source }: { title: string; children: ReactNode; source: string }) {
  return (
    <figure className="p1-card">
      <figcaption>{title}</figcaption>
      <div>{children}</div>
      <p><b>Vote Better</b> · not official<br />{source}</p>
    </figure>
  );
}
