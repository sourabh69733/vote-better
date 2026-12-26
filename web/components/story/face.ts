import { Archivo } from "next/font/google";

// The Ballot pages' title face, for a story opened on a page that doesn't have it, such as a profile. Loaded on its own
// and never with the page: next/font would otherwise make every profile fetch it before anyone plays a story.
export const face = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--ballot-head", preload: false });
