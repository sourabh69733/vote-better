import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";

import { textWidth, titleSize, type Scene } from "../scenes";
import { MARK_CHECK } from "../site";
import { FORMATS, type Deck, type Format } from "./decks";

// Draws one frame for next/og (Satori), in the look of the Ballot pages: paper, black ink, white slips and keys with
// square edges, and violet as the only accent. Party colour is only ever a small dot beside the party's name.
// Satori lays out with flexbox only, so every element with more than one child is a flex container.

// The colours of components/ballot/ballot.css.
export const C = { paper: "#f3efe2", sheet: "#fffefa", ink: "#161616", soft: "#3d3b35", rule: "#cfc8b4", violet: "#4a2bb3", home: "#9a937e" };

// Archivo at three quarters width for titles and big numbers, Plus Jakarta Sans for reading, as on the pages.
const TEXT = "Plus Jakarta Sans";
const HEAD = "Archivo Condensed";
let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 700 | 800; style: "normal" }[]> | undefined;
export function loadFonts() {
  const file = async (name: string, weight: 500 | 700 | 800, path: string) => ({ name, weight, style: "normal" as const, data: await readFile(join(process.cwd(), "assets", "fonts", path)) });
  fonts ??= Promise.all([file(TEXT, 500, "PlusJakartaSans-500.ttf"), file(TEXT, 700, "PlusJakartaSans-700.ttf"), file(HEAD, 800, "ArchivoCondensed-800.ttf")]);
  return fonts;
}

