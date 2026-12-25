"use client";

import { useState } from "react";

// The phone's own share sheet where there is one, a copied link where there isn't.
export default function ShareButton({ title, text }: { title: string; text: string }) {
  const [said, setSaid] = useState("");
  const share = async () => {
    const url = location.href;
    try {
      if (navigator.share) { await navigator.share({ title, text, url }); return; }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setSaid("Link copied");
    } catch (error) {
      // Closing the share sheet is not a failure.
      if ((error as Error).name !== "AbortError") setSaid("Couldn't share. Copy the address instead.");
    }
  };
  return <><button type="button" onClick={share}>Share this seat</button><span role="status" className="self-center">{said}</span></>;
}
