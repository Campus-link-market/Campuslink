
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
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
  { name: "My Market Space", href: "/vendor-profile", icon: "❖" },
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
    title: "My Market Space",
    description: "Manage your store, products and customers.",
    href: "/vendor-profile",
    icon: "❖",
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
  const { theme, setTheme } = useTheme();

  const [mounted, setMounted] = useState(false);

  const [student, setStudent] = useState<Student>({
    name: "Student",
    email: "",
    university: "University not specified",
  });

  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadStudent() {
      try {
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
      } catch (error) {
        console.error("Dashboard loading error:", error);

        if (active) {
          setLoading(false);
        }
      }
    }

    loadStudent();

    return () => {
      active = false;
    };
  }, [router]);

  function toggleTheme() {
    if (theme === "dark") {
      setTheme("light");
    } else if (theme === "light") {
      setTheme("system");
    } else {
      setTheme("dark");
    }
  }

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
    <main className="min-h-screen bg-bg text-ink">

      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-line bg-surface/95 backdrop-blur-xl">
        <div className="mx-auto flex h-19 max-w-375 items-center justify-between px-4 sm:px-8">

          {/* LOGO */}
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400 text-xl font-black text-black">
              C
            </div>

            <div>
              <h1 className="text-xl font-black tracking-tight text-ink">
                Campus<span className="text-amber-500">Link</span>
              </h1>

              <p className="text-[9px] font-bold tracking-[3px] text-muted">
                CONNECT. DISCOVER. BELONG.
              </p>
            </div>
          </Link>

          {/* DESKTOP NAVIGATION */}
          <nav className="hidden items-center gap-8 lg:flex">
            <Link href="/dashboard" className="text-sm font-bold text-amber-500">
              Home
            </Link>

            <Link href="/socialfeed" className="text-sm text-muted transition hover:text-ink">
              Social Feed
            </Link>

            <Link href="/marketplace" className="text-sm text-muted transition hover:text-ink">
              Marketplace
            </Link>

            <Link href="/communities" className="text-sm text-muted transition hover:text-ink">
              Communities
            </Link>
          </nav>

          {/* RIGHT ACTIONS */}
          <div className="flex items-center gap-3">

            <button
              onClick={toggleTheme}
              className="flex h-10 items-center justify-center rounded-xl border border-line px-3 text-sm font-bold text-amber-500 transition hover:bg-surface-2"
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
              className="hidden h-10 w-10 items-center justify-center rounded-xl border border-line text-lg text-ink transition hover:bg-surface-2 sm:flex"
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
              className="flex h-11 w-11 flex-col items-center justify-center gap-1.5 rounded-xl border border-line transition hover:bg-surface-2"
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
            >
              <span className={`h-0.5 w-5 bg-ink transition ${menuOpen ? "translate-y-2 rotate-45" : ""}`} />

              <span className={`h-0.5 w-5 bg-ink transition ${menuOpen ? "opacity-0" : ""}`} />

              <span className={`h-0.5 w-5 bg-ink transition ${menuOpen ? "-translate-y-2 -rotate-45" : ""}`} />
            </button>
          </div>
        </div>

        {/* DROPDOWN MENU */}
        {menuOpen && (
          <div className="absolute right-4 top-17 z-50 w-70 overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl sm:right-8">

            <div className="border-b border-line p-5">
              <p className="font-bold text-ink">{student.name}</p>
              <p className="mt-1 truncate text-xs text-muted">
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
                      ? "bg-amber-400/15 text-amber-600"
                      : "text-ink hover:bg-surface-2"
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
                className="mt-2 flex w-full items-center gap-4 rounded-xl border-t border-line px-4 py-4 text-left text-sm font-bold text-red-500 transition hover:bg-red-500/10 disabled:opacity-50"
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
        <section className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-surface via-surface-2 to-surface p-6 sm:p-10">

          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl" />

          <div className="relative z-10 max-w-2xl">

            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-xs font-bold text-amber-600">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              YOUR CAMPUS. YOUR COMMUNITY.
            </div>

            <p className="mb-2 text-sm font-medium text-muted">
              Welcome to CampusLink
            </p>

            <h2 className="text-3xl font-black leading-tight text-ink sm:text-5xl">
              Hello,{" "}
              <span className="text-amber-500">
                {loading ? "Student" : student.name.split(" ")[0]}
              </span>
              .
              <br />
              Your campus journey starts here.
            </h2>

            <p className="mt-5 max-w-xl text-sm leading-7 text-muted sm:text-base">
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
                className="rounded-xl border border-line bg-surface px-6 py-3.5 text-sm font-bold text-ink transition hover:bg-surface-2"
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
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Your Account
                </p>

                <p className="mt-1 truncate font-bold text-ink">
                  {loading ? "Loading..." : student.name}
                </p>

                <p className="mt-1 truncate text-xs text-muted">
                  {student.email}
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/profile"
            className="rounded-2xl border border-line bg-surface p-5 transition hover:border-amber-400/60"
          >
            <div className="flex items-center gap-4">

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-xl text-blue-500">
                ⌂
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Your Institution
                </p>

                <p className="mt-1 truncate font-bold text-ink">
                  {loading ? "Loading..." : student.university}
                </p>

                <span className="mt-1 inline-block text-xs font-bold text-amber-600">
                  Edit university →
                </span>
              </div>
            </div>
          </Link>
        </section>

        {/* QUICK ACCESS */}
        <section className="mt-12">

          <div className="mb-7">
            <p className="mb-2 text-xs font-black uppercase tracking-[3px] text-amber-600">
              EXPLORE CAMPUSLINK
            </p>

            <h2 className="text-2xl font-black text-ink sm:text-3xl">
              Your Campus Hub
            </h2>

            <p className="mt-2 text-sm text-muted">
              Everything you need to connect, discover and grow.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

            {quickLinks.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group rounded-2xl border border-line bg-surface p-6 transition duration-300 hover:-translate-y-1 hover:border-amber-400/60 hover:bg-surface-2"
              >
                <div className="mb-6 flex items-center justify-between">

                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/15 text-2xl text-amber-600 transition group-hover:bg-amber-400 group-hover:text-black">
                    {item.icon}
                  </div>

                  <span className="text-xl text-muted transition group-hover:translate-x-1 group-hover:text-amber-500">
                    →
                  </span>
                </div>

                <h3 className="text-lg font-black text-ink">
                  {item.title}
                </h3>

                <p className="mt-3 text-sm leading-6 text-muted">
                  {item.description}
                </p>

                <p className="mt-6 text-xs font-black text-amber-600">
                  EXPLORE →
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-16 border-t border-line py-8 text-center">

          <h3 className="text-lg font-black text-ink">
            Campus<span className="text-amber-500">Link</span>
          </h3>

          <p className="mt-2 text-xs font-semibold tracking-wider text-muted">
            CONNECT. DISCOVER. TRADE. BELONG.
          </p>

          <p className="mt-5 text-xs text-muted">
            © 2026 CampusLink
          </p>
        </footer>
      </div>
    </main>
  );
}
