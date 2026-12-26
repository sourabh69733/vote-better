"use client";

import type { ReactNode } from "react";
import { textWidth, titleSize, type Scene as SceneData } from "@/lib/scenes";

// One fact per scene, in the shapes of the share images. Shapes animate; numbers are always shown as their real value.
// A size is in units of the 928 wide frame the images are drawn on (story.css).
const units = (size: number) => ({ fontSize: `calc(var(--u) * ${size})` });

function Title({ children, max, lines = 2, room = 928, className }: { children: string; max: number; lines?: number; room?: number; className?: string }) {
  return <h2 className={className} style={units(titleSize(className?.includes("upper") ? children.toUpperCase() : children, max, room, lines))}>{children}</h2>;
}

const Num = ({ children, size, className = "" }: { children: ReactNode; size: number; className?: string }) => <p className={`num ${className}`} style={units(size)}>{children}</p>;
const Dot = ({ color }: { color: string }) => <i className="dot" style={{ background: color }} aria-hidden="true" />;
const Bar = ({ share, self }: { share: number; self?: boolean }) => <div className="bar" aria-hidden="true"><i className={`grow ${self ? "self" : ""}`} style={{ width: `${Math.max(share, 1)}%` }} /></div>;

// Plays every scene kind in lib/scenes.ts: person stories from profiles and share decks alike.
export default function Scene({ scene, onClose }: { scene: SceneData; onClose: () => void }) {
  return <div className="scene">{draw(scene, onClose)}</div>;
}

