import { ImageResponse } from "next/og";

import type { Preview } from "./previews";
import { loadFonts, PREVIEW, PreviewImage } from "./render";

export const previewSize = PREVIEW;

export async function previewResponse(preview: Preview | null) {
  return new ImageResponse(
    <PreviewImage {...(preview ?? { kicker: "INDIA'S ELECTIONS", title: "Know who represents you", line: "Who won your seat, by how many votes, and everyone who stood." })} />,
    { ...PREVIEW, fonts: await loadFonts() },
  );
}
