"use client";

import { useSearchParams } from "next/navigation";

import { issueUrl, mailUrl, reportedPage } from "@/lib/contact";
import { CONTACT_EMAIL } from "@/lib/site";

// The ways to send a report. The page address is filled in when the reader came from a page's own link.
export function Actions({ page }: { page: string | null }) {
  const mail = mailUrl(page);
  return (
    <>
      {page && <p>Your report will start with this page&apos;s address: <strong>{page}</strong></p>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
        <a href={issueUrl(page)} target="_blank" rel="noopener noreferrer" className="r-btn main">Write a report on GitHub ↗</a>
        {mail && <a href={mail} className="r-back break-all">Or email {CONTACT_EMAIL}</a>}
      </div>
    </>
  );
}

export default function ReportActions() {
  return <Actions page={reportedPage(useSearchParams().get("page"))} />;
}
