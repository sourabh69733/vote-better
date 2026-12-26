"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// The main sections. On a wide screen they sit in a row; on a phone they open from a Menu button, so no
// link is cut off. The menu is a <details>, so it also opens without JavaScript. The current section is marked.
export default function SiteNav({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      const open = menu.current;
      if (event.key !== "Escape" || !open?.open) return;
      if (open.contains(document.activeElement)) open.querySelector("summary")?.focus();
      open.open = false;
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, []);

  const items = links.map(({ href, label }) => (
    <li key={href}>
      <Link href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}
        onClick={() => { if (menu.current) menu.current.open = false; }}>
        {label}
      </Link>
    </li>
  ));

  return (
    <>
      <nav aria-label="Main" className="site-row"><ul>{items}</ul></nav>
      <nav aria-label="Main" className="site-menu">
        {/* The key closes the menu when the page changes another way, such as with Back. */}
        <details key={pathname} ref={menu}>
          <summary>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
              <path className="bars" d="M2 5h16M2 10h16M2 15h16" /><path className="close" d="M4 4l12 12M16 4L4 16" />
            </svg>
            Menu
          </summary>
          <ul>{items}</ul>
        </details>
      </nav>
    </>
  );
}
