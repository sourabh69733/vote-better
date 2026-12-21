// What a voter calls a party, where ECI's code says nothing to them, such as AAAP or RVLTGONP.
// Each short name is printed for that party on Wikipedia's page for the state's 2022 assembly election
// ("2022 <State> Legislative Assembly election"), except where noted. Checked 2026-12-21.
// A party that is not here keeps its full name: a code is never shown on its own.
const SHORT: Record<string, string> = {
  BJP: "BJP", // Goa, Manipur, Punjab, Uttarakhand
  INC: "Congress", // Part of the party's own name, as said in prose on these pages
  AAAP: "AAP", // Goa, Punjab
  MAG: "MGP", // Goa. ECI's own name for it is Maharashtrawadi Gomantak
  RVLTGONP: "RGP", // Goa, in BOOM's 2022 Goa results table (elections.boomlive.in/elections/goa)
  GFP: "Goa Forward", // Part of the party's own name
  NPEP: "NPP", // Manipur
  "JD(U)": "JD(U)", // Manipur
  NPF: "NPF", // Manipur
  KPA: "KPA", // Manipur
  SAD: "SAD", // Punjab
  BSP: "BSP", // Uttarakhand
};

export function shortParty(code: string, fullName: string) {
  if (code === "IND") return "Independent";
  return SHORT[code] ?? fullName;
}
