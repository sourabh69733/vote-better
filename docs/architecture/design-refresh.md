# Design refresh: three directions and a recommendation

**Decision, 2026-12-21: the direction is now A, Ballot.** On 2026-12-20 the user picked B, the Board, and round one of it was built. After seeing it on the real pages they changed their mind: "i found ballot better, board has too many colors, hard to read", and "we can still do some improvements in ballot".

**Where it stands, 2026-12-22:** the user saw the second Ballot mockup and said "Build it". Steps 1 to 4 of the build order for A are built: the assembly seat and election pages for Goa, Manipur, Punjab and Uttarakhand are in the Ballot look, and the Board is gone. The mockups at `/mockups/refresh` stay as they are, for the record, and so do the first version of A, the Board and the Stories below.

![The built pages on a phone: the Goa election, the same seats closest first, and the Panaji seat](design-refresh/ballot-built.jpg)

Written 2026-12-20. Companion to [ui-plan.md](ui-plan.md), which stays the rulebook.

## How to open the mockups

Run the site in development and open `/mockups/refresh`. It links to the same three screens in each direction: home, the Goa election, and one seat (Panaji, and all 40 Goa seats work).

```
cd web && npm run dev
open http://localhost:3000/mockups/refresh
```

The mockups live in `web/app/mockups/refresh/`. They answer only in development, the same way the graph mockup does: a production build serves a 404 for every one of them. All figures are the published Goa 2022 results (ECI statistical report 10), read from `web/records` through the same helpers the real pages use. Party colours come only from `partyColor`. Only Goa opens; the other four states are drawn from their real 2022 results but not linked. The 2027 candidate lists do not exist yet, so each seat page shows the 2022 contest and says plainly that the 2027 list is not out.

## Ballot, second version

Before:

