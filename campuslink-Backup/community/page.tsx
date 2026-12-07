import Link from "next/link";

export default function CommunitiesPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-bg px-6 text-center text-ink">
      <h1 className="text-3xl font-black">Communities</h1>
      <p className="mt-3 max-w-sm text-sm text-muted">
        Groups for your department, hostel and interests are on the way.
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