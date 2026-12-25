import type { Metadata } from "next";
import type { ReactNode } from "react";
import { devOnly } from "./data";
import "./phase1.css";

export const metadata: Metadata = {
  title: "Vote Better - phase 1 prototypes",
  description: "Five ways to show an election result, drawn with published results.",
  robots: { index: false, follow: false },
};

// Prototypes to look at and compare. The site's own header and footer are hidden while one is on screen.
export default function Phase1Layout({ children }: { children: ReactNode }) {
  devOnly();
  return (
    <>
      <style>{"body > header, body > footer { display: none; }"}</style>
      {children}
    </>
  );
}
