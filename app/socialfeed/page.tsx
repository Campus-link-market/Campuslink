"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Post = {
  id: number;
  user_id: string;
  display_name: string;
  university: string;
  content: string;
  created_at: string;
};

type Like = {
  post_id: number;
  user_id: string;
};

export default function SocialFeedPage() {
  const router = useRouter();

  const [posts, setPosts] = useState<Post[]>([]);
  const [content, setContent] = useState("");
  const [userId, setUserId] = useState("");
  const [displayName, setDisplayName] = useState("Student");
  const [university, setUniversity] = useState("Institution not specified");

  const [likeCounts, setLikeCounts] = useState<Record<number, number>>({});
  const [likedPosts, setLikedPosts] = useState<number[]>([]);
  const [likingPosts, setLikingPosts] = useState<number[]>([]);

  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState("");

  // Load user, posts and likes
  const initializeFeed = useCallback(async () => {
    setLoading(true);

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      router.push("/login");
      return;
    }

    const user = authData.user;

    setUserId(user.id);

    setDisplayName(
      user.user_metadata?.full_name ||
        user.user_metadata?.display_name ||
        "Student"
    );

    setUniversity(
      user.user_metadata?.university ||
        "Institution not specified"
    );

    const { data, error } = await supabase
      .from("campus_posts")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Feed loading error:", error.message);
      setMessage("Unable to load posts. Please try again.");
      setLoading(false);
      return;
    }

    const loadedPosts = (data || []) as Post[];
    setPosts(loadedPosts);

    if (loadedPosts.length > 0) {
      const postIds = loadedPosts.map((post) => post.id);

      const { data: likesData, error: likesError } = await supabase
        .from("post_likes")
        .select("post_id, user_id")
        .in("post_id", postIds);

      if (likesError) {
        console.error("Likes loading error:", likesError.message);
        setMessage("Posts loaded, but likes could not be loaded.");
      } else {
        const likes = (likesData || []) as Like[];
        const counts: Record<number, number> = {};

        likes.forEach((like) => {
          counts[like.post_id] = (counts[like.post_id] || 0) + 1;
        });

        setLikeCounts(counts);

        setLikedPosts(
          likes
            .filter((like) => like.user_id === user.id)
            .map((like) => like.post_id)
        );
      }
    } else {
      setLikeCounts({});
      setLikedPosts([]);
    }

    setLoading(false);
  }, [router]);

  // Initialize feed
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void initializeFeed();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [initializeFeed]);

  // Publish a post
  async function publishPost(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!content.trim()) {
      setMessage("Please write something before publishing.");
      return;
    }

    if (!userId) {
      setMessage("Please sign in to publish a post.");
      return;
    }

    setPublishing(true);
    setMessage("");

    const { error } = await supabase.from("campus_posts").insert({
      user_id: userId,
      display_name: displayName,
      university,
      content: content.trim(),
    });

    if (error) {
      console.error("Publishing error:", error.message);
      setMessage("Your post could not be published: " + error.message);
    } else {
      setContent("");
      setMessage("Your post has been published successfully.");
      await initializeFeed();
    }

    setPublishing(false);
  }

  // Like or unlike a post
  async function toggleLike(postId: number) {
    if (!userId || likingPosts.includes(postId)) return;

    setLikingPosts((current) => [...current, postId]);

    const alreadyLiked = likedPosts.includes(postId);

    if (alreadyLiked) {
      const { error } = await supabase
        .from("post_likes")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", userId);

      if (error) {
        console.error("Unlike error:", error.message);
        setMessage("Could not remove your like. Please try again.");
      } else {
        setLikedPosts((current) =>
          current.filter((id) => id !== postId)
        );

        setLikeCounts((current) => ({
          ...current,
          [postId]: Math.max((current[postId] || 0) - 1, 0),
        }));
      }
    } else {
      const { error } = await supabase.from("post_likes").insert({
        post_id: postId,
        user_id: userId,
      });

      if (error) {
        console.error("Like error:", error.message);
        setMessage("Could not like this post. Please try again.");
      } else {
        setLikedPosts((current) => [...current, postId]);

        setLikeCounts((current) => ({
          ...current,
          [postId]: (current[postId] || 0) + 1,
        }));
      }
    }

    setLikingPosts((current) =>
      current.filter((id) => id !== postId)
    );
  }

  // Delete your own post
  async function deletePost(postId: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this post?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("campus_posts")
      .delete()
      .eq("id", postId)
      .eq("user_id", userId);

    if (error) {
      setMessage("Could not delete post: " + error.message);
      return;
    }

    setPosts((currentPosts) =>
      currentPosts.filter((post) => post.id !== postId)
    );

    setMessage("Post deleted successfully.");
  }

  return (
    <main className="min-h-screen bg-gray-100 text-gray-900">
      {/* Navigation */}
      <nav className="sticky top-0 z-40 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <Link href="/dashboard" className="text-xl font-black">
            Campus<span className="text-blue-600">Link</span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              href="/marketplace"
              className="hidden text-sm font-semibold sm:block"
            >
              Marketplace
            </Link>

            <Link
              href="/dashboard"
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 lg:grid-cols-12">
        {/* Left Sidebar */}
        <aside className="space-y-5 lg:col-span-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <h2 className="text-lg font-black">Your Campus</h2>

            <p className="mt-3 text-sm font-semibold text-blue-700">
              🎓 {university}
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Connect with students and discover what is happening around
              your institution.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <h3 className="mb-4 font-black">Explore CampusLink</h3>

            <div className="space-y-4 text-sm font-semibold">
              <Link href="/dashboard" className="block hover:text-blue-600">
                🏠 Dashboard
              </Link>

              <Link href="/marketplace" className="block hover:text-blue-600">
                🛍️ Marketplace
              </Link>

              <Link href="/sell" className="block hover:text-blue-600">
                ➕ Sell a Product
              </Link>

              <Link href="/socialfeed" className="block text-blue-600">
                🌍 Social Feed
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Feed */}
        <section className="space-y-6 lg:col-span-6">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-blue-600">
              Campus Community
            </p>

            <h1 className="mt-2 text-3xl font-black">Social Feed</h1>

            <p className="mt-2 text-sm text-gray-500">
              Share ideas, campus updates and experiences with students.
            </p>
          </div>

          {/* Create Post */}
          <form
            onSubmit={publishPost}
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-lg font-black text-blue-700">
                {displayName.charAt(0).toUpperCase()}
              </div>

              <div>
                <p className="font-bold">{displayName}</p>
                <p className="text-xs text-gray-500">{university}</p>
              </div>
            </div>

            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's happening on your campus?"
              rows={4}
              maxLength={2000}
              className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm outline-none transition focus:border-blue-500"
            />

            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-gray-400">
                {content.length}/2000 characters
              </span>

              <button
                type="submit"
                disabled={publishing || !content.trim()}
                className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {publishing ? "Publishing..." : "Publish Post"}
              </button>
            </div>

            {message && (
              <p className="mt-3 rounded-xl bg-blue-50 p-3 text-sm text-blue-700">
                {message}
              </p>
            )}
          </form>

          {/* Feed Heading */}
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black">Recent Posts</h2>

            <button
              onClick={() => void initializeFeed()}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-bold hover:bg-gray-50"
            >
              ↻ Refresh
            </button>
          </div>

          {/* Loading */}
          {loading && (
            <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center">
              <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              <p className="text-sm text-gray-500">
                Loading campus posts...
              </p>
            </div>
          )}

          {/* Empty Feed */}
          {!loading && posts.length === 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center">
              <div className="mb-4 text-5xl">💬</div>

              <h3 className="text-xl font-black">No posts yet</h3>

              <p className="mt-2 text-sm text-gray-500">
                Be the first student to share something with the community.
              </p>
            </div>
          )}

          {/* Posts */}
          {!loading &&
            posts.map((post) => {
              const isLiked = likedPosts.includes(post.id);
              const isLiking = likingPosts.includes(post.id);
              const count = likeCounts[post.id] || 0;

              return (
                <article
                  key={post.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-blue-600 to-indigo-600 font-black text-white">
                        {post.display_name?.charAt(0).toUpperCase() || "S"}
                      </div>

                      <div>
                        <h3 className="font-bold">
                          {post.display_name || "Student"}
                        </h3>

                        <p className="text-xs text-gray-500">
                          🎓 {post.university || "Institution not specified"}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          {new Date(post.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {post.user_id === userId && (
                      <button
                        onClick={() => deletePost(post.id)}
                        className="rounded-lg px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>

                  <p className="whitespace-pre-wrap wrap-break-word text-sm leading-7 text-gray-700">
                    {post.content}
                    {/* Like and Unlike Button */}
<div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
  <button
    onClick={() => void toggleLike(post.id)}
    disabled={isLiking}
    aria-pressed={isLiked}
    className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
      isLiked
        ? "bg-blue-50 text-blue-700"
        : "text-gray-600 hover:bg-gray-100"
    } disabled:opacity-50`}
  >
    <span className="text-lg">
      {isLiked ? "❤️" : "🤍"}
    </span>

    {isLiking
      ? "Please wait..."
      : isLiked
        ? "Unlike"
        : "Like"}
  </button>

  <span className="text-sm font-semibold text-gray-500">
    {count} {count === 1 ? "Like" : "Likes"}
  </span>
</div>
                  </p>

                  {/* Like Button */}
                  <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
                    <button
                      onClick={() => void toggleLike(post.id)}
                      disabled={isLiking}
                      aria-pressed={isLiked}
                      className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
                        isLiked
                          ? "bg-blue-50 text-blue-700"
                          : "text-gray-600 hover:bg-gray-100"
                      } disabled:opacity-50`}
                    >
                      <span className="text-lg">
                        {isLiked ? "❤️" : "🤍"}
                      </span>

                      {isLiking
                        ? "Please wait..."
                        : isLiked
                          ? "Liked"
                          : "Like"}
                    </button>

                    <span className="text-sm font-semibold text-gray-500">
                      {count} {count === 1 ? "Like" : "Likes"}
                    </span>
                  </div>
                </article>
              );
            })}
        </section>

        {/* Right Sidebar */}
        <aside className="space-y-5 lg:col-span-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <h3 className="text-lg font-black">Community Guidelines</h3>

            <div className="mt-4 space-y-3 text-sm leading-6 text-gray-600">
              <p>🤝 Respect other students.</p>
              <p>📢 Share useful and accurate information.</p>
              <p>🚫 Avoid harassment and harmful content.</p>
              <p>💡 Keep discussions constructive.</p>
            </div>
          </div>

          <div className="rounded-2xl bg-linear-to-br from-blue-900 to-indigo-700 p-6 text-white">
            <h3 className="text-xl font-black">
              CONNECT. DISCOVER. TRADE. BELONG.
            </h3>

            <p className="mt-3 text-sm leading-6 text-blue-100">
              CampusLink brings students, businesses and campus communities
              together.
            </p>

            <Link
              href="/marketplace"
              className="mt-5 inline-block rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-800"
            >
              Explore Marketplace
            </Link>
          </div>
        </aside>
      </div>

      <footer className="border-t border-gray-200 bg-white py-6 text-center text-xs text-gray-500">
        © 2026 CampusLink. CONNECT. DISCOVER. TRADE. BELONG.
      </footer>
    </main>
  );
}