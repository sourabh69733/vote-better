import { requireResults, seatWinner, type ResultElectionId, type ResultSeat } from "./results";

// "What changed": the same Lok Sabha seat in 2014, 2019 and 2024, only where it is safe to call it the same seat.
//
// Most states voted in all three elections on the boundaries of the 2008 delimitation order. The exceptions are here.
// Sources, checked 2026-12-25: en.wikipedia.org/wiki/Delimitation_Commission_of_India lists the orders made after 2008
// (Jammu and Kashmir 2022, Assam 2023) and en.wikipedia.org/wiki/Andhra_Pradesh_Reorganisation_Act,_2014 the seven
// mandals moved from Khammam district to Andhra Pradesh in July 2014, after that year's election.
// We found no official statement that every other state's seats stayed exactly the same.

export const CHANGE_YEARS = [2014, 2019, 2024] as const;
type Year = (typeof CHANGE_YEARS)[number];

// States that cannot be compared at all, and why, in words for the page.
export const NOT_COMPARED: Record<string, { state: string; why: string }> = {
  assam: { state: "Assam", why: "its seats were redrawn in 2023" },
  "jammu-and-kashmir": { state: "Jammu and Kashmir", why: "its seats were redrawn in 2022, and Ladakh became separate in 2019" },
  ladakh: { state: "Ladakh", why: "it was part of Jammu and Kashmir until 2019" },
};

// Seats left out of states that are otherwise compared. The mandals moved in 2014 lay in the first two and went to the last two.
export const SEATS_LEFT_OUT: Record<string, readonly string[]> = { telangana: ["khammam", "mahabubabad"], "andhra-pradesh": ["araku", "eluru"] };
export const LEFT_OUT_WHY = "some areas moved between Telangana and Andhra Pradesh after the 2014 election";

// One seat under two spellings, whichever report uses which. Within its state each pair is the only way the leftover names fit.
const SPELLED: Record<string, readonly (readonly [string, string])[]> = {
  "andhra-pradesh": [["anakapalle", "anakapalli"], ["anantapur", "ananthapur"], ["araku", "aruku"], ["kurnool", "kurnoolu"], ["narasaraopet", "narsaraopet"], ["tirupati", "thirupathi"]],
  bihar: [["pataliputra", "patliputra"]], chhattisgarh: [["sarguja", "surguja"]], jharkhand: [["palamau", "palamu"]],
  "dadra-nagar-haveli-and-daman-diu": [["dadar-nagar-haveli", "dadra-and-nagar-haveli"]],
  maharashtra: [["ahmadnagar", "ahmednagar"], ["hatkanangale", "hatkanangle"]], "tamil-nadu": [["thiruvallur", "tiruvallur"]],
  telangana: [["chelvella", "chevella"], ["secunderabad", "secundrabad"]], "uttar-pradesh": [["baharaich", "bahraich"]], uttarakhand: [["hardwar", "haridwar"]],
  "west-bengal": [["arambag", "arambagh"], ["bardhaman-durgapur", "burdwan-durgapur"], ["barrackpore", "barrackpur"], ["cooch-behar", "coochbehar"], ["jaynagar", "joynagar"], ["sreerampur", "srerampur"]],
};

const oneSpelling = (stateSlug: string, slug: string) => SPELLED[stateSlug]?.find((pair) => pair.includes(slug))?.[0] ?? slug;

// A state that had another name, or was part of another state, in an older report.
const STATE_BEFORE: Record<string, readonly string[]> = {
  telangana: ["telangana", "andhra-pradesh"], "dadra-nagar-haveli-and-daman-diu": ["dadra-nagar-haveli", "daman-diu"],
};

