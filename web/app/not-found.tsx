import Link from "next/link";

// Shown for any page that does not exist, or a seat, person or election the site has no record of.
export default function NotFound() {
  return (
    <div className="site site-note">
      <p className="soft">Not found</p>
      <h1>This page isn&apos;t on <span className="whitespace-nowrap">Vote Better</span>.</h1>
      <p>
        The link may be old, or the seat, person or election may not be collected yet. Search for your seat instead.
      </p>
      <form action="/seats" method="get" role="search">
        <label htmlFor="not-found-search" className="sr-only">Find a seat or a name</label>
        <input id="not-found-search" name="q" placeholder="Seat, state or name" autoComplete="off" />
        <button type="submit">Search</button>
      </form>
      <p className="go">
        <Link href="/">Home</Link>
        <Link href="/elections">Elections</Link>
        <Link href="/seats">All seats</Link>
      </p>
    </div>
  );
}
