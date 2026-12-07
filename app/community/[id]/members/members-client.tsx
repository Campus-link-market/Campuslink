"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import SiteHeader from "@/components/site-header";

type Member = {
  user_id: string;
  role: string;
  full_name: string;
  university: string;
};

type Community = {
  id: string;
  name: string;
};

export default function CommunityMembersClient({
  communityId,
}: {
  communityId: string;
}) {
  const router = useRouter();

  const [community, setCommunity] = useState<Community | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const loadMembers = useCallback(async () => {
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

    const { data: communityData, error: communityError } =
      await supabase
        .from("communities")
        .select("id, name")
        .eq("id", communityId)
        .maybeSingle();

    if (communityError || !communityData) {
      setMessage(
        communityError?.message || "Community not found."
      );
      setLoading(false);
      return;
    }

    setCommunity(communityData as Community);

    const { data: membership, error: membershipError } =
      await supabase
        .from("community_members")
        .select("user_id")
        .eq("community_id", communityId)
        .eq("user_id", user.id)
        .maybeSingle();

    if (membershipError || !membership) {
      setMessage(
        "You must be a member of this community to view its members."
      );
      setLoading(false);
      return;
    }

    const { data: memberData, error: memberError } =
      await supabase
        .from("community_members")
        .select("user_id, role")
        .eq("community_id", communityId);

    if (memberError) {
      setMessage(memberError.message);
      setLoading(false);
      return;
    }

    const memberRows = memberData || [];

    if (memberRows.length === 0) {
      setMembers([]);
      setLoading(false);
      return;
    }

    const userIds = memberRows.map((member) => member.user_id);

    const { data: profiles, error: profileError } =
      await supabase
        .from("profiles")
        .select("id, full_name, university")
        .in("id", userIds);

    if (profileError) {
      setMessage(
        "Member list loaded, but profile information could not be retrieved: " +
          profileError.message
      );
    }

    const profileMap = new Map(
      (profiles || []).map((profile) => [
        profile.id,
        profile,
      ])
    );

    const formattedMembers: Member[] = memberRows.map(
      (member) => {
        const profile = profileMap.get(member.user_id);

        return {
          user_id: member.user_id,
          role: member.role || "member",
          full_name: profile?.full_name || "CampusLink Member",
          university: profile?.university || "University not specified",
        };
      }
    );

    formattedMembers.sort((a, b) => {
      if (a.role === "admin") return -1;
      if (b.role === "admin") return 1;
      return a.full_name.localeCompare(b.full_name);
    });

    setMembers(formattedMembers);
    setLoading(false);
  }, [communityId, router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMembers();
  }, [loadMembers]);

  const filteredMembers = members.filter((member) => {
    const query = search.toLowerCase();

    return (
      member.full_name.toLowerCase().includes(query) ||
      member.university.toLowerCase().includes(query)
    );
  });

  return (
    <main className="min-h-screen bg-bg text-ink">
      <SiteHeader />

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link
          href={`/community/${communityId}`}
          className="text-sm font-semibold text-emerald-600"
        >
          ← Back to Community
        </Link>

        <div className="mt-6">
          <p className="text-sm font-bold text-emerald-600">
            CAMPUSLINK COMMUNITY
          </p>

          <h1 className="mt-2 text-3xl font-black">
            Members Directory
          </h1>

          <p className="mt-2 text-sm text-muted">
            {community?.name || "Community members"}
          </p>
        </div>

        {message && (
          <div className="mt-5 rounded-xl border border-border bg-card p-4 text-sm">
            {message}
          </div>
        )}

        {!loading && members.length > 0 && (
          <div className="mt-7">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search members by name or university..."
              className="w-full rounded-xl border border-border bg-card p-4 text-sm outline-none focus:border-emerald-500"
            />

            <p className="mt-3 text-sm text-muted">
              {filteredMembers.length} members found
            </p>
          </div>
        )}

        {loading ? (
          <p className="py-16 text-center text-muted">
            Loading members...
          </p>
        ) : members.length === 0 && !message ? (
          <div className="mt-8 rounded-2xl border border-border bg-card p-10 text-center">
            <h2 className="text-lg font-bold">
              No members found
            </h2>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMembers.map((member) => (
              <article
                key={member.user_id}
                className="rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-lg font-black text-emerald-600">
                    {member.full_name.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate font-bold">
                      {member.full_name}
                    </h2>

                    <p className="mt-1 truncate text-xs text-muted">
                      {member.university}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  {member.role === "admin" ? (
                    <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-600">
                      Community Admin
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600">
                      Member
                    </span>
                  )}
                </div>

                <Link
                  href={`/profile?id=${member.user_id}`}
                  className="mt-5 block rounded-xl border border-border px-4 py-2.5 text-center text-sm font-bold transition hover:border-emerald-600 hover:text-emerald-600"
                >
                  View Profile
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}