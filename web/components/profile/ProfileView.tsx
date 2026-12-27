import Link from "next/link";
import { candidateHref, formatShort, type ElectionResults, marginOf, seatHref } from "@/lib/results";
import { partyColor } from "@/lib/party-colors";
import type { ProfileModel, ProfileStat } from "@/lib/profile-model";
import { Party } from "@/components/ballot/Ballot";
import { Bar, Button, Crumbs, Figures, Part, rupee } from "@/components/data/Data";
import SourceNote from "@/components/election/SourceNote";
import { Reading } from "@/components/reading/Reading";
import { buildStory } from "@/lib/story";
import StoryLauncher from "@/components/story/StoryLauncher";
import FundWorks from "./FundWorks";
import SourceChip from "./SourceChip";
import { AttendanceBars, Bars, SectionNav, TugOfWar, VoteRace } from "./Visuals";

const links = { target: "_blank", rel: "noopener noreferrer" };

function Stat({ stat }: { stat: ProfileStat }) {
  const { visual } = stat;
  const total = visual?.kind === "split" ? visual.parts.reduce((sum, part) => sum + part.value, 0) : 0;
  return (
    <div>
      <p className="d-small">{stat.label}</p>
      <p className={`d-num ${rupee(stat.value)}`}>{stat.value}</p>
      {stat.note && <p className="d-small">{stat.note}</p>}
      {visual?.kind === "ring" && <Bar percent={visual.percent} />}
      {visual?.kind === "split" && total > 0 && <Bar percent={(visual.parts[0].value / total) * 100} />}
      {stat.source && <SourceChip source={stat.source} />}
    </div>
  );
}

function Lines({ items }: { items: { date: string; text: string; url: string }[] }) {
  return (
    <ul className="d-lines mt-1">
      {items.map((item) => <li key={item.url + item.date + item.text}><a href={item.url} {...links} className="tap"><span className="when">{item.date} · </span>{item.text}</a></li>)}
    </ul>
  );
}

