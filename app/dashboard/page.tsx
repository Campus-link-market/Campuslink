"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import SiteHeader from "@/components/site-header";

type Student = {
  name: string;
  email: string;
  university: string;
  accountType: string;
};

const quickLinks = [
  {
    title: "Social Feed",
    description: "See what's happening around campuses.",
    href: "/socialfeed",
    icon: "◉",
  },
  {
    title: "Marketplace",
    description: "Discover products and campus vendors.",
    href: "/marketplace",
    icon: "▣",
  },
  {
    title: "My Market Space",
    description: "Manage your vendor profile and products.",
    href: "/vendor-profile",
    icon: "❖",
  },
  {
    title: "Communities",
    description: "Connect with students and campus groups.",
    href: "/community",
    icon: "♧",
  },
  {
    title: "Messages",
    description: "Chat and stay connected with students.",
    href: "/messages",
    icon: "✉",
  },
  {
    title: "Opportunities",
    description: "Explore scholarships, jobs and internships.",
    href: "/opportunities",
    icon: "◇",
  },
  {
    title: "My Profile",
    description: "View and manage your student profile.",
    href: "/profile",
    icon: "◎",
  },
];

export default function DashboardPage() {
  const router = useRouter();

  const [student, setStudent] = useState<Student>({
    name: "Student",
    email: "",
    university: "University not specified",
    accountType: "buyer",
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      const { data, error } = await supabase.auth.getUser();

      if (!active) return;

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      const user = data.user;
      const metadata = user.user_metadata || {};

      setStudent({
        name:
          metadata.full_name ||
          metadata.name ||
          metadata.display_name ||
          user.email?.split("@")[0] ||
          "Student",

        email: user.email || "",

        university:
          metadata.university ||
          metadata.institution ||
          "University not specified",

        accountType: metadata.account_type || "buyer",
      });

      setLoading(false);
    }

    void loadDashboard();

    return () => {
      active = false;
    };
  }, [router]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg text-ink">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-line border-t-amber-500" />
          <p className="text-sm font-semibold text-muted">
            Preparing your CampusLink dashboard...
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-ink">
      <SiteHeader />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* WELCOME SECTION */}
        <section className="relative overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-sm sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl" />

          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex rounded-full border border-amber-500/30 bg-amber-400/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-amber-600">
              Your CampusLink space
            </span>

            <h1 className="mt-6 text-3xl font-black tracking-tight sm:text-5xl">
              Welcome back,{" "}
              <span className="text-amber-500">{student.name}</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-7 text-muted sm:text-base">
              Your campus world, all in one place. Connect with students,
              discover opportunities, explore businesses and become part of
              something bigger.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/socialfeed"
                className="rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-black text-black transition hover:bg-amber-300"
              >
                Explore Campus Feed
              </Link>

              <Link
                href="/marketplace"
                className="rounded-xl border border-line bg-surface-2 px-6 py-3.5 text-sm font-bold text-ink transition hover:border-amber-500"
              >
                Visit Marketplace
              </Link>
            </div>
          </div>
        </section>

        {/* STUDENT INFORMATION */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/15 text-xl text-amber-600">
                ◎
              </div>

              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Your account
                </p>
                <p className="mt-1 truncate font-bold text-ink">
                  {student.name}
                </p>
                <p className="mt-1 truncate text-xs text-muted">
                  {student.email}
                </p>
              </div>
            </div>

            <div className="mt-5 border-t border-line pt-4">
              <p className="text-xs text-muted">Account type</p>
              <p className="mt-1 text-sm font-bold capitalize text-ink">
                {student.accountType}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-500/10 text-xl text-green-600">
                ♧
              </div>

              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Your institution
                </p>
                <p className="mt-1 font-bold text-ink">
                  {student.university}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Your campus connection starts here.
                </p>
              </div>
            </div>

            <div className="mt-5 border-t border-line pt-4">
              <Link
                href="/profile"
                className="text-sm font-bold text-amber-600 transition hover:text-amber-500"
              >
                View your profile →
              </Link>
            </div>
          </div>
        </section>

        {/* QUICK ACCESS */}
        <section className="mt-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[2px] text-amber-600">
                Explore CampusLink
              </p>
              <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
                Your quick access
              </h2>
              <p className="mt-2 text-sm text-muted">
                Everything you need to make the most of campus life.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {quickLinks.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group rounded-2xl border border-line bg-surface p-5 transition duration-200 hover:-translate-y-1 hover:border-amber-500/60 hover:shadow-lg"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/15 text-2xl text-amber-600 transition group-hover:bg-amber-400 group-hover:text-black">
                    {item.icon}
                  </div>

                  <span className="text-lg text-muted transition group-hover:translate-x-1 group-hover:text-amber-500">
                    →
                  </span>
                </div>

                <h3 className="mt-5 text-lg font-black text-ink">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-muted">
                  {item.description}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* BRAND FOOTER */}
        <footer className="mt-16 border-t border-line py-8 text-center">
          <h3 className="text-lg font-black tracking-tight">
            Campus<span className="text-amber-500">Link</span>
          </h3>

          <p className="mt-2 text-xs font-bold tracking-[2px] text-muted">
            CONNECT. DISCOVER. TRADE. BELONG.
          </p>

          <p className="mt-4 text-xs text-muted">
            Built to connect students and campus communities across Nigeria.
          </p>
        </footer>
      </main>
    </div>
  );
}