![Ballot's first version on a phone: home, the Goa election and the Panaji seat](design-refresh/ballot-before.jpg)

After:

![Ballot's second version on a phone: home with a seat picked, the Goa election and the Panaji seat](design-refresh/ballot-after.jpg)

The election by margin with the closest seat first, and the Panaji seat in Hindi:

![Goa's seats with the winning margin on each key, and the Panaji seat page in Hindi](design-refresh/ballot-numbers-hindi.jpg)

Kept: white keys on paper, black ink, violet as the only accent, party colour only as a small dot, the seat slip, the numbered rows, the printed result slip, the counting-day demo, and "not official" on every slip.

| What | First version | Now |
| --- | --- | --- |
| Type | IBM Plex Mono for codes, labels and sources, as small as 11 px in grey | No mono face. Everything you read is in the site's text face, with figures that line up. Nothing is under 13.6 px, and the weakest text pair is 8 to 1 |
| Capitals | Every heading and label | The page title only |
| Words | "The panel", "Not printed yet" | "All 40 seats", "2027 candidates are not announced yet" |
| Parties | ECI's codes: AAAP, RVLTGONP, MAG | AAP, RGP, MGP, Congress, Goa Forward, with the full names one tap away. Full names wherever there is room |
| Seat page | An empty 2027 block, then the candidates, then the result | One line about 2027, then the result slip, who didn't vote, and the candidates |
| Candidate rows | A violet OPEN button and a lamp on each | The whole row opens. A quiet arrow, the party dot and the votes |
| Margin | One dot per vote | Who didn't vote, beside the votes that decided the seat |
| Election page | Only who won | Who won, how close, turnout or who didn't vote, printed on each key as text. Nothing is filled with colour. Each has one extra order, such as closest first |
| Home | Ink marks above the calendar | State and seat first, then the calendar, then ink marks |

Choices worth knowing:

- **Violet is one action per screen:** "See who stood in Panaji" on home, "Share this slip" on a seat. The election page's main action is the keys, so it has no violet button. Violet also marks the winning margin in the dots and "Voted again since".
- **Party short names** are in `web/app/mockups/refresh/a/party-names.ts` with where each came from. AAP and MGP were checked on Wikipedia's page for the 2022 Goa election, RGP in BOOM's results table. Congress and Goa Forward are parts of the parties' own names. ECI calls MGP "Maharashtrawadi Gomantak", and the full name stays as ECI has it. A party not in the list keeps its full name. The other states need their own checked list.
- **"Who won" can be ordered by seat number or A to Z, not by party.** Sorting by party would read as a leaderboard.
- **The numbers beside candidates are not ballot numbers**, and the page says so. The 2022 report lists candidates by votes.
- **A slip for a seat that voted again says so**, because a slip can be shared without its page. Ponda is the one in Goa.
- **Hindi works in this look.** Devanagari needs more line height and is not condensed, so headings run a little longer, and nothing overflowed at 360 px. Hind (74 KB for two weights) loads on Hindi pages only. Anek Devanagari matches the condensed titles better but is 726 KB. The Hindi is a draft that no fluent reader has checked, and names of people, parties and places stay in English until there is a checked source for them.

## What is wrong now

![The site today on a phone: home, Goa 2027, Panaji 2022, quests](design-refresh/current.jpg)

Looked at on a 390 px wide screen.

1. **Every page is the same page.** White rounded cards stacked on cream, all the same weight. Nothing tells you which card is the answer.
2. **The Goa 2027 page opens on an empty state.** The first thing a voter sees is a hatched box saying the schedule is not announced. The 40 seats are hidden inside two collapsed rows with a thin colour strip. You cannot see the state.
3. **The title is the legal name.** "Legislative Assembly of Goa" and a four-line bye-election title, where a voter would say "Goa votes in 2027".
4. **The seat page is a long list.** Seven identical cards with a thin bar each, then a source box. The one picture, the margin dot strip, is about 12 px tall with 8 px labels.
5. **Home is about the 2024 Lok Sabha.** The search button says "Find my MP" while the next five elections are for MLAs. Five near-identical election tiles stack below it.
6. **My area is a dead end.** PIN search is off (and must stay local for now), so the page is one hatched box and a link.
7. **Quests look like a to-do list.** Five cards with a button each. No reward, and no sign of progress anywhere else on the site.
8. **Nothing to do but read.** Almost no element responds to a tap except links. The only motion is bars growing once.
9. **No bottom bar on phones**, though ui-plan.md asks for one. Everything is behind "Menu".

What already works and should stay: the type faces, the cream, ink, lime and violet tokens, the source chips, the honest "not collected" block, and the story decks.

## What I looked at

Ideas taken, not layouts, text or assets. Sites marked (opened) were loaded; the rest are from write-ups or memory and are marked so.

| Site | Idea taken |
| --- | --- |
| Oquilia, Lok Sabha 2024 by state (opened) | One grid of equal seat shapes with a "colour by" switch: winner, margin, turnout |
| Al Jazeera, India 2024 results (opened) | A plain note saying why the grid is not a map |
| IndiaVotes (opened) | Margin shown in buckets, closest seats called out |
| UK 2024 results pages, via an AnyChart roundup (secondary) | Search that jumps to your seat on the grid; highlight from the legend |
| WhoCanIVoteFor, Democracy Club (opened) | One field to your ballot; a clear "this list is provisional" banner; plain candidate cards |
| Wahl-O-Mat (opened) | One thing per card, a dot row for progress, a "not a recommendation" line up front |
| School Atlas UK (opened) | Verdicts in words; one real example on the home page before you search |
| GreatSchools (opened) | A big tile plus small tiles for one place; save and compare |
| ProPublica Miseducation (opened) | The headline is a question about you |
| The Pudding, Gapminder Upgrader (opened) | Guess first, then see the data. Tried in the mockups and dropped |
| Washington Post Newsprint, via Nieman Lab (secondary) | Vertical story cards built to be shared |
| Our World in Data (opened) | Source and last-updated on every chart |
| BBC constituency page (memory) | Headline result, then candidate bars, then turnout |

**"Schoolsearch kind of website":** I could not find it. schoolsearch.com is a placeholder and schoolsearch.in redirects to an under-construction page. The nearest match by feel is School Atlas (UK and Ontario, both 2026), which has a feature called "School Search". Please send the link if you meant something else. Guardian, BBC, Reuters, NYT, FT and The Hindu pages could not be loaded.

## The three directions

All three keep the rules in ui-plan.md. They differ in what the site is *like*.

### A. Ballot (first version)

![Direction A on a phone](design-refresh/direction-a.jpg)

- **Idea.** The site looks like the things you touch on poll day: a voter slip, a voting machine, a printed slip.
- **Look.** Paper and black ink, with the violet of indelible ink as the only accent. Condensed capitals for headings, a mono face for serial numbers. Square corners, dashed perforations, rotated stamps. Motion is mechanical: a slip prints, a lamp lights.
- **From "where do I live" to "who is standing".** You fill in a slip: state, then seat (type or pick). The slip prints your seat with a button, "Open my ballot".
- **Data.** A state is a control panel with one key per seat and a lamp in the winner's colour. A seat is a ballot unit: one row per candidate, and the button beside a name opens that candidate's record. The margin is drawn as dots, one per vote. The result is a printed slip.
- **Counting day.** A key is dashed and says "Counting" until its seat is declared, then its lamp lights. Try "Counting day demo" on the election screen.
- **Playful.** Five ink marks for five things learned. Finding your seat inks the first.
- **Stories.** The result slip is the story card, on a violet ground.
- **Cost.** The largest. Every shared component gets a new look, and it needs two new faces: Archivo (90 KB) and two weights of IBM Plex Mono (20 KB), about 110 KB more to download on first visit.
- **Risks.** It can look like an official ECI document, so it needs "not official" on every slip. A button beside a real candidate's name can read as voting, however it is labelled. The mono face has no Devanagari, so Hindi needs a second treatment. Skeuomorphic looks date quickly.

### B. Board

![Direction B on a phone](design-refresh/direction-b.jpg)

- **Idea.** Every seat is a tile. A state is a board of tiles. Find yours and open it.
- **Look.** The colours and faces the site already has, made chunky: thick ink outlines, hard shadows, rounded tiles, big numerals, lime and violet blocks. Motion is small: tiles lift, flip when declared, stamps pop.
- **From "where do I live" to "who is standing".** Home shows five boards, one per state voting in 2027. Tap your state, tap your seat's tile, swipe the candidates. Three taps, and no PIN search needed.
- **Data.** One board, five lenses: who won, how close, turnout, who didn't vote, how many stood. The scale lenses use one violet in five steps, so they never read as a party. A strip of 40 bars shows every margin, closest first. A seat page is a few fact tiles (winner, margin, turnout as 100 squares), then a deck of equal candidate cards you swipe and flip, with a plain list one tap away.
- **Counting day.** A tile is hatched until its seat is declared, then flips to the winner. The tally bar counts declared seats only. Try "Counting day demo".
- **Playful.** The "who didn't vote" dots, and a passport of five stamps for things you learned.
- **Stories.** A seat's story card is its tile, enlarged: number, name, one fact, source.
- **Cost.** Medium. Four or five new shared pieces, then one page at a time. No new fonts, no new library, and the existing tokens stay.
- **Risks.** A tile grid is not a map, so a voter who does not know their seat's name still needs search; the page says so. Uttar Pradesh has 403 seats in 80 Lok Sabha areas, so it needs collapsed groups plus search before it works on a phone. Party colours fill more of the screen than today, so tiles always carry the party code as text.

### C. Stories

![Direction C on a phone](design-refresh/direction-c.jpg)

- **Idea.** Every page is a short story you scroll, one fact per full-screen card, the way the Instagram decks already work.
- **Look.** Full-bleed ink, violet, lime and cream cards. One very loud face (Unbounded) for huge numbers. Cards rise as they enter, and text never fades.
- **From "where do I live" to "who is standing".** Card one asks if your state votes next. Pick it, scroll its story, and the last card is a seat finder. The seat's story has the whole ballot on card three.
- **Data.** 40 dots for 40 seats. "716" filling the screen. Two bars for the top two. 100 dots for turnout. The full candidate list is one tall card with the same four facts each.
- **Counting day.** The 40 dots are hatched and fill one by one as seats are declared. Try "Replay as counting day".
- **Playful.** Ticks for stories finished.
- **Stories.** The best fit of the three: each card is already a 9:16 image, so "Share this card" needs no redesign.
- **Cost.** The smallest for these three screens, because the scene format in `web/lib/scenes.ts` already exists. But profiles, compare and the seat directory do not fit a deck and would need a second design. One new face, Unbounded (51 KB).
- **Risks.** Slow for anyone who comes back to look something up: the candidate list is three scrolls down. Comparing seats is hard when each fact is alone on a screen. Scroll-snapping decks annoy some people and are the hardest of the three to make work well with a keyboard and a screen reader. The floating "next" button covers part of a long list. On a laptop it is a lot of empty space. Unbounded has no Devanagari.

### Side by side: the seat page

![The Panaji seat page in A, B and C](design-refresh/seat-pages.jpg)

On a laptop (A seat, B election, C seat):

![The three directions at 1280 px](design-refresh/laptop.jpg)

## How each keeps the rules

Written for the first versions. Ballot's second version keeps all of these; its own checks are under "Not checked".

| Rule | In the mockups |
| --- | --- |
| Same fields for every candidate | A: every row opens the same four fields. B: every card has the same front and back. C: the same four facts per row |
| No scores, ranks or leaderboards of people or parties | None. Seats are ordered by margin ("10th closest of 40"), which orders places, not politicians. Candidates are listed by votes in a past result, and A also offers A to Z |
| Gamify learning only | Ink marks and stamps are about the voter's own learning. Nothing is stored or sent in the mockups; the real build keeps progress in the browser, as quests do now |
| Party colours only from `partyColor` | Yes, read on the server and passed down. Every coloured mark also carries the party code or name as text |
| A source on every figure | Each screen or card names the ECI report and capture date; A and B name the worksheet row per candidate |
| Gaps shown honestly | 2027 candidates, declared assets and the Ponda bye-election are all shown as "not out" or "not collected", never as zero |
| No live leads | The counting demos show only "counting" or "declared". They replay 2022 in a made-up order and say so |
| 48 hour sharing pause | Stated on each 2027 block. Not built in the mockups; the real pause logic in `lib/nominations.ts` stays as is |
| Local-only data | No mockup uses ADR, MyNeta, Sansad, MPLADS or PIN search |
| Contrast | Text pairs measured: all at least 4.5 to 1. Text on a party colour switches between black and white, whichever is higher |
| Keyboard and screen reader | Real buttons and links, visible focus rings, pressed and expanded states, labels on charts. Tabbing, Enter and Page Down were tried and work. Not yet tested with a screen reader |
| Reduced motion | All animation sits behind `prefers-reduced-motion: no-preference`. With it set to reduce, no animation ran on any of the ten pages |
| Weight | No new dependency. Plain CSS and small React components. Fonts, from the build output: A adds about 110 KB, C 51 KB, B nothing |
| Hindi | Layouts wrap rather than truncate. A's mono face and C's display face have no Devanagari and would need a partner such as Anek Devanagari |

## The first recommendation: B, with two loans

Overtaken by the decision on 2026-12-21. Kept because its points against A still need watching: it must never look official, and it must work in Hindi.

Build **B, the Board**.

1. **It solves the actual gap.** Today there is no path from "where do I live" to "who is standing here" without PIN search, and PIN search cannot go public yet. A board per state is that path, in three taps.
2. **It is the counting-day page.** Tiles that stay hatched until declared make the "no leads" rule visible instead of a footnote.
3. **It is the safest to build.** C is less work for these three screens, but B covers the whole site with the same faces, the same tokens and no library. It is a change of weight and shape, so pages can move over one at a time and old and new can sit together.
4. **It scales to the four states that vote first.** Goa 40, Manipur 60, Uttarakhand 70 and Punjab 117 all fit a phone as tiles. Uttar Pradesh needs more work, and votes later.

Two loans from the others:

- **From A, the ballot rows for 2027 candidates.** When nominations are out, the candidate list should be numbered rows in ballot order with a button that opens each record. That matches the real ballot and the existing rule that a shared ballot has no party colours. Leave the paper and stamps behind.
- **From C, the huge-number card.** Keep it where it already belongs: in stories and share images.

Why not A: the most memorable, but the riskiest to be mistaken for something official, the hardest to carry into Hindi, and a full reskin. Why not C: best for sharing, worst for finding and comparing, and the site already has stories as a layer on top of pages.

## Who didn't vote

- **Figures.** People on the voter list minus votes cast, beside the winner's margin. Both come from the seat's published ECI result through `web/lib/turnout-gap.ts`. In 2022 more people didn't vote than the margin in 34 of 40 seats in Goa, 42 of 60 in Manipur, 103 of 117 in Punjab and 70 of 70 in Uttarakhand. The pages work these out; they are written here only as a check.
- **Seat page.** A field of dots for the people who didn't vote, and as many as the margin light up. The page says what one dot stands for.
- **Since replaced** on seat pages by [the seat's story](phase1-data-views.md#what-was-built).
- **When the margin is bigger**, as in Poriem (3,678 and 13,943), both numbers are shown the same way and the rest of the margin is empty dots.
- **Board.** Three steps: fewer than the margin, up to five times it, five times or more. The tile says how many times.
- **Words.** "On the voter list", with a note that lists can include people who have died or moved. It never says who they would have chosen, that they would have changed the result, or that a winner is less legitimate. No party colour.
- **Gaps.** No vote held, or no figures: the picture is left out and the page says why.

## Build order for A

Each step can ship alone, and old and new pages can sit together.

| Step | What ships |
| --- | --- |
| 1 | **Built.** The look as shared pieces in `web/components/ballot/`: paper, ink and violet tokens, Archivo for titles, the slip, the key, the row that opens and plain chips. Plain CSS scoped under `.ballot` |
| 2 | **Built.** Assembly seat page for Goa, Manipur, Punjab and Uttarakhand: a line on when the state votes next, the result slip, who didn't vote, then candidate rows. A slip for a seat that voted again says so |
| 3 | **Built.** Assembly election page: keys with a number on each, the four views and their orders, both kept in the address. Short party names, each with its source, in `web/lib/party-names.ts` |
| 4 | **Built.** The Board is removed |
| 5 | **Built, [see below](#the-2027-candidates).** 2027 candidates as rows in ballot order, from the nominations records. No party colours in the shared version |
| 6 | **Built, [see below](#counting-day).** Counting day on the keys, from the seat states in `lib/declared.ts`, for Goa, Manipur, Punjab and Uttarakhand |
| 7 | **Built, [see below](#the-home-page).** Home: state, then seat, then the seat as 100 people |
| 8 | **Share images built, see below.** Still open: ink marks in place of quests. The 48 hour pause is unchanged |
| 9 | **Built.** [The reading pages](#the-reading-pages), then [the pages of figures](#the-pages-of-figures). Every public page now has the Ballot look, and Bricolage Grotesque is gone |
| 10 | Uttar Pradesh, with its 80 Lok Sabha areas closed and search on top. Hindi, after a fluent reader has checked the words |

What happened to the round one code, all under `web/`:

| | Code |
| --- | --- |
| **Reused as it is** | `lib/turnout-gap.ts` apart from `gapStep`, `GapDots` in `components/election/NonVoters.tsx`, the data side of `lib/seat-board.ts` (`boardSeats`, `boardParties`, `votedAgain`, `hasBoard`, `plainTitle`), `SeatNotices.tsx`, `SeatSource.tsx`, and their tests |
| **Restyled** | `NonVoters.tsx` around the dots, `AssemblySeat.tsx`, `StateBoard.tsx`, and `SeatBoard.tsx`, which became `SeatKeys.tsx`: its search, views and shareable links stay, its tiles became keys. `CandidateDeck.tsx` became `CandidateRows.tsx` |
| **Gone** | `lib/board-look.ts` and `gapStep` (colour fills and steps), `MarginBars.tsx`, `CandidateDeck.tsx`, `SeatBoard.tsx` with its picked-seat sheet, the "how many stood" view, and `Sticker`, `FactTile` and `ChipRow` in `components/ui.tsx`. The rest of `ui.tsx` went with the pages of figures |

The dots were later replaced by the seat's story, and tiles came back above the keys: see [what was built in phase 1](phase1-data-views.md#what-was-built). `GapDots` moved to the round one mockup.

Choices made while building:

- **The keys are the list of seats.** Every key is a link in the page's HTML, so without JavaScript the keys still show who won in seat order, and only the search, views and orders are hidden. The separate folded list that round one kept beside the board would have repeated every link, so it is gone.
- **An old link with `?seat=` still works:** that seat's key is outlined.
- **The story and share buttons under the slip** are drawn as Ballot buttons there: the story is the page's one violet action.

## The share images and the story player

![Before and after: eight story frames and two link previews](design-refresh/share-before-after.jpg)

The share images, the link previews and the story player now use the Ballot look, so what people watch on the site is what they share. Words, figures, sources and the order of frames are the same.

- **Images** (`web/lib/share/render.tsx`): the cover is one big key, the result is the torn slip and says it is not official, candidates are ballot rows, and the gap is the picture from the seat page. Party colour is only a dot beside the name. A bar is always ink. `titleSize` in `web/lib/scenes.ts` sets a title as big as its words and lines allow.
- **Fonts** (`web/assets/fonts`): Archivo and Plus Jakarta Sans as static files, made from what the build already downloads. The README there says how.
- **Player** (`web/components/story/`): the same shapes in plain CSS, sized from the same 928 wide frame. The player is now fetched when someone reaches for the button. Seat pages load 146.6 KB of JavaScript (was 149.7) and state pages 150.2 KB (was 153.3).
- **Two traps with `next/font`.** A second `Archivo()` call that shares any file with the Ballot pages makes Turbopack preload the 90 KB face on every profile, or fetch it twice on a seat page. So the player takes the face from the page if it is there, and loads `web/components/story/face.ts` if not. For the same reason the Ballot colours are in `app/globals.css`.

`npm run share-images -- all` draws every frame and link preview from the real records and reports any that fail, or that touch the progress bars, the footer, the margins or the areas Instagram covers. Give it a deck address to draw only some.

## The home page

![Before and after on a phone, and after a seat is picked](design-refresh/home-phone-before-after.jpg)

![Before and after on a wide screen](design-refresh/home-desktop-before-after.jpg)

Home now starts with something to do: pick a state, pick a seat, and see how it voted as 100 people, without leaving the page.

- **The example.** Before anyone picks, the page shows the closest result, in votes, among the states that vote next. It leaves out seats that voted again and never looks at the party. Today that is Wabgai in Manipur, 50 votes. A state on its own shows its own closest seat. Both say "An example". The rule is `closestSeat` in `web/lib/home-seat.ts`.
- **The picture.** Twenty figures to a row, in five groups. The winning gap is violet and to scale, so a gap smaller than one figure lights only part of one. When the groups look level and the votes were not, as in Ponda, the words say so. When the seat changes, each figure walks to its new place, in under a second.
- **Seats without a picture** (unopposed, or no voter list on record) keep the winner and say what is missing. No seat that can be picked today is one of these.
- **The seats** come from `/home/seats/<election>`, one file per state, made at build time and fetched when that state is picked: 3 KB for Goa, 27 KB for Uttar Pradesh.
- **The address** is the only place the pick is kept: `/?state=goa&seat=21-ponda`. One small inline script holds the example back when a link names another seat. Without it, a slow phone showed the wrong seat for about six seconds. It stores and sends nothing.
- **Without JavaScript** the example shows, the states are links to their pages, and the box searches every seat.
- **JavaScript** loaded on arrival, measured in Chrome: 155.7 KB on a phone (was 158.3) and 167.5 KB on a wide screen (was 170.1). The page's own scripts grew by 5.1 KB, to 148.6 KB. The total is lower because the links in the page no longer load the pages behind them ahead of time.

Cut: the green hero with its two tilted story cards, the coloured bars of seats won on each state, the "Try" searches, the Lok Sabha block with four big numbers (now one sentence), the coloured learning cards and the icons beside the promises.

## The header and footer

![Before and after on a phone, with the menu open](design-refresh/header-phone-before-after.jpg)

![Before and after on a wide screen: a Ballot page, then an older one](design-refresh/header-desktop-before-after.jpg)

They are on every page, so they have the Ballot look on older pages too. The styles are in `web/components/site.css`.

- **Look.** Paper, black ink and a 2 px rule, in the site's text face, because Archivo is not loaded on older pages. No violet. The current section has a thick bar: under it in the row, beside it in the menu.
- **Mark.** A plain ink square with a light check, the same as on the share images. The header and the images draw it from `MARK_CHECK` in `web/lib/site.ts`, and a test keeps `app/icon.svg` the same.
- **Menu.** A `<details>` element, so it opens without JavaScript. It scrolls when it is taller than the screen. The row of links starts at 768 px, or later when the reader has made text larger.
- **Height.** 65 px on a phone and 73 px from 640 px, as before, because sticky parts and jump links on other pages count on it.
- **JavaScript** is 0.4 KB smaller on every page measured.

## The reading pages

![Before and after on a phone: rights, the Constitution and quests](design-refresh/reading-phone-before-after.jpg)

![Before and after on a wide screen: how it works, then rights](design-refresh/reading-desktop-before-after.jpg)

About, contact, privacy, how it works, the Constitution, rights, quests, and the 404 and error pages. The words, links, jump links and their order are the same.

- **Styles.** `web/components/reading/` has the shared page, headings, lists, steps, sources and buttons. Client components use its class names and don't import `Ballot.tsx`.
- **Lists, not cards.** Rules separate the items. A box is only for something to use, or a warning.
- **Violet** is on the page's one main action: write a report, search, try again, NALSA legal aid. The other pages have none.
- **404 and error.** Next.js loads their styles and fonts with every page, so they use `site.css` and the text face, not Archivo. A test guards it.
- **Fonts.** Bricolage Grotesque is not preloaded any more, so only pages that still use it download it. Reading pages load 119 KB of fonts, was 197 KB.
- **Stand-in face.** `ballot.css` has an Arial scaled to 81 percent for titles while Archivo loads. Widths are in `rem`, because `ch` changes when the font arrives.
- **Size.** The rights guide is 24 percent shorter on a 375 px phone. JavaScript is slightly smaller on every page.

## The pages of figures

![Before and after on a phone: a Lok Sabha seat, an election, an area](design-refresh/data-phone-before-after.jpg)

![Before and after on a wide screen: a Lok Sabha seat, then the election calendar](design-refresh/data-desktop-before-after.jpg)

Seats, compare, profiles, elections, 2027 candidates and declared results, my area, areas, facts and share. The words, figures, links and their order are the same, apart from what is listed under "Cut".

- **Styles.** `web/components/data/` has the parts these pages share: figures, rows, groups that open, gaps, sources and the line of winning margins. It builds on the reading pages' styles.
- **One main figure.** Each page's own figure is the largest thing on it, such as the winning margin. The rest are smaller, under a rule each.
- **Lists, not cards.** A seat, a candidate or an election is a row. The election calendar is 17 percent shorter on a 375 px phone, and Uttar Pradesh is 29 percent shorter. A profile is about 10 percent longer, because its text is larger.
- **Colour.** Party colour is only the small dot beside the name. Bars are ink. No colour or shade says a figure is good or bad.
- **Profile menu.** It stays under the header while scrolling, and jump links stop below both.
- **The margin line and the schedule** are HTML, not SVG, so their words stay readable on a phone. Each dot is 44 px tall. Where seats crowd it is narrower than that, and the nearest dot opens. The seat search and the election page list every seat as a row.
- **The rupee sign** is set in the text face through the `rs` class. In Archivo it is in a second file of 87 KB.
- **The relationship map** needs 900 px to be readable. Narrower screens get the same connections stacked.
- **Steadier.** Widths in `ch` are gone. Ponda moved by 0.31 on a slow link at 768 px, now 0.007.
- **Fonts.** Two faces are left. A page loads 119 KB of fonts, was 197 KB. The mockups that used Bricolage load it themselves.
- **Development pages** (`/mps`, `/research`) keep their layout. The few old colour names left in `globals.css` are for them, and hold Ballot colours.

Cut: the initials in a tinted square beside a name, the strip of party colours above each area of a large state, and the second set of seat links on the small margin lines, which screen readers met before the list of the same seats.

## The 2027 candidates

A seat's candidates are the same rows as "Everyone who stood" on a 2022 page. Each row opens to the person's status, papers filed, name as ECI writes it, ECI's list for the seat, and the day the list last changed here.

- **Order.** ECI numbers candidates only on its final list. From then on the rows follow that number. Before it the rows are A to Z with no number, and the page says so. The site never works out a ballot order itself.
- **What a voter can meet:**

| State | What the page says |
| --- | --- |
| Dates not announced | Candidates can file only after that |
| Dates out, no list here | The list is missing here. That does not mean nobody is standing |
| ECI's list read, still empty | ECI's list has no nominations for this seat yet |
| Nominations coming in | Not final. How many so far, A to Z |
| All checked | Not final. They can still withdraw |
| Everyone so far is out | Not final, and no nomination still stands. Never "uncontested" |
| Final list | On the ballot, by ballot number. Withdrew and rejected are folded below |
| One name on the final list | Uncontested, only when everyone else is out. No number, no winner |
| Voted, but the final list was never read | It cannot say who was on the ballot |

- **Gaps in a state's lists.** A seat that voted last time and is not in the lists keeps its row on the election page, marked "No list here yet". It opens the last result.
- **Shared version.** Unchanged: number, name and party, with no party colour, and only from a final list. The 48 hour pause is unchanged.
- **Tests** use made-up people in `web/lib/nomination-states.test.ts`. None are in `web/records`.

## Counting day

Once results for a 2027 election are read, the state's page starts with the count: how many seats are declared, who won them, why the others have no result, then every seat on a key.

- **On the keys, not the tiles.** An open seat has to say its state in words, and a tile on a phone is about 50 px wide, too narrow for "Still being counted". Keys have the room, and they are links, so they work without JavaScript. Showing both would list every seat twice, so the tiles stay with finished elections.
- **What a key says:**

| Seat | On the key |
| --- | --- |
| Declared | The winner, their party and "by 1,955", the margin in votes |
| Declared, with one candidate | The winner, their party and "Uncontested" |
| Declared, then unmarked by ECI | As above, and "May change" |
| Not declared | "Still being counted" |
| Declared by ECI, held back by a check here | "Declared, being checked", with no name |
| Nothing on ECI's results site | "No count reported" |
| Left out of the results file | "Missing here" |

- **Postponed polls.** The results file cannot tell a poll that was put off from a count that has not started. Both are "No count reported", and the page says it does not know which.
- **Seats by party while seats are open.** The page adds up declared seats only, headed "Won so far", with "This is not the final result" and the number still open beside it. No leads, and no majority line until every seat is declared. Before step 6 there was no tally until the count ended. Bye-elections and the largest states still work that way.
- **Last time's winners** are not on the page during a count. "Last time, in 2022" has the totals by party and a link to every 2022 seat. A seat with no page for this election opens its 2022 result, and its key says so.
- **How fresh it is.** The time is when the figures last changed here, because the file does not record a check that found nothing new. The page says it is not live and can be hours behind.
- **Long states.** With more than 40 seats the Lok Sabha areas start closed, each with how many are declared. Searching or filtering opens them.
- **Cut from the old list:** winners of the last election seat by seat, one link away, and the full party name on each seat, which is in the tally above the keys. Turnout is not there because ECI's results site has no voter list.
- **Tests** use made-up results in `web/lib/count-board.test.ts` and `web/lib/declared.test.ts`. None are in `web/records`.

## What was built for B

Stopped on 2026-12-21 after step 5. Steps 6 to 12 are replaced by the build order for A.

| Step | What ships | Notes |
| --- | --- | --- |
| 1 | **Built.** New shared pieces in `web/components/ui.tsx`: tile, sticker card, lens chips, fact tile | No page changes yet |
| 2 | **Built.** Assembly election page: the board with the "who won" lens and the picked-seat sheet, in place of the collapsed seat rows. Plain title ("Goa votes in 2027") with the legal name below | Works for Goa, Manipur, Uttarakhand, Punjab |
| 3 | **Built.** The other lenses, with "didn't vote", and the margin strip | Lens and picked seat kept in the URL so a view can be shared. 40 bars are too thin to tap on a phone, so a slider moves along them |
| 4 | **Built.** Assembly seat page: fact tiles for winner, margin and turnout, previous and next seat, and who didn't vote | Replaces the stat grid and the small dot strip |
| 5 | **Built.** Candidate deck with the list view, used for 2022 results | Without JavaScript the list shows |
| 6 | 2027 candidates as ballot rows (the loan from A), in ballot order, from the nominations records | Same fields for each, no party colours in the shared version |
| 7 | Counting-day state on the board, driven by the seat states in `lib/declared.ts` | Rehearse on the October 2026 bye-elections |
| 8 | Home: boards for the states that vote next, the three-tap path, state-first search wording | Replaces the "Find my MP" lead for now |
| 9 | Passport: quests shown as stamps | Same storage as `lib/quests.ts` |
| 10 | Story and share images in the new look, with a "who didn't vote" story card | 48 hour pause unchanged |
| 11 | Phone bottom bar; Lok Sabha seat and candidate pages; profiles | |
| 12 | Uttar Pradesh board, its 80 Lok Sabha areas collapsed with search on top; Hindi pass on every new piece | Uttar Pradesh's term ends in May 2027 |

Round one, for the record:

![Round one on a phone: the Goa board, the same board by who didn't vote, and the Panaji and Poriem seats](design-refresh/round-one.jpg)

## Not checked

- Only tried in Chrome, at 360 to 390 px and at 1280 px. Not on a real cheap Android phone, a slow network, Safari or Firefox. The scroll-driven card motion in C falls back to no motion where the browser lacks it; that fallback was not seen running.
- No screen reader run. Labels and roles were reviewed in code only.
- **Ballot's second version** was checked by script in Chrome at 360, 390 and 1280 px: no sideways scroll on any of the 40 seats in English or Hindi, every target 44 px or more apart from links inside a sentence, every keyboard stop shows a ring, no animation with reduced motion on, no console errors. Not tried on a real phone, in Safari or Firefox, or with a screen reader.
- Only one screen was tried in Hindi, and no fluent reader has checked the words.
- **The built Ballot pages** were checked by script in Chrome at 360, 390 and 1280 px with reduced motion: no sideways scroll on all 287 assembly seat pages of the four states at 360 px, one h1 each, no running animation, no console errors, a focus ring on every keyboard stop, Enter opens a candidate row, and each view and order shows on the keys and in the address. Not tried on a real phone, in Safari or Firefox, with a screen reader, or with JavaScript turned off in a browser (only the server HTML was checked).
- **The 100 KB JavaScript limit in ui-plan.md is not met, and was not before this work.** Measured from the production build, gzipped: a page with no interactive part of its own, such as About, already loads 140 KB. Round one took the election pages from 145.0 to 149.3 KB and the seat pages from 144.7 to 146.5 KB. The Ballot build took them down to 147.2 and 145.7 KB. The shared 140 KB is what would have to shrink. Archivo adds 90 KB of font on these pages, on top of the site's two faces.
- The counting-day state was tried on the Goa page with a made-up results file in a separate copy. That was the old list of results with the board folded below. The count is on the keys since step 6, [described above](#counting-day).
- The October 2026 bye-elections are not drawn. All three directions use Goa 2022, so the comparison is fair; step 7 is where the bye-elections come in.
- No voter has seen these. The five-resident test in `docs/research/jaipur-voter-test.md` has still not been run.
