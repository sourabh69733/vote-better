import { previewResponse, previewSize } from "@/lib/share/preview-image";

export const size = previewSize;
export const contentType = "image/png";
export const alt = "Vote Better";

// The link preview for every page that has none of its own.
export default function Image() {
  return previewResponse(null);
}
