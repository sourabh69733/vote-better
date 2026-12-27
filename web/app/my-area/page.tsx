import type { Metadata } from "next";
import Link from "next/link";

import { Party } from "@/components/ballot/Ballot";
import { Button, Crumbs, Gap, Part } from "@/components/data/Data";
import QuestMark from "@/components/quests/QuestMark";
import { Head, Reading } from "@/components/reading/Reading";
import { lookupMyArea, pinLookupAvailable, type AreaSeat } from "@/lib/my-area";
import { formatDay } from "@/lib/elections";
import { candidateHref, ELECTION_INFO, formatNumber, latestResult, pendingByElections, seatHref, seatWinner, type ResultElectionId, type ResultSeat } from "@/lib/results";
import { partyColor } from "@/lib/party-colors";

export const metadata: Metadata = {
  title: "Who represents you | Vote Better",
  description: "Enter your PIN code to see your MP, your MLA and your ward councillor, with the official source for each.",
};

interface PageProps { searchParams: Promise<{ pin?: string | string[]; seat?: string | string[] }> }

const first = (value?: string | string[]) => (typeof value === "string" ? value.trim() : "");

function Representative({ office, election, seat, profileHref, note }: { office: string; election: ResultElectionId; seat: ResultSeat; profileHref?: string; note?: string }) {
  const winner = seatWinner(seat);
  return (
    <article className="d-item">
      <p className="r-kicker">{office}</p>
      <h3 className="r-h3">{seat.name}{seat.number && ELECTION_INFO[election].body === "assembly" ? <span className="font-normal"> · seat {seat.number}</span> : null}</h3>
      {winner ? (
        <>
          <p className="d-num">{winner.name}</p>
          <p className="d-meta mt-1!"><Party color={partyColor(winner.party)}>{winner.party}</Party> · won {ELECTION_INFO[election].label}{winner.margin !== null ? ` by ${formatNumber(winner.margin)} votes` : ""}</p>
        </>
      ) : null}
      {note ? <p className="d-small mt-1">{note}</p> : null}
      <div className="d-go my-3">
        <Button href={seatHref(seat, election)}>Seat result</Button>
        {profileHref ? <Button href={profileHref}>Profile</Button> : null}
        <Button href={`/share/seat/${election}/${seat.stateSlug}/${seat.slug}`}>Share</Button>
      </div>
    </article>
  );
}

function Representatives({ chosen }: { chosen: AreaSeat }) {
  const mp = chosen.parliament;
  const mla = latestResult(chosen.assembly.stateSlug, chosen.assembly.slug, "assembly") ?? { id: "rajasthan-assembly-2023" as const, seat: chosen.assembly };
  const pending = pendingByElections(chosen.assembly, mla.id);
  const mpWinner = mp?.candidates[0];
  return (
    <div className="d-body">
      {mp ? <Representative office="Your MP · Lok Sabha" election="lok-sabha-2024" seat={mp} profileHref={mpWinner ? candidateHref(mp, mpWinner) : undefined} /> : (
        <Gap title="Your Lok Sabha seat could not be matched." className="mb-4" />
      )}
      <Representative office="Your MLA · Rajasthan Assembly" election={mla.id} seat={mla.seat}
        note={pending.length
          ? `A bye-election was held here on ${formatDay(pending[0].polls[0].date)}. Its return is waiting for review, so the MLA may have changed.`
          : mla.id === "rajasthan-assembly-2023" ? "Elected in 2023." : undefined} />
      <div className="d-item">
        <p className="r-kicker">Your councillor · ward</p>
        <Gap title="Not collected yet." className="mb-3">Ward councillors and city election results are not on the site yet.</Gap>
      </div>
    </div>
  );
}

export default async function MyAreaPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const pin = first(params.pin).slice(0, 6);
  const available = pinLookupAvailable();
  const result = pin && available ? await lookupMyArea(pin) : undefined;
  const chosen = result?.status === "found" ? result.seats.find((item) => String(item.assembly.number) === first(params.seat)) ?? result.seats[0] : undefined;

  return (
    <Reading>
      <Crumbs items={[{ href: "/", label: "Home" }]} />
      <div className="mt-2">
        <Head kicker={`My area${available ? " · preview, Rajasthan only" : ""}`} title="Who represents you">
          <p className="r-lead">Your MP, your MLA and your ward councillor, each with the official result behind them.</p>
        </Head>
      </div>

      {available ? (
        <form action="/my-area" method="get" role="search" className="r-search mt-7">
          <label htmlFor="pin" className="sr-only">PIN code</label>
          <input id="pin" name="pin" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} defaultValue={pin} placeholder="PIN code, e.g. 302017" autoComplete="postal-code" />
          <button type="submit" className="main">Show my area</button>
        </form>
      ) : (
        <Gap title="PIN search is not switched on yet." className="mt-7">
          It needs a boundary map whose licence is still being checked. Find your seat by name instead: <Link href="/seats">search seats</Link>.
        </Gap>
      )}

      {result?.status === "invalid" && <p className="mt-4 font-bold" role="alert">Enter the 6 digits of your PIN code.</p>}
      {result?.status === "unavailable" && <Gap title="PIN search is not working right now." className="mt-6">Try <Link href="/seats">searching by seat name</Link>.</Gap>}
      {result?.status === "not-covered" && (
        <Gap title={`PIN ${result.pin} is not covered yet.`} className="mt-6">
          PIN search covers Rajasthan so far. <Link href="/seats">Search for your seat by name</Link>.
        </Gap>
      )}

      {result?.status === "found" && chosen && (
        <>
          <Part headingId="area-heading" title={<>PIN {result.pin}: {chosen.assembly.name}{chosen.parliament ? `, in ${chosen.parliament.name}` : ""}</>}>
            {result.seats.length > 1 && (
              <div className="mb-6">
                <p className="max-w-[40rem]">This PIN area covers parts of {result.seats.length} assembly seats. The one covering most of its land is shown first. Pick yours if it is different:</p>
                <ul className="r-chips mt-3">
                  {result.seats.map((item) => (
                    <li key={item.assembly.number}>
                      <Link href={`/my-area?pin=${result.pin}&seat=${item.assembly.number}`} aria-current={item === chosen ? "true" : undefined} className="r-chip gap-2">
                        {item.assembly.name} <span className="font-normal">{Math.round(item.share * 100)}%</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <QuestMark quest="know-your-reps" detail={`/share/reps/${chosen.assembly.stateSlug}/${chosen.assembly.slug}`} />
            <Representatives chosen={chosen} />
            <p className="mt-5"><Button href={`/share/reps/${chosen.assembly.stateSlug}/${chosen.assembly.slug}`}>Share who represents you</Button></p>
          </Part>
          <section className="r-sec">
            <h3 className="r-h2">How this was worked out</h3>
            <ul className="r-text r-list">
              <li>Your PIN area is matched to assembly seats on a map: PIN boundaries from data.gov.in, assembly boundaries from the government&apos;s BharatMaps service, through a public mirror. Percentages are shares of land, not of people.</li>
              <li>Each assembly seat&apos;s Lok Sabha seat comes from ECI&apos;s 2024 statistical report 15.</li>
              <li>A PIN is not a voting address. Check your polling station and your name on the roll at <a href="https://electoralsearch.eci.gov.in" target="_blank" rel="noopener noreferrer">electoralsearch.eci.gov.in ↗</a>.</li>
            </ul>
          </section>
        </>
      )}
    </Reading>
  );
}
