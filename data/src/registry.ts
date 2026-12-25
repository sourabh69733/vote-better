import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type pg from "pg";

import { openBlobStore } from "./blob-store.js";
import { indianDay } from "./contracts.js";
import { runAllBiographyBatches, rosterIds, missingBiographyIds } from "./batch-sansad-biographies.js";
import { collectEciGe2024References, importEciGe2024 } from "./import-eci-2024.js";
import { ECI_HISTORY, importEciHistory } from "./import-eci-history.js";
import { importEciAssembly } from "./import-eci-assembly.js";
import { importRajasthanByeElections } from "./import-rajasthan-bye-elections.js";
import { ASSEMBLY_ELECTIONS, assemblyFiles } from "./normalize/eci-assembly-result.js";
import type { HistoryYear } from "./normalize/eci-history-detailed-result.js";
import { importJaipurForm21E } from "./import-jaipur.js";
import { importSansadBiography } from "./import-sansad-biography.js";
import { importSansadMembers } from "./import-sansad-members.js";
import { listCollectedBiographyIds } from "./profile-draft.js";
import { updateAllMembersFunds } from "./mplads-all-members.js";
import { collectWorks } from "./mplads-works.js";
import { AFFIDAVIT_SEATS, collectSeatAffidavits, writeWorklist } from "./eci-affidavits.js";
import { NOMINATION_TARGETS, portalFetcher, syncNominations } from "./eci-nominations.js";
import { RESULT_TARGETS, syncResults } from "./eci-results.js";
import { collectDebates } from "./sansad-debates.js";
import { collectQuestionArchive } from "./sansad-question-archive.js";
import { collectQuestions } from "./sansad-questions.js";
import { updateAllMembersQuestions } from "./sansad-all-members-archive.js";
import { updateAttendance } from "./sansad-attendance.js";
import { updateAllMembersDebates } from "./sansad-debates-all.js";
import { loadSessionPlan } from "./sansad-sessions.js";
import { CivicStore } from "./store.js";

// Every source the pipeline collects, in one place. A source not listed here is not collected.

export type ReuseStatus =
  | "open-licence"        // published under an open licence that allows reuse
  | "to-confirm"          // government publication; the site's reuse policy still needs checking
  | "under-review"        // reuse is undecided; keep output local, and skip it in the scheduled cloud job
  | "restricted";         // do not collect automatically

export interface RunContext {
  pool: pg.Pool;
  store: CivicStore;
  log: (message: string) => void;
}

export interface RunResult {
  outcome: "succeeded" | "partial" | "failed";
  items: number;
  detail: string;
}

export interface SourceDefinition {
  id: string;
  title: string;
  owner: string;
  url: string;
  format: "xls" | "xlsx" | "pdf" | "json" | "html";
  // How often to check. null means the source is a fixed archive checked only on request.
  refreshDays: number | null;
  reuse: { status: ReuseStatus; note: string };
  supplies: string[];
  // transcription: a person compares a hand transcription with its scanned document, one document at a time.
  review: "batch" | "per-fact" | "file-export" | "transcription";
  dependsOn?: string[];
  // Longest a run may take before the sync runner logs it as failed and moves on (default 90).
  timeoutMinutes?: number;
  // From the election's announcement to its last poll day, due again this long after the last completed run,
  // instead of refreshDays. It is the shortest gap: GitHub starts the scheduled job later than its cron asks.
  pollWindow?: { electionId: string; everyHours: number };
  // Due only while the election's votes are being counted and for two days after, then only when named.
  // everyHours is the shortest gap here too.
  countingWindow?: { electionId: string; everyHours: number };
  // Runs only when named: it needs people, or tools the scheduled job does not install, or its site no longer serves it.
  onRequestOnly?: boolean;
  // Writes only to ignored data/raw, which the cloud job does not keep, and is not published yet: it is due
  // on a local machine running `sync --due`, and skipped in the scheduled cloud job.
  localOnly?: boolean;
  run: (context: RunContext) => Promise<RunResult>;
}

const raw = (path: string) => fileURLToPath(new URL(`../raw/${path}`, import.meta.url));
const config = (path: string) => fileURLToPath(new URL(`../config/${path}`, import.meta.url));
const webImport = (path: string) => fileURLToPath(new URL(`../../web/records/imported/${path}`, import.meta.url));

async function questionTargets() {
  return JSON.parse(await readFile(config("sansad-question-targets.json"), "utf8"));
}