function draw(scene: SceneData, onClose: () => void) {
  const kicker = "kicker" in scene && <p className="kick">{scene.kicker}</p>;
  switch (scene.kind) {
    case "person":
      return (
        <>
          {kicker}
          <div className="key">
            <Title max={210} lines={4} room={800} className="upper">{scene.name}</Title>
            <p>{scene.role}</p>
          </div>
          <div className="gap">
            {scene.party && <p><Dot color={scene.color} /><b>{scene.party}</b></p>}
            <p className="soft">{scene.place}</p>
          </div>
        </>
      );
    case "race":
      return (
        <div className="slip">
          <p className="pair small"><b>Result slip</b><span>Vote Better · not official</span></p>
          <p className="place small soft">{scene.kicker}</p>
          <Title max={116} lines={1} room={820}>{scene.title}</Title>
          <ol>
            {scene.rows.map((row) => (
              <li key={row.name + row.party}>
                <div className="pair">
                  <Num size={titleSize(row.name, 74, 540, row.name.length > 40 ? 3 : 2)}>{row.name}</Num>
                  <Num size={100}>{row.share.toFixed(1)}%</Num>
                </div>
                <p className="small"><Dot color={row.color} />{row.party}</p>
                <Bar share={row.share} self={row.self} />
                <p className="small"><b>{row.votes}</b></p>
              </li>
            ))}
          </ol>
          {scene.others && <p className="rest small soft">{scene.others}</p>}
        </div>
      );
    case "big":
      return (
        <>
          {kicker}
          <Num size={Math.min(560, 920 / textWidth(scene.value))} className={`pop ${scene.highlight ? "violet" : ""}`}>{scene.value}</Num>
          <Num size={116}>{scene.unit}</Num>
          <p className="gap">{scene.line}</p>
          {scene.detail && <p className="box gap"><b>{scene.detail}</b></p>}
        </>
      );
    case "gap": {
      const [whole, part] = scene.marginIsMore ? ["var(--b-violet)", "var(--b-home)"] : ["var(--b-home)", "var(--b-violet)"];
      const size = Math.min(200, 440 / Math.max(textWidth(scene.margin), textWidth(scene.home)));
      return (
        <>
          {kicker}
          <dl className="grid grid-cols-2 gap-3">
            {[[scene.margin, scene.decided, "num violet"], [scene.home, scene.didNotVote, "num"]].map(([value, text, name]) => (
              <div key={text} className="flex flex-col-reverse justify-end"><dt>{text}</dt><dd className={name} style={units(size)}>{value}</dd></div>
            ))}
          </dl>
          <div className="areas" style={{ background: whole }} aria-hidden="true">
            <div className="pop" style={{ width: `${scene.side * 100}%`, height: `${scene.side * 100}%`, background: part }} />
          </div>
          <p className="small soft">{scene.note}</p>
        </>
      );
    }
    case "money":
      return (
        <>
          <p className="kick">{scene.title}</p>
          {(scene.assets || scene.liabilities) && (
            <div className="box">
              {scene.assets && <><Num size={titleSize(scene.assets, 180, 840, 1)} className="violet">{scene.assets}</Num><p>in assets</p></>}
              {scene.assetShare !== undefined && <div className="gap"><Bar share={scene.assetShare} /></div>}
              {scene.liabilities && <p className="soft">Liabilities {scene.liabilities}</p>}
            </div>
          )}
          {scene.cases !== undefined && (
            <div className="box gap">
              <Num size={150}>{scene.cases}</Num>
              <p>criminal cases declared</p>
              <p className="small soft">A declared case is not a conviction.</p>
            </div>
          )}
        </>
      );
    case "work":
      return (
        <>
          <p className="kick">{scene.title}</p>
          <div className="flex gap-8">
            {scene.questions !== undefined && <div><Num size={200} className="violet">{scene.questions}</Num><p>questions asked</p></div>}
            {scene.debates !== undefined && <div><Num size={200}>{scene.debates}</Num><p>debates</p></div>}
          </div>
          {scene.topics.length > 0 && (
            <div className="gap">
              <p className="soft">Asked most about</p>
              <ul className="boxes">{scene.topics.map((topic) => <li key={topic.name}><p>{topic.name}</p><Bar share={topic.width} /></li>)}</ul>
            </div>
          )}
        </>
      );
    case "timeline":
      return (
        <>
          <Title max={124} lines={1}>{scene.title}</Title>
          <ol className="rows">{scene.items.map((item) => <li key={item.when + item.text}><Num size={62} className="violet">{item.when}</Num><p>{item.text}</p></li>)}</ol>
        </>
      );
    case "sources":
      return (
        <>
          <Title max={170} lines={3}>{scene.title}</Title>
          <div className="labels gap">{scene.labels.map((label) => <span key={label}>{label}</span>)}</div>
          <button type="button" onClick={onClose} className="go">See the full profile</button>
        </>
      );
    case "cover":
      return (
        <>
          {kicker}
          <div className="key"><Title max={270} lines={scene.title.length > 18 ? 3 : 2} room={800} className="upper">{scene.title}</Title><p>{scene.subtitle}</p></div>
        </>
      );
    case "list":
      return (
        <>
          {kicker}
          <Title max={120} lines={1}>{scene.title}</Title>
          {scene.note && <p className="small soft">{scene.note}</p>}
          <ol className="rows">
            {scene.rows.map((row) => (
              <li key={row.label + row.detail}>
                <div className="pair">
                  <div>
                    <Num size={titleSize(row.label, 62, 790 - textWidth(row.value) * 68, 1)}>{row.dot && <Dot color={row.color} />}{row.label}</Num>
                    <p className="small soft">{!row.dot && <Dot color={row.color} />}{row.detail}</p>
                  </div>
                  <Num size={68}>{row.value}</Num>
                </div>
                <Bar share={row.width} />
              </li>
            ))}
          </ol>
        </>
      );
    // The rows of a ballot. Nothing here looks like a button to vote.
    case "ballot":
      return (
        <>
          {kicker}
          <Title max={112} lines={1}>{scene.title}</Title>
          <ol className="rows">{scene.rows.map((row) => <li key={row.number} className="ballot-row"><span className="num">{row.number}</span><div><b>{row.name}</b><p className="small soft">{row.party}</p></div></li>)}</ol>
        </>
      );
    case "quiz":
      return (
        <>
          {kicker}
          <Title max={104} lines={5}>{scene.question}</Title>
          <ul className="boxes">{scene.options.map((option) => <li key={option} className="box"><Num size={100}>{option}</Num></li>)}</ul>
          <p className="violet gap"><b>{scene.hint}</b></p>
        </>
      );
    case "points":
      return (
        <>
          {kicker}
          <Title max={124} lines={1}>{scene.title}</Title>
          <ul className="boxes">{scene.points.map((point) => <li key={point.title} className="box"><Num size={titleSize(point.title, 66, 840, 2)}>{point.title}</Num><p>{point.text}</p></li>)}</ul>
        </>
      );
    case "cta":
      return (
        <>
          {kicker}
          <Title max={210} lines={3} className="upper">{scene.title}</Title>
          <p className="gap">{scene.text}</p>
          <button type="button" onClick={onClose} className="go">Back to the page</button>
        </>
      );
  }
}
