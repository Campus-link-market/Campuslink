"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Student = {
  name: string;
  email: string;
  university: string;
};

const menuItems = [
  { name: "Dashboard", href: "/dashboard", icon: "⌂" },
  { name: "My Social Feed", href: "/socialfeed", icon: "◉" },
  { name: "Marketplace", href: "/marketplace", icon: "▣" },
  { name: "Communities", href: "/communities", icon: "♧" },
  { name: "Messages", href: "/messages", icon: "✉" },
  { name: "Opportunities", href: "/opportunities", icon: "◇" },
  { name: "My Profile", href: "/profile", icon: "◎" },
];

const quickLinks = [
  {
    title: "Social Feed",
    description: "Connect with students and discover campus updates.",
    href: "/socialfeed",
    icon: "◉",
  },
  {
    title: "Marketplace",
    description: "Discover products and verified campus vendors.",
    href: "/marketplace",
    icon: "▣",
  },
  {
    title: "Communities",
    description: "Join groups and connect with people who share your interests.",
    href: "/communities",
    icon: "♧",
  },
  {
    title: "Messages",
    description: "Chat and stay connected with your friends.",
    href: "/messages",
    icon: "✉",
  },
  {
    title: "Opportunities",
    description: "Discover opportunities to learn, grow and earn.",
    href: "/opportunities",
    icon: "◇",
  },
  {
    title: "My Profile",
    description: "Manage your personal information and account.",
    href: "/profile",
    icon: "◎",
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const mounted = useSyncExternalStore(
  () => () => {},
  () => true,
  () => false
);
const { theme, setTheme } = useTheme();

function toggleTheme() {
  if (theme === "dark") {
    setTheme("light");
  } else if (theme === "light") {
    setTheme("system");
  } else {
    setTheme("dark");
  }
}
  const [student, setStudent] = useState<Student>({
    name: "Student",
    email: "",
    university: "University not specified",
  });

  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadStudent() {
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
          metadata.university || "University not specified",
      });

      setLoading(false);
    }

    loadStudent();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      setLoggingOut(false);
      return;
    }

    router.replace("/login");
  }

  return (
    <main className="min-h-screen bg-[#090d16] text-white">

      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0d1320]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-19 max-w-375 items-center justify-between px-4 sm:px-8">

          {/* LOGO */}
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#44350f] text-xl font-black text-black">
              C
            </div>

            <div>
              <h1 className="text-xl font-black tracking-tight">
                Campus<span className="text-[rgb(14,52,63)]">Link</span>
              </h1>
              <p className="text-[9px] font-bold tracking-[3px] text-gray-500">
                CONNECT. DISCOVER. BELONG.
              </p>
            </div>
          </Link>

          {/* DESKTOP NAVIGATION */}
          <nav className="hidden items-center gap-8 lg:flex">
            <Link href="/dashboard" className="text-sm font-bold text-amber-400">
              Home
            </Link>

            <Link href="/socialfeed" className="text-sm text-gray-400 transition hover:text-white">
              Social Feed
            </Link>

            <Link href="/marketplace" className="text-sm text-gray-400 transition hover:text-white">
              Marketplace
            </Link>

            <Link href="/communities" className="text-sm text-gray-400 transition hover:text-white">
              Communities
            </Link>
          </nav>

          {/* RIGHT ACTIONS */}
          <div className="flex items-center gap-3">
<button
  onClick={toggleTheme}
  className="flex h-10 items-center justify-center rounded-xl border border-white/10 px-3 text-sm font-bold text-[#D4A017] transition hover:bg-white/10"
  title="Change theme"
>
  {!mounted
    ? "◐ System"
    : theme === "light"
      ? "☀ Light"
      : theme === "dark"
        ? "☾ Dark"
        : "◐ System"}
