import Link from "next/link";

export default function MissingReport() {
  return (
    <main className="container py-10">
      <h1 className="mb-3 text-3xl font-bold">Report not found</h1>
      <p className="mb-4">Check the link or create a new estimate.</p>
      <Link href="/" className="result-link">Back to worksheet</Link>
    </main>
  );
}