export const siteLabel = () => process.env.NEXT_PUBLIC_SITE_URL?.replace(/^https?:\/\//, "").replace(/\/$/, "") ?? "";

function Mark({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.32 }}>
      <div style={{ width: size, height: size, background: C.ink, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={size * 0.64} height={size * 0.64} viewBox="0 0 24 24"><path d={MARK_CHECK} stroke={C.sheet} strokeWidth={3.6} fill="none" /></svg>
      </div>
      <div style={{ fontSize: size * 0.72, fontWeight: 800, fontFamily: HEAD }}>Vote Better</div>
    </div>
  );
}

const Dot = ({ color, size }: { color: string; size: number }) => <div style={{ flexShrink: 0, width: size, height: size, borderRadius: size, background: color, border: `${Math.max(2, size * 0.1)}px solid ${C.ink}` }} />;

const Head = ({ size, color = C.ink, children }: { size: number; color?: string; children: string }) => (
  <div style={{ fontSize: size, fontWeight: 800, lineHeight: 1.02, color, fontFamily: HEAD }}>{children}</div>
);

// A share, as an ink bar in a white track.
const Bar = ({ share, height }: { share: number; height: number }) => (
  <div style={{ display: "flex", height, background: C.sheet, border: `4px solid ${C.ink}` }}><div style={{ width: `${Math.min(Math.max(share, 1), 100)}%`, height: "100%", background: C.ink }} /></div>
);

// A printed result slip with a torn edge. It says it is not official, because an image travels without its page.
function Slip({ place, width, s, children }: { place: string; width: number; s: number; children: ReactNode }) {
  const tooth = 24 * s;
  const teeth = Math.floor(width / tooth);
  const step = width / teeth;
  const edge = Array.from({ length: teeth }, (_, index) => `L${(index + 0.5) * step} ${tooth} L${(index + 1) * step} 4`).join(" ");
  return (
    <div style={{ display: "flex", flexDirection: "column", width }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 26 * s, padding: `${30 * s}px ${44 * s}px ${20 * s}px`, background: "#ffffff", border: `6px solid ${C.ink}`, borderBottomWidth: 0 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 * s, paddingBottom: 22 * s, borderBottom: `5px dashed ${C.ink}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32 * s }}><div style={{ fontWeight: 700 }}>Result slip</div><div>Vote Better · not official</div></div>
          <div style={{ fontSize: 32 * s, color: C.soft }}>{place}</div>
        </div>
        {children}
      </div>
      <svg width={width} height={tooth + 6} viewBox={`0 0 ${width} ${tooth + 6}`}><path d={`M0 0 L0 4 ${edge} L${width} 0 Z`} fill="#ffffff" /><path d={`M3 0 L3 4 ${edge} L${width - 3} 0`} fill="none" stroke={C.ink} strokeWidth={6} /></svg>
    </div>
  );
}

// `width` is the room for a frame's body. s is 1 for a story and 0.8 for the shorter post.
function Body({ frame, s, width }: { frame: Scene; s: number; width: number }) {
  const label = "kicker" in frame ? frame.kicker.toUpperCase() : "";
  const kicker = <div style={{ fontSize: 34 * s, fontWeight: 700, letterSpacing: 1.5 * s, color: C.soft }}>{label}</div>;
  const box = { background: C.sheet, border: `6px solid ${C.ink}` };
  switch (frame.kind) {
    case "person":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 30 * s }}>
          <div style={{ width: 230 * s, height: 230 * s, ...box, boxShadow: `${14 * s}px ${14 * s}px 0 ${C.ink}`, marginBottom: 20 * s, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 130 * s, fontWeight: 800, fontFamily: HEAD }}>{frame.initials}</div>
          {kicker}
          <Head size={titleSize(frame.name.toUpperCase(), 170 * s, width, 4)}>{frame.name.toUpperCase()}</Head>
          {frame.party ? <div style={{ display: "flex", alignItems: "center", gap: 18 * s, fontSize: 46 * s }}><Dot color={frame.color} size={36 * s} /><div style={{ flex: 1 }}>{frame.party}</div></div> : null}
          <div style={{ fontSize: 40 * s, color: C.soft }}>{frame.place}</div>
          <div style={{ display: "flex", alignSelf: "flex-start", padding: `${12 * s}px ${26 * s}px`, background: C.ink, color: "#ffffff", fontSize: 38 * s, fontWeight: 700 }}>{frame.role}</div>
        </div>
      );
    case "money":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 34 * s }}>
          {kicker}
          <Head size={titleSize(frame.title, 92 * s, width, 2)}>{frame.title}</Head>
          {frame.assets ? <div style={{ display: "flex", flexDirection: "column", padding: 36 * s, ...box }}><Head size={titleSize(frame.assets, 180 * s, width - 84 * s, 1)} color={C.violet}>{frame.assets}</Head><div style={{ fontSize: 42 * s }}>declared assets</div>{frame.liabilities ? <div style={{ marginTop: 18 * s, paddingTop: 18 * s, borderTop: `2px solid ${C.rule}`, fontSize: 42 * s, fontWeight: 700 }}>{`Liabilities ${frame.liabilities}`}</div> : null}</div> : frame.liabilities ? <div style={{ fontSize: 44 * s }}>{`Liabilities ${frame.liabilities}`}</div> : null}
          {frame.cases !== undefined ? <div style={{ display: "flex", flexDirection: "column", gap: 8 * s, padding: 36 * s, ...box }}><Head size={130 * s}>{String(frame.cases)}</Head><div style={{ fontSize: 40 * s, lineHeight: 1.35 }}>criminal cases declared. A declared case is not a conviction.</div></div> : null}
        </div>
      );
    case "work":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 36 * s }}>
          {kicker}
          <Head size={titleSize(frame.title, 120 * s, width, 2)}>{frame.title}</Head>
          <div style={{ display: "flex", gap: 60 * s }}>
            {frame.questions !== undefined ? <div style={{ display: "flex", flexDirection: "column" }}><Head size={200 * s} color={C.violet}>{String(frame.questions)}</Head><div style={{ fontSize: 40 * s }}>questions asked</div></div> : null}
            {frame.debates !== undefined ? <div style={{ display: "flex", flexDirection: "column" }}><Head size={200 * s}>{String(frame.debates)}</Head><div style={{ fontSize: 40 * s }}>debates</div></div> : null}
          </div>
          {frame.topics.map((topic) => (
            <div key={topic.name} style={{ display: "flex", flexDirection: "column", gap: 10 * s }}>
              <div style={{ fontSize: 42 * s, lineHeight: 1.25 }}>{topic.name}</div>
              <Bar share={topic.width} height={34 * s} />
            </div>
          ))}
        </div>
      );
    case "timeline":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 36 * s }}>
          {kicker}
          <Head size={titleSize(frame.title, 120 * s, width, 2)}>{frame.title}</Head>
          <div style={{ display: "flex", flexDirection: "column", ...box }}>
            {frame.items.map((item, index) => (
              <div key={item.when + item.text} style={{ display: "flex", flexDirection: "column", gap: 6 * s, padding: `${28 * s}px ${36 * s}px`, borderTop: index ? `4px solid ${C.ink}` : "none" }}>
                <Head size={56 * s} color={C.violet}>{item.when}</Head>
                <div style={{ fontSize: 46 * s, lineHeight: 1.3 }}>{item.text}</div>
              </div>
            ))}
          </div>
        </div>
      );
    case "sources":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 44 * s }}>
          <Head size={titleSize(frame.title, 170 * s, width, 3)}>{frame.title}</Head>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 18 * s }}>
            {frame.labels.map((item) => <div key={item} style={{ display: "flex", padding: `${14 * s}px ${26 * s}px`, ...box, fontSize: 40 * s, fontWeight: 700 }}>{item}</div>)}
          </div>
        </div>
      );
    // One big key, with the seat's or state's name printed on it.
    case "cover": {
      const title = frame.title.toUpperCase();
      const size = titleSize(title, 290 * s, width - 130 * s, title.length > 18 ? 3 : 2);
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 34 * s }}>
          {kicker}
          <div style={{ display: "flex", flexDirection: "column", boxShadow: `${20 * s}px ${20 * s}px 0 ${C.ink}`, marginRight: 20 * s, border: `8px solid ${C.ink}` }}>
            <div style={{ display: "flex", alignItems: "flex-end", minHeight: Math.max(size * 1.9, 330 * s), padding: `${40 * s}px ${44 * s}px`, background: C.sheet }}>
              <Head size={size}>{title}</Head>
            </div>
            <div style={{ display: "flex", padding: `${34 * s}px ${44 * s}px ${38 * s}px`, background: C.violet, color: "#ffffff", fontSize: 54 * s, fontWeight: 700, lineHeight: 1.25 }}>{frame.subtitle}</div>
          </div>
        </div>
      );
    }
    case "race":
      return (
        <Slip place={label} width={width} s={s}>
          <Head size={titleSize(frame.title, 112 * s, width - 100 * s, 1)}>{frame.title}</Head>
          {frame.rows.map((row, index) => (
            <div key={row.name} style={{ display: "flex", flexDirection: "column", gap: 12 * s, paddingTop: index ? 24 * s : 0, borderTop: index ? `2px solid ${C.rule}` : "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 24 * s }}>
                <div style={{ display: "flex", flex: 1 }}><Head size={titleSize(row.name, (row.name.length > 40 ? 62 : 78) * s, width - 370 * s, row.name.length > 40 ? 3 : 2)}>{row.name}</Head></div>
                <Head size={104 * s}>{`${row.share.toFixed(1)}%`}</Head>
              </div>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12 * s, fontSize: 32 * s, lineHeight: 1.25 }}><div style={{ display: "flex", paddingTop: 6 * s }}><Dot color={row.color} size={28 * s} /></div><div style={{ flex: 1 }}>{row.party}</div></div>
              <Bar share={row.share} height={38 * s} />
              <div style={{ fontSize: 36 * s, fontWeight: 700 }}>{row.votes}</div>
            </div>
          ))}
          <div style={{ display: "flex", paddingTop: 20 * s, borderTop: `5px dashed ${C.ink}`, fontSize: 34 * s, color: C.soft }}>{frame.others ?? ""}</div>
        </Slip>
      );
    // The number as big as the frame allows: it is what stops someone scrolling.
    case "big":
      return (
        <div style={{ display: "flex", flexDirection: "column" }}>
          {kicker}
          <div style={{ marginTop: 10 * s, fontSize: Math.min(560 * s, (width - 6) / textWidth(frame.value)), fontWeight: 800, lineHeight: 1, color: frame.highlight ? C.violet : C.ink, fontFamily: HEAD }}>{frame.value}</div>
          <div style={{ display: "flex", marginTop: 14 * s }}><Head size={120 * s}>{frame.unit}</Head></div>
          <div style={{ marginTop: 26 * s, fontSize: 48 * s, lineHeight: 1.3 }}>{frame.line}</div>
          {frame.detail ? <div style={{ display: "flex", marginTop: 40 * s, padding: `${24 * s}px ${32 * s}px`, ...box, fontSize: 44 * s, lineHeight: 1.3, fontWeight: 700 }}>{frame.detail}</div> : null}
        </div>
      );
    // The picture on a seat page: two counts as two areas on one scale.
    case "gap": {
      const [whole, part] = frame.marginIsMore ? [C.violet, C.home] : [C.home, C.violet];
      const room = (width - 30 * s) / 2;
      const size = Math.min(210 * s, room / Math.max(textWidth(frame.margin), textWidth(frame.home)));
      const figure = (value: string, text: string, color: string) => (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 * s, width: room }}>
          <Head size={size} color={color}>{value}</Head>
          <div style={{ fontSize: 42 * s, lineHeight: 1.25 }}>{text}</div>
        </div>
      );
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 34 * s }}>
          {kicker}
          <div style={{ display: "flex", justifyContent: "space-between" }}>{figure(frame.margin, frame.decided, C.violet)}{figure(frame.home, frame.didNotVote, C.ink)}</div>
          <div style={{ display: "flex", alignItems: "flex-end", width: "100%", height: (frame.note.length > 100 ? 520 : 620) * s, background: whole }}>
            <div style={{ width: `${frame.side * 100}%`, height: `${frame.side * 100}%`, background: part }} />
          </div>
          <div style={{ fontSize: 36 * s, lineHeight: 1.35, color: C.soft }}>{frame.note}</div>
        </div>
      );
    }
    case "list": {
      const tight = frame.rows.length > 4;
      const room = (row: { value: string; dot?: string }) => width - (112 + (row.dot ? 44 : 0)) * s - textWidth(row.value) * 66 * s;
      // Long names that wrap in several of five rows would push the list out of the frame, so all five are set smaller.
      // A letter of the text face is about 0.55 of its size wide.
      const wraps = frame.rows.filter((row) => row.detail.length * 0.55 * 32 * s > room(row) - 38 * s).length;
      const detail = tight && wraps > 1 ? 26 : 32;
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: (tight ? 18 : 24) * s }}>
          {kicker}
          <Head size={titleSize(frame.title, 124 * s, width, 1)}>{frame.title}</Head>
          {frame.note ? <div style={{ fontSize: 36 * s, lineHeight: 1.3, color: C.soft }}>{frame.note}</div> : null}
          <div style={{ display: "flex", flexDirection: "column", ...box }}>
            {frame.rows.map((row, index) => (
              <div key={row.label + row.detail} style={{ display: "flex", flexDirection: "column", gap: (tight ? 8 : 12) * s, padding: `${(tight ? 13 : 20) * s}px ${30 * s}px ${(tight ? 17 : 22) * s}px`, borderTop: index ? `4px solid ${C.ink}` : "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 24 * s }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 * s, flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 14 * s }}>{row.dot === "label" ? <Dot color={row.color} size={30 * s} /> : null}<div style={{ display: "flex", flex: 1 }}><Head size={titleSize(row.label, 60 * s, room(row), 1)}>{row.label}</Head></div></div>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 * s, fontSize: detail * s, lineHeight: 1.25, color: C.soft }}>{row.dot === "label" ? null : <div style={{ display: "flex", paddingTop: (detail - 26) * s }}><Dot color={row.color} size={(detail - 5) * s} /></div>}<div style={{ flex: 1 }}>{row.detail}</div></div>
                  </div>
                  <Head size={66 * s}>{row.value}</Head>
                </div>
                <Bar share={row.width} height={(tight ? 22 : 26) * s} />
              </div>
            ))}
          </div>
        </div>
      );
    }
    // The rows of a ballot: a number, a name and a party, the same for everyone. Nothing here looks like a button to vote.
    case "ballot":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 30 * s }}>
          {kicker}
          <Head size={titleSize(frame.title, 110 * s, width, 1)}>{frame.title}</Head>
          <div style={{ display: "flex", flexDirection: "column", ...box }}>
            {frame.rows.map((row, index) => (
              <div key={row.number} style={{ display: "flex", minHeight: 142 * s, borderTop: index ? `4px solid ${C.ink}` : "none" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 130 * s, flexShrink: 0, borderRight: `4px solid ${C.ink}`, fontSize: 84 * s, fontWeight: 800, fontFamily: HEAD }}>{String(row.number)}</div>
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, gap: 4 * s, padding: `${14 * s}px ${28 * s}px` }}>
                  <div style={{ fontSize: 46 * s, fontWeight: 700, lineHeight: 1.15 }}>{row.name}</div>
                  <div style={{ fontSize: 34 * s, lineHeight: 1.25, color: C.soft }}>{row.party}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    case "quiz":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 34 * s }}>
          {kicker}
          <Head size={Math.max(titleSize(frame.question, 116 * s, width, 4), titleSize(frame.question, 92 * s, width, 5))}>{frame.question}</Head>
          {frame.options.map((option) => <div key={option} style={{ display: "flex", padding: `${22 * s}px ${36 * s}px`, ...box }}><Head size={100 * s}>{option}</Head></div>)}
          <div style={{ fontSize: 42 * s, color: C.violet, fontWeight: 700 }}>{frame.hint}</div>
        </div>
      );
    case "points":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 28 * s }}>
          {kicker}
          <Head size={titleSize(frame.title, 130 * s, width, 1)}>{frame.title}</Head>
          {frame.points.map((point) => (
            <div key={point.title} style={{ display: "flex", flexDirection: "column", gap: 8 * s, padding: `${24 * s}px ${34 * s}px`, ...box }}>
              <Head size={titleSize(point.title, 64 * s, width - 84 * s, point.title.length > 40 ? 2 : 1)}>{point.title}</Head>
              <div style={{ fontSize: 40 * s, lineHeight: 1.35 }}>{point.text}</div>
            </div>
          ))}
        </div>
      );
    case "cta":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 40 * s }}>
          {kicker}
          <Head size={titleSize(frame.title.toUpperCase(), 220 * s, width, 3)}>{frame.title.toUpperCase()}</Head>
          <div style={{ fontSize: 48 * s, lineHeight: 1.35 }}>{frame.text}</div>
          <div style={{ display: "flex", alignSelf: "flex-start", padding: `${24 * s}px ${40 * s}px`, border: `6px solid ${C.ink}`, boxShadow: `${12 * s}px ${12 * s}px 0 ${C.ink}`, background: C.violet, color: "#ffffff", fontSize: 52 * s, fontWeight: 700 }}>
            {siteLabel() || "Link in bio"}
          </div>
        </div>
      );
  }
}

// Instagram draws its own buttons over roughly the top and bottom 250 px of a story.
export const PAD: Record<Format, { top: number; bottom: number; side: number }> = { story: { top: 230, bottom: 260, side: 76 }, post: { top: 64, bottom: 60, side: 60 } };

export function FrameImage({ deck, index, format }: { deck: Pick<Deck, "scenes">; index: number; format: Format }) {
  const frame = deck.scenes[index];
  const s = format === "story" ? 1 : 0.8;
  const pad = PAD[format];
  const width = FORMATS[format].width - pad.side * 2;
  return (
    <div style={{ width: FORMATS[format].width, height: FORMATS[format].height, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: `${pad.top}px ${pad.side}px ${pad.bottom}px`, background: C.paper, color: C.ink, fontFamily: TEXT, fontWeight: 500 }}>
      <div style={{ display: "flex", gap: 10 }}>
        {deck.scenes.map((_, i) => <div key={i} style={{ flex: 1, height: 14, border: `3px solid ${C.ink}`, background: i <= index ? C.ink : C.paper }} />)}
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}><Body frame={frame} s={s} width={width} /></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 * s, paddingTop: 18 * s, borderTop: `5px solid ${C.ink}` }}>
        {frame.source ? <div style={{ fontSize: 28 * s, color: C.soft, lineHeight: 1.3 }}>{`Source: ${frame.source}`}</div> : null}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Mark size={60 * s} />
          <div style={{ fontSize: 32 * s, fontWeight: 700 }}>{index === deck.scenes.length - 1 ? "Check it yourself" : `${index + 1} / ${deck.scenes.length}`}</div>
        </div>
      </div>
    </div>
  );
}

// Link preview, 1200 x 630: what WhatsApp and other apps show when a page link is pasted.
export const PREVIEW = { width: 1200, height: 630 };

export function PreviewImage({ kicker, title, line, stat, statLabel, color }: { kicker: string; title: string; line: string; stat?: string; statLabel?: string; color?: string }) {
  const room = stat ? 676 : 1072;
  const name = title.toUpperCase();
  // One, two or three lines, whichever prints the name biggest in the height there is.
  const size = Math.max(...[1, 2, 3].map((lines) => Math.min(titleSize(name, 170, room, lines), 234 / lines)));
  return (
    <div style={{ width: PREVIEW.width, height: PREVIEW.height, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "50px 64px 46px", background: C.paper, color: C.ink, fontFamily: TEXT, fontWeight: 500 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 22, borderBottom: `5px solid ${C.ink}` }}>
        <Mark size={54} />
        <div style={{ fontSize: 28 }}>Every fact sourced</div>
      </div>
      <div style={{ display: "flex", flex: 1, justifyContent: "space-between", alignItems: "center", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18, width: room }}>
          <div style={{ fontSize: 27, fontWeight: 700, letterSpacing: 1, color: C.soft }}>{kicker}</div>
          <Head size={size}>{name}</Head>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>{color ? <div style={{ display: "flex", paddingTop: 8 }}><Dot color={color} size={28} /></div> : null}<div style={{ flex: 1, fontSize: 34, lineHeight: 1.3 }}>{line}</div></div>
        </div>
        {stat ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, width: 320, marginRight: 14, padding: "30px 20px 28px", background: C.sheet, border: `6px solid ${C.ink}`, boxShadow: `14px 14px 0 ${C.ink}` }}>
            <div style={{ fontSize: Math.min(170, 270 / textWidth(stat)), fontWeight: 800, lineHeight: 1, color: C.violet, fontFamily: HEAD }}>{stat}</div>
            <div style={{ fontSize: 27, fontWeight: 700, textAlign: "center" }}>{statLabel}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
