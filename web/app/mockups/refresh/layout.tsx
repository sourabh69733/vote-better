import type { Metadata } from "next";
import type { ReactNode } from "react";
import { devOnly } from "./data";
import "./refresh.css";

export const metadata: Metadata = {
  title: "Vote Better - design refresh mockups",
  description: "Three design directions for Vote Better, drawn with the published Goa 2022 results.",
  robots: { index: false, follow: false },
};

// Design mockups: keep them out of the public site. Each direction draws its own header,
// so the site's header and footer are hidden while a mockup is on screen.
export default function RefreshLayout({ children }: { children: ReactNode }) {
  devOnly();
  return (
    <>
      <style>{"body > header, body > footer { display: none; }"}</style>
      {children}
    </>
  );
}
