import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p data-testid="not-found-text">This address does not lead to a page. Check the spelling, or start from the cities list or the home page.</p>
      <p>
        <Link href="/cities">Cities</Link>
      </p>
      <p>
        <Link href="/">Home</Link>
      </p>
    </>
  );
}
