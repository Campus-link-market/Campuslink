
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type CampusPost = {
  id: number;
  user_id: string;
  display_name: string;
  university: string;
  content: string;
  created_at: string;
};

export default function DashboardPage() {
  const router = useRouter();

  const [posts, setPosts] = useState<CampusPost[]>([]);
  const [content, setContent] = useState("");
  const [userId, setUserId] = useState("");
  const [displayName, setDisplayName] = useState("CampusLink Student");
  const [university, setUniversity] = useState("University not specified");
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        router.push("/login");
        return;
      }

      const user = authData.user;

      setUserId(user.id);

      setDisplayName(
        user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split("@")[0] ||
          "CampusLink Student"
      );

      setUniversity(
        user.user_metadata?.university ||
          "University not specified"
      );

      const { data, error } = await supabase
        .from("campus_posts")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        setMessage("Unable to load posts: " + error.message);
      } else {
        setPosts((data || []) as CampusPost[]);
      }

      setLoading(false);
    };

    void loadDashboard();
  }, [router]);

  const createPost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!content.trim()) {
      setMessage("Please write something before publishing.");
      return;
    }

    if (!userId) {
      setMessage("Please log in before publishing.");
      return;
    }

    setPublishing(true);
    setMessage("");

    const { data, error } = await supabase
      .from("campus_posts")
      .insert({
        user_id: userId,
        display_name: displayName,
        university: university,
        content: content.trim(),
      })
      .select()
      .single();

    setPublishing(false);

    if (error) {
      setMessage("Publishing failed: " + error.message);
      return;
    }

    setPosts((previous) => [data as CampusPost, ...previous]);
    setContent("");
    setMessage("Your post has been published!");
  };

  const deletePost = async (id: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this post?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("campus_posts")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      setMessage("Unable to delete post: " + error.message);
      return;
    }

    setPosts((previous) =>
      previous.filter((post) => post.id !== id)
    );
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("en-NG", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white">

      {/* HEADER */}

      <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">

          <Link href="/dashboard" className="text-2xl font-black">
            Campus<span className="text-yellow-400">Link</span>
            <span className="text-yellow-400">.</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold md:flex">

            <Link href="/dashboard" className="text-yellow-400">
              Home
            </Link>

            <Link href="/marketplace" className="hover:text-yellow-400">
              Marketplace
            </Link>

            <Link href="/communities" className="hover:text-yellow-400">
              Communities
            </Link>

            <Link href="/news" className="hover:text-yellow-400">
              Campus News
            </Link>

            <Link href="/profile" className="hover:text-yellow-400">
              Profile
            </Link>

          </nav>

          <button
            onClick={async () => {
              await supabase.auth.signOut();
              router.push("/login");
            }}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/10"
          >
            Log out
          </button>

        </div>
      </header>

      {/* MAIN CONTENT */}

      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 lg:grid-cols-[240px_minmax(0,1fr)_260px]">

        {/* LEFT SIDEBAR */}

        <aside className="hidden lg:block">

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">

            <h3 className="mb-5 text-sm font-bold uppercase tracking-wider text-slate-400">
              Navigation
            </h3>

            <div className="space-y-4 font-medium">

              <Link href="/dashboard" className="block text-yellow-400">
                🏠 Home Feed
              </Link>

              <Link href="/marketplace" className="block hover:text-yellow-400">
                🛍️ Marketplace
              </Link>

              <Link href="/communities" className="block hover:text-yellow-400">
                👥 Communities
              </Link>

              <Link href="/news" className="block hover:text-yellow-400">
                📰 Campus News
              </Link>

              <Link href="/messages" className="block hover:text-yellow-400">
                💬 Messages
              </Link>

              <Link href="/opportunities" className="block hover:text-yellow-400">
                💼 Opportunities
              </Link>

              <Link href="/profile" className="block hover:text-yellow-400">
                👤 My Profile
              </Link>

            </div>

          </div>

          <div className="mt-5 rounded-2xl border border-yellow-400/20 bg-yellow-400/10 p-5">

            <h3 className="font-bold text-yellow-400">
              CampusLink
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-300">
              CONNECT. DISCOVER. TRADE. BELONG.
            </p>

          </div>

        </aside>

        {/* SOCIAL FEED */}

        <section className="min-w-0">

          <div className="mb-7">

            <p className="text-sm font-semibold text-yellow-400">
              YOUR CAMPUS. OUR COMMUNITY.
            </p>

            <h1 className="mt-2 text-3xl font-black sm:text-4xl">
              Welcome, {displayName}!
            </h1>

            <p className="mt-2 text-slate-400">
              Discover what&apos;s happening across Nigerian universities.
            </p>

          </div>

          {/* CREATE POST */}

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">

            <h2 className="mb-4 text-lg font-bold">
              What&apos;s happening on campus?
            </h2>

            <form onSubmit={createPost}>

              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Share your thoughts, experiences or campus updates..."
                maxLength={2000}
                rows={4}
                className="w-full resize-none rounded-xl border border-white/10 bg-slate-950 p-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-yellow-400"
              />

              <div className="mt-4 flex items-center justify-between">

                <span className="text-xs text-slate-500">
                  {content.length}/2000 characters
                </span>

                <button
                  type="submit"
                  disabled={publishing || !content.trim()}
                  className="rounded-xl bg-yellow-400 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {publishing ? "Publishing..." : "Publish Post"}
                </button>

              </div>

            </form>

            {message && (
              <p className="mt-4 text-sm text-yellow-400">
                {message}
              </p>
            )}

          </div>

          {/* FEED TITLE */}

          <div className="mb-5 mt-9 flex items-center justify-between">

            <h2 className="text-xl font-bold">
              Campus Feed
            </h2>

            <span className="text-sm text-slate-400">
              Latest posts
            </span>

          </div>

          {/* POSTS */}

          {loading ? (

            <div className="rounded-2xl border border-white/10 bg-slate-900 p-10 text-center text-slate-400">
              Loading campus posts...
            </div>

          ) : posts.length === 0 ? (

            <div className="rounded-2xl border border-white/10 bg-slate-900 p-10 text-center">

              <div className="text-5xl">🌍</div>

              <h3 className="mt-5 text-xl font-bold">
                Your campus community starts here.
              </h3>

              <p className="mt-3 text-sm leading-6 text-slate-400">
                Be the first to share something with students across Nigeria.
              </p>

            </div>

          ) : (

            <div className="space-y-5">

              {posts.map((post) => (

                <article
                  key={post.id}
                  className="rounded-2xl border border-white/10 bg-slate-900 p-5"
                >

                  <div className="flex items-start justify-between gap-3">

                    <div className="flex items-center gap-3">

                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-yellow-400 text-lg font-black text-slate-950">
                        {post.display_name.charAt(0).toUpperCase()}
                      </div>

                      <div>

                        <h3 className="font-bold">
                          {post.display_name}
                        </h3>

                        <p className="text-xs text-slate-400">
                          {post.university}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {formatDate(post.created_at)}
                        </p>

                      </div>

                    </div>

                    {post.user_id === userId && (

                      <button
                        onClick={() => deletePost(post.id)}
                        className="text-xs font-semibold text-red-400 hover:text-red-300"
                      >
                        Delete
                      </button>

                    )}

                  </div>

                  <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-slate-200">
                    {post.content}
                  </p>

                  <div className="mt-5 border-t border-white/10 pt-4 text-xs text-slate-500">
                    CampusLink Community
                  </div>

                </article>

              ))}

            </div>

          )}

        </section>

        {/* RIGHT SIDEBAR */}

        <aside className="hidden lg:block">

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">

            <h3 className="font-bold">
              Your University
            </h3>

            <p className="mt-3 text-sm text-slate-400">
              {university}
            </p>

            <p className="mt-4 text-xs leading-6 text-slate-500">
              Connect with students and discover what&apos;s happening at universities across Nigeria.
            </p>

          </div>

          <div className="mt-5 rounded-2xl border border-white/10 bg-slate-900 p-5">

            <h3 className="font-bold">
              Explore CampusLink
            </h3>

            <div className="mt-4 space-y-4 text-sm">

              <Link href="/marketplace" className="block text-slate-300 hover:text-yellow-400">
                🛍️ Discover campus products
              </Link>

              <Link href="/communities" className="block text-slate-300 hover:text-yellow-400">
                👥 Find communities
              </Link>

              <Link href="/opportunities" className="block text-slate-300 hover:text-yellow-400">
                💼 Find opportunities
              </Link>

            </div>

          </div>

        </aside>

      </div>

      {/* MOBILE NAVIGATION */}

      <nav className="fixed bottom-0 left-0 right-0 z-50 flex justify-around border-t border-white/10 bg-slate-950 px-2 py-3 lg:hidden">

        <Link href="/dashboard" className="text-xs font-bold text-yellow-400">
          🏠<br />Home
        </Link>

        <Link href="/marketplace" className="text-xs text-slate-300">
          🛍️<br />Market
        </Link>

        <Link href="/communities" className="text-xs text-slate-300">
          👥<br />Groups
        </Link>

        <Link href="/profile" className="text-xs text-slate-300">
          👤<br />Profile
        </Link>

      </nav>

      <div className="h-20 lg:hidden" />

    </main>
  );
}
