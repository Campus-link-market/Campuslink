import Link from "next/link";

export default function OpportunitiesPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-bg px-6 text-center text-ink">
      <h1 className="text-3xl font-black">Opportunities</h1>
      <p className="mt-3 max-w-sm text-sm text-muted">
        Internships, scholarships and gigs for students are on the way.
      </p>
      <Link
        href="/dashboard"
        className="mt-8 rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-black text-black transition hover:bg-amber-300"
      >
        Back to dashboard
      </Link>
    </main>
  );
}