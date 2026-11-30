
"use client";

import Link from "next/link";

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">

      <header className="border-b border-white/10 bg-slate-900 px-6 py-5">
        <h1 className="text-3xl font-extrabold">
          Campus<span className="text-yellow-400">Link</span>
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Your Campus. Our Community.
        </p>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-12">
        <h2 className="text-4xl font-bold">
          Welcome to CampusLink!
        </h2>

        <p className="mt-3 text-slate-400">
          Your campus marketplace, social network and community platform.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          <Link href="/marketplace" className="rounded-2xl border border-white/10 bg-slate-900 p-6 hover:border-yellow-400">
            <h3 className="text-xl font-bold text-yellow-400">Marketplace</h3>
            <p className="mt-2 text-slate-400">Buy and sell campus products.</p>
          </Link>

          <Link href="/communities" className="rounded-2xl border border-white/10 bg-slate-900 p-6 hover:border-yellow-400">
            <h3 className="text-xl font-bold text-yellow-400">Communities</h3>
            <p className="mt-2 text-slate-400">Connect with university groups.</p>
          </Link>

          <Link href="/news" className="rounded-2xl border border-white/10 bg-slate-900 p-6 hover:border-yellow-400">
            <h3 className="text-xl font-bold text-yellow-400">Campus News</h3>
            <p className="mt-2 text-slate-400">Stay updated with campus events.</p>
          </Link>

          <Link href="/messages" className="rounded-2xl border border-white/10 bg-slate-900 p-6 hover:border-yellow-400">
            <h3 className="text-xl font-bold text-yellow-400">Messages</h3>
            <p className="mt-2 text-slate-400">Connect with other students.</p>
          </Link>

          <Link href="/opportunities" className="rounded-2xl border border-white/10 bg-slate-900 p-6 hover:border-yellow-400">
            <h3 className="text-xl font-bold text-yellow-400">Opportunities</h3>
            <p className="mt-2 text-slate-400">Discover jobs and opportunities.</p>
          </Link>

          <Link href="/profile" className="rounded-2xl border border-white/10 bg-slate-900 p-6 hover:border-yellow-400">
            <h3 className="text-xl font-bold text-yellow-400">My Profile</h3>
            <p className="mt-2 text-slate-400">Manage your CampusLink account.</p>
          </Link>

        </div>
      </section>
    </main>
  );
}
