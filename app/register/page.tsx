
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const UNIVERSITIES = [
  "Abia State University",
  "Adamawa State University",
  "Adekunle Ajasin University",
  "Adeleke University",
  "Afe Babalola University",
  "Ahmadu Bello University",
  "Ajayi Crowther University",
  "Akwa Ibom State University",
  "Alex Ekwueme Federal University",
  "Ambrose Alli University",
  "American University of Nigeria",
  "Anchor University",
  "Arthur Jarvis University",
  "Augustine University",
  "Babcock University",
  "Bauchi State University",
  "Bayero University Kano",
  "Bells University of Technology",
  "Benue State University",
  "Bingham University",
  "Bowen University",
  "Caleb University",
  "Caritas University",
  "Chrisland University",
  "Chukwuemeka Odumegwu Ojukwu University",
  "Clifford University",
  "Coal City University",
  "Covenant University",
  "Crawford University",
  "Crescent University",
  "Delta State University",
  "Ebonyi State University",
  "Edo State University",
  "Edwin Clark University",
  "Ekiti State University",
  "Elizade University",
  "Enugu State University of Science and Technology",
  "Federal University of Agriculture, Abeokuta",
  "Federal University of Technology, Akure",
  "Federal University of Technology, Minna",
  "Federal University of Technology, Owerri",
  "Federal University, Dutse",
  "Federal University, Dutsin-Ma",
  "Federal University, Gashua",
  "Federal University, Kashere",
  "Federal University, Lafia",
  "Federal University, Lokoja",
  "Federal University, Otuoke",
  "Federal University, Wukari",
  "Fountain University",
  "Godfrey Okoye University",
  "Gregory University",
  "Hallmark University",
  "Hezekiah University",
  "Ibrahim Badamasi Babangida University",
  "Igbinedion University",
  "Imo State University",
  "Joseph Ayo Babalola University",
  "Kaduna State University",
  "Kano University of Science and Technology",
  "Kebbi State University of Science and Technology",
  "Kings University",
  "KolaDaisi University",
  "Kwara State University",
  "Lagos State University",
  "Landmark University",
  "Lead City University",
  "Madonna University",
  "McPherson University",
  "Michael Okpara University of Agriculture",
  "Nasarawa State University",
  "Niger Delta University",
  "Nigerian Army University, Biu",
  "Nigerian Maritime University",
  "Nile University of Nigeria",
  "Nnamdi Azikiwe University",
  "Novena University",
  "Obafemi Awolowo University",
  "Oduduwa University",
  "Ondo State University of Science and Technology",
  "Osun State University",
  "Pan-Atlantic University",
  "Paul University",
  "Plateau State University",
  "Redeemer's University",
  "Renaissance University",
  "Rhema University",
  "Ritman University",
  "Rivers State University",
  "Salem University",
  "Southwestern University",
  "Spiritan University",
  "Summit University",
  "Tai Solarin University of Education",
  "Tansian University",
  "Taraba State University",
  "University of Abuja",
  "University of Benin",
  "University of Calabar",
  "University of Ibadan",
  "University of Ilorin",
  "University of Jos",
  "University of Lagos",
  "University of Maiduguri",
  "University of Nigeria, Nsukka",
  "University of Port Harcourt",
  "University of Uyo",
  "Usmanu Danfodiyo University",
  "Veritas University",
  "Wellspring University",
  "Wesley University",
  "Western Delta University",
  "Yobe State University",
  "Other"
];

function Icon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 text-white"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  mail: "M4 4h16v16H4zM4 6l8 7 8-7",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
  cap: "M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5",
};

const FEATURES = [
  "Secure & Trusted",
  "Fast & Easy",
  "Connect with Your Peers",
  "Buy & Sell with Confidence",
];

export default function RegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [university, setUniversity] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          university,
        },
      },
    });

    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Account created! Check your email, then log in.");
    setTimeout(() => router.push("/login"), 1500);
  }

  const fieldClass =
    "flex items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-3 focus-within:border-yellow-400";

  const inputClass =
    "w-full bg-transparent text-white placeholder-white/60 outline-none";

  return (
    <main
      className="relative min-h-screen overflow-hidden text-white"
      style={{
        background:
          "linear-gradient(rgba(3,10,30,0.25), rgba(3,10,30,0.55)), url('/campuslink-background.png') center / cover no-repeat fixed",
      }}
    >
      <div className="mx-auto grid min-h-screen max-w-6xl gap-10 px-6 py-10 lg:grid-cols-2 lg:items-center">

        <section>
          <h1 className="text-5xl font-extrabold md:text-6xl">
            Campus<span className="text-yellow-400">Link</span>
          </h1>

          <p className="mt-2 text-lg italic text-white/90">
            Buy • Sell • Connect • Thrive
          </p>

          <h2 className="mt-10 text-4xl font-bold italic leading-tight md:text-5xl">
            Your Campus.
            <br />
            Your Marketplace.
            <br />
            <span className="text-yellow-400">
              All in One Place.
            </span>
          </h2>

          <ul className="mt-10 hidden grid-cols-4 gap-4 text-center text-sm text-white/90 lg:grid">
            {FEATURES.map((f) => (
              <li
                key={f}
                className="border-l border-white/20 px-2 first:border-0"
              >
                {f}
              </li>
            ))}
          </ul>
        </section>

        <section className="w-full max-w-md justify-self-center rounded-3xl border border-blue-400/40 bg-[#0b1d63]/90 p-8 shadow-2xl backdrop-blur lg:justify-self-end">

          <h2 className="text-center text-3xl font-bold">
            Create Account
          </h2>

          <p className="mt-3 text-center text-white/70">
            Join CampusLink today and be part of a smarter campus community.
          </p>

          <form onSubmit={handleRegister} className="mt-8 space-y-4">

            <label className={fieldClass}>
              <Icon d={ICONS.user} />
              <input
                className={inputClass}
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </label>

            <label className={fieldClass}>
              <Icon d={ICONS.mail} />
              <input
                className={inputClass}
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label className={fieldClass}>
              <Icon d={ICONS.lock} />
              <input
                className={inputClass}
                type="password"
                placeholder="Password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>

            <div>
              <label className="mb-2 block text-sm font-medium text-white">
                Select Your University
              </label>

              <label className={fieldClass}>
                <Icon d={ICONS.cap} />
                <input
                  className={inputClass}
                  list="university-list"
                  placeholder="Type to search your university..."
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  required
                />

                <datalist id="university-list">
                  {UNIVERSITIES.map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </label>

              <p className="mt-2 text-xs text-white/60">
                Start typing your university name to find it.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-yellow-400 py-3 text-lg font-bold text-[#0b1d63] transition hover:bg-yellow-300 disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Register →"}
            </button>

            {message && (
              <p className="text-center text-sm text-yellow-200">
                {message}
              </p>
            )}

          </form>

          <p className="mt-6 text-center text-white/80">
            Already have an account?{" "}
            <Link href="/login" className="font-bold text-yellow-400">
              Login
            </Link>
          </p>

        </section>
      </div>
    </main>
  );
}
