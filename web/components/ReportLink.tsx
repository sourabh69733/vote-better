"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";

const never = () => () => {};

// Opens the contact page with this page's address filled in. The address is added in the browser: the saved
// HTML has the plain link, so search engines do not find a new contact page for every seat.
export default function ReportLink({ children, className }: { children: ReactNode; className?: string }) {
  const pathname = usePathname();
  const page = useSyncExternalStore(never, () => pathname, () => null);
  const known = page && page !== "/" && page !== "/contact";
  return <Link href={known ? `/contact?page=${encodeURIComponent(page)}` : "/contact"} prefetch={false} className={className}>{children}</Link>;
}
