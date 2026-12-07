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
};

type CommunityPost = {
  id: string;
  community_id: string;
  user_id: string;
  content: string;
  created_at: string;
};

type JoinRequest = {
  id: string;
  user_id: string;
  status: string;
  created_at: string;
};

type CommunityMember = {
  user_id: string;
  role: string;
};
type MemberProfile = {
  user_id: string;
  full_name: string;
  university: string;
};
type PostLike = {
  id: string;
  post_id: string;
  user_id: string;
};

type PostComment = {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
};

export default function CommunityDetailClient({
  communityId,
}: {
  communityId: string;
}) {
  const router = useRouter();

  const [community, setCommunity] = useState<Community | null>(null);
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("");
  const [isMember, setIsMember] = useState(false);
  const [requestStatus, setRequestStatus] = useState<string | null>(null);

  const [members, setMembers] = useState<CommunityMember[]>([]);
  const [memberProfiles, setMemberProfiles] = useState<
  Record<string, MemberProfile>
>({});
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [likes, setLikes] = useState<PostLike[]>([]);
  const [comments, setComments] = useState<PostComment[]>([]);

  const [commentTexts, setCommentTexts] = useState<Record<string, string>>(
    {}
  );

  const [postText, setPostText] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingComment, setSavingComment] = useState<string | null>(null);
  const [removingMember, setRemovingMember] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const isAdmin =
    Boolean(community) &&
    (role === "admin" || community?.created_by === userId);

  // LOAD COMMUNITY
  const loadCommunity = useCallback(async () => {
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

    const { data: communityData, error: communityError } = await supabase
      .from("communities")
      .select("*")
      .eq("id", communityId)
      .maybeSingle();

    if (communityError || !communityData) {
      setMessage(
        communityError?.message || "This community could not be found."
      );
      setCommunity(null);
      setLoading(false);
      return;
    }

    setCommunity(communityData as Community);

    const { data: membership, error: membershipError } = await supabase
      .from("community_members")
      .select("role")
      .eq("community_id", communityId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (membershipError) {
      setMessage(membershipError.message);
    }

    const member = Boolean(membership);

    setIsMember(member);
    setRole(membership?.role || "");

    const { data: ownRequest } = await supabase
      .from("community_join_requests")
      .select("status")
      .eq("community_id", communityId)
      .eq("user_id", user.id)
      .maybeSingle();

    setRequestStatus(ownRequest?.status || null);

    const admin =
      membership?.role === "admin" || communityData.created_by === user.id;

    // ADMIN DATA
    if (admin) {
      const { data: pendingRequests, error: requestError } = await supabase
        .from("community_join_requests")
        .select("id, user_id, status, created_at")
        .eq("community_id", communityId)
        .eq("status", "pending")
        .order("created_at", { ascending: true });

      if (requestError) {
        setMessage(requestError.message);
      }

      setRequests((pendingRequests || []) as JoinRequest[]);

      const { data: memberData, error: memberError } = await supabase
        .from("community_members")
        .select("user_id, role")
        .eq("community_id", communityId);

      if (memberError) {
        setMessage(memberError.message);
      }

      setMembers((memberData || []) as CommunityMember[]);
      const { data: profileData, error: profileError } =
  await supabase.rpc("get_community_member_profiles", {
    p_community_id: communityId,
  });

if (profileError) {
  setMessage(profileError.message);
} else {
  const profileMap: Record<string, MemberProfile> = {};

  (profileData || []).forEach((profile: MemberProfile) => {
    profileMap[profile.user_id] = profile;
  });

  setMemberProfiles(profileMap);
}
    } else {
      setRequests([]);
      setMembers([]);
    }

    // COMMUNITY DISCUSSIONS
    if (member) {
      const { data: postData, error: postError } = await supabase
        .from("community_posts")
        .select("*")
        .eq("community_id", communityId)
        .order("created_at", { ascending: false });

      if (postError) {
        setMessage(postError.message);
      }

      const loadedPosts = (postData || []) as CommunityPost[];

      setPosts(loadedPosts);

      const postIds = loadedPosts.map((post) => post.id);

      if (postIds.length > 0) {
        const [likesResult, commentsResult] = await Promise.all([
          supabase
            .from("community_post_likes")
            .select("id, post_id, user_id")
            .in("post_id", postIds),

          supabase
            .from("community_post_comments")
            .select("id, post_id, user_id, content, created_at")
            .in("post_id", postIds)
            .order("created_at", { ascending: true }),
        ]);

        if (likesResult.error) {
          setMessage(likesResult.error.message);
        } else {
          setLikes((likesResult.data || []) as PostLike[]);
        }

        if (commentsResult.error) {
          setMessage(commentsResult.error.message);
        } else {
          setComments((commentsResult.data || []) as PostComment[]);
        }
      } else {
        setLikes([]);
        setComments([]);
      }
    } else {
      setPosts([]);
      setLikes([]);
      setComments([]);
    }

    setLoading(false);
  }, [communityId, router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCommunity();
  }, [loadCommunity]);

  // REQUEST TO JOIN
  async function requestToJoin() {
    setSaving(true);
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
    } else {
      setRequestStatus("pending");
      setMessage("Your request has been sent to the community admins.");
    }

    setSaving(false);
  }

  // ACCEPT OR REJECT REQUEST
  async function reviewRequest(
    requestId: string,
    decision: "accepted" | "rejected"
  ) {
    setSaving(true);
    setMessage("");

    const { error } = await supabase.rpc(
      "review_community_join_request",
      {
        p_request_id: requestId,
        p_decision: decision,
      }
    );

    if (error) {
      setMessage(error.message);
    } else {
      setMessage(
        decision === "accepted"
          ? "Membership request accepted."
          : "Membership request rejected."
      );

      await loadCommunity();
    }

    setSaving(false);
  }

  // REMOVE MEMBER
  async function removeMember(memberId: string) {
    if (!isAdmin) return;

    if (memberId === userId) {
      setMessage("You cannot remove yourself from the admin dashboard.");
      return;
    }

    if (community?.created_by === memberId) {
      setMessage("The community creator cannot be removed.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to remove this member from the community?"
    );

    if (!confirmed) return;

    setRemovingMember(memberId);
    setMessage("");

    const { error } = await supabase
      .from("community_members")
      .delete()
      .eq("community_id", communityId)
      .eq("user_id", memberId);

    if (error) {
      setMessage(error.message);
    } else {
      setMembers((current) =>
        current.filter((member) => member.user_id !== memberId)
      );

      setMessage("Member removed successfully.");
    }

    setRemovingMember(null);
  }

  // PUBLISH DISCUSSION
  async function publishPost(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!postText.trim()) return;

    setSaving(true);
    setMessage("");

    const { error } = await supabase.from("community_posts").insert({
      community_id: communityId,
      user_id: userId,
      content: postText.trim(),
    });

    if (error) {
      setMessage(error.message);
    } else {
      setPostText("");
      await loadCommunity();
    }

    setSaving(false);
  }

  // DELETE DISCUSSION
  // Members can delete their own posts.
  // Admins can delete any post in their community.
  async function deletePost(postId: string) {
    const confirmed = window.confirm("Delete this discussion post?");

    if (!confirmed) return;

    let query = supabase
      .from("community_posts")
      .delete()
      .eq("id", postId)
      .eq("community_id", communityId);

    if (!isAdmin) {
      query = query.eq("user_id", userId);
    }

    const { error } = await query;

    if (error) {
      setMessage(error.message);
    } else {
      setPosts((current) =>
        current.filter((post) => post.id !== postId)
      );

      setLikes((current) =>
        current.filter((like) => like.post_id !== postId)
      );

      setComments((current) =>
        current.filter((comment) => comment.post_id !== postId)
      );

      setMessage("Discussion post deleted.");
    }
  }

  // LIKE OR UNLIKE
  async function toggleLike(postId: string) {
    const existingLike = likes.find(
      (like) => like.post_id === postId && like.user_id === userId
    );

    if (existingLike) {
      const { error } = await supabase
        .from("community_post_likes")
        .delete()
        .eq("id", existingLike.id)
        .eq("user_id", userId);

      if (error) {
        setMessage(error.message);
      } else {
        setLikes((current) =>
          current.filter((like) => like.id !== existingLike.id)
        );
      }
    } else {
      const { data, error } = await supabase
        .from("community_post_likes")
        .insert({
          post_id: postId,
          user_id: userId,
        })
        .select("id, post_id, user_id")
        .single();

      if (error) {
        setMessage(error.message);
      } else if (data) {
        setLikes((current) => [...current, data as PostLike]);
      }
    }
  }

  // PUBLISH COMMENT
  async function publishComment(
    e: React.FormEvent<HTMLFormElement>,
    postId: string
  ) {
    e.preventDefault();

    const content = (commentTexts[postId] || "").trim();

    if (!content) return;

    setSavingComment(postId);
    setMessage("");

    const { data, error } = await supabase
      .from("community_post_comments")
      .insert({
        post_id: postId,
        user_id: userId,
        content,
      })
      .select("id, post_id, user_id, content, created_at")
      .single();

    if (error) {
      setMessage(error.message);
    } else if (data) {
      setComments((current) => [
        ...current,
        data as PostComment,
      ]);

      setCommentTexts((current) => ({
        ...current,
        [postId]: "",
      }));
    }

    setSavingComment(null);
  }

  // DELETE COMMENT
  async function deleteComment(commentId: string) {
    const confirmed = window.confirm("Delete this comment?");

    if (!confirmed) return;

    const { error } = await supabase
      .from("community_post_comments")
      .delete()
      .eq("id", commentId)
      .eq("user_id", userId);

    if (error) {
      setMessage(error.message);
    } else {
      setComments((current) =>
        current.filter((comment) => comment.id !== commentId)
      );
    }
  }

  // SHARE DISCUSSION
  async function sharePost(post: CommunityPost) {
    const shareUrl = `${window.location.origin}/community/${communityId}#post-${post.id}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: community?.name || "CampusLink Community",
          text: post.content,
          url: shareUrl,
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setMessage("Discussion link copied successfully!");
      } else {
        window.prompt("Copy this discussion link:", shareUrl);
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        setMessage("Could not share this discussion. Please try again.");
      }
    }
  }

  // LOADING SCREEN
  if (loading) {
    return (
      <main className="min-h-screen bg-bg text-ink">
        <SiteHeader />
        <p className="py-20 text-center text-muted">
          Loading community...
        </p>
      </main>
    );
  }

  // COMMUNITY NOT FOUND
  if (!community) {
    return (
      <main className="min-h-screen bg-bg text-ink">
        <SiteHeader />

        <div className="mx-auto max-w-2xl px-5 py-20 text-center">
          <h1 className="text-2xl font-black">
            Community not found
          </h1>

          <p className="mt-3 text-sm text-muted">
            {message ||
              "This community may have been removed or is unavailable."}
          </p>

          <Link
            href="/community"
            className="mt-6 inline-block rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white"
          >
            Back to Communities
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-bg text-ink">
      <SiteHeader />

      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6">

        <Link
          href="/community"
          className="text-sm font-semibold text-emerald-600"
        >
          ← Back to Communities
        </Link>

        {/* COMMUNITY INFORMATION */}
        <section className="mt-5 rounded-2xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600">
              {community.category}
            </span>

            {isAdmin && (
              <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-600">
                Community Admin
              </span>
            )}
          </div>

          <h1 className="mt-4 text-3xl font-black">
            {community.name}
          </h1>

          <p className="mt-3 text-sm leading-6 text-muted">
            {community.description ||
              "Welcome to this CampusLink community."}
          </p>

          {community.university && (
            <p className="mt-3 text-sm text-muted">
              {community.university}
            </p>
          )}
        </section>

        {/* NOTIFICATIONS */}
        {message && (
          <div className="mt-5 rounded-xl border border-border bg-card p-3 text-sm">
            {message}
          </div>
        )}

        {/* ADMIN DASHBOARD */}
        {isAdmin && (
          <section className="mt-7">
            <div className="mb-4">
              <h2 className="text-2xl font-black">
                Community Admin Dashboard
              </h2>

              <p className="mt-1 text-sm text-muted">
                Manage your community, members and discussions.
              </p>
            </div>

            {/* STATISTICS */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-5">
                <p className="text-sm text-muted">
                  Total Members
                </p>

                <p className="mt-2 text-3xl font-black text-emerald-600">
                  {members.length}
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5">
                <p className="text-sm text-muted">
                  Pending Requests
                </p>

                <p className="mt-2 text-3xl font-black text-amber-600">
                  {requests.length}
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5">
                <p className="text-sm text-muted">
                  Discussions
                </p>

                <p className="mt-2 text-3xl font-black">
                  {posts.length}
                </p>
              </div>
            </div>

            {/* MEMBERS MANAGEMENT */}
            <section className="mt-5 rounded-2xl border border-border bg-card p-5">
              <h3 className="text-lg font-bold">
                Member Management
              </h3>

              <p className="mt-1 text-sm text-muted">
                View your community members and remove members when necessary.
              </p>

              {members.length === 0 ? (
                <p className="mt-4 text-sm text-muted">
                  No members found.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {members.map((member) => (
                    <div
                      key={member.user_id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold">
  {member.user_id === userId
    ? `${memberProfiles[member.user_id]?.full_name || "You"} (You)`
    : memberProfiles[member.user_id]?.full_name ||
      "CampusLink Student"}
</p>

<p className="mt-1 text-xs text-muted">
  {memberProfiles[member.user_id]?.university ||
    "University not specified"}
</p>

                        <span
                          className={`mt-1 inline-block rounded-full px-2 py-1 text-[10px] font-bold ${
                            member.role === "admin"
                              ? "bg-amber-500/10 text-amber-600"
                              : "bg-emerald-500/10 text-emerald-600"
                          }`}
                        >
                          {member.role || "Member"}
                        </span>
                      </div>

                      {member.user_id !== userId &&
                        member.user_id !== community.created_by && (
                          <button
                            onClick={() => removeMember(member.user_id)}
                            disabled={
                              removingMember === member.user_id
                            }
                            className="rounded-lg border border-red-500/30 px-3 py-2 text-xs font-bold text-red-500 disabled:opacity-50"
                          >
                            {removingMember === member.user_id
                              ? "Removing..."
                              : "Remove Member"}
                          </button>
                        )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* JOIN REQUEST MANAGEMENT */}
            <section className="mt-5 rounded-2xl border border-border bg-card p-5">
              <h3 className="text-lg font-bold">
                Membership Requests
              </h3>

              <p className="mt-1 text-sm text-muted">
                Review students who want to join this community.
              </p>

              {requests.length === 0 ? (
                <p className="mt-4 text-sm text-muted">
                  There are no pending requests.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {requests.map((request) => (
                    <div
                      key={request.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3"
                    >
                      <div>
                        <p className="text-sm font-bold">
  {memberProfiles[request.user_id]?.full_name ||
    "CampusLink Student"}
</p>

<p className="mt-1 text-xs text-muted">
  {memberProfiles[request.user_id]?.university ||
    "University not specified"}
</p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() =>
                            reviewRequest(request.id, "accepted")
                          }
                          disabled={saving}
                          className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                        >
                          Accept
                        </button>

                        <button
                          onClick={() =>
                            reviewRequest(request.id, "rejected")
                          }
                          disabled={saving}
                          className="rounded-lg border border-border px-3 py-2 text-xs font-bold disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </section>
        )}

        {/* JOIN COMMUNITY */}
        {!isMember && (
          <section className="mt-6 rounded-2xl border border-border bg-card p-6 text-center">
            <h2 className="text-xl font-bold">
              Join this community
            </h2>

            <p className="mt-2 text-sm text-muted">
              You need to become a member before you can participate in discussions.
            </p>

            {requestStatus === "pending" ? (
              <p className="mt-5 font-semibold text-amber-600">
                Your join request is awaiting admin approval.
              </p>
            ) : requestStatus === "accepted" ? (
              <p className="mt-5 font-semibold text-emerald-600">
                Your request was accepted. Refresh the page if membership is not showing yet.
              </p>
            ) : requestStatus === "rejected" ? (
              <p className="mt-5 text-sm text-muted">
                Your previous request was declined. Contact a community admin if you would like to join.
              </p>
            ) : (
              <button
                onClick={requestToJoin}
                disabled={saving}
                className="mt-5 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white disabled:opacity-50"
              >
                {saving ? "Sending..." : "Request to Join"}
              </button>
            )}
          </section>
        )}

        {/* COMMUNITY DISCUSSIONS */}
        {isMember && (
          <section className="mt-8">
            <h2 className="text-xl font-black">
              Community Discussions
            </h2>

            <p className="mt-1 text-sm text-muted">
              Share ideas, ask questions and connect with members.
            </p>

            {/* CREATE POST */}
            <form
              onSubmit={publishPost}
              className="mt-4 rounded-2xl border border-border bg-card p-4"
            >
              <textarea
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                rows={4}
                maxLength={3000}
                placeholder="Share something with your community..."
                className="w-full resize-y bg-transparent text-sm outline-none"
              />

              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  disabled={saving || !postText.trim()}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                >
                  {saving ? "Posting..." : "Publish Post"}
                </button>
              </div>
            </form>

            {/* POSTS */}
            <div className="mt-5 space-y-4">
              {posts.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card p-8 text-center">
                  <p className="font-semibold">
                    No discussions yet
                  </p>

                  <p className="mt-2 text-sm text-muted">
                    Start the first conversation in this community.
                  </p>
                </div>
              ) : (
                posts.map((post) => {
                  const postLikes = likes.filter(
                    (like) => like.post_id === post.id
                  );

                  const userLiked = postLikes.some(
                    (like) => like.user_id === userId
                  );

                  const postComments = comments.filter(
                    (comment) => comment.post_id === post.id
                  );

                  return (
                    <article
                      key={post.id}
                      id={`post-${post.id}`}
                      className="rounded-2xl border border-border bg-card p-5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs text-muted">
                          Member ·{" "}
                          {new Date(post.created_at).toLocaleString()}
                        </p>

                        {(post.user_id === userId || isAdmin) && (
                          <button
                            onClick={() => deletePost(post.id)}
                            className="text-xs font-semibold text-red-500"
                          >
                            Delete
                          </button>
                        )}
                      </div>

                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6">
                        {post.content}
                      </p>

                      {/* LIKE, COMMENT AND SHARE */}
                      <div className="mt-5 flex flex-wrap items-center gap-5 border-y border-border py-3">
                        <button
                          onClick={() => toggleLike(post.id)}
                          className={`text-sm font-semibold transition ${
                            userLiked
                              ? "text-emerald-600"
                              : "text-muted hover:text-emerald-600"
                          }`}
                        >
                          {userLiked ? "♥ Liked" : "♡ Like"} ·{" "}
                          {postLikes.length}
                        </button>

                        <span className="text-sm text-muted">
                          💬 {postComments.length} Comments
                        </span>

                        <button
                          onClick={() => sharePost(post)}
                          className="text-sm font-semibold text-muted hover:text-emerald-600"
                        >
                          ↗ Share
                        </button>
                      </div>

                      {/* COMMENTS */}
                      <div className="mt-4">
                        <h3 className="text-sm font-bold">
                          Comments
                        </h3>

                        {postComments.length > 0 ? (
                          <div className="mt-3 space-y-3">
                            {postComments.map((comment) => (
                              <div
                                key={comment.id}
                                className="rounded-xl bg-bg p-3"
                              >
                                <div className="flex items-center justify-between gap-3">
                                  <p className="text-xs font-bold text-emerald-600">
                                    {comment.user_id === userId
                                      ? "You"
                                      : `Member · ${comment.user_id.slice(0, 8)}`}
                                  </p>

                                  <div className="flex items-center gap-3">
                                    <span className="text-[10px] text-muted">
                                      {new Date(
                                        comment.created_at
                                      ).toLocaleString()}
                                    </span>

                                    {comment.user_id === userId && (
                                      <button
                                        onClick={() =>
                                          deleteComment(comment.id)
                                        }
                                        className="text-xs font-semibold text-red-500"
                                      >
                                        Delete
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <p className="mt-2 whitespace-pre-wrap text-sm">
                                  {comment.content}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 text-xs text-muted">
                            No comments yet. Start the conversation.
                          </p>
                        )}

                        {/* WRITE COMMENT */}
                        <form
                          onSubmit={(e) =>
                            publishComment(e, post.id)
                          }
                          className="mt-4 flex gap-2"
                        >
                          <input
                            type="text"
                            value={commentTexts[post.id] || ""}
                            onChange={(e) =>
                              setCommentTexts((current) => ({
                                ...current,
                                [post.id]: e.target.value,
                              }))
                            }
                            maxLength={2000}
                            placeholder="Write a comment..."
                            className="min-w-0 flex-1 rounded-xl border border-border bg-bg px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                          />

                          <button
                            type="submit"
                            disabled={
                              savingComment === post.id ||
                              !(commentTexts[post.id] || "").trim()
                            }
                            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                          >
                            {savingComment === post.id
                              ? "..."
                              : "Send"}
                          </button>
                        </form>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}