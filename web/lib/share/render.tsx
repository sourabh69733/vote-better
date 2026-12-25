import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { coverSize, type Scene } from "../scenes";
import { FORMATS, type Deck, type Format } from "./decks";

// Draws one frame for next/og (Satori). Satori lays out with flexbox only, so every
// element with more than one child is a flex container.

// The site's ink, with its lime and violet accents (web/app/globals.css).
const C = { bg: "#0f2a20", ink: "#ffffff", soft: "#c9d6cf", mint: "#c6f16a", violet: "#c4b2ff", line: "rgba(255,255,255,0.18)", card: "rgba(255,255,255,0.08)" };

// People who didn't vote, in the gap picture. Dark enough beside the violet, light enough on the ink.
const HOME = "#8d8873";

// Inter for text, Bricolage Grotesque for titles and big numbers, as on the site.
const DISPLAY = "Bricolage";
let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 700 | 800; style: "normal" }[]> | undefined;
export function loadFonts() {
  const file = (name: string) => readFile(join(process.cwd(), "assets", "fonts", name));
  fonts ??= Promise.all([
    ...([400, 700, 800] as const).map(async (weight) => ({ name: "Inter", weight, style: "normal" as const, data: await file(`Inter-${weight}.ttf`) })),
    ...([700, 800] as const).map(async (weight) => ({ name: DISPLAY, weight, style: "normal" as const, data: await file(`BricolageGrotesque-${weight}.ttf`) })),
  ]);
  return fonts;
}

