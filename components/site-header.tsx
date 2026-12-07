"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { supabase } from "@/lib/supabase";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: "⌂" },
  { name: "Social Feed", href: "/socialfeed", icon: "◉" },
  { name: "Marketplace", href: "/marketplace", icon: "▣" },
  { name: "Communities", href: "/community", icon: "♧" },
  { name: "Messages", href: "/messages", icon: "✉" },
  { name: "Opportunities", href: "/opportunities", icon: "◇" },
  { name: "My Profile", href: "/profile", icon: "◎" },
];

function SiteHeaderContent() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [student, setStudent] = useState({
    name: "Student",
    email: "",
    accountType: "buyer",
  });

  useEffect(() => {
    setMounted(true);

    async function loadUser() {
      const { data } = await supabase.auth.getUser();

      if (!data.user) return;

      const metadata = data.user.user_metadata || {};

      setStudent({
        name:
          metadata.full_name ||
          metadata.name ||
          metadata.display_name ||
          data.user.email?.split("@")[0] ||
          "Student",
        email: data.user.email || "",
        accountType: metadata.account_type || "buyer",
      });
    }

    void loadUser();
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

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

  function toggleTheme() {
    if (theme === "dark") {
      setTheme("light");
    } else if (theme === "light") {
      setTheme("system");
    } else {
      setTheme("dark");
    }
  }

  const visibleNavigation =
    student.accountType === "vendor"
      ? [
          ...navigation.slice(0, 3),
          { name: "My Market Space", href: "/vendor-profile", icon: "❖" },
          ...navigation.slice(3),
        ]
      : navigation;

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface/95 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-375 items-center justify-between px-4 sm:px-8">

        {/* LOGO */}
        <Link href="/dashboard" className="flex shrink-0 items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400 text-xl font-black text-black">
            C
          </div>

          <div>
            <h1 className="text-xl font-black tracking-tight text-ink">
              Campus<span className="text-amber-500">Link</span>
            </h1>

            <p className="text-[9px] font-bold tracking-[2px] text-muted">
              CONNECT. DISCOVER. BELONG.
            </p>
          </div>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav className="hidden items-center gap-5 xl:flex">
          {visibleNavigation.map((item) => {
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap text-sm font-semibold transition ${
                  active
                    ? "text-amber-500"
                    : "text-muted hover:text-ink"
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* RIGHT ACTIONS */}
        <div className="flex items-center gap-2">

          <button
            onClick={toggleTheme}
            className="flex h-10 items-center justify-center rounded-xl border border-line px-3 text-sm font-bold text-amber-600 transition hover:bg-surface-2"
            title="Change theme"
          >
            {!mounted
              ? "◐"
              : theme === "light"
                ? "☀"
                : theme === "dark"
                  ? "☾"
                  : "◐"}
          </button>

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
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            <span className={`h-0.5 w-5 bg-ink transition ${menuOpen ? "translate-y-2 rotate-45" : ""}`} />
            <span className={`h-0.5 w-5 bg-ink transition ${menuOpen ? "opacity-0" : ""}`} />
            <span className={`h-0.5 w-5 bg-ink transition ${menuOpen ? "-translate-y-2 -rotate-45" : ""}`} />
          </button>
        </div>
      </div>

      {/* MOBILE AND EXPANDED MENU */}
      {menuOpen && (
        <div className="absolute right-4 top-16 z-50 w-72 overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl sm:right-8">

          <div className="border-b border-line p-5">
            <p className="font-bold text-ink">{student.name}</p>
            <p className="mt-1 truncate text-xs text-muted">
              {student.email}
            </p>
          </div>

          <div className="max-h-[70vh] overflow-y-auto p-2">
            {visibleNavigation.map((item) => {
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    active
                      ? "bg-amber-400/15 text-amber-600"
                      : "text-ink hover:bg-surface-2"
                  }`}
                >
                  <span className="w-6 text-center text-lg">
                    {item.icon}
                  </span>

                  {item.name}
                </Link>
              );
            })}

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="mt-2 flex w-full items-center gap-4 rounded-xl border-t border-line px-4 py-4 text-left text-sm font-bold text-red-500 transition hover:bg-red-500/10"
            >
              <span className="w-6 text-center text-lg">↪</span>
              {loggingOut ? "Logging out..." : "Log Out"}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
export default function SiteHeader() {
  return (
    <Suspense fallback={null}>
      <SiteHeaderContent />
    </Suspense>
  );
}