export const registry: SourceDefinition[] = [
  {
    id: "eci-ge2024-results",
    title: "Lok Sabha 2024 results: reports 33, 4, 3 and 2A",
    owner: "Election Commission of India",
    url: "https://www.eci.gov.in/general-election-to-loksabha-2024-statistical-reports",
    format: "xls",
    refreshDays: 30,
    reuse: { status: "to-confirm", note: "Official statistical reports; ECI notes its statutory forms are final." },
    supplies: ["candidate.result", "contest.number", "contest.reservation", "party.name"],
    review: "batch",
    async run({ store }) {
      const blobs = openBlobStore("eci-2024/blobs/");
      const result = await importEciGe2024(store, blobs);
      const references = await collectEciGe2024References(store, blobs);
      const failedReferences = references.filter((item) => item.status !== "succeeded");
      if (result.status !== "drafts-saved") return { outcome: "failed", items: 0, detail: `report 33: ${result.reason}` };
      return {
        outcome: failedReferences.length ? "partial" : "succeeded",
        items: result.observationIds.length,
        detail: `${result.seats} seats, ${result.observationIds.length} candidate rows; ${references.length - failedReferences.length}/${references.length} reference reports`,
      };
    },
  },
  ...([2019, 2014] as HistoryYear[]).map((year): SourceDefinition => ({
    id: `eci-ge${year}-results`,
    title: `Lok Sabha ${year} results: detailed result, winners and parties`,
    owner: "Election Commission of India",
    url: ECI_HISTORY[year].detailed,
    format: year === 2019 ? "xls" : "xlsx",
    refreshDays: null,
    reuse: { status: "to-confirm", note: "Archive download requires accepting ECI's note that statutory forms prevail; approved by the project owner." },
    supplies: ["candidate.result"],
    review: "batch",
    async run({ store }) {
      const result = await importEciHistory(store, openBlobStore(`eci-${year}/blobs/`), year);
      if (result.status !== "drafts-saved") return { outcome: "failed", items: 0, detail: result.reason };
      return {
        outcome: "succeeded", items: result.observationIds.length,
        detail: `${result.seats} seats with full results, ${result.winnerOnly} winner-only, ${result.notes} seats with small differences in ECI's own figures`,
      };
    },
  })),
  ...Object.values(ASSEMBLY_ELECTIONS).map((election): SourceDefinition => ({
    id: `eci-${election.id}-results`,
    title: `${election.state} assembly ${election.id.slice(-4)} results: detailed results, winners, voters and parties`,
    owner: "Election Commission of India",
    url: assemblyFiles(election).detailed,
    format: "xlsx",
    refreshDays: null,
    reuse: { status: "to-confirm", note: "Official statistical reports; ECI notes its statutory forms are final." },
    supplies: ["candidate.result"],
    review: "batch",
    async run({ store }) {
      const result = await importEciAssembly(store, openBlobStore(`${election.id}/blobs/`), election.id);
      if (result.status !== "drafts-saved") return { outcome: "failed", items: 0, detail: result.reason };
      return { outcome: "succeeded", items: result.observationIds.length, detail: `${result.seats} seats, ${result.observationIds.length} candidate rows; all reports agree; ${result.nameVariants} name spelling difference(s)` };
    },
  })),
  {
    id: "ceo-rajasthan-bye-election-returns",
    title: "Rajasthan assembly bye-elections since 2023: transcribed returns and result gazette",
    owner: "Chief Electoral Officer, Rajasthan",
    url: "https://election.rajasthan.gov.in/Bye_Election%20Nov2024/Form20_21D_21E.aspx",
    format: "pdf",
    refreshDays: null,
    reuse: { status: "to-confirm", note: "Statutory returns published by the CEO; scanned images, transcribed by hand." },
    supplies: ["candidate.result"],
    review: "transcription",
    async run({ store }) {
      const result = await importRajasthanByeElections(store, openBlobStore("rajasthan-bye-elections/blobs/"));
      const failed = result.documents.filter((document) => document.status !== "drafts-saved");
      return {
        outcome: failed.length === result.documents.length ? "failed" : failed.length ? "partial" : "succeeded",
        items: result.drafts,
        detail: `${result.documents.length - failed.length}/${result.documents.length} documents match their transcription; ${result.drafts} drafts${failed.length ? `; ${failed.map((d) => `${d.url}: ${d.reason}`).join("; ")}` : ""}`,
      };
    },
  },
  ...NOMINATION_TARGETS.map((target): SourceDefinition => ({
    id: `eci-nominations-${target.electionId}`,
    title: `Candidates and nominations: ${target.title}`,
    owner: "Election Commission of India",
    url: "https://affidavit.eci.gov.in/",
    format: "html",
    refreshDays: null,
    pollWindow: { electionId: target.electionId, everyHours: 3 },
    reuse: { status: "to-confirm", note: "ECI calls the portal's list tentative; the returning officer's list is final. Names, parties and status only; affidavit contents wait on decision 6." },
    supplies: ["candidacy.nomination", "candidacy.status", "candidacy.ballotNumber"],
    review: "file-export",
    timeoutMinutes: 180,
    run: ({ log }) => syncNominations(target, { blobs: openBlobStore(`eci-nominations/${target.electionId}/`), today: indianDay(), log }),
  })),
  ...RESULT_TARGETS.map((target): SourceDefinition => ({
    id: `eci-results-${target.electionId}`,
    title: `Declared results: ${target.title}`,
    owner: "Election Commission of India",
    url: "https://results.eci.gov.in/",
    format: "html",
    refreshDays: null,
    // Half an hour is the shortest gap between two reads, not how often it runs. People start most runs by hand
    // on counting day; this only keeps a run that was waiting behind another from reading it all again.
    countingWindow: { electionId: target.electionId, everyHours: 0.5 },
    reuse: { status: "to-confirm", note: "ECI shows figures as returning officers enter them; Form 20 and the statistical report are final. Leads are not published." },
    supplies: ["candidate.result", "contest.status"],
    review: "file-export",
    dependsOn: [`eci-nominations-${target.electionId}`],
    // Short, so a stuck run does not hold up the one waiting behind it for long.
    timeoutMinutes: 45,
    run: ({ log }) => syncResults(target, { blobs: openBlobStore(`eci-results/${target.electionId}/`), log }),
  })),
  {
    id: "eci-affidavits-jaipur-2024",
    title: "Candidate affidavits: Jaipur and Jaipur Rural, 2024",
    owner: "Election Commission of India",
    url: "https://affidavit.eci.gov.in/",
    format: "pdf",
    refreshDays: null,
    onRequestOnly: true,
    reuse: { status: "under-review", note: "Public record holding personal data; nothing is published until decision 6. Only the portal's typed age is saved as a draft; the scans stay in the private bucket." },
    supplies: ["filing.age"],
    review: "per-fact",
    timeoutMinutes: 180,
    async run({ store, log }) {
      const blobs = openBlobStore("eci-affidavits/");
      const results = [];
      for (const seat of AFFIDAVIT_SEATS) {
        const result = await collectSeatAffidavits(store, seat, { fetchPage: portalFetcher(), blobs, log });
        log(`worklist: ${await writeWorklist(result, seat)}`);
        results.push(result);
      }
      const scans = results.flatMap((item) => item.worklist);
      const failed = results.reduce((sum, item) => sum + item.failed.length, 0);
      return {
        outcome: !scans.length ? "failed" : failed ? "partial" : "succeeded", items: scans.length,
        detail: `${scans.length} affidavits kept, abstract found in ${scans.filter((item) => item.abstractPage).length}, ${failed} failed, ${results.reduce((sum, item) => sum + item.drafts, 0)} age drafts`,
      };
    },
  },
  {
    id: "rajasthan-form21e-jaipur",
    title: "Jaipur 2024 return of election (Form 21E)",
    owner: "Chief Electoral Officer, Rajasthan",
    url: "https://election.rajasthan.gov.in/Lok_Sabha_Election_2024/ElectionResults/Form21E/Form21E-7.pdf",
    format: "pdf",
    refreshDays: null,
    // Collected and published in October 2026. The CEO's site has since answered with an error page in place of the
    // PDF, so a scheduled run would only fail again and mark the published result stale.
    onRequestOnly: true,
    reuse: { status: "to-confirm", note: "Statutory return; transcribed by hand and checked." },
    supplies: ["candidate.name", "candidate.party", "candidate.votesPolled", "contest.total*"],
    review: "per-fact",
    async run({ store }) {
      const result = await importJaipurForm21E(store);
      if (result.status === "drafts-saved") return { outcome: "succeeded", items: result.observationIds.length, detail: "transcription matches the saved PDF" };
      return { outcome: "failed", items: 0, detail: result.reason };
    },
  },
  {
    id: "sansad-ls-members",
    title: "Sitting Lok Sabha members",
    owner: "Parliament of India, Digital Sansad",
    url: "https://sansad.in/ls/members",
    format: "json",
    refreshDays: 1,
    reuse: { status: "under-review", note: "Reuse decision pending; keep exports local." },
    supplies: ["person.name", "office.seat", "office.party", "office.status"],
    review: "per-fact",
    async run({ store }) {
      const result = await importSansadMembers(store);
      if (result.status === "drafts-saved") return { outcome: "succeeded", items: result.members, detail: `${result.members} members on ${result.pages} pages` };
      return { outcome: "failed", items: 0, detail: result.reason };
    },
  },
  {
    id: "sansad-ls-biographies",
    title: "Lok Sabha member biographies",
    owner: "Parliament of India, Digital Sansad",
    url: "https://sansad.in/ls/members",
    format: "json",
    refreshDays: 7,
    reuse: { status: "under-review", note: "Reuse decision pending; keep exports local." },
    supplies: ["person.birthDate", "person.educationStatement", "person.profession", "office.positionsHeld", "person.socialProfile"],
    review: "per-fact",
    dependsOn: ["sansad-ls-members"],
    timeoutMinutes: 300,
    async run({ pool, store, log }) {
      const ids = await rosterIds(pool);
      const pending = missingBiographyIds(ids, await listCollectedBiographyIds(pool));
      if (!pending.length) return { outcome: "succeeded", items: 0, detail: `all ${ids.length} biographies already collected` };
      const blobStore = openBlobStore("sansad-biography");
      const result = await runAllBiographyBatches(pending, {
        limit: 25, collect: (memberId) => importSansadBiography(store, memberId, { blobStore }),
        onBatch: (batch) => log(`biographies: ${batch.saved} saved, ${batch.remaining} remaining`),
      });
      return { outcome: result.failed ? "partial" : "succeeded", items: result.saved, detail: `${result.saved} saved, ${result.failed} failed of ${pending.length} missing` };
    },
  },
  {
    id: "sansad-ls-questions",
    title: "Lok Sabha questions for tracked members",
    owner: "Parliament of India, Digital Sansad",
    url: "https://sansad.in/ls/questions/questions-and-answers",
    format: "json",
    refreshDays: 7,
    reuse: { status: "under-review", note: "Reuse decision pending." },
    supplies: ["activity.question"],
    review: "file-export",
    timeoutMinutes: 180,
    async run() {
      // Sessions that have begun come from Digital Sansad; one sitting now or just ended is fetched again.
      const plan = await loadSessionPlan();
      const targets = await questionTargets();
      for (const session of plan.refresh) await collectQuestions(session, raw(`sansad-questions/ls18-s${session}/publication.json`), targets);
      const archive = await collectQuestionArchive(plan.held, webImport("lok-sabha-18-question-archive.json"), targets, true);
      const questions = archive.sessions.reduce((sum, session) => sum + session.members.reduce((count, member) => count + member.questions.length, 0), 0);
      return { outcome: "succeeded", items: questions, detail: `${archive.sessions.length} sessions, ${questions} questions` };
    },
  },
  {
    id: "sansad-ls-debates",
    title: "Lok Sabha debate records for tracked members",
    owner: "Parliament of India, Digital Sansad",
    url: "https://sansad.in/ls/debates",
    format: "json",
    refreshDays: 7,
    reuse: { status: "under-review", note: "Reuse decision pending." },
    supplies: ["activity.debate"],
    review: "file-export",
    async run() {
      const publication = await collectDebates(webImport("lok-sabha-18-debates.json"), await questionTargets());
      const records = publication.members.reduce((sum, member) => sum + member.totalRecords, 0);
      return { outcome: "succeeded", items: records, detail: `${publication.members.length} members, ${records} records` };
    },
  },
  {
    id: "sansad-ls-questions-all",
    title: "Lok Sabha questions for every sitting member (local only)",
    owner: "Parliament of India, Digital Sansad",
    url: "https://sansad.in/ls/questions/questions-and-answers",
    format: "json",
    refreshDays: 7,
    reuse: { status: "under-review", note: "Kept in data/raw and not published until the Digital Sansad reuse decision (decision 5)." },
    supplies: ["activity.question"],
    review: "file-export",
    localOnly: true,
    timeoutMinutes: 120,
    async run() {
      const { archive, questions } = await updateAllMembersQuestions(await loadSessionPlan(), await questionTargets());
      return { outcome: "succeeded", items: questions, detail: `${archive.sessions.length} sessions, ${questions} member-question listings` };
    },
  },
  {
    id: "sansad-ls-attendance",
    title: "Lok Sabha attendance for every sitting member (local only)",
    owner: "Parliament of India, Digital Sansad",
    url: "https://sansad.in/ls/members",
    format: "json",
    refreshDays: 7,
    reuse: { status: "under-review", note: "Kept in data/raw and not published until the Digital Sansad reuse decision (decision 5)." },
    supplies: ["activity.attendance"],
    review: "file-export",
    localOnly: true,
    timeoutMinutes: 120,
    async run() {
      const archive = await updateAttendance(await loadSessionPlan());
      const records = archive.sessions.reduce((sum, session) => sum + Object.keys(session.members).length, 0);
      return { outcome: "succeeded", items: records, detail: `${archive.sessions.length} sessions, ${records} member records` };
    },
  },
  {
    id: "sansad-ls-debates-all",
    title: "Lok Sabha debate records for every sitting member (local only)",
    owner: "Parliament of India, Digital Sansad",
    url: "https://sansad.in/ls/debates",
    format: "json",
    refreshDays: 7,
    reuse: { status: "under-review", note: "Kept in data/raw and not published until the Digital Sansad reuse decision (decision 5)." },
    supplies: ["activity.debate"],
    review: "file-export",
    localOnly: true,
    timeoutMinutes: 120,
    async run() {
      // Each member's first page is checked again; a member whose total changed is fetched again in full.
      const { archive, excluded, fetched } = await updateAllMembersDebates({ recheck: true });
      const records = archive.members.reduce((sum, member) => sum + member.totalRecords, 0);
      return { outcome: excluded.length ? "partial" : "succeeded", items: records, detail: `${archive.members.length} members, ${records} records, ${fetched} pages fetched${excluded.length ? `, ${excluded.length} members left out` : ""}` };
    },
  },
  {
    id: "mospi-mplads-works",
    title: "MP Local Area Development Scheme works for tracked members",
    owner: "Ministry of Statistics and Programme Implementation, eSAKSHI",
    url: "https://mplads.mospi.gov.in/digigov/dashboard.html",
    format: "json",
    refreshDays: 7,
    reuse: { status: "to-confirm", note: "Content owned by MoSPI; its reuse policy is not linked from the dashboard and still needs checking." },
    supplies: ["outcome.fundWork"],
    review: "file-export",
    async run() {
      const targets = JSON.parse(await readFile(config("mplads-targets.json"), "utf8"));
      const publication = await collectWorks(targets, webImport("mplads-works.json"), raw("mplads"));
      const works = publication.members.reduce((sum, member) => sum + member.works.length, 0);
      return { outcome: "succeeded", items: works, detail: `${publication.members.length} members, ${works} works` };
    },
  },
  {
    id: "mospi-mplads-works-all",
    title: "MP Local Area Development Scheme works for every Lok Sabha seat (local only)",
    owner: "Ministry of Statistics and Programme Implementation, eSAKSHI",
    url: "https://mplads.mospi.gov.in/digigov/dashboard.html",
    format: "json",
    refreshDays: 7,
    reuse: { status: "to-confirm", note: "Kept in data/raw and not published until MoSPI's reuse terms are confirmed (decision 10)." },
    supplies: ["outcome.fundWork"],
    review: "file-export",
    localOnly: true,
    timeoutMinutes: 180,
    async run() {
      const { archive, excluded, fetched, seats } = await updateAllMembersFunds();
      const works = archive.members.reduce((sum, member) => sum + member.works.length, 0);
      return { outcome: excluded.length ? "partial" : "succeeded", items: works, detail: `${archive.members.length} of ${seats} seats, ${works} works, ${fetched} seats fetched${excluded.length ? `, ${excluded.length} seats left out` : ""}` };
    },
  },
];