export const siteLabel = () => process.env.NEXT_PUBLIC_SITE_URL?.replace(/^https?:\/\//, "").replace(/\/$/, "") ?? "";

function Mark({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.4 }}>
      <div style={{ width: size, height: size, borderRadius: size * 0.28, background: C.mint, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" stroke={C.bg} strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
      <div style={{ fontSize: size * 0.62, fontWeight: 800, letterSpacing: -0.5, color: C.ink, fontFamily: DISPLAY }}>Vote Better</div>
    </div>
  );
}

function Body({ frame, s }: { frame: Scene; s: number }) {
  const kicker = <div style={{ fontSize: 30 * s, fontWeight: 800, letterSpacing: 5 * s, color: C.mint }}>{"kicker" in frame ? frame.kicker.toUpperCase() : ""}</div>;
  switch (frame.kind) {
    case "person":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 30 * s }}>
          <div style={{ width: 220 * s, height: 220 * s, borderRadius: 999, background: C.card, border: `10px solid ${frame.color}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 84 * s, fontWeight: 800, fontFamily: DISPLAY }}>{frame.initials}</div>
          {kicker}
          <div style={{ fontSize: 110 * s, fontWeight: 800, letterSpacing: -2 * s, lineHeight: 1.02, fontFamily: DISPLAY }}>{frame.name}</div>
          {frame.party ? <div style={{ display: "flex", alignItems: "center", gap: 18 * s, fontSize: 44 * s, color: C.soft }}><div style={{ width: 30 * s, height: 30 * s, borderRadius: 999, background: frame.color }} />{frame.party}</div> : null}
          <div style={{ fontSize: 38 * s, color: C.soft }}>{frame.place}</div>
          <div style={{ display: "flex", alignSelf: "flex-start", padding: `${16 * s}px ${30 * s}px`, borderRadius: 999, background: C.ink, color: C.bg, fontSize: 36 * s, fontWeight: 800 }}>{frame.role}</div>
        </div>
      );
    case "money":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 30 * s }}>
          {kicker}
          <div style={{ fontSize: 64 * s, fontWeight: 800, letterSpacing: -1 * s, lineHeight: 1.1, fontFamily: DISPLAY }}>{frame.title}</div>
          {frame.assets ? <div style={{ display: "flex", flexDirection: "column" }}><div style={{ fontSize: 150 * s, fontWeight: 800, letterSpacing: -3 * s, color: C.violet, fontFamily: DISPLAY }}>{frame.assets}</div><div style={{ fontSize: 40 * s, color: C.soft }}>declared assets</div></div> : null}
          {frame.liabilities ? <div style={{ fontSize: 44 * s }}>{`Liabilities ${frame.liabilities}`}</div> : null}
          {frame.cases !== undefined ? <div style={{ display: "flex", flexDirection: "column", gap: 8 * s }}><div style={{ fontSize: 96 * s, fontWeight: 800, fontFamily: DISPLAY }}>{String(frame.cases)}</div><div style={{ fontSize: 40 * s, color: C.soft }}>criminal cases declared. A declared case is not a conviction.</div></div> : null}
        </div>
      );
    case "work":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 36 * s }}>
          {kicker}
          <div style={{ fontSize: 96 * s, fontWeight: 800, letterSpacing: -2 * s, fontFamily: DISPLAY }}>{frame.title}</div>
          <div style={{ display: "flex", gap: 70 * s }}>
            {frame.questions !== undefined ? <div style={{ display: "flex", flexDirection: "column" }}><div style={{ fontSize: 150 * s, fontWeight: 800, color: C.violet, fontFamily: DISPLAY }}>{String(frame.questions)}</div><div style={{ fontSize: 38 * s, color: C.soft }}>questions asked</div></div> : null}
            {frame.debates !== undefined ? <div style={{ display: "flex", flexDirection: "column" }}><div style={{ fontSize: 150 * s, fontWeight: 800, fontFamily: DISPLAY }}>{String(frame.debates)}</div><div style={{ fontSize: 38 * s, color: C.soft }}>debates</div></div> : null}
          </div>
          {frame.topics.map((topic) => (
            <div key={topic.name} style={{ display: "flex", flexDirection: "column", gap: 10 * s }}>
              <div style={{ fontSize: 40 * s }}>{topic.name}</div>
              <div style={{ display: "flex", height: 18 * s, borderRadius: 9 * s, background: C.line }}><div style={{ width: `${topic.width}%`, height: "100%", borderRadius: 9 * s, background: C.mint }} /></div>
            </div>
          ))}
        </div>
      );
    case "timeline":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 36 * s }}>
          {kicker}
          <div style={{ fontSize: 96 * s, fontWeight: 800, letterSpacing: -2 * s, fontFamily: DISPLAY }}>{frame.title}</div>
          {frame.items.map((item) => (
            <div key={item.when + item.text} style={{ display: "flex", flexDirection: "column", gap: 6 * s, paddingLeft: 36 * s, borderLeft: `6px solid ${C.mint}` }}>
              <div style={{ fontSize: 34 * s, fontWeight: 800, color: C.mint }}>{item.when}</div>
              <div style={{ fontSize: 48 * s, lineHeight: 1.25 }}>{item.text}</div>
            </div>
          ))}
        </div>
      );
    case "sources":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 36 * s }}>
          <div style={{ fontSize: 100 * s, fontWeight: 800, letterSpacing: -2 * s, lineHeight: 1.05, fontFamily: DISPLAY }}>{frame.title}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 18 * s }}>
            {frame.labels.map((label) => <div key={label} style={{ display: "flex", padding: `${14 * s}px ${28 * s}px`, borderRadius: 999, border: `3px solid ${C.line}`, fontSize: 38 * s }}>{label}</div>)}
          </div>
        </div>
      );
    case "cover":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 36 * s }}>
          {kicker}
          <div style={{ fontSize: coverSize(frame.title, frame.title.length > 22 ? 104 : 150, 912) * s, fontWeight: 800, lineHeight: 1.0, letterSpacing: -2.5 * s, fontFamily: DISPLAY }}>{frame.title}</div>
          <div style={{ fontSize: 52 * s, fontWeight: 700, color: C.violet }}>{frame.subtitle}</div>
        </div>
      );
    case "race":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 44 * s }}>
          {kicker}
          <div style={{ fontSize: 96 * s, fontWeight: 800, letterSpacing: -2 * s, fontFamily: DISPLAY }}>{frame.title}</div>
          {frame.rows.map((row) => (
            <div key={row.name} style={{ display: "flex", flexDirection: "column", gap: 14 * s }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 20 }}>
                <div style={{ display: "flex", flexDirection: "column", maxWidth: 700 * s }}>
                  <div style={{ fontSize: 50 * s, fontWeight: 800, lineHeight: 1.1 }}>{row.name}</div>
                  <div style={{ fontSize: 30 * s, color: C.soft }}>{row.party}</div>
                </div>
                <div style={{ fontSize: 64 * s, fontWeight: 800, fontFamily: DISPLAY }}>{`${row.share.toFixed(1)}%`}</div>
              </div>
              <div style={{ display: "flex", height: 26 * s, borderRadius: 13 * s, background: C.line }}>
                <div style={{ width: `${Math.max(row.share, 1)}%`, height: "100%", borderRadius: 13 * s, background: row.color }} />
              </div>
              <div style={{ fontSize: 30 * s, color: C.soft }}>{row.votes}</div>
            </div>
          ))}
          {frame.others ? <div style={{ fontSize: 32 * s, color: C.soft }}>{frame.others}</div> : null}
        </div>
      );
    case "big":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 30 * s }}>
          {kicker}
          <div style={{ fontSize: (frame.value.length > 9 ? 170 : 210) * s, fontWeight: 800, letterSpacing: -4 * s, lineHeight: 1, color: frame.highlight ? C.violet : C.ink, fontFamily: DISPLAY }}>{frame.value}</div>
          <div style={{ fontSize: 60 * s, fontWeight: 800, letterSpacing: -1 * s, fontFamily: DISPLAY }}>{frame.unit}</div>
          <div style={{ fontSize: 44 * s, lineHeight: 1.3, color: C.ink }}>{frame.line}</div>
          {frame.detail ? <div style={{ fontSize: 40 * s, lineHeight: 1.3, color: C.mint, fontWeight: 700 }}>{frame.detail}</div> : null}
        </div>
      );
    case "gap": {
      const tones = frame.marginIsMore ? { frame: C.violet, box: HOME } : { frame: HOME, box: C.violet };
      const figure = (value: string, text: string, color: string) => (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 * s, width: 440 * s }}>
          <div style={{ fontSize: (value.length > 6 ? 104 : 128) * s, fontWeight: 800, letterSpacing: -3 * s, lineHeight: 1, color, fontFamily: DISPLAY }}>{value}</div>
          <div style={{ fontSize: 38 * s, lineHeight: 1.25 }}>{text}</div>
        </div>
      );
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 40 * s }}>
          {kicker}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 24 * s }}>{figure(frame.margin, frame.decided, C.violet)}{figure(frame.home, frame.didNotVote, C.ink)}</div>
          <div style={{ display: "flex", alignItems: "flex-end", width: "100%", height: 620 * s, background: tones.frame }}>
            <div style={{ width: `${frame.side * 100}%`, height: `${frame.side * 100}%`, background: tones.box }} />
          </div>
          <div style={{ fontSize: 34 * s, lineHeight: 1.35, color: C.soft }}>{frame.note}</div>
        </div>
      );
    }
    case "list":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 36 * s }}>
          {kicker}
          <div style={{ fontSize: 92 * s, fontWeight: 800, letterSpacing: -2 * s, lineHeight: 1.05, fontFamily: DISPLAY }}>{frame.title}</div>
          {frame.note ? <div style={{ fontSize: 32 * s, color: C.soft }}>{frame.note}</div> : null}
          {frame.rows.map((row) => (
            <div key={row.label + row.detail} style={{ display: "flex", flexDirection: "column", gap: 10 * s }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 20 }}>
                <div style={{ display: "flex", flexDirection: "column", maxWidth: 680 * s }}>
                  <div style={{ fontSize: 46 * s, fontWeight: 800 }}>{row.label}</div>
                  <div style={{ fontSize: 28 * s, color: C.soft }}>{row.detail}</div>
                </div>
                <div style={{ fontSize: 46 * s, fontWeight: 800 }}>{row.value}</div>
              </div>
              <div style={{ display: "flex", height: 16 * s, borderRadius: 8 * s, background: C.line }}>
                <div style={{ width: `${row.width}%`, height: "100%", borderRadius: 8 * s, background: row.color }} />
              </div>
            </div>
          ))}
        </div>
      );
    case "ballot":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 30 * s }}>
          {kicker}
          <div style={{ fontSize: 84 * s, fontWeight: 800, letterSpacing: -2 * s, lineHeight: 1.05, fontFamily: DISPLAY }}>{frame.title}</div>
          <div style={{ display: "flex", flexDirection: "column", borderTop: `2px solid ${C.line}` }}>
            {frame.rows.map((row) => (
              <div key={row.number} style={{ display: "flex", alignItems: "center", gap: 28 * s, padding: `${20 * s}px 0`, borderBottom: `2px solid ${C.line}` }}>
                <div style={{ width: 88 * s, flexShrink: 0, fontSize: 56 * s, fontWeight: 800, color: C.mint, fontFamily: DISPLAY }}>{String(row.number)}</div>
                <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 4 * s }}>
                  <div style={{ fontSize: 42 * s, fontWeight: 800, lineHeight: 1.15 }}>{row.name}</div>
                  <div style={{ fontSize: 30 * s, lineHeight: 1.25, color: C.soft }}>{row.party}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    case "quiz":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 40 * s }}>
          {kicker}
          <div style={{ fontSize: 80 * s, fontWeight: 800, letterSpacing: -1.5 * s, lineHeight: 1.1, fontFamily: DISPLAY }}>{frame.question}</div>
          {frame.options.map((option) => (
            <div key={option} style={{ display: "flex", padding: `${30 * s}px ${40 * s}px`, borderRadius: 30 * s, border: `3px solid ${C.line}`, background: C.card, fontSize: 64 * s, fontWeight: 800, fontFamily: DISPLAY }}>{option}</div>
          ))}
          <div style={{ fontSize: 36 * s, color: C.violet, fontWeight: 700 }}>{frame.hint}</div>
        </div>
      );
    case "points":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 40 * s }}>
          {kicker}
          <div style={{ fontSize: 96 * s, fontWeight: 800, letterSpacing: -2 * s, fontFamily: DISPLAY }}>{frame.title}</div>
          {frame.points.map((point) => (
            <div key={point.title} style={{ display: "flex", flexDirection: "column", gap: 12 * s, padding: 40 * s, borderRadius: 32 * s, background: C.card, border: `2px solid ${C.line}` }}>
              <div style={{ fontSize: 50 * s, fontWeight: 800, color: C.violet }}>{point.title}</div>
              <div style={{ fontSize: 40 * s, lineHeight: 1.35 }}>{point.text}</div>
            </div>
          ))}
        </div>
      );
    case "cta":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 40 * s }}>
          {kicker}
          <div style={{ fontSize: 120 * s, fontWeight: 800, letterSpacing: -2.5 * s, lineHeight: 1.0, fontFamily: DISPLAY }}>{frame.title}</div>
          <div style={{ fontSize: 46 * s, lineHeight: 1.35, color: C.soft }}>{frame.text}</div>
          <div style={{ display: "flex", alignSelf: "flex-start", padding: `${28 * s}px ${44 * s}px`, borderRadius: 999, background: C.ink, color: C.bg, fontSize: 46 * s, fontWeight: 800 }}>
            {siteLabel() || "Link in bio"}
          </div>
        </div>
      );
  }
}

export function FrameImage({ deck, index, format }: { deck: Deck; index: number; format: Format }) {
  const frame = deck.scenes[index];
  const s = format === "story" ? 1 : 0.8;
  // Instagram draws its own buttons over roughly the top and bottom 250 px of a story.
  const pad = format === "story" ? { top: 230, bottom: 260, side: 84 } : { top: 76, bottom: 76, side: 66 };
  return (
    <div style={{ width: FORMATS[format].width, height: FORMATS[format].height, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: `${pad.top}px ${pad.side}px ${pad.bottom}px`, background: C.bg, color: C.ink, fontFamily: "Inter" }}>
      <div style={{ display: "flex", gap: 10 }}>
        {deck.scenes.map((_, i) => <div key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: i <= index ? C.ink : C.line }} />)}
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}><Body frame={frame} s={s} /></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 22 * s }}>
        {frame.source ? <div style={{ fontSize: 26 * s, color: C.soft, lineHeight: 1.3 }}>{`Source: ${frame.source}`}</div> : null}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Mark size={64 * s} />
          <div style={{ fontSize: 28 * s, color: C.soft }}>{index === deck.scenes.length - 1 ? "Check it yourself" : `${index + 1} / ${deck.scenes.length}`}</div>
        </div>
      </div>
    </div>
  );
}

// Link preview, 1200 x 630: what WhatsApp and other apps show when a page link is pasted.
export const PREVIEW = { width: 1200, height: 630 };

export function PreviewImage({ kicker, title, line, stat, statLabel, color }: { kicker: string; title: string; line: string; stat?: string; statLabel?: string; color?: string }) {
  return (
    <div style={{ width: PREVIEW.width, height: PREVIEW.height, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "60px 64px", background: C.bg, color: C.ink, fontFamily: "Inter" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Mark size={52} />
        <div style={{ fontSize: 24, color: C.soft }}>Every fact sourced</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: stat ? 700 : 1060 }}>
          <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: 4, color: C.mint }}>{kicker}</div>
          <div style={{ fontSize: coverSize(title, title.length > 24 ? 64 : 84, stat ? 700 : 1060), fontWeight: 800, letterSpacing: -3, lineHeight: 1.02 }}>{title}</div>
          <div style={{ fontSize: 32, lineHeight: 1.3, color: C.soft }}>{line}</div>
        </div>
        {stat ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, padding: "28px 36px", borderRadius: 28, background: C.card, border: `2px solid ${color ?? C.line}` }}>
            <div style={{ fontSize: 76, fontWeight: 800, letterSpacing: -1.5, color: C.violet, fontFamily: DISPLAY }}>{stat}</div>
            <div style={{ fontSize: 24, color: C.soft }}>{statLabel}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