export default function ProfileView({ model, data }: { model: ProfileModel; data: ElectionResults }) {
  const { contest, work, money } = model;
  const margin = contest?.candidate ? marginOf(contest.seat, contest.candidate) : null;
  const sections = [
    ...(contest ? [{ id: "contest", label: "2024 contest" }] : []),
    ...(model.work ? [{ id: "work", label: "Work" }] : []),
    ...(model.funds ? [{ id: "funds", label: "MP fund" }] : []),
    ...(model.money ? [{ id: "money", label: "Money and cases" }] : []),
    ...(model.timeline.length || model.facts.length ? [{ id: "story", label: "Story" }] : []),
    { id: "sources", label: "Sources" },
  ];
  const tug = contest?.seat.candidates.length && contest.seat.candidates.length > 1 ? (() => {
    const [first, second] = contest.seat.candidates;
    const side = (candidate: typeof first) => ({
      name: candidate.name, party: candidate.party, color: partyColor(candidate.party), votes: candidate.votes,
      label: `${formatShort(candidate.votes)} votes`, href: candidateHref(contest.seat, candidate),
    });
    return { left: side(first), right: side(second), focus: contest.candidate?.slug === second.slug ? "right" as const : "left" as const };
  })() : null;

  return (
    <Reading className="d-profile">
      <Crumbs items={model.breadcrumb} />
      <header className="mt-2">
        <p className="r-kicker flex flex-wrap items-center gap-x-3 gap-y-1">{model.kicker} <span className="r-tag">{model.role.label}</span></p>
        <h1 className="r-title">{model.name}</h1>
        {model.party && (
          <p className="d-meta flex flex-wrap gap-x-4">
            <Party color={model.party.color}>{model.party.name}</Party>
            {model.party.symbol ? <span className="text-[var(--b-soft)]">Symbol: {model.party.symbol}</span> : null}
          </p>
        )}
        <p className="d-meta">{model.place}</p>
      </header>

      <div className="d-win">
        <div className={margin ? "d-two" : undefined}>
          {margin && <p>{margin.kind === "won" ? "Won by" : "Lost by"} <strong className="d-big">{formatShort(margin.votes)}</strong> votes {margin.kind === "won" ? "over" : "to"} {margin.other.name}</p>}
          <div>
            <p className="mb-4">{model.headline}</p>
            <StoryLauncher story={buildStory(model)} />
          </div>
        </div>
      </div>

      {model.warning && <p className="d-gap mt-5">{model.warning}</p>}
      {tug && <TugOfWar {...tug} />}
      {model.stats.length > 0 && <div className={`d-figs mt-8 ${model.stats.length === 3 ? "three" : ""}`}>{model.stats.map((stat) => <Stat key={stat.id} stat={stat} />)}</div>}

      {model.related.length > 0 && (
        <div className="mt-6 grid justify-items-start gap-3">
          {model.related.map((item) => <Button key={item.href} href={item.href}><span>{item.label}</span><span aria-hidden="true">→</span></Button>)}
        </div>
      )}

      <SectionNav sections={sections} />

      {contest && (
        <Part id="contest" headingId="contest-title" kicker={`${contest.seat.name}, ${contest.seat.state}`} title="How the 2024 vote went">
          {contest.note && <p className="mb-4">{contest.note}</p>}
          {contest.seat.unopposed ? (
            <p>Elected unopposed. {contest.seat.unopposed.nominated} filed nominations, {contest.seat.unopposed.rejected} were rejected and {contest.seat.unopposed.withdrawn} withdrew.</p>
          ) : (
            <VoteRace
              nota={contest.seat.notaVotes}
              rows={contest.seat.candidates.map((candidate) => ({
                key: candidate.slug, name: candidate.name, party: candidate.party, color: partyColor(candidate.party),
                votes: candidate.votes, share: candidate.shareOfValidVotes, rank: candidate.rank,
                href: candidateHref(contest.seat, candidate), self: candidate.slug === contest.candidate?.slug,
              }))}
            />
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-6">
            {contest.seat.electors && contest.seat.votesPolled && (
              <span>Turnout {((contest.seat.votesPolled / contest.seat.electors) * 100).toFixed(1)}% of {formatShort(contest.seat.electors)} voters</span>
            )}
            <Link href={seatHref(contest.seat)} className="b-link">Seat page</Link>
            {contest.candidate && contest.seat.candidates.length > 1 && (
              <Link href={`${seatHref(contest.seat)}/compare?a=${contest.candidate.slug}&b=${(contest.candidate.rank === 1 ? contest.seat.candidates[1] : contest.seat.candidates[0]).slug}`} className="b-link">Compare side by side</Link>
            )}
          </div>
        </Part>
      )}

      {work && (
        <Part id="work" headingId="work-title" kicker="In office" title="What they did in Parliament">
          <div className="d-cols">
            {work.attendance && (
              <div className="d-block">
                <p className="d-cap flex flex-wrap items-center justify-between gap-x-2">Attendance register <SourceChip source={work.attendance.source} /></p>
                {work.attendance.percent === null ? (
                  <p>Not required to sign in any session so far. Ministers, the Speaker and the Leader of the Opposition do not sign the register.</p>
                ) : (
                  <>
                    <p className="d-num">{`${Math.round(work.attendance.percent)}%`}</p>
                    <p>Signed on {work.attendance.signed} of {work.attendance.required} days they had to sign.</p>
                  </>
                )}
                <div className="mt-4"><AttendanceBars data={work.attendance.bySession} /></div>
                <p className="d-small mt-3">
                  Dark line: the median MP that session. Signing shows the MP came to Parliament, not that they spoke or voted.
                  {work.attendance.exemptSessions > 0 && work.attendance.percent !== null && " Ministers, the Speaker and the Leader of the Opposition do not sign, so those days are left out."} Collected {work.attendance.collectedOn}. Tap a bar.
                </p>
              </div>
            )}
            {work.questions && (
              <div className="d-block">
                <p className="d-cap">Questions asked</p>
                <p className="d-num">{work.questions.total}</p>
                <div className="mt-4"><Bars data={work.questions.bySession} unit="questions" /></div>
                <p className="d-small mt-3">Lok Sabha records, collected {work.questions.collectedOn}. Tap a bar.</p>
              </div>
            )}
            {work.questions && work.questions.topMinistries.length > 0 && (
              <div className="d-block">
                <p className="d-cap">What they asked about most</p>
                <ul className="mt-1">
                  {work.questions.topMinistries.map((item) => (
                    <li key={item.name} className="py-2">
                      <div className="flex justify-between gap-4"><span className="min-w-0">{item.name}</span> <b>{item.count}</b></div>
                      <Bar percent={(item.count / work.questions!.topMinistries[0].count) * 100} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {work.debates && (
              <div className="d-block">
                <p className="d-cap">Debates and matters raised</p>
                <p className="d-num">{work.debates.total}</p>
                <div className="my-2 flex flex-wrap gap-2">
                  {work.debates.byCategory.map((item) => <span key={item.name} className="r-tag">{item.name} · {item.count}</span>)}
                </div>
                <Lines items={work.debates.latest.map((item) => ({ ...item, text: item.title }))} />
              </div>
            )}
            {work.questions && work.questions.latest.length > 0 && (
              <div className="d-block">
                <p className="d-cap">Latest questions</p>
                <Lines items={work.questions.latest.map((item) => ({ ...item, text: item.subject }))} />
                <a href={work.questions.directoryUrl} {...links} className="b-link">All questions on Digital Sansad ↗</a>
              </div>
            )}
            {work.offices && work.offices.map((office) => (
              <div key={office.title + office.detail} className="d-block">
                <p className="d-small">{office.current ? "Current office" : "Past office"}</p>
                <p className="d-cap">{office.title}</p>
                <p>{office.detail}</p>
                {office.source && <SourceChip source={office.source} />}
              </div>
            ))}
            {work.positions && work.positions.length > 0 && (
              <details className="d-block d-more all">
                <summary>Committees and positions ({work.positions.length})</summary>
                <ol className="d-lines">
                  {work.positions.map((position, index) => (
                    <li key={`${position.title}-${index}`} className="flex flex-col justify-between sm:flex-row sm:gap-6">
                      <span>{position.title}</span>
                      <span className="when shrink-0">{position.period ?? "Date not stated"}</span>
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </div>
          {work.note && <p className="d-small mt-5">{work.note}</p>}
        </Part>
      )}

      {model.funds && <Part id="funds" headingId="funds-title" kicker="MP fund (MPLADS)" title="What their MP fund is paying for"><FundWorks funds={model.funds} /></Part>}

      {money && (
        <Part id="money" headingId="money-title" kicker={`${money.election} affidavit`} title="Money and cases they declared">
          {money.assets !== undefined && (
            <div className="mb-8">
              <Figures items={[["Assets", `₹${formatShort(money.assets)}`], ...(money.liabilities !== undefined ? [["Liabilities", `₹${formatShort(money.liabilities)}`] as const] : [])]} />
              {money.liabilities !== undefined && (
                <div className="d-split mt-4" aria-hidden="true">
                  <span className="a" style={{ flexGrow: money.assets }} />
                  <span className="c" style={{ flexGrow: Math.max(money.liabilities, 1) }} />
                </div>
              )}
              <p className="d-small mt-2">Values on the filing date, as declared. Not today&apos;s wealth.</p>
            </div>
          )}
          <Figures className="three" items={[
            ...(money.cases !== undefined ? [["Criminal cases declared", money.cases, "A declared case is not a conviction."] as const] : []),
            ...(money.education ? [["Education declared", money.education] as const] : []),
            ...(money.age !== undefined ? [["Age at filing", money.age] as const] : []),
          ]} />
          {money.source && <p className="mt-2"><SourceChip source={money.source} /></p>}
        </Part>
      )}

      {(model.timeline.length > 0 || model.facts.length > 0) && (
        <Part id="story" headingId="story-title" kicker="Background" title="Their story">
          <div className="d-cols">
            {model.timeline.length > 0 && (
              <div className={model.facts.length ? undefined : "all"}>
                <ol className="d-time">
                  {model.timeline.map((item, index) => (
                    <li key={`${item.when}-${index}`} data-main={item.strong || undefined}>
                      <p className="when">{item.when}</p>
                      <p>{item.text}</p>
                      {item.source && <SourceChip source={item.source} />}
                    </li>
                  ))}
                </ol>
                {model.timelineNote && <p className="d-small mt-5">{model.timelineNote}</p>}
              </div>
            )}
            {model.facts.length > 0 && (
              <div>
                <dl className="r-facts">
                  {model.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>
                {model.links.length > 0 && (
                  <div className="r-chips mt-3">
                    {model.links.map((link) => <a key={link.url} href={link.url} {...links} className="r-chip">{link.label} ↗</a>)}
                  </div>
                )}
              </div>
            )}
          </div>
        </Part>
      )}

      <Part id="sources" headingId="sources-title" kicker="Check it yourself" title="Sources">
        {model.sources.length > 0 && (
          <ul className="d-lines">
            {model.sources.map((source) => (
              <li key={source.url + source.title} className="flex flex-col justify-between sm:flex-row sm:items-center sm:gap-6">
                <a href={source.url} {...links} className="b-link">{source.title} ↗</a>
                <span className="when shrink-0">Checked {source.checkedOn}</span>
              </li>
            ))}
          </ul>
        )}
        {contest && <SourceNote data={data} rows={contest.candidate?.locator.toLowerCase()} reviewedAt={contest.candidate?.reviewedAt} file={contest.seat.unopposed ? data.references.find((file) => file.title.includes("report 2A")) : undefined} />}
        {model.coming.length > 0 && (
          <p className="d-small mt-4"><b>Coming to this profile:</b> {model.coming.join(", ")}. We add each only after checking the original record.</p>
        )}
      </Part>
    </Reading>
  );
}
