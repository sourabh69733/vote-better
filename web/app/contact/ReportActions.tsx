"use client";

import { useSearchParams } from "next/navigation";

import { issueUrl, mailUrl, reportedPage } from "@/lib/contact";
import { CONTACT_EMAIL } from "@/lib/site";

// The ways to send a report. The page address is filled in when the reader came from a page's own link.
export function Actions({ page }: { page: string | null }) {
  const mail = mailUrl(page);
  return (
    <>
      {page && <p className="mt-4 break-words text-[15px] leading-7 text-body">Your report will start with this page&apos;s address: <strong className="text-ink">{page}</strong></p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <a href={issueUrl(page)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center rounded-full bg-brand px-5 text-sm font-bold text-white hover:bg-brand-strong">Write a report on GitHub ↗</a>
        {mail && <a href={mail} className="inline-flex min-h-11 items-center break-all text-sm font-semibold text-link underline underline-offset-4">Or email {CONTACT_EMAIL}</a>}
      </div>
    </>
  );
}

export default function ReportActions() {
  return <Actions page={reportedPage(useSearchParams().get("page"))} />;
}
