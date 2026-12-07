
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const LEVELS = [
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "Postgraduate",
  "Graduate",
];

type Form = {
  full_name: string;
  university: string;
  department: string;
  level: string;
  bio: string;
};

const emptyForm: Form = {
  full_name: "",
  university: "",
  department: "",
  level: "",
  bio: "",
};

export default function ProfilePage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [form, setForm] = useState<Form>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (!active) return;

        if (error || !data.user) {
          router.replace("/login");
          return;
        }

        const metadata = data.user.user_metadata || {};

        setEmail(data.user.email || "");

        setForm({
          full_name:
            metadata.full_name ||
            metadata.name ||
            metadata.display_name ||
            "",
          university: metadata.university || "",
          department: metadata.department || "",
          level: metadata.level || "",
          bio: metadata.bio || "",
        });
      } catch {
        if (active) {
          setMessage({
            type: "error",
            text: "Unable to load your profile. Please refresh.",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [router]);

  function update<K extends keyof Form>(
    key: K,
    value: Form[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setMessage(null);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (saving) return;

    if (!form.full_name.trim()) {
      setMessage({
        type: "error",
        text: "Please enter your full name.",
      });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: form.full_name.trim(),
          university: form.university.trim(),
          department: form.department.trim(),
          level: form.level,
          bio: form.bio.trim(),
        },
      });

      if (error) throw error;

      setMessage({
        type: "ok",
        text: "Your profile has been saved successfully!",
      });
    } catch (error: unknown) {
      setMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Something went wrong while saving.",
      });
    } finally {
      setSaving(false);
    }
  }

  const initial = (
    form.full_name || email || "S"
  )
    .charAt(0)
    .toUpperCase();

  const fieldClass =
    "mt-2 w-full rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm text-ink placeholder:text-muted";

  const labelClass =
    "block text-xs font-bold uppercase tracking-wider text-muted";

  return (
    <main className="min-h-screen bg-bg text-ink">

      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4">
          <Link
            href="/dashboard"
            className="text-sm font-bold text-amber-600"
          >
            ← Dashboard
          </Link>

          <h1 className="text-base font-black">
            My Profile
          </h1>

          <span className="w-20" />
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-4 py-8">

        {/* PROFILE HEADER */}
        <section className="flex items-center gap-5 rounded-2xl border border-line bg-surface p-6">

          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-amber-400 text-3xl font-black text-black">
            {initial}
          </div>

          <div className="min-w-0">
            <p className="truncate text-xl font-black">
              {loading
                ? "Loading..."
                : form.full_name || "Student"}
            </p>

            <p className="mt-1 truncate text-xs text-muted">
              {email}
            </p>

            <p className="mt-2 truncate text-sm font-semibold text-amber-600">
              {form.university || "University not specified"}
            </p>
          </div>

        </section>

        {/* EDIT PROFILE */}
        <form
          onSubmit={handleSave}
          className="mt-6 space-y-5 rounded-2xl border border-line bg-surface p-6"
        >

          <h2 className="text-lg font-black">
            Edit your details
          </h2>

          {/* FULL NAME */}
          <div>
            <label
              className={labelClass}
              htmlFor="full_name"
            >
              Full name
            </label>

            <input
              id="full_name"
              className={fieldClass}
              value={form.full_name}
              onChange={(e) =>
                update("full_name", e.target.value)
              }
              placeholder="Your full name"
              disabled={loading}
            />
          </div>

          {/* UNIVERSITY */}
          <div>
            <label
              className={labelClass}
              htmlFor="university"
            >
              University
            </label>

            <input
              id="university"
              className={fieldClass}
              value={form.university}
              onChange={(e) =>
                update("university", e.target.value)
              }
              placeholder="e.g. Nnamdi Azikiwe University"
              disabled={loading}
            />
          </div>

          {/* DEPARTMENT AND LEVEL */}
          <div className="grid gap-5 sm:grid-cols-2">

            <div>
              <label
                className={labelClass}
                htmlFor="department"
              >
                Department
              </label>

              <input
                id="department"
                className={fieldClass}
                value={form.department}
                onChange={(e) =>
                  update("department", e.target.value)
                }
                placeholder="e.g. Economics"
                disabled={loading}
              />
            </div>

            <div>
              <label
                className={labelClass}
                htmlFor="level"
              >
                Level
              </label>

              <select
                id="level"
                className={fieldClass}
                value={form.level}
                onChange={(e) =>
                  update("level", e.target.value)
                }
                disabled={loading}
              >
                <option value="">Select level</option>

                {LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* BIO */}
          <div>
            <label
              className={labelClass}
              htmlFor="bio"
            >
              Bio
            </label>

            <textarea
              id="bio"
              className={`${fieldClass} min-h-28 resize-y`}
              value={form.bio}
              onChange={(e) =>
                update("bio", e.target.value.slice(0, 160))
              }
              placeholder="Tell students about yourself and your campus life."
              disabled={loading}
            />

            <p className="mt-1 text-right text-xs text-muted">
              {form.bio.length}/160
            </p>
          </div>

          {/* MESSAGE */}
          {message && (
            <p
              role="status"
              className={`text-sm font-semibold ${
                message.type === "ok"
                  ? "text-green-600"
                  : "text-red-500"
              }`}
            >
              {message.text}
            </p>
          )}

          {/* SAVE BUTTON */}
          <button
            type="submit"
            disabled={loading || saving}
            className="w-full rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-black text-black transition hover:bg-amber-300 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>

        </form>

        {/* QUICK LINKS */}
        <section className="mt-6 grid gap-3 sm:grid-cols-2">

          <Link
            href="/vendor-profile"
            className="rounded-2xl border border-line bg-surface p-5 text-sm font-bold transition hover:border-amber-400/60"
          >
            ❖ My Market Space
          </Link>

          <Link
            href="/messages"
            className="rounded-2xl border border-line bg-surface p-5 text-sm font-bold transition hover:border-amber-400/60"
          >
            ✉ Messages
          </Link>

        </section>

      </div>
    </main>
  );
}
