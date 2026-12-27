import RightsCitation from "./RightsCitation";

const points = [
  { title: "At arrest", text: "Grounds, officer identification, arrest memorandum and nominated-person notification.", references: ["bnss-36", "bnss-47"] },
  { title: "Soon after arrest", text: "Medical examination, injury record and a copy for the person or nominee.", references: ["bnss-53"] },
  { title: "Ordinary 24-hour limit", text: "Production before a magistrate, excluding necessary journey time. Further custody needs judicial authority.", references: ["constitution-22", "bnss-58"] },
  { title: "Court and bail", text: "The applicable law and court orders determine further custody or release. Release is not automatic at 24 hours.", references: ["bnss-58", "bnss-478", "bnss-480"] },
];

export default function RightsCustodyTimeline() {
  return <section aria-labelledby="custody-heading" className="g-part">
    <h2 id="custody-heading" className="r-h2">How the ordinary custody timeline works</h2>
    <p className="mt-2 max-w-[40rem]">Timing and court oversight are different from a guarantee of release.</p>
    <ol className="r-steps mt-5">
      {points.map((point, index) => <li key={point.title}>
        <span className="r-num">{index + 1}</span>
        <div className="min-w-0">
          <h3 className="r-h3 pt-1">{point.title}</h3>
          <p className="max-w-[40rem]">{point.text}</p>
          <RightsCitation ids={point.references} />
        </div>
      </li>)}
    </ol>
    <div className="r-warn mt-2">
      <p><strong>Different custody routes:</strong> Article 22(3) excludes enemy aliens and detention under a preventive-detention law from clauses (1)-(2). BNSS section 170 preventive arrest has its own 24-hour limit, subject to further detention authorised by another legal provision.</p>
      <RightsCitation ids={["constitution-22", "bnss-170"]} />
    </div>
  </section>;
}