</button>
            <Link
              href="/messages"
              className="hidden h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-lg transition hover:bg-white/10 sm:flex"
              aria-label="Messages"
            >
              ✉
            </Link>

            <Link
              href="/profile"
              className="hidden h-10 w-10 items-center justify-center rounded-full bg-amber-400 font-black text-black sm:flex"
              aria-label="My Profile"
            >
              {student.name.charAt(0).toUpperCase()}
            </Link>

            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex h-11 w-11 flex-col items-center justify-center gap-1.5 rounded-xl border border-white/10 transition hover:bg-white/10"
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
            >
              <span className={`h-0.5 w-5 bg-white transition ${menuOpen ? "translate-y-2 rotate-45" : ""}`} />
              <span className={`h-0.5 w-5 bg-white transition ${menuOpen ? "opacity-0" : ""}`} />
              <span className={`h-0.5 w-5 bg-white transition ${menuOpen ? "-translate-y-2 -rotate-45" : ""}`} />
            </button>

          </div>
        </div>

        {/* DROPDOWN MENU */}
        {menuOpen && (
          <div className="absolute right-4 top-17 z-50 w-70 overflow-hidden rounded-2xl border border-white/10 bg-[#151d2d] shadow-2xl sm:right-8">

            <div className="border-b border-white/10 p-5">
              <p className="font-bold">
                {student.name}
              </p>
              <p className="mt-1 truncate text-xs text-gray-400">
                {student.email}
              </p>
            </div>

            <div className="p-2">
              {menuItems.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-4 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    item.name === "Dashboard"
                      ? "bg-amber-400/10 text-amber-400"
                      : "text-gray-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="w-6 text-center text-lg">
                    {item.icon}
                  </span>
                  {item.name}
                </Link>
              ))}

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="mt-2 flex w-full items-center gap-4 rounded-xl border-t border-white/10 px-4 py-4 text-left text-sm font-bold text-red-400 transition hover:bg-red-400/10 disabled:opacity-50"
              >
                <span className="w-6 text-center text-lg">↪</span>
                {loggingOut ? "Logging out..." : "Log Out"}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* MAIN CONTENT */}
      <div className="mx-auto max-w-325 px-4 py-8 sm:px-8 sm:py-12">

        {/* WELCOME SECTION */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-linear-to-br from-[#182438] via-[#111b2c] to-[#111521] p-6 sm:p-10">

          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-amber-400/10 blur-3xl" />

          <div className="relative z-10 max-w-2xl">

            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/10 px-4 py-2 text-xs font-bold text-amber-400">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              YOUR CAMPUS. YOUR COMMUNITY.
            </div>

            <p className="mb-2 text-sm font-medium text-gray-400">
              Welcome to CampusLink
            </p>

            <h2 className="text-3xl font-black leading-tight sm:text-5xl">
              Hello,{" "}
              <span className="text-amber-400">
                {loading ? "Student" : student.name.split(" ")[0]}
              </span>
              .
              <br />
              Your campus journey starts here.
            </h2>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-400 sm:text-base">
              Connect with students, discover opportunities, explore campus
              businesses and become part of a bigger student community.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">

              <Link
                href="/socialfeed"
                className="rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-black text-black transition hover:bg-amber-300"
              >
                Explore Social Feed →
              </Link>

              <Link
                href="/marketplace"
                className="rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-bold transition hover:bg-white/10"
              >
                Visit Marketplace
              </Link>

            </div>
          </div>
        </section>

        {/* STUDENT INFORMATION */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2">

          <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/10 text-xl text-amber-400">
                ◎
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Your Account
                </p>
                <p className="mt-1 truncate font-bold">
                  {loading ? "Loading..." : student.name}
                </p>
                <p className="mt-1 truncate text-xs text-gray-400">
                  {student.email}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-400/10 text-xl text-blue-400">
                ⌂
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Your Institution
                </p>
                <p className="mt-1 truncate font-bold">
                  {loading ? "Loading..." : student.university}
                </p>
                <Link
                  href="/profile"
                  className="mt-1 inline-block text-xs font-bold text-amber-400 hover:underline"
                >
                  View profile →
                </Link>
              </div>
            </div>
          </div>

        </section>

        {/* QUICK ACCESS */}
        <section className="mt-12">

          <div className="mb-7 flex items-end justify-between">
            <div>
              <p className="mb-2 text-xs font-black uppercase tracking-[3px] text-amber-400">
                EXPLORE CAMPUSLINK
              </p>

              <h2 className="text-2xl font-black sm:text-3xl">
                Your Campus Hub
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Everything you need to connect, discover and grow.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

            {quickLinks.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group rounded-2xl border border-white/10 bg-[#111827] p-6 transition duration-300 hover:-translate-y-1 hover:border-amber-400/40 hover:bg-[#172235]"
              >

                <div className="mb-6 flex items-center justify-between">

                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/10 text-2xl text-amber-400 transition group-hover:bg-amber-400 group-hover:text-black">
                    {item.icon}
                  </div>

                  <span className="text-xl text-gray-600 transition group-hover:translate-x-1 group-hover:text-amber-400">
                    →
                  </span>

                </div>

                <h3 className="text-lg font-black">
                  {item.title}
                </h3>

                <p className="mt-3 text-sm leading-6 text-gray-400">
                  {item.description}
                </p>

                <p className="mt-6 text-xs font-black text-amber-400">
                  EXPLORE →
                </p>

              </Link>
            ))}

          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-16 border-t border-white/10 py-8 text-center">

          <h3 className="text-lg font-black">
            Campus<span className="text-amber-400">Link</span>
          </h3>

          <p className="mt-2 text-xs font-semibold tracking-wider text-gray-500">
            CONNECT. DISCOVER. TRADE. BELONG.
          </p>

          <p className="mt-5 text-xs text-gray-600">
           © 2026 CampusLink
          </p>

        </footer>

      </div>

    </main>
  );
}
import { useTheme } from "next-themes";