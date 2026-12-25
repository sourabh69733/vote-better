import Link from "next/link";
import { Ballot } from "@/components/ballot/Ballot";
import { devOnly } from "./data";
import { PROTOTYPES } from "./parts";

export default function Phase1Index() {
  devOnly();
  return (
    <Ballot className="p1">
      <h1 className="p1-title">Five ways to show a result</h1>
      <p className="b-note">Working prototypes on published results. Try each one with the same question: how close was Ponda, and how many people didn&apos;t vote?</p>
      <ul className="p1-index">
        {PROTOTYPES.map((item) => (
          <li key={item.key}><Link href={`/mockups/phase1/${item.key}`}><b aria-hidden="true">{item.letter}</b><span><strong>{item.name}</strong>{item.line}</span></Link></li>
        ))}
      </ul>
      <p className="mt-4"><Link className="b-link" href="/mockups/phase1/cards">All five as story images</Link></p>
    </Ballot>
  );
}
