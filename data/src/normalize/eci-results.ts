// Pages of ECI's results site (results.eci.gov.in), which returning officers fill in on counting day.
// A general election has, for each state, a list of seats with the status of each, twenty to a page, and a
// table of seats won by party. A bye-election has one page with a box for each seat. Both link to a page for
// each seat, with every candidate's votes. The seat's own page does not say whether its result is declared.

export interface SeatListRow {
  number: number;
  name: string;
  declared: boolean;
  // Who leads: the winner once the result is declared. Blank when a seat has nothing to report.
  leader: string;
  party: string;
  // Null when there is nobody to compare with. A bye-election's boxes do not give it.
  margin: number | null;
}

export interface VoteCount { evm: number; postal: number; total: number }
export interface SeatPageRow { name: string; party: string; votes: VoteCount }
export interface SeatPage {
  number: number;
  name: string;
  state: string;
  // Rounds of counting finished and planned; null on the page of a seat with no count.
  rounds: { done: number; total: number } | null;
  // The only candidate, in a seat where no vote was held.
  uncontested: boolean;
  // Every row of the table, NOTA included.
  rows: SeatPageRow[];
  totals: VoteCount | null;
}

export interface PartyTotals { won: Map<string, number>; leading: number }

const decode = (value: string) => value
  .replace(/&nbsp;/g, " ").replace(/&quot;/g, "\"").replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
  .replace(/\s+/g, " ").trim();
const text = (html: string) => decode(html.replace(/<[^>]*>/g, " "));

function whole(value: string, label: string): number {
  if (!/^\d+$/.test(value)) throw new Error(`${label} is "${value}", not a whole number`);
  return Number(value);
}

function heading(html: string): string {
  const match = html.match(/<h2>([\s\S]*?)<\/h2>/);
  if (!match) throw new Error("page has no heading; the results site may have changed");
  return text(match[1]);
}

// One page of a state's seats, and the addresses of all its pages.
export function parseSeatList(html: string): { state: string; pages: string[]; rows: SeatListRow[] } {
  if (!/Status Known For \d+ out of \d+/.test(html)) throw new Error("not a list of seats; the results site may have changed");
  // Each party name carries a pop-up table with that party's totals; a seat with no count has it without its icon.
  const table = html.replace(/<td>\s*(?:<!--)?<span class='tooltip-icon'[\s\S]*?<\/table>\s*<\/div>\s*<\/td>/g, "");
  const rows = table.split(/(?=<tr><td align='left'>[^<]*<\/td><td align='right'>\d+<\/td>)/).slice(1).map((row): SeatListRow => {
    const cells = [...row.matchAll(/<td[^>]*>([^<]*)<\/td>/g)].map(([, cell]) => decode(cell));
    if (cells.length !== 9) throw new Error(`seat ${cells[0]} has ${cells.length} cells, not 9`);
    const [name, number, leader, party, , , margin, , status] = cells;
    if (status !== "Result Declared" && status !== "Result in Progress") throw new Error(`seat ${name} has the unknown status "${status}"`);
    return { number: whole(number, "seat number"), name, declared: status === "Result Declared", leader, party, margin: /^\d+$/.test(margin) ? Number(margin) : null };
  });
  if (!rows.length) throw new Error("the list of seats is empty");
  const pages = [...new Set([...html.matchAll(/href='(statewise[A-Z]\d+\.htm)'/g)].map(([, page]) => page))];
  return { state: heading(html), pages, rows };
}

// A bye-election's front page. `page` is the part of the address that names the seat, such as "S22101".
export function parseSeatBoxes(html: string): (SeatListRow & { state: string; page: string })[] {
  const boxes = [...html.matchAll(/<a href="candidateswise-([A-Z]\d+)\.htm">([\s\S]*?)<\/a>/g)].map(([, page, box]) => {
    const part = (tag: string) => text(box.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? "");
    const named = part("h3").match(/^(.+?)\s*\((\d+)\)$/);
    if (!named || !part("h4")) throw new Error("a seat's box has no name, number or state; the results site may have changed");
    return { page, state: part("h4"), number: Number(named[2]), name: named[1], declared: part("h2").toUpperCase() === "WON", leader: part("h5"), party: part("h6"), margin: null };
  });
  if (!boxes.length) throw new Error("no seats on the bye-election page; the results site may have changed");
  return boxes;
}

// Seats won by each party, by full name. The table's own total row must agree with its parties.
export function parsePartyTotals(html: string): PartyTotals {
  const won = new Map<string, number>();
  let leading = 0;
  for (const [, name, wonCell, leadingCell] of html.matchAll(/<tr[^>]*>\s*<td[^>]*>([^<]+)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>[\s\S]*?<\/td>\s*<\/tr>/g)) {
    // "All India N.R. Congress - AINRC": the code after the last dash is left off.
    const party = decode(name).replace(/\s+-\s+\S+$/, "");
    won.set(party, whole(text(wonCell), `${party} seats won`));
    leading += whole(text(leadingCell), `${party} seats leading`);
  }
  const total = html.match(/<th[^>]*>\s*Total\s*<\/th>\s*<th[^>]*>\s*(\d+)\s*<\/th>\s*<th[^>]*>\s*(\d+)\s*<\/th>/);
  if (!total) throw new Error("no party totals; the results site may have changed");
  const sum = [...won.values()].reduce((all, count) => all + count, 0);
  if (sum !== Number(total[1]) || leading !== Number(total[2])) throw new Error(`parties add up to ${sum} won and ${leading} leading, the total row says ${total[1]} and ${total[2]}`);
  return { won, leading };
}

const UNCONTESTED = /\s*\(\s*Uncontested\s*\)\s*$/i;

export function parseSeatPage(html: string): SeatPage {
  const title = heading(html).match(/(\d+)\s*-\s*(.+?)\s*\(\s*([^()]+?)\s*\)$/);
  if (!title) throw new Error("the seat's page does not name its seat; the results site may have changed");
  const table = html.match(/<th[^>]*>EVM Votes\s*<\/th>[\s\S]*?<tbody>([\s\S]*?)<\/tbody>\s*<tfoot>([\s\S]*?)<\/tfoot>/);
  if (!table) throw new Error("the seat's page has no table of votes");
  const cells = (row: string) => [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(([, cell]) => text(cell));
  const found = [...table[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(([, row]) => cells(row));
  const round = html.match(/Status of EVM Round:\s*<span>\s*(\d+)\s*<\/span>\s*\/\s*(\d+)/);
  const seat = { number: Number(title[1]), name: title[2], state: title[3], rounds: round ? { done: Number(round[1]), total: Number(round[2]) } : null };
  if (found.some((row) => row.length !== 7)) throw new Error("a candidate's row does not have 7 cells");

  if (found.length === 1 && UNCONTESTED.test(found[0][1])) {
    return { ...seat, uncontested: true, rows: [{ name: found[0][1].replace(UNCONTESTED, ""), party: found[0][2], votes: { evm: 0, postal: 0, total: 0 } }], totals: null };
  }
  const votes = (row: string[], at: string): VoteCount => ({ evm: whole(row[3], `${at} EVM votes`), postal: whole(row[4], `${at} postal votes`), total: whole(row[5], `${at} total votes`) });
  return {
    ...seat, uncontested: false,
    rows: found.map((row) => ({ name: row[1], party: row[2], votes: votes(row, row[1]) })),
    totals: votes(cells(table[2]), "the total row's"),
  };
}
