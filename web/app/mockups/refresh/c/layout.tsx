import { Unbounded } from "next/font/google";
import type { ReactNode } from "react";
import "./c.css";

// Direction C, "Stories": every page is a deck of full-screen cards. One extra face for the huge type.
const loud = Unbounded({ subsets: ["latin"], variable: "--rfc-loud" });

export default function DirectionC({ children }: { children: ReactNode }) {
  return <div className={`rfc ${loud.variable}`}>{children}</div>;
}
