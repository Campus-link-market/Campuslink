"use client";

import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    const user = data.user;

    const accountType = String(
      user.user_metadata?.account_type || ""
    ).toLowerCase();

    // Check whether the vendor has already created a store.
    if (accountType === "vendor") {
      const { data: vendorProfile, error: profileError } =
        await supabase
          .from("vendor_profiles")
          .select("id")
          .eq("id", user.id)
          .maybeSingle();

      if (profileError) {
        setMessage(
          "Unable to check your store profile: " +
            profileError.message
        );
        setLoading(false);
        return;
      }

      setLoading(false);

      if (vendorProfile) {
        router.replace("/dashboard");
      } else {
        router.replace("/vendor-profile");
      }

      return;
    }

    // Buyers go directly to the dashboard.
    if (accountType === "buyer") {
      setLoading(false);
      router.replace("/dashboard");
      return;
    }

    // Accounts without an account type.
    setLoading(false);
    router.replace("/account-type");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080B18] px-4 py-10">

      {/* Background effects */}
      <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-purple-600/20 blur-[120px]" />

      <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-white/10 bg-white/6 p-8 shadow-2xl backdrop-blur-2xl">

        <div className="text-center">

          <h1 className="text-4xl font-black tracking-tight text-white">
            Campus<span className="text-purple-400">Link</span>.
          </h1>

          <p className="mt-3 text-sm tracking-wide text-slate-400">
            CONNECT. DISCOVER. TRADE. BELONG.
          </p>

        </div>

        <div className="mt-10">

          <h2 className="text-2xl font-bold text-white">
            Welcome Back
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Sign in to your CampusLink account.
          </p>

        </div>

        <form onSubmit={handleLogin} className="mt-8 space-y-6">

          <div>

            <label
              htmlFor="email"
              className="mb-2 block text-sm font-semibold text-slate-300"
            >
              Email Address
            </label>

            <input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl border border-white/10 bg-[#11172A] p-4 text-white outline-none transition placeholder:text-slate-500 focus:border-purple-400 focus:ring-2 focus:ring-purple-400/20"
            />

          </div>

          <div>

            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold text-slate-300"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-white/10 bg-[#11172A] p-4 text-white outline-none transition placeholder:text-slate-500 focus:border-purple-400 focus:ring-2 focus:ring-purple-400/20"
            />

          </div>

          <div className="text-right">

            <Link
              href="/forgot-password"
              className="text-sm font-semibold text-purple-400 hover:text-purple-300"
            >
              Forgot password?
            </Link>

          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-linear-to-r from-purple-600 to-blue-600 px-4 py-4 font-bold text-white shadow-lg shadow-purple-900/30 transition hover:scale-[1.01] hover:from-purple-500 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In →"}
          </button>

        </form>

        {message && (
          <div className="mt-5 rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-center text-sm text-red-300">
            {message}
          </div>
        )}

        <div className="mt-8 border-t border-white/10 pt-6 text-center">

          <p className="text-sm text-slate-400">
            Don&apos;t have an account?
            <Link
              href="/register"
              className="font-bold text-purple-400 hover:text-purple-300"
            >
              Create Account
            </Link>
          </p>

        </div>

        <p className="mt-8 text-center text-xs tracking-wider text-slate-600">
          YOUR CAMPUS. YOUR COMMUNITY. YOUR FUTURE.
        </p>

      </div>
    </main>
  );
}