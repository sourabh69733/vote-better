// Colours commonly used for parties in Indian election coverage. They identify
// a party at a glance; they are not party branding. Unknown parties are grey.
const byCode: Record<string, string> = {
  BJP: "#f2780c", INC: "#1c9ad6", SP: "#d7261e", AITC: "#1f9d55", DMK: "#c1121f", ADMK: "#00843d", TDP: "#e0b400",
  "JD(U)": "#0e7c3a", SHSUBT: "#e4572e", NCPSP: "#0f8b8d", SHS: "#f08a24", LJPRV: "#6d3fa0",
  YSRCP: "#1565c0", RJD: "#2e7d32", "CPI(M)": "#b71c1c", JMM: "#1b5e20", IUML: "#00695c",
  AAAP: "#0277bd", JnP: "#c62828", "CPI(ML)(L)": "#8e1b1b", JKN: "#b23a48", "JD(S)": "#388e3c",
  VCK: "#283593", CPI: "#d32f2f", RLD: "#43a047", BSP: "#1e3a8a", NCP: "#00838f", AIMIM: "#2e7d32",
};

// Full names as ECI and the Lok Sabha write them. Many registered parties have a bigger party's name inside
// their own, so only the whole name counts.
const names: Record<string, string[]> = {
  BJP: ["Bharatiya Janata Party"], INC: ["Indian National Congress"], SP: ["Samajwadi Party"],
  AITC: ["All India Trinamool Congress"], DMK: ["Dravida Munnetra Kazhagam"], ADMK: ["All India Anna Dravida Munnetra Kazhagam"],
  TDP: ["Telugu Desam", "Telugu Desam Party"], "JD(U)": ["Janata Dal (United)"],
  SHSUBT: ["Shiv Sena (Uddhav Balasaheb Thackrey)", "Shiv Sena (Uddhav Balasaheb Thackeray)"],
  NCPSP: ["Nationalist Congress Party - Sharadchandra Pawar"], SHS: ["Shiv Sena"], LJPRV: ["Lok Janshakti Party (Ram Vilas)"],
  YSRCP: ["Yuvajana Sramika Rythu Congress Party"], RJD: ["Rashtriya Janata Dal"], "CPI(M)": ["Communist Party of India (Marxist)"],
  JMM: ["Jharkhand Mukti Morcha"], IUML: ["Indian Union Muslim League"], AAAP: ["Aam Aadmi Party"],
  BSP: ["Bahujan Samaj Party"], CPI: ["Communist Party of India"],
  RLD: ["Rashtriya Lok Dal"], NCP: ["Nationalist Congress Party"], AIMIM: ["All India Majlis-e-Ittehadul Muslimeen"],
  "JD(S)": ["Janata Dal (Secular)"], VCK: ["Viduthalai Chiruthaigal Katchi"], JnP: ["Janasena Party"],
  JKN: ["Jammu & Kashmir National Conference", "Jammu and Kashmir National Conference"],
  "CPI(ML)(L)": ["Communist Party of India (Marxist-Leninist) (Liberation)"],
};

// Sources differ in case, spacing, dashes and brackets: "Shivsena", "Lok Janshakti Party(ram Vilas)".
export const plain = (name: string) => name.toLowerCase().replace(/^\s*the\s+/, "").replace(/[^\p{L}\p{M}\p{N}]/gu, "");

const colors = new Map(Object.entries(byCode));
const byName = new Map(Object.entries(names).flatMap(([code, list]) => list.map((name) => [plain(name), byCode[code]] as const)));

export const NEUTRAL = "#7d8a80";

export function partyColor(codeOrName: string | undefined | null) {
  if (!codeOrName) return NEUTRAL;
  return colors.get(codeOrName) ?? byName.get(plain(codeOrName)) ?? NEUTRAL;
}
