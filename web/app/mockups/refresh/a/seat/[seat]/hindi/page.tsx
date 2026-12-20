import { Hind } from "next/font/google";
import { devOnly } from "../../../../data";
import SeatA from "../../../SeatA";

// Archivo and the text face have no Devanagari. Hind is 74 KB for both weights, and only Hindi pages load it.
// Anek Devanagari has matching condensed widths, but at 726 KB it is too heavy for a phone.
const hindi = Hind({ subsets: ["devanagari"], weight: ["400", "700"], variable: "--rfa-hindi" });

export default async function SeatScreenHindi({ params }: { params: Promise<{ seat: string }> }) {
  devOnly();
  return <div className={`rfa-hi ${hindi.variable}`}><SeatA slug={(await params).seat} lang="hi" /></div>;
}
