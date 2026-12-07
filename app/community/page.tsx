"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import SiteHeader from "@/components/site-header";

type Community = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  university: string | null;
  created_by: string;
  created_at: string;
};

type CommunityCard = Community & {
  memberCount: number;
  isMember: boolean;
  requestStatus: string | null;
};

const categories = [
  "Academic",
  "Department",
  "Faculty",
  "Hostel",
  "Technology",
  "Business",
  "Entertainment",
  "Sports",
  "General",
];

export default function CommunitiesPage() {
  const router = useRouter();

  const [communities, setCommunities] = useState<CommunityCard[]>([]);
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [showCreate, setShowCreate] = useState(false);
  const [message, setMessage] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");
  const [university, setUniversity] = useState("");

  const loadCommunities = useCallback(async () => {
    setLoading(true);
    setMessage("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      router.push("/login");
      return;
    }

    setUserId(user.id);

    const { data: communityData, error } = await supabase
      .from("communities")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    const { data: memberships } = await supabase
      .from("community_members")
      .select("community_id")
      .eq("user_id", user.id);

    const { data: requests } = await supabase
      .from("community_join_requests")
      .select("community_id, status")
      .eq("user_id", user.id);

    const memberIds = new Set(
      (memberships || []).map((item) => item.community_id)
    );

    const requestMap = new Map(
      (requests || []).map((item) => [
        item.community_id,
        item.status,
      ])
    );

    const rows = await Promise.all(
      ((communityData || []) as Community[]).map(async (community) => {
        const { count } = await supabase
          .from("community_members")
          .select("*", { count: "exact", head: true })
          .eq("community_id", community.id);

        return {
          ...community,
          memberCount: count || 0,
          isMember: memberIds.has(community.id),
          requestStatus: requestMap.get(community.id) || null,
        };
      })
    );

    setCommunities(rows);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCommunities();
  }, [loadCommunities]);

  async function createCommunity(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim()) {
      setMessage("Enter a community name.");
      return;
    }

    if (!userId) {
      setMessage("Please sign in again.");
      return;
    }

    setCreating(true);
    setMessage("");

    const { data, error } = await supabase
      .from("communities")
      .insert({
        name: name.trim(),
        description: description.trim(),
        category,
        university: university.trim() || null,
        created_by: userId,
      })
      .select()
      .single();

    if (error) {
      setMessage(error.message);
      setCreating(false);
      return;
    }

    const { error: memberError } = await supabase
      .from("community_members")
      .insert({
        community_id: data.id,
        user_id: userId,
        role: "admin",
      });

    if (memberError) {
      setMessage(
        "Community created, but admin membership could not be added: " +
          memberError.message
      );
      setCreating(false);
      await loadCommunities();
      return;
    }

    setName("");
    setDescription("");
    setCategory("General");
    setShowCreate(false);
    setCreating(false);

    router.push(`/community/${data.id}`);
  }

  async function requestToJoin(communityId: string) {
    setMessage("");

    const { error } = await supabase
      .from("community_join_requests")
      .insert({
        community_id: communityId,
        user_id: userId,
        status: "pending",
      });

    if (error) {
      setMessage(error.message);
      return;
    }

    await loadCommunities();
  }

  async function leaveCommunity(communityId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to leave this community?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("community_members")
      .delete()
      .eq("community_id", communityId)
      .eq("user_id", userId);

    if (error) {
      setMessage(error.message);
      return;
    }

    await loadCommunities();
  }

  const filteredCommunities = communities.filter((community) => {
    const matchesSearch =
      community.name.toLowerCase().includes(search.toLowerCase()) ||
      (community.description || "")
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      (community.university || "")
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesCategory =
      categoryFilter === "All" ||
      community.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  return (
    <main className="min-h-screen bg-bg text-ink">
      <SiteHeader />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-emerald-600">
              CAMPUSLINK COMMUNITY
            </p>
            <h1 className="mt-1 text-3xl font-black">Communities</h1>
            <p className="mt-2 max-w-xl text-sm text-muted">
              Find your people, share ideas, learn together and build
              connections across campuses.
            </p>
          </div>

          <button
            onClick={() => setShowCreate(!showCreate)}
            className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
          >
            {showCreate ? "Close" : "+ Create Community"}
          </button>
        </div>

        {message && (
          <div className="mt-5 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700">
            {message}
          </div>
        )}

        {showCreate && (
          <form
            onSubmit={createCommunity}
            className="mt-7 rounded-2xl border border-border bg-card p-5"
          >
            <h2 className="text-xl font-bold">Create a community</h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Community name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={80}
                  placeholder="e.g. UNIZIK Economics Students"
                  className="mt-2 w-full rounded-xl border border-border bg-bg p-3 font-normal outline-none"
                />
              </label>

              <label className="text-sm font-semibold">
                Category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-bg p-3 font-normal"
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-sm font-semibold sm:col-span-2">
                Description
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  maxLength={500}
                  placeholder="What is this community about?"
                  className="mt-2 w-full rounded-xl border border-border bg-bg p-3 font-normal outline-none"
                />
              </label>

              <label className="text-sm font-semibold sm:col-span-2">
                University or institution (optional)
                <input
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="e.g. Nnamdi Azikiwe University"
                  className="mt-2 w-full rounded-xl border border-border bg-bg p-3 font-normal outline-none"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="mt-5 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white disabled:opacity-50"
            >
              {creating ? "Creating..." : "Create Community"}
            </button>
          </form>
        )}

        <div className="mt-8">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search communities, topics or institutions..."
            className="w-full rounded-xl border border-border bg-card p-4 text-sm outline-none"
          />

          <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
            {["All", ...categories].map((item) => (
              <button
                key={item}
                onClick={() => setCategoryFilter(item)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${
                  categoryFilter === item
                    ? "bg-emerald-600 text-white"
                    : "border border-border bg-card text-muted"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-7 flex items-center justify-between">
          <h2 className="text-xl font-bold">Explore communities</h2>
          <span className="text-sm text-muted">
            {filteredCommunities.length} found
          </span>
        </div>

        {loading ? (
          <p className="py-12 text-center text-muted">
            Loading communities...
          </p>
        ) : filteredCommunities.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-border bg-card p-10 text-center">
            <h3 className="text-lg font-bold">No communities found</h3>
            <p className="mt-2 text-sm text-muted">
              Try another search or create the first community.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCommunities.map((community) => (
              <article
                key={community.id}
                className="rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600">
                    {community.category}
                  </span>
                  <span className="text-xs text-muted">
                    {community.memberCount} members
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-bold">
                  {community.name}
                </h3>

                <p className="mt-2 min-h-12 text-sm text-muted">
                  {community.description || "A CampusLink community."}
                </p>

                {community.university && (
                  <p className="mt-3 text-xs text-muted">
                    {community.university}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap gap-2">
                  <Link
                    href={`/community/${community.id}`}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white"
                  >
                    View Community
                  </Link>

                  <Link
                    href={`/community/${community.id}/members`}
                    className="rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:border-emerald-600"
                  >
                    Members
                  </Link>

                  {community.isMember ? (
                    <>
                      <span className="rounded-lg bg-emerald-500/10 px-4 py-2 text-sm font-bold text-emerald-600">
                        ✓ Joined
                      </span>

                      <button
                        onClick={() => leaveCommunity(community.id)}
                        className="rounded-lg border border-border px-4 py-2 text-sm font-semibold"
                      >
                        Leave
                      </button>
                    </>
                  ) : community.requestStatus === "pending" ? (
                    <span className="rounded-lg bg-amber-500/10 px-4 py-2 text-sm font-bold text-amber-600">
                      ◷ Pending Approval
                    </span>
                  ) : community.requestStatus === "accepted" ? (
                    <span className="rounded-lg bg-emerald-500/10 px-4 py-2 text-sm font-bold text-emerald-600">
                      ✓ Joined
                    </span>
                  ) : community.requestStatus === "rejected" ? (
                    <span className="rounded-lg bg-red-500/10 px-4 py-2 text-sm font-bold text-red-600">
                      Request Declined
                    </span>
                  ) : (
                    <button
                      onClick={() => requestToJoin(community.id)}
                      className="rounded-lg border border-emerald-600 px-4 py-2 text-sm font-bold text-emerald-600 hover:bg-emerald-600 hover:text-white"
                    >
                      + Request to Join
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}