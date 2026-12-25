# Phase 1: the best way to show a result

Written 2026-12-25. Five working prototypes on real results, compared on one question: **how close was Ponda, and how many people didn't vote?** (77 votes, and 6,318 people.) No voters were asked. Seconds and "easy to misread" below are my judgement; weights and frame rates were measured.

Run the site in development and open `/mockups/phase1`. Production serves a 404.

![A: 100 figures by who they chose, then the gap up close. B: Goa's seats, closest first. C: Uttar Pradesh seats across three elections](phase1-data-views/prototypes-1.jpg)
![D: the bars zoomed in on 77 votes, then 77 beside 6,318. E: piles of paper, then the gap up close](phase1-data-views/prototypes-2.jpg)

## Recommendation

| Where | Use | Why |
| --- | --- | --- |
| Seat page | **D, the story**, under the result slip | The only one that shows both answers as pictures at their true size. It replaces today's dots. |
| Share story | **D's last picture**, then A as a second card | One square inside another needs no page around it. |
| Home | **A, 100 people**, for the seat the visitor picks | Needs no big numbers, and it is the easiest to start on. |
| State page | **B, tiles**, on top of today's keys | The best way to see a whole state and keep hold of your own seat. The keys stay, because they print names. |
| Lok Sabha state page | **C, what changed**, later | A good picture of a different question. Settle the boundary source first (below). |
| Nowhere yet | **E, 3D piles** | See the verdict. |

**Build D first**, then B. The printed slip stays above every picture: for one number, text is still fastest.

## What was built

D is on the assembly seat pages of Goa, Manipur, Punjab and Uttarakhand, and B is on their state pages (the 2022 results, and "last time" on the 2027 pages). A, C and E stay as prototypes. The prototypes still run in development; live pages don't import from them.

**The story, on a seat page** (`components/election/SeatStory.tsx`, numbers in `lib/seat-story.ts`)

- **No picture is pinned.** In the prototype the words slid behind the picture and most of the screen was empty. Now each step is a small picture with its own words under it. When a picture comes into view, its bars start where the last picture left them and move into place. The whole story is under 1,300 px at 390 px wide, against 5,145 px for the prototype page.
- **Up to four steps:** who voted, what they chose, the gap up close, and the gap beside who didn't vote.
- **A step that shows nothing new is dropped.** The close-up is there only when the margin is under a tenth of the winner's votes: 55 of the 287 seats. It says where its bars start, because that is not 0. A tie has no close-up and no boxes. A seat without a voter list still shows its votes, and says what is missing.
- **When the margin is the bigger number** (38 seats), the violet and grey swap places and the words say so.
- **The first four candidates have a row each** and the rest are added together, unless there are five or fewer. NOTA and votes that were cast but not counted have rows too, so the rows add up to the votes cast.
- **Share story:** the last picture is a card in the seat's deck and an exported image. It carries the voter list note, and says when the seat has voted again. Result decks were never part of the 48 hour pause, which covers candidate lists; that has not changed.

**The tiles, on a state page** (`components/election/SeatTiles.tsx`, order in `lib/tile-order.ts`)

- **Nothing is fixed to the screen.** The line about a picked seat opens under that tile's own row, so it can't cover a tile or the keyboard focus.
- **The picked seat** stays violet in every order, is outlined on the keys below, and is kept in the address with the order, so both can be sent to someone.
- **One keyboard stop.** The tiles are a set of radio buttons: arrow keys move through them and Tab goes to the seat's link. Without JavaScript they are links in seat order.

| Page weight, gzipped | Script before | Script after | HTML before | HTML after |
| --- | --- | --- | --- | --- |
| Seat page, Ponda | 149.2 KB | 149.7 KB | 9.9 KB | 11.5 KB |
| Seat page, Sahnewal (19 candidates) | 149.2 KB | 149.7 KB | 11.3 KB | 12.8 KB |
| State page, Goa (40 seats) | 150.8 KB | 153.3 KB | 11.6 KB | 15.0 KB |
| State page, Punjab (117 seats) | 150.8 KB | 153.3 KB | 19.5 KB | 25.9 KB |

The one stylesheet went from 18.4 to 19.5 KB. No new dependencies.

## Compared

| | Steps to both answers | Seconds (judgement) | Easy to misread | As a story image |
| --- | --- | --- | --- | --- |
| A, 100 people | 1 tap. The gap is exact; "didn't vote" is 20 of 100, exact in the table | 8 | 23 against 23 looks like a tie until "The gap" | Good |
| B, tiles | Pick the seat | 10 | Tiles as a map. Votes between seats of different size | Good for a state, busy |
| C, what changed | Can't answer it | - | A party split looks like a switch. Same party can mean a new person | Weak: labels get tiny |
| D, the story | Scroll 5 steps, or read the last card | 20, card 4 | The zoomed bars don't start at 0. They have a torn edge and say so | Best |
| E, 3D piles | 1 tap for the gap; the count of who didn't vote is in the table | 15 | Front piles hide back ones. Paper never existed | Striking, but the gap doesn't show |

| | Its own JS, gzipped | HTML, gzipped | Frames a second | Main thread busy |
| --- | --- | --- | --- | --- |
| A | 2.6 KB | 7.6 KB | 59 to 60 | 130 of 1,200 ms |
| B, Goa (40) | 2.3 KB | 11.8 KB | 59 to 60 | 52 of 900 ms |
| B, Punjab (117) | 2.3 KB | not measured | 58, one 50 ms frame | 132 of 900 ms |
| C, Uttar Pradesh (80) | 1.8 KB | 17.6 KB | 60 | 362 of 1,500 ms |
| D | 1.0 KB | 9.5 KB | 60 | not measured |
| E | 3.0 KB | 7.3 KB | 60 | 354 of 1,500 ms |

No prototype uses a library. All five share one 3 KB stylesheet. Measured on a production build in headless Chrome at 360 by 740 with a 6x CPU slowdown, three runs each. That is a slowed laptop, not a phone: it says nothing about a phone's graphics chip or heat. The shared JS every page loads was about 138 KB here, plus a 39 KB file only old browsers fetch.

## The 3D verdict

E does one thing the others don't: 77 votes become 7.7 mm of paper, and you can go from the whole pile down to single sheets. For reading numbers it loses. Turn it and the tall pile hides the second one, and the view that reads best is "Straight on", which is a 2D bar chart. It is drawn without perspective so equal piles look equal, and that helps, but D's zoom gives the same surprise with a third of the code and nothing hidden. If we want it at all, it is a one-off clip for social, not a page.

## What the studies say

- **Group the figures.** In a trial of animated and still 100-figure pictures, still and grouped did very well. No animation did better, and most did worse, worst when figures shuffled ([Zikmund-Fisher and others, 2012](https://pmc.ncbi.nlm.nih.gov/articles/PMC3409597)). So in A the figures always settle into blocks, and the end picture stands on its own.
- **Icons help people care and remember a little, not read faster** ([Haroz and others, 2015](https://steveharoz.com/research/isotype/)).
- **Moving from one chart to another helps people follow it** ([Heer and Robertson, 2007](https://idl.uw.edu/papers/animated-transitions), abstract only). For comparing over years, still pictures side by side were more accurate and animation was only more fun ([Robertson and others, 2008](https://www.microsoft.com/en-us/research/publication/effectiveness-of-animation-in-trend-visualization/), abstract only). So B moves, and C shows all three years at once.
- **Scrolling or tapping makes no clear difference to interest; animated changes do** ([McKenna and others, 2017](https://users.cs.utah.edu/~miriah/publications/narrative-flow.pdf)).
- **3D is mixed, not simply bad.** One study found no real difference in understanding, but most people preferred 2D ([2024](https://mdpi.com/2673-6470/4/4/46)). An older one found depth made reading less precise ([as told by Robert Kosara](https://eagereyes.org/blog/2016/3d-bar-charts-considered-not-that-harmful)). Neither tested phones or piles that hide each other.

Stories opened for ideas: [The Pudding's teenagers](https://pudding.cool/2024/03/teenagers/) (one figure is one person, all the way down the page) and [Al Jazeera's India 2024 results](https://www.aljazeera.com/news/2024/6/6/mapping-the-results-of-the-india-election-2024) (one equal shape per seat; read as text, its map not seen). **Not opened, because they refused our reader:** Reuters, Bloomberg, NYT, FT, The Guardian and The Hindu. IndiaSpend redirected to another site and wasn't followed. Nothing here is based on them.

## How the numbers work

- **100 people** (`lib/hundred.ts`): each group gets its whole number, and the figures left over go to the biggest fractions. Always 100, each group within one figure. Checked for every published seat with full counts.
- **Tiles** (`lib/tile-order.ts`): every view shows each seat once; ties stay in seat number order.
- **Same seat in three elections** (`lib/seat-changes.ts`): 519 of 543 seats are joined. Left out: Assam (redrawn 2023), Jammu and Kashmir (2022) and Ladakh, plus Khammam, Mahabubabad, Araku and Eluru, near the areas that moved from Telangana to Andhra Pradesh in 2014. Older spellings are matched from a written list, not by guessing.

**Open before C goes live:** the list of redrawn states comes from Wikipedia's [delimitation](https://en.wikipedia.org/wiki/Delimitation_Commission_of_India) and [Andhra Pradesh](https://en.wikipedia.org/wiki/Andhra_Pradesh_Reorganisation_Act,_2014) pages. I found no official statement that every other seat was unchanged. Leaving out those four seats is a cautious call from the assembly areas they contain; I couldn't open the official record of that change.

## Not checked

Real voters, a real phone, a screen reader, Safari and Firefox, and Hindi. The story images are drawn on a page at `/mockups/phase1/cards`, not made into files yet.
