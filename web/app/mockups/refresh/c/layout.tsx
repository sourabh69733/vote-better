import { Bricolage_Grotesque, Unbounded } from "next/font/google";
import type { ReactNode } from "react";
import "./c.css";

// Direction C, "Stories": every page is a deck of full-screen cards. One extra face for the huge type.
const loud = Unbounded({ subsets: ["latin"], variable: "--rfc-loud" });
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", axes: ["opsz"], preload: false });

export default function DirectionC({ children }: { children: ReactNode }) {
  return <div className={`rfc ${loud.variable} ${display.variable}`}>{children}</div>;
}
