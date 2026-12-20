// What a voter calls a party, where the official code says nothing to them. Codes are ECI's, from the Goa 2022 report.
// AAP and MGP are printed for these parties on Wikipedia's page for the 2022 Goa election, and AAP and RGP in BOOM's
// results table (elections.boomlive.in/elections/goa). "Congress" and "Goa Forward" are parts of the parties' own names.
// Checked 2026-12-21. A party that is not here keeps its full name.
const SHORT: Record<string, string> = { BJP: "BJP", INC: "Congress", AAAP: "AAP", MAG: "MGP", GFP: "Goa Forward", RVLTGONP: "RGP" };

export const shortParty = (code: string, fullName: string) => SHORT[code] ?? fullName;
