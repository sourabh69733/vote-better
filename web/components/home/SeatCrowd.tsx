"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";

import { isCalm } from "@/components/ballot/useCalm";
import { crowdOf, gapWords, litPart, type CrowdGroup, type HomeSeat } from "@/lib/home-seat";
import { peopleText } from "@/lib/hundred";

function Label({ group, seat }: { group: CrowdGroup; seat: HomeSeat }) {
  const person = seat.top[group.key === "winner" ? 0 : 1];
  const rest = seat.stood - 2;
  return (
    <p>
      <b>{peopleText(group)}</b>{" "}
      {group.key === "home" ? "on the voter list didn't vote"
        : group.key === "none" ? "chose NOTA, or weren't counted"
          : group.key === "others" ? `chose ${rest === 1 ? "the third candidate" : `one of ${rest} others`}`
            : <>chose {person.name}, <span className="b-party"><i className="b-dot" style={{ background: person.color }} aria-hidden="true" />{person.party}</span></>}
    </p>
  );
}

// One seat as 100 people, in the groups they fell into on polling day. When the seat changes, each figure walks from
// where it stood to its new group, so what moves is what is different. The page's own order is always the finished one.
export default function SeatCrowd({ seat, id }: { seat: HomeSeat & { counts: number[]; margin: number }; id: string }) {
  const { groups, gap } = crowdOf(seat.counts, seat.margin);
  const box = useRef<HTMLUListElement>(null);
  const stood = useRef<{ x: number; y: number }[] | null>(null);

  useLayoutEffect(() => {
    const figures = [...box.current!.querySelectorAll<HTMLElement>(".h-one")];
    const now = figures.map((figure) => ({ x: figure.offsetLeft, y: figure.offsetTop }));
    const was = stood.current;
    stood.current = now;
    if (!was || isCalm()) return;
    const walks = figures.map((figure, at) => was[at] && figure.animate(
      [{ transform: `translate(${was[at].x - now[at].x}px, ${was[at].y - now[at].y}px)` }, { transform: "none" }],
      { duration: 480, delay: at * 3, easing: "cubic-bezier(.3, 0, .2, 1)", fill: "backwards" },
    ));
    return () => walks.forEach((walk) => walk?.cancel());
  }, [id]);

  return (
    <>
      <ul ref={box} className="h-crowd">
        {groups.filter((group) => group.votes > 0).map((group) => (
          <li key={group.key}>
            <Label group={group} seat={seat} />
            {group.people > 0 && (
              <div className="h-people" aria-hidden="true">
                {Array.from({ length: group.people }, (_, at) => {
                  const lit = group.key === "winner" ? litPart(gap, group.people, at) : 0;
                  return <i key={at} className="h-one" data-home={group.key === "home" ? "" : undefined} style={{ "--at": group.from + at, ...(lit ? { "--lit": `${Math.round(lit * 100)}%` } : {}) } as CSSProperties} />;
                })}
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="h-gap">{gapWords(seat)}</p>
    </>
  );
}