// The reports use more than one code for some parties. Only the same party under the same name is joined here:
// a party that split or was renamed (Shiv Sena, NCP, LJP, Apna Dal) stays as each report printed it.
const PARTY: Record<string, { code: string; name: string }> = {
  "Bharatiya Janata Party": { code: "BJP", name: "Bharatiya Janata Party" }, "Indian National Congress": { code: "INC", name: "Indian National Congress" },
  "Biju Janata Dal": { code: "BJD", name: "Biju Janata Dal" }, CPM: { code: "CPI(M)", name: "Communist Party of India (Marxist)" }, CPIM: { code: "CPI(M)", name: "Communist Party of India (Marxist)" },
};

export interface SeatThen { party: string; partyName: string; winner: string }
export interface SeatOverTime { slug: string; name: string; number: number; then: [SeatThen, SeatThen, SeatThen] }
export interface StateChanges { state: string; stateSlug: string; seats: SeatOverTime[]; leftOut: string[] }

const idOf = (year: Year) => `lok-sabha-${year}` as ResultElectionId;

function winnerIn(year: Year, seat: ResultSeat): SeatThen {
  const won = seatWinner(seat);
  if (!won) throw new Error(`${year} ${seat.slug} has no winner`);
  const same = PARTY[won.party];
  return { party: same?.code ?? won.party, partyName: won.party === "IND" ? "Independent" : same?.name ?? requireResults(idOf(year)).parties[won.party]?.name ?? won.party, winner: won.name };
}

function findThen(year: Year, stateSlug: string, slug: string) {
  const states = STATE_BEFORE[stateSlug] ?? [stateSlug];
  const found = requireResults(idOf(year)).seats.filter((seat) => states.includes(seat.stateSlug)
    && oneSpelling(stateSlug, seat.slug) === oneSpelling(stateSlug, slug));
  return found.length === 1 ? found[0] : undefined;
}

export function stateChanges(stateSlug: string): StateChanges | null {
  if (NOT_COMPARED[stateSlug]) return null;
  const now = requireResults("lok-sabha-2024").seats.filter((seat) => seat.stateSlug === stateSlug);
  if (!now.length) return null;
  const seats: SeatOverTime[] = [];
  const leftOut: string[] = [];
  for (const seat of now) {
    const older = SEATS_LEFT_OUT[stateSlug]?.includes(seat.slug) ? [] : [findThen(2014, stateSlug, seat.slug), findThen(2019, stateSlug, seat.slug)];
    if (!older[0] || !older[1]) { leftOut.push(seat.name); continue; }
    seats.push({ slug: seat.slug, name: seat.name, number: seat.number ?? 0, then: [winnerIn(2014, older[0]), winnerIn(2019, older[1]), winnerIn(2024, seat)] });
  }
  return { state: now[0].state, stateSlug, seats: seats.sort((a, b) => a.number - b.number), leftOut };
}

export function comparableStates() {
  const states = new Map<string, { state: string; stateSlug: string; seats: number }>();
  for (const seat of requireResults("lok-sabha-2024").seats) {
    if (NOT_COMPARED[seat.stateSlug]) continue;
    const entry = states.get(seat.stateSlug) ?? { state: seat.state, stateSlug: seat.stateSlug, seats: 0 };
    entry.seats += 1;
    states.set(seat.stateSlug, entry);
  }
  return [...states.values()].sort((a, b) => a.state.localeCompare(b.state));
}

export interface Move { step: 0 | 1; from: string; to: string; slugs: string[] }

// The seats that went from one party to another between two elections next to each other, biggest move first.
export function movesOf(seats: readonly SeatOverTime[]): Move[] {
  const moves = new Map<string, Move>();
  for (const seat of seats) {
    for (const step of [0, 1] as const) {
      const [from, to] = [seat.then[step].party, seat.then[step + 1].party];
      if (from === to) continue;
      const key = `${step}|${from}|${to}`;
      if (!moves.has(key)) moves.set(key, { step, from, to, slugs: [] });
      moves.get(key)!.slugs.push(seat.slug);
    }
  }
  return [...moves.values()].sort((a, b) => a.step - b.step || b.slugs.length - a.slugs.length || a.from.localeCompare(b.from) || a.to.localeCompare(b.to));
}
