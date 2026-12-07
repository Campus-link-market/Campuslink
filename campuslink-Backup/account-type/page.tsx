"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type AccountType = "buyer" | "vendor";

export default function AccountTypePage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<AccountType | null>(null);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    async function checkUser() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      setEmail(data.user.email || "");
      setLoading(false);
    }

    checkUser();
  }, [router]);

  async function chooseAccount(type: AccountType) {
    setSaving(type);
    setMessage("");

    const { error } = await supabase.auth.updateUser({
      data: {
        account_type: type,
      },
    });

    if (error) {
      setMessage(error.message);
      setSaving(null);
      return;
    }

    router.push(type === "vendor" ? "/vendor-profile" : "/dashboard");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p>Loading your account...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 py-12 text-white">
      <div className="w-full max-w-3xl">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-extrabold">
            Campus<span className="text-yellow-400">Link</span>
          </h1>

          <p className="mt-3 text-slate-300">
            Choose how you want to use CampusLink.
          </p>

          <p className="mt-2 text-sm text-slate-500">{email}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <button
            onClick={() => chooseAccount("buyer")}
            disabled={saving !== null}
            className="rounded-2xl border border-slate-700 bg-slate-900 p-8 text-left transition hover:border-yellow-400 hover:bg-slate-800 disabled:opacity-60"
          >
            <div className="mb-6 text-5xl">🛍️</div>

            <h2 className="text-2xl font-bold">I want to buy</h2>

            <p className="mt-3 leading-7 text-slate-300">
              Discover products from students and vendors across Nigerian
              universities. Explore the marketplace, connect with sellers,
              and enjoy the campus community.
            </p>

            <div className="mt-8 rounded-lg bg-yellow-400 px-5 py-3 text-center font-bold text-slate-950">
              {saving === "buyer" ? "Setting up..." : "Continue as Buyer"}
            </div>
          </button>

          <button
            onClick={() => chooseAccount("vendor")}
            disabled={saving !== null}
            className="rounded-2xl border border-slate-700 bg-slate-900 p-8 text-left transition hover:border-yellow-400 hover:bg-slate-800 disabled:opacity-60"
          >
            <div className="mb-6 text-5xl">🏪</div>

            <h2 className="text-2xl font-bold">I want to sell</h2>

            <p className="mt-3 leading-7 text-slate-300">
              Create your vendor profile, showcase your products, reach
              students, and grow your business within the CampusLink community.
            </p>

            <div className="mt-8 rounded-lg bg-yellow-400 px-5 py-3 text-center font-bold text-slate-950">
              {saving === "vendor" ? "Setting up..." : "Continue as Vendor"}
            </div>
          </button>
        </div>

        {message && (
          <p className="mt-6 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-center text-red-300">
            {message}
          </p>
        )}

        <p className="mt-8 text-center text-sm text-slate-500">
          You can change your account type later.
        </p>
      </div>
    </main>
  );
}