// The seat screen's words in English and Hindi, so one screen can be judged with real Devanagari.
// The Hindi is a draft: it has not been read by a fluent reader yet. Names of people, parties and places stay as ECI
// wrote them in English, because this site has no checked Hindi spelling for them.
export type Lang = "en" | "hi";

const tail = (n: number) => (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th");
const HINDI_ORDINAL: Record<number, string> = { 1: "पहले", 2: "दूसरे", 3: "तीसरे", 4: "चौथे", 6: "छठे" };
const num = (value: number) => value.toLocaleString("en-IN");

const en = {
  allSeats: "All Goa seats", otherLanguage: "हिन्दी में देखें",
  kicker: (seat: number, area: string) => `Goa assembly seat ${seat} · ${area}`,
  notYet: "2027 candidates are not announced yet.",
  notYetMore: "They will be listed here in ballot order, with the same details for each.",
  again: (date: string) => `This seat voted again in a bye-election, counted on ${date}.`,
  againMore: "The MLA may have changed. That result is not on this site yet.",
  result: "Who won in 2022", slip: "Result slip", notOfficial: "Vote Better · not official", slipPlace: (seat: number) => `Goa assembly 2022, seat ${seat}`,
  winner: "Winner", margin: "Won by", votes: (value: number) => `${num(value)} ${value === 1 ? "vote" : "votes"}`,
  rank: (rank: number, total: number) => (rank === 1 ? `The closest of Goa's ${total} seats` : rank === total ? `The widest win of Goa's ${total} seats` : `${rank}${tail(rank)} closest of Goa's ${total} seats`),
  turnout: "Turnout", turnoutOf: (polled: number, electors: number) => `${num(polled)} of ${num(electors)} people on the voter list`,
  second: "Second", source: "Source", calculated: "Margin and turnout are worked out from ECI's figures.",
  share: "Share this slip", shareNote: "The same slip as a story image, 9:16.", shareLabel: (name: string) => `Story image: the result slip for ${name}`,
  gapTitle: "Who didn't vote in 2022", gapPeople: "people on the voter list didn't vote", gapDecided: "votes decided the seat",
  dot: (scale: number) => (scale === 1 ? "One dot is one person." : `One dot is about ${num(scale)} people.`),
  dotLit: "All the dots are people who didn't vote. As many as the winning margin are violet.",
  dotBeyond: "Filled dots are people who didn't vote. Empty ones are the rest of the winning margin, which was the bigger number here.",
  listNote: "Voter lists can include people who have died or moved away.",
  stood: "Everyone who stood in 2022", stoodNote: (byVotes: boolean) => `${byVotes ? "Most votes first. These are not ballot numbers." : "In A to Z order. These are not ballot numbers."} Tap a name for the details.`,
  order: "Order", byVotes: "Most votes", byName: "A to Z",
  votesWord: "votes", votesLabel: "Votes", shareLabelShort: "Share of valid votes", post: "Votes by post", age: "Age in 2022", symbol: "Symbol", assets: "Declared assets and cases",
  notCollected: "Not collected yet", notInRecord: "Not in the record", independent: "Independent", nota: "None of the above (NOTA)", row: (locator: string) => locator.toLowerCase(),
  names: "",
};

const hi: typeof en = {
  allSeats: "गोवा की सभी सीटें", otherLanguage: "See in English",
  kicker: (seat, area) => `गोवा विधानसभा सीट ${seat} · ${area}`,
  notYet: "2027 के उम्मीदवार अभी घोषित नहीं हुए हैं।",
  notYetMore: "उनकी सूची यहाँ मतपत्र के क्रम में आएगी, हर उम्मीदवार की एक जैसी जानकारी के साथ।",
  again: (date) => `इस सीट पर 2022 के बाद उपचुनाव हो चुका है। गिनती ${date} को हुई।`,
  againMore: "इसलिए विधायक बदल चुके हो सकते हैं। वह नतीजा अभी इस साइट पर नहीं है।",
  result: "2022 में कौन जीता", slip: "नतीजे की पर्ची", notOfficial: "Vote Better · सरकारी नहीं", slipPlace: (seat) => `गोवा विधानसभा 2022, सीट ${seat}`,
  winner: "विजेता", margin: "जीत का अंतर", votes: (value) => `${num(value)} वोट`,
  rank: (rank, total) => (rank === total ? `गोवा की ${total} सीटों में सबसे बड़ा अंतर` : `सबसे कम अंतर वाली सीटों में ${HINDI_ORDINAL[rank] ?? `${rank}वें`} स्थान पर, कुल ${total} सीटें`),
  turnout: "मतदान", turnoutOf: (polled, electors) => `मतदाता सूची के ${num(electors)} लोगों में से ${num(polled)} ने वोट दिया`,
  second: "दूसरे स्थान पर", source: "स्रोत", calculated: "जीत का अंतर और मतदान प्रतिशत चुनाव आयोग के आँकड़ों से निकाले गए हैं।",
  share: "यह पर्ची साझा करें", shareNote: "यही पर्ची स्टोरी के आकार में, 9:16।", shareLabel: (name) => `स्टोरी चित्र: ${name} के नतीजे की पर्ची`,
  gapTitle: "2022 में किसने वोट नहीं दिया", gapPeople: "लोगों ने वोट नहीं दिया, जिनके नाम मतदाता सूची में थे", gapDecided: "वोटों से सीट का फ़ैसला हुआ",
  dot: (scale) => (scale === 1 ? "एक बिंदु एक व्यक्ति है।" : `एक बिंदु लगभग ${num(scale)} लोग हैं।`),
  dotLit: "सभी बिंदु वे लोग हैं जिन्होंने वोट नहीं दिया। जीत के अंतर जितने बिंदु बैंगनी हैं।",
  dotBeyond: "भरे हुए बिंदु वे लोग हैं जिन्होंने वोट नहीं दिया। खाली बिंदु जीत के अंतर का बाकी हिस्सा हैं, जो यहाँ ज़्यादा बड़ी संख्या थी।",
  listNote: "मतदाता सूची में ऐसे लोग भी हो सकते हैं जिनकी मृत्यु हो चुकी है या जो कहीं और रहने चले गए हैं।",
  stood: "2022 में कौन-कौन खड़ा था", stoodNote: (byVotes) => `${byVotes ? "सबसे ज़्यादा वोट वाले पहले।" : "नाम के अंग्रेज़ी क्रम में।"} ये मतपत्र के नंबर नहीं हैं। पूरी जानकारी के लिए नाम दबाएँ।`,
  order: "क्रम", byVotes: "ज़्यादा वोट", byName: "नाम से",
  votesWord: "वोट", votesLabel: "वोट", shareLabelShort: "वैध वोटों में हिस्सा", post: "डाक से मिले वोट", age: "2022 में उम्र", symbol: "चुनाव चिह्न", assets: "घोषित संपत्ति और मुकदमे",
  notCollected: "अभी इकट्ठा नहीं किए गए", notInRecord: "रिकॉर्ड में नहीं", independent: "निर्दलीय", nota: "इनमें से कोई नहीं (NOTA)", row: (locator) => locator.replace(/^Worksheet, row /, "वर्कशीट, पंक्ति "),
  names: "लोगों, पार्टियों और जगहों के नाम चुनाव आयोग के अंग्रेज़ी रिकॉर्ड के अनुसार हैं।",
};

export const words: Record<Lang, typeof en> = { en, hi };
