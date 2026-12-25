import type { CSSProperties } from "react";
import type { Scene } from "./scenes";

// Draws one scene. The pieces keep their keys from scene to scene, so the browser moves them instead of redrawing them.
export default function ScenePicture({ scene, at }: { scene: Scene; at: number }) {
  return (
    <div className="p1-scene" data-cut={scene.cut ? "" : undefined} aria-hidden="true">
      {scene.pieces.map(({ key, x, y, w, h, tone, gone, top }) => (
        <i key={key} data-tone={tone} data-gone={gone ? "" : undefined} data-top={top ? "" : undefined} style={{ "--x": x, "--y": y, "--w": w, "--h": h } as CSSProperties} />
      ))}
      {scene.labels.map((label, index) => (
        <span key={`${at}-${index}`} data-big={label.big ? "" : undefined} data-right={label.right ? "" : undefined} data-white={label.white ? "" : undefined} style={{ "--x": label.x, "--y": label.y } as CSSProperties}>
          {label.color && <b className="b-dot" style={{ background: label.color }} />}{label.text}
        </span>
      ))}
    </div>
  );
}
