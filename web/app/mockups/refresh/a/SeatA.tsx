import Link from "next/link";
import { notFound } from "next/navigation";
import { GapDots } from "@/components/election/NonVoters";
import { dotField } from "@/lib/turnout-gap";
import MockBar from "../MockBar";
import { goaCandidates, goaSeats, goaSource, num, type MockSeat, type MockSource } from "../data";
import BallotA from "./BallotA";
import { words, type Lang } from "./words";

const day = (iso: string, lang: Lang) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === "hi" ? "hi-IN-u-nu-latn" : "en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// The printed result: who won, by how much and how many voted. It is also the share image.
function Slip({ seat, source, lang }: { seat: MockSeat; source: MockSource; lang: Lang }) {
  const t = words[lang];
  const party = (entry: { party: string; partyName: string }) => (entry.party === "IND" ? t.independent : entry.partyName);
  return (
    <div className="rfa-receipt">
      <p className="rfa-receipt-head"><b>{t.slip}</b><span>{t.notOfficial}</span></p>
      <p className="place"><b>{seat.name}</b> · {t.slipPlace(seat.number)}</p>
      <dl>
        <div className="first">
          <dt>{t.winner}</dt>
          <dd className="big">{seat.winner.name}</dd>
          <dd className="rfa-party"><i style={{ background: seat.winner.color }} aria-hidden="true" />{party(seat.winner)}</dd>
          <dd>{t.votes(seat.winner.votes)}, {seat.winner.share.toFixed(2)}%</dd>
        </div>
        <div><dt>{t.margin}</dt><dd className="big">{t.votes(seat.margin)}</dd><dd>{t.rank(seat.marginRank, 40)}</dd></div>
        <div><dt>{t.turnout}</dt><dd className="big">{seat.turnout.toFixed(1)}%</dd><dd>{t.turnoutOf(seat.polled, seat.electors)}</dd></div>
        <div className="last"><dt>{t.second}</dt><dd>{seat.runnerUp.name} ({party(seat.runnerUp)}), {t.votes(seat.runnerUp.votes)}</dd></div>
      </dl>
      {seat.votedAgain && <p className="again"><b>{t.again(day(seat.votedAgain.countedOn, lang))}</b></p>}
      <p className="rfa-src">{t.source}: ECI, <a href={source.url}>{source.title}</a>.</p>
    </div>
  );
}

export default function SeatA({ slug, lang }: { slug: string; lang: Lang }) {
  const t = words[lang];
  const seats = goaSeats();
  const seat = seats.find((item) => item.slug === slug);
  if (!seat) notFound();
  const source = goaSource();
  const beside = (step: number) => seats.find((item) => item.number === seat.number + step);
  const [previous, next] = [beside(-1), beside(1)];
  const to = (item: MockSeat, language = lang) => `/mockups/refresh/a/seat/${item.slug}${language === "hi" ? "/hindi" : ""}`;
  const dots = seat.gap && dotField(seat.gap);
  return (
    <>
      <MockBar direction="a" screen="seat" />
      <main className="rfa-wrap" lang={lang}>
        <nav className="rfa-crumbs" aria-label="Seats">
          <Link href="/mockups/refresh/a/election"><span aria-hidden="true">←</span> {t.allSeats}</Link>
          <Link href={to(seat, lang === "hi" ? "en" : "hi")} lang={lang === "hi" ? "en" : "hi"}>{t.otherLanguage}</Link>
        </nav>
        <p className="rfa-kicker">{t.kicker(seat.number, seat.area)}</p>
        <h1 className="rfa-h1">{seat.name}</h1>
        <p className="rfa-status"><b>{t.notYet}</b> {t.notYetMore}</p>
        {seat.votedAgain && <p className="rfa-status strong"><b>{t.again(day(seat.votedAgain.countedOn, lang))}</b> {t.againMore} <a href={seat.votedAgain.url}>{seat.votedAgain.source}</a></p>}

        <div className="rfa-two">
          <section aria-labelledby="result-heading">
            <h2 id="result-heading" className="rfa-h2">{t.result}</h2>
            <Slip seat={seat} source={source} lang={lang} />
            <details className="rfa-share">
              <summary className="rfa-btn">{t.share}</summary>
              <div className="rfa-story" role="img" aria-label={t.shareLabel(seat.name)}><div aria-hidden="true" inert><Slip seat={seat} source={source} lang={lang} /></div></div>
              <p className="rfa-note">{t.shareNote}</p>
            </details>
          </section>

          {seat.gap && dots && (
            <section aria-labelledby="gap-heading">
              <h2 id="gap-heading" className="rfa-h2">{t.gapTitle}</h2>
              <dl className="rfa-gap">
                <div><dt>{t.gapPeople}</dt><dd>{num(seat.gap.didNotVote)}</dd></div>
                <div data-lit="true"><dt>{t.gapDecided}</dt><dd>{num(seat.gap.margin)}</dd></div>
              </dl>
              <GapDots gap={seat.gap} label={`${num(seat.gap.didNotVote)} ${t.gapPeople}. ${num(seat.gap.margin)} ${t.gapDecided}.`} className="rfa-gapdots" />
              <p className="rfa-note">{t.dot(dots.scale)} {dots.beyond > 0 ? t.dotBeyond : t.dotLit}</p>
              <p className="rfa-note">{t.listNote} {t.calculated}</p>
            </section>
          )}
        </div>

        <section className="rfa-section" aria-labelledby="stood-heading">
          <h2 id="stood-heading" className="rfa-h2">{t.stood}</h2>
          <BallotA candidates={goaCandidates(slug)} nota={seat.nota} source={source} lang={lang} />
        </section>

        <nav className="rfa-crumbs rfa-section" aria-label="Seats next to this one by number">
          {previous ? <Link href={to(previous)}><span aria-hidden="true">←</span> {previous.name}</Link> : <span />}
          {next && <Link href={to(next)}>{next.name} <span aria-hidden="true">→</span></Link>}
        </nav>
        {t.names && <p className="rfa-src">{t.names}</p>}
      </main>
    </>
  );
}
