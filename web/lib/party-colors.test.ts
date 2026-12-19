import assert from "node:assert/strict";
import test from "node:test";

import { NEUTRAL, partyColor } from "./party-colors";

// Each party's code, its names as ECI and the Lok Sabha write them, and other registered parties with a
// similar name, all taken from ECI's party lists and candidate portal.
const PARTIES: [code: string, names: string[], lookalikes: string[]][] = [
  ["BJP", ["Bharatiya Janata Party"], ["Bharatiya National Janata Dal", "Bhartiya Janta Dal (Integrated)"]],
  ["INC", ["Indian National Congress"], ["Ambedkar National Congress", "Indian Indira Congress (R)"]],
  ["SP", ["Samajwadi Party"], ["Pragatishil Samajwadi Party (Lohia)", "Loktantrik Samajwadi Party", "Samajwadi Janata Party (Rashtriya)", "Rashtriya Samajwadi Party (Secular)"]],
  // ECI froze the Trinamool name on 17 September 2026 and gave its two rival factions these interim names.
  // Neither is the AITC until ECI decides, so neither takes its colour.
  ["AITC", ["All India Trinamool Congress"], ["Democratic Trinamool Congress", "Mamata All India Trinamool Congress"]],
  ["DMK", ["Dravida Munnetra Kazhagam"], ["Marumalarchi Dravida Munnetra Kazhagam", "MDMK", "Anna Puratchi Thalaivar Amma Dravida Munnetra Kazhagam"]],
  ["ADMK", ["All India Anna Dravida Munnetra Kazhagam"], ["Anna Puratchi Thalaivar Amma Dravida Munnetra Kazhagam"]],
  ["TDP", ["Telugu Desam", "Telugu Desam Party"], ["Telugu Congress Party", "Tamil Telugu National Party"]],
  ["JD(U)", ["Janata Dal (United)"], ["Samajwadi Janata Dal Democratic", "Kosal Janata Dal"]],
  ["SHSUBT", ["Shiv Sena (Uddhav Balasaheb Thackrey)"], ["Akhil Bharatiya Shivsena Rashtrawadi"]],
  ["NCPSP", ["Nationalist Congress Party – Sharadchandra Pawar", "Nationalist Congress Party - Sharadchandra Pawar"], ["Nationalist Justice Party"]],
  ["SHS", ["Shiv Sena", "Shivsena"], ["Akhil Bharatiya Shivsena Rashtrawadi"]],
  ["LJPRV", ["Lok Janshakti Party(Ram Vilas)", "Lok Janshakti Party(ram Vilas)", "Lok Jan Shakti Party (Ram Vilas)"], ["Lok Jan Shakti Party", "Loktantrik Janshakti Party"]],
  ["YSRCP", ["Yuvajana Sramika Rythu Congress Party"], ["Anna YSR Congress Party"]],
  ["RJD", ["Rashtriya Janata Dal"], ["Bharatiya National Janata Dal", "Rashtriya Janata Sena"]],
  ["CPI(M)", ["Communist Party of India (Marxist)", "Communist Party Of India (marxist)"], ["Communist Party of India (Marxist-Leninist) Red Star", "Marxist Communist Party of India (United)"]],
  ["JMM", ["Jharkhand Mukti Morcha"], ["Jharkhand Mukti Morcha (Ulgulan)"]],
  ["IUML", ["Indian Union Muslim League"], ["Akhil Bharatiya Muslim League (Secular)"]],
  ["AAAP", ["Aam Aadmi Party"], ["Aam Aadmi Parivartan Party"]],
  ["BSP", ["Bahujan Samaj Party"], ["Bahujan Samaj Party (Ambedkar)", "Bharatiya Rashtriya Bahujan Samaj Vikas Party"]],
  ["CPI", ["Communist Party of India", "Communist Party Of India"], ["United Communist Party of India", "Telangana Communist Party of India", "Revolutionary Communist Party of India (Rasik Bhatt)"]],
  ["RLD", ["Rashtriya Lok Dal"], ["Lok Dal", "Akhil Bhartiya Lok Dal", "Indian National Lok Dal"]],
  ["NCP", ["Nationalist Congress Party"], ["Nationalist Justice Party"]],
  ["AIMIM", ["All India Majlis-E-Ittehadul Muslimeen", "All India Majlis-e-ittehadul Muslimeen"], ["All India Majlis-E-Inquilab-E-Millat"]],
  ["JD(S)", ["Janata Dal (Secular)"], ["Loktantrik Janata Party (Secular)", "Kosal Janata Dal"]],
  ["VCK", ["Viduthalai Chiruthaigal Katchi"], ["Viduthalai Kalam Katchi"]],
  ["JKN", ["Jammu & Kashmir National Conference", "Jammu and Kashmir National Conference"], ["Jammu & Kashmir National Panthers Party"]],
  ["JnP", ["Janasena Party"], ["Jatiya Jana Sena Party", "Bharath Dharma Jana Sena"]],
  ["CPI(ML)(L)", ["Communist Party of India (Marxist-Leninist) (Liberation)", "Communist Party of India (Marxist-Leninist) Liberation"], ["Communist Party of India (Marxist-Leninist) Red Star", "Marxist Leninist Party of India (Red Flag)"]],
];

test("a party has the same colour by code and by name", () => {
  for (const [code, names] of PARTIES) {
    assert.notEqual(partyColor(code), NEUTRAL, code);
    for (const name of names) assert.equal(partyColor(name), partyColor(code), name);
  }
});

test("a party with a similar name is grey", () => {
  for (const [, , lookalikes] of PARTIES) for (const name of lookalikes) assert.equal(partyColor(name), NEUTRAL, name);
});

test("case, spacing, punctuation and a leading The do not change which party a name means", () => {
  assert.equal(partyColor("COMMUNIST PARTY OF INDIA  (MARXIST)"), partyColor("CPI(M)"));
  assert.equal(partyColor("The Samajwadi Party"), partyColor("SP"));
  assert.equal(partyColor(" Janata Dal(United) "), partyColor("JD(U)"));
  assert.equal(partyColor("Shiv Sena (Uddhav Balasaheb Thackeray)"), partyColor("SHSUBT"));
});

test("a missing or unknown party is grey", () => {
  for (const name of [undefined, null, "", "()", "Independent", "constructor"]) assert.equal(partyColor(name), NEUTRAL, String(name));
});
