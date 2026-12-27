import "@/components/data/data.css";
import { formatDay, type Election } from "@/lib/elections";

const DAY = 86_400_000;
const time = (day: string) => Date.parse(`${day}T00:00:00Z`);

// The schedule on one line: announcement, each polling day, counting, and today when it falls inside.
export default function ScheduleTimeline({ election, today }: { election: Election; today: string }) {
  const first = election.announcedOn ?? election.polls[0]?.date;
  const last = election.countingOn ?? election.polls.at(-1)?.date;
  if (!first || !last) return null;
  const span = Math.max(time(last) - time(first), DAY);
  const x = (day: string) => `${((time(day) - time(first)) / span) * 100}%`;
  const showToday = today >= first && today <= last;
  const pollStart = election.polls[0]?.date;
  const pollEnd = election.polls.at(-1)?.date;
  const label = `${election.announcedOn ? `Announced ${formatDay(election.announcedOn)}. ` : ""}${election.polls.length} polling ${election.polls.length === 1 ? "day" : "days"}${pollStart ? ` from ${formatDay(pollStart)}` : ""}${pollEnd && pollEnd !== pollStart ? ` to ${formatDay(pollEnd)}` : ""}.${election.countingOn ? ` Counted ${formatDay(election.countingOn)}.` : ""}`;

  return (
    <figure className="d-when">
      <div role="img" aria-label={label}>
        <div className="words">
          {election.announcedOn && <span>Announced <b>{formatDay(election.announcedOn)}</b></span>}
          {pollStart && <span>{election.polls.length} polling {election.polls.length === 1 ? "day" : "days"}</span>}
          {election.countingOn && <span>Counting <b>{formatDay(election.countingOn)}</b></span>}
        </div>
        <div className="line">
          {pollStart && pollEnd && <span className="span" style={{ left: x(pollStart), right: `calc(100% - ${x(pollEnd)})` }} />}
          {election.announcedOn && <i style={{ left: x(election.announcedOn) }} />}
          {election.polls.map((poll) => <i key={poll.date} className="poll" style={{ left: x(poll.date) }} title={`${poll.covers ? `${poll.covers}: ` : ""}${formatDay(poll.date)}`} />)}
          {election.countingOn && <i className="count" style={{ left: x(election.countingOn) }} />}
          {showToday && <span className="now" style={{ left: x(today) }} />}
        </div>
        {showToday && <p className="now-word" style={{ left: x(today), transform: `translateX(-${x(today)})` }}>Today</p>}
      </div>
      <figcaption className="sr-only">{label}</figcaption>
    </figure>
  );
}
