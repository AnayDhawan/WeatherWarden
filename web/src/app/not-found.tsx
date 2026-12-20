import Link from "next/link";
import Placeholder from "./_ww/Placeholder";

export default function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <Placeholder />
      <p>
        <Link href="/">Home</Link>
      </p>
    </>
  );
}