export function validateRegistry(sources: readonly SourceDefinition[] = registry): void {
  const ids = new Set<string>();
  for (const source of sources) {
    if (!/^[a-z0-9-]+$/.test(source.id)) throw new Error(`invalid source id ${source.id}`);
    if (ids.has(source.id)) throw new Error(`duplicate source ${source.id}`);
    ids.add(source.id);
    if (!source.url.startsWith("https://")) throw new Error(`${source.id} needs an HTTPS URL`);
    if (source.refreshDays !== null && !(source.refreshDays > 0)) throw new Error(`${source.id} has an invalid refresh interval`);
    if (source.timeoutMinutes !== undefined && !(source.timeoutMinutes > 0)) throw new Error(`${source.id} has an invalid timeout`);
    if (source.pollWindow && !(source.pollWindow.everyHours > 0)) throw new Error(`${source.id} has an invalid poll window interval`);
    if (source.countingWindow && !(source.countingWindow.everyHours > 0)) throw new Error(`${source.id} has an invalid counting window interval`);
    if (source.reuse.status === "restricted") throw new Error(`${source.id} is restricted and must not be collected automatically`);
    if (!source.supplies.length) throw new Error(`${source.id} must declare the fields it supplies`);
  }
  for (const source of sources) {
    for (const dependency of source.dependsOn ?? []) if (!ids.has(dependency)) throw new Error(`${source.id} depends on unknown ${dependency}`);
  }
}
