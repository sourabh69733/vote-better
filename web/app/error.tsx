"use client"; // Error boundaries must be Client Components.

import Link from "next/link";
import { useEffect } from "react";

// Shown when a page fails while loading. The error is logged for the host's logs, not shown to the reader.
export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="site site-note">
      <p className="soft">Something went wrong</p>
      <h1>This page didn&apos;t load.</h1>
      <p>
        It is our fault, not yours. Try again; if it keeps happening, the page may be broken for now.
        {error.digest ? <span className="soft mt-2 block">Reference: {error.digest}</span> : null}
      </p>
      <div className="go">
        <button type="button" onClick={() => retry()}>Try again</button>
        <Link href="/">Go home</Link>
      </div>
    </div>
  );
}
