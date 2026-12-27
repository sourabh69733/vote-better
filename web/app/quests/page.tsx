import type { Metadata } from "next";

import QuestBoard from "@/components/quests/QuestBoard";
import { Head, Reading } from "@/components/reading/Reading";
import { mainAddress } from "@/lib/site";
import "./quests.css";

export const metadata: Metadata = {
  title: "Quests | Vote Better",
  alternates: mainAddress("/quests"),
  description: "Five small things to know before you vote: who represents you, how your seat voted, and how to check a fact yourself.",
};

export default function QuestsPage() {
  return (
    <Reading>
      <Head kicker="Quests" title="Five things to know before you vote">
        <p className="r-lead">Each takes a minute. Finish them and you will know who represents you, how your seat voted, and how to check any fact yourself.</p>
      </Head>
      <QuestBoard />
    </Reading>
  );
}
