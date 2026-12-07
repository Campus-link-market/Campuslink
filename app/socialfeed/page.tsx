"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { supabase } from "@/lib/supabase";

type Post = {
  id: number;
  user_id: string;
  display_name: string;
  university: string | null;
  content: string;
  media_type: string | null;
  media_url: string | null;
  media_path: string | null;
  created_at: string;
  likes_count?: number;
  comments_count?: number;
};

type Comment = {
  id: number;
  post_id: number;
  user_id: string;
  display_name: string;
  content: string;
  created_at: string;
};

type Profile = {
  id: string;
  full_name: string | null;
  university: string | null;
};

type FriendRequest = {
  id: string;
  requester_id: string;
  receiver_id: string;
  status: string;
};

type FeedTab = "For You" | "Friends" | "News";

const SAVED_KEY = "campuslink_saved_posts";

function timeAgo(date: string) {
  const seconds = Math.floor(
    (Date.now() - new Date(date).getTime()) / 1000
  );

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;

  return `${Math.floor(seconds / 86400)}d ago`;
}

function Avatar({ name }: { name: string }) {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white">
      {(name || "C").charAt(0).toUpperCase()}
    </div>
  );
}

function VideoPost({
  url,
  active,
}: {
  url: string;
  active: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (active) {
      void video.play().catch(() => {
        setPlaying(false);
      });
    } else {
      video.pause();
    }
  }, [active]);

  return (
    <div className="relative h-full w-full bg-black">
      <video
        ref={videoRef}
        src={url}
        className="h-full w-full object-contain"
        loop
        playsInline
        muted={muted}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onClick={() => {
          const video = videoRef.current;
          if (!video) return;

          if (video.paused) {
            void video.play();
          } else {
            video.pause();
          }
        }}
      />

      <button
        onClick={() => setMuted((value) => !value)}
        className="absolute right-4 top-4 rounded-full bg-black/50 px-4 py-2 text-sm text-white"
      >
        {muted ? "Unmute" : "Mute"}
      </button>

      {!playing && (
        <button
          onClick={() => void videoRef.current?.play()}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/50 p-5 text-3xl text-white"
        >
          ▶
        </button>
      )}
    </div>
  );
}

export default function SocialFeedPage() {
  const [userId, setUserId] = useState("");
  const [displayName, setDisplayName] = useState("CampusLink Student");
  const [university, setUniversity] = useState("");

  const [posts, setPosts] = useState<Post[]>([]);
  const [activeTab, setActiveTab] = useState<FeedTab>("For You");
  const [loading, setLoading] = useState(true);

  const [likedPosts, setLikedPosts] = useState<number[]>([]);
  const [savedPosts, setSavedPosts] = useState<number[]>([]);

  const [showCreate, setShowCreate] = useState(false);
  const [newContent, setNewContent] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [publishing, setPublishing] = useState(false);

  const [commentsPost, setCommentsPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [friends, setFriends] = useState<string[]>([]);
  const [friendSearch, setFriendSearch] = useState("");

  const [message, setMessage] = useState("");

  const [activeVideoId, setActiveVideoId] = useState<number | null>(null);

  const lastTapRef = useRef(0);

  // LOAD SAVED POSTS

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(SAVED_KEY);
        if (saved) setSavedPosts(JSON.parse(saved) as number[]);
      } catch {
        setSavedPosts([]);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // GET USER

  useEffect(() => {
    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        window.location.href = "/login";
        return;
      }

      setUserId(user.id);

      const metadata = user.user_metadata || {};

      setDisplayName(
        metadata.full_name ||
          metadata.name ||
          metadata.display_name ||
          "CampusLink Student"
      );

      setUniversity(metadata.university || "");
    }

    void loadUser();
  }, []);

  // LOAD POSTS

  const loadPosts = useCallback(async () => {
    if (!userId) return;

    setLoading(true);

    const { data, error } = await supabase
      .from("campus_posts")
      .select(
        "id,user_id,display_name,university,content,media_type,media_url,media_path,created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    const postData = (data || []) as Post[];
    const postIds = postData.map((post) => post.id);

    if (postIds.length > 0) {
      const [likesResult, commentsResult] = await Promise.all([
        supabase
          .from("post_likes")
          .select("post_id,user_id")
          .in("post_id", postIds),

        supabase
          .from("post_comments")
          .select("post_id")
          .in("post_id", postIds),
      ]);

      const likes = likesResult.data || [];
      const commentRows = commentsResult.data || [];

      const likedByMe = likes
        .filter((like) => like.user_id === userId)
        .map((like) => like.post_id);

      setLikedPosts(likedByMe);

      const updatedPosts = postData.map((post) => ({
        ...post,
        likes_count: likes.filter(
          (like) => like.post_id === post.id
        ).length,
        comments_count: commentRows.filter(
          (comment) => comment.post_id === post.id
        ).length,
      }));

      setPosts(updatedPosts);
    } else {
      setPosts([]);
      setLikedPosts([]);
    }

    setLoading(false);
  }, [userId]);

  useEffect(() => {
    if (userId) void loadPosts();
  }, [userId, loadPosts]);

  // LIKE / UNLIKE

  async function toggleLike(post: Post) {
    if (!userId) return;

    const alreadyLiked = likedPosts.includes(post.id);

    if (alreadyLiked) {
      setLikedPosts((previous) =>
        previous.filter((id) => id !== post.id)
      );

      setPosts((previous) =>
        previous.map((item) =>
          item.id === post.id
            ? {
                ...item,
                likes_count: Math.max(
                  0,
                  (item.likes_count || 0) - 1
                ),
              }
            : item
        )
      );

      const { error } = await supabase
        .from("post_likes")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", userId);

      if (error) {
        setMessage(error.message);
        void loadPosts();
      }
    } else {
      setLikedPosts((previous) => [...previous, post.id]);

      setPosts((previous) =>
        previous.map((item) =>
          item.id === post.id
            ? {
                ...item,
                likes_count: (item.likes_count || 0) + 1,
              }
            : item
        )
      );

      const { error } = await supabase
        .from("post_likes")
        .insert({
          post_id: post.id,
          user_id: userId,
        });

      if (error) {
        setMessage(error.message);
        void loadPosts();
      }
    }
  }

  // DOUBLE TAP TO LIKE

  function handleDoubleTap(post: Post, tapTime: number) {
    if (tapTime - lastTapRef.current < 300) {
      if (!likedPosts.includes(post.id)) {
        void toggleLike(post);
      }
    }

    lastTapRef.current = tapTime;
  }

  // SAVE POST

  function toggleSave(postId: number) {
    const alreadySaved = savedPosts.includes(postId);

    const updated = alreadySaved
      ? savedPosts.filter((id) => id !== postId)
      : [...savedPosts, postId];

    setSavedPosts(updated);
    localStorage.setItem(SAVED_KEY, JSON.stringify(updated));
  }

  // SHARE POST

  async function sharePost(post: Post) {
    const url = `${window.location.origin}/socialfeed`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "CampusLink",
          text: post.content,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("Feed link copied.");
      }
    } catch {
      // Sharing cancelled.
    }
  }

  // CREATE POST

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] || null;

    if (!file) {
      setMediaFile(null);
      return;
    }

    if (
      !file.type.startsWith("image/") &&
      !file.type.startsWith("video/")
    ) {
      setMessage("Please choose an image or video.");
      event.target.value = "";
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setMessage("The file must be smaller than 100MB.");
      event.target.value = "";
      return;
    }

    setMediaFile(file);
  }

  async function createPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!userId) return;

    if (!newContent.trim() && !mediaFile) {
      setMessage("Write something or select a photo/video.");
      return;
    }

    setPublishing(true);
    setMessage("");

    let mediaUrl: string | null = null;
    let mediaPath: string | null = null;
    let mediaType: string | null = null;

    if (mediaFile) {
      const extension = mediaFile.name.split(".").pop() || "file";

      mediaPath = `${userId}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("campus-media")
        .upload(mediaPath, mediaFile);

      if (uploadError) {
        setMessage(uploadError.message);
        setPublishing(false);
        return;
      }

      const { data } = supabase.storage
        .from("campus-media")
        .getPublicUrl(mediaPath);

      mediaUrl = data.publicUrl;
      mediaType = mediaFile.type.startsWith("video/")
        ? "video"
        : "image";
    }

    const { error } = await supabase.from("campus_posts").insert({
      user_id: userId,
      display_name: displayName,
      university: university || null,
      content: newContent.trim(),
      media_type: mediaType,
      media_url: mediaUrl,
      media_path: mediaPath,
    });

    if (error) {
      setMessage(error.message);
      setPublishing(false);
      return;
    }

    setNewContent("");
    setMediaFile(null);
    setShowCreate(false);
    setPublishing(false);

    await loadPosts();
  }

  // DELETE OWN POST

  async function deletePost(post: Post) {
    if (post.user_id !== userId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this post?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("campus_posts")
      .delete()
      .eq("id", post.id)
      .eq("user_id", userId);

    if (error) {
      setMessage(error.message);
      return;
    }

    if (post.media_path) {
      await supabase.storage
        .from("campus-media")
        .remove([post.media_path]);
    }

    setPosts((previous) =>
      previous.filter((item) => item.id !== post.id)
    );
  }

  // COMMENTS

  async function openComments(post: Post) {
    setCommentsPost(post);
    setComments([]);
    setLoadingComments(true);

    const { data, error } = await supabase
      .from("post_comments")
      .select("*")
      .eq("post_id", post.id)
      .order("created_at", { ascending: true });

    if (error) {
      setMessage(error.message);
    } else {
      setComments((data || []) as Comment[]);
    }

    setLoadingComments(false);
  }

  async function addComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!commentsPost || !commentText.trim()) return;

    const { error } = await supabase.from("post_comments").insert({
      post_id: commentsPost.id,
      user_id: userId,
      display_name: displayName,
      content: commentText.trim(),
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    setCommentText("");
    await openComments(commentsPost);
    await loadPosts();
  }

  async function deleteComment(comment: Comment) {
    if (comment.user_id !== userId) return;

    const { error } = await supabase
      .from("post_comments")
      .delete()
      .eq("id", comment.id)
      .eq("user_id", userId);

    if (error) {
      setMessage(error.message);
      return;
    }

    setComments((previous) =>
      previous.filter((item) => item.id !== comment.id)
    );

    await loadPosts();
  }

  // FRIENDS

  const loadFriends = useCallback(async () => {
    if (!userId) return;

    const [profilesResult, requestsResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("id,full_name,university")
        .neq("id", userId),

      supabase
        .from("friend_requests")
        .select("*")
        .or(`requester_id.eq.${userId},receiver_id.eq.${userId}`),
    ]);

    setProfiles((profilesResult.data || []) as Profile[]);

    const requestData = (requestsResult.data || []) as FriendRequest[];
    setRequests(requestData);

    setFriends(
      requestData
        .filter((request) => request.status === "accepted")
        .map((request) =>
          request.requester_id === userId
            ? request.receiver_id
            : request.requester_id
        )
    );
  }, [userId]);

  useEffect(() => {
    if (activeTab !== "Friends" || !userId) return;

    const timer = window.setTimeout(() => {
      void loadFriends();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [activeTab, userId, loadFriends]);

  async function sendFriendRequest(receiverId: string) {
    const existing = requests.find(
      (request) =>
        (request.requester_id === userId &&
          request.receiver_id === receiverId) ||
        (request.requester_id === receiverId &&
          request.receiver_id === userId)
    );

    if (existing) return;

    const { error } = await supabase.from("friend_requests").insert({
      requester_id: userId,
      receiver_id: receiverId,
      status: "pending",
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    await loadFriends();
  }

  async function respondToRequest(
    requestId: string,
    status: "accepted" | "rejected"
  ) {
    const { error } = await supabase
      .from("friend_requests")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", requestId)
      .eq("receiver_id", userId);

    if (error) {
      setMessage(error.message);
      return;
    }

    await loadFriends();
  }

  async function removeFriend(friendId: string) {
    const { error } = await supabase
      .from("friend_requests")
      .delete()
      .eq("status", "accepted")
      .or(
        `and(requester_id.eq.${userId},receiver_id.eq.${friendId}),and(requester_id.eq.${friendId},receiver_id.eq.${userId})`
      );

    if (error) {
      setMessage(error.message);
      return;
    }

    await loadFriends();
  }

  // FILTER POSTS

  const visiblePosts = posts.filter((post) => {
    if (activeTab === "Friends") {
      return friends.includes(post.user_id) || post.user_id === userId;
    }

    return true;
  });

  const pendingRequests = requests.filter(
    (request) =>
      request.receiver_id === userId &&
      request.status === "pending"
  );

  const filteredProfiles = profiles.filter((profile) => {
    const search = friendSearch.toLowerCase();

    return (
      (profile.full_name || "").toLowerCase().includes(search) ||
      (profile.university || "").toLowerCase().includes(search)
    );
  });

  return (
    <main className="h-dvh overflow-hidden bg-black text-white">
      {/* TOP NAVIGATION */}

      <header className="fixed left-0 right-0 top-0 z-40 flex h-16 items-center justify-between border-b border-white/10 bg-black/90 px-4 backdrop-blur-xl">
        <a href="/dashboard" className="text-xl font-black tracking-tight">
          Campus<span className="text-emerald-500">Link</span>
        </a>

        <div className="flex items-center gap-4">
          <span className="hidden text-xs text-white/50 sm:block">
            CONNECT. DISCOVER. TRADE. BELONG.
          </span>

          <a
            href="/dashboard"
            className="rounded-full border border-white/20 px-3 py-2 text-xs"
          >
            Dashboard
          </a>
        </div>
      </header>

      {/* FEED TABS */}

      <nav className="fixed left-0 right-0 top-16 z-30 flex h-12 items-center justify-center gap-10 border-b border-white/10 bg-black/90 backdrop-blur-xl">
        {(["For You", "Friends", "News"] as FeedTab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`h-full border-b-2 px-2 text-sm font-semibold ${
              activeTab === tab
                ? "border-emerald-500 text-white"
                : "border-transparent text-white/50"
            }`}
          >
            {tab}
          </button>
        ))}
      </nav>

      {/* MAIN CONTENT */}

      {activeTab === "Friends" ? (
        <section className="absolute bottom-0 left-0 right-0 top-28 overflow-y-auto bg-zinc-950 px-4 pb-28 pt-6">
          <div className="mx-auto max-w-2xl">
            <h1 className="text-2xl font-bold">Friends</h1>
            <p className="mt-1 text-sm text-white/50">
              Connect with students across campuses.
            </p>

            {pendingRequests.length > 0 && (
              <div className="mt-8">
                <h2 className="mb-4 font-bold">
                  Friend Requests ({pendingRequests.length})
                </h2>

                {pendingRequests.map((request) => {
                  const profile = profiles.find(
                    (item) => item.id === request.requester_id
                  );

                  return (
                    <div
                      key={request.id}
                      className="mb-3 flex items-center justify-between rounded-2xl border border-white/10 bg-zinc-900 p-4"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={profile?.full_name || "Student"}
                        />
                        <div>
                          <p className="font-semibold">
                            {profile?.full_name || "CampusLink Student"}
                          </p>
                          <p className="text-xs text-white/50">
                            {profile?.university || "University not specified"}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() =>
                            void respondToRequest(request.id, "accepted")
                          }
                          className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold"
                        >
                          Accept
                        </button>

                        <button
                          onClick={() =>
                            void respondToRequest(request.id, "rejected")
                          }
                          className="rounded-lg bg-white/10 px-3 py-2 text-xs"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-8">
              <h2 className="mb-4 font-bold">Discover Students</h2>

              <input
                value={friendSearch}
                onChange={(event) =>
                  setFriendSearch(event.target.value)
                }
                placeholder="Search students or universities..."
                className="mb-5 w-full rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-sm outline-none focus:border-emerald-500"
              />

              <div className="space-y-3">
                {filteredProfiles.map((profile) => {
                  const isFriend = friends.includes(profile.id);

                  const request = requests.find(
                    (item) =>
                      (item.requester_id === userId &&
                        item.receiver_id === profile.id) ||
                      (item.requester_id === profile.id &&
                        item.receiver_id === userId)
                  );

                  return (
                    <div
                      key={profile.id}
                      className="flex items-center justify-between rounded-2xl border border-white/10 bg-zinc-900 p-4"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar name={profile.full_name || "Student"} />

                        <div>
                          <p className="font-semibold">
                            {profile.full_name || "CampusLink Student"}
                          </p>
                          <p className="text-xs text-white/50">
                            {profile.university || "University not specified"}
                          </p>
                        </div>
                      </div>

                      {isFriend ? (
                        <button
                          onClick={() => void removeFriend(profile.id)}
                          className="rounded-lg border border-white/20 px-3 py-2 text-xs"
                        >
                          Friends
                        </button>
                      ) : request?.status === "pending" ? (
                        <span className="text-xs text-amber-400">
                          {request.requester_id === userId
                            ? "Request sent"
                            : "Request received"}
                        </span>
                      ) : request?.status === "rejected" ? (
                        <span className="text-xs text-white/40">
                          Not connected
                        </span>
                      ) : (
                        <button
                          onClick={() =>
                            void sendFriendRequest(profile.id)
                          }
                          className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold"
                        >
                          Add Friend
                        </button>
                      )}
                    </div>
                  );
                })}

                {filteredProfiles.length === 0 && (
                  <p className="py-8 text-center text-sm text-white/40">
                    No students found.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section
          className="absolute bottom-0 left-0 right-0 top-28 overflow-y-auto bg-black"
          onScroll={(event) => {
            const container = event.currentTarget;
            const sections = Array.from(
              container.querySelectorAll<HTMLElement>("[data-post-id]")
            );

            const middle = container.scrollTop + container.clientHeight / 2;

            let closest: HTMLElement | null = null;
            let closestDistance = Infinity;

            sections.forEach((section) => {
              const center =
                section.offsetTop + section.offsetHeight / 2;

              const distance = Math.abs(center - middle);

              if (distance < closestDistance) {
                closestDistance = distance;
                closest = section;
              }
            });

            if (closest) {
              const id = Number(closest.dataset.postId);
              setActiveVideoId(id);
            }
          }}
        >
          {loading ? (
            <div className="flex h-full items-center justify-center text-white/50">
              Loading CampusLink feed...
            </div>
          ) : visiblePosts.length === 0 ? (
            <div className="flex min-h-full flex-col items-center justify-center px-6 text-center">
              <div className="mb-4 text-5xl">🎬</div>
              <h2 className="text-xl font-bold">
                {activeTab === "Friends"
                  ? "Your friends' feed is waiting"
                  : "Your feed starts here"}
              </h2>
              <p className="mt-2 max-w-sm text-sm text-white/50">
                Share your first campus moment, photo or video.
              </p>
              <button
                onClick={() => setShowCreate(true)}
                className="mt-6 rounded-full bg-emerald-600 px-6 py-3 font-bold"
              >
                Create a post
              </button>
            </div>
          ) : (
            visiblePosts.map((post) => {
              const liked = likedPosts.includes(post.id);
              const saved = savedPosts.includes(post.id);

              return (
                <article
                  key={post.id}
                  data-post-id={post.id}
                  className="relative mx-auto flex min-h-full w-full max-w-3xl snap-start items-center justify-center overflow-hidden border-b border-white/10 bg-zinc-950"
                >
                  {/* MEDIA */}

                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    onTouchEnd={(event) =>
                      handleDoubleTap(post, event.timeStamp)
                    }
                  >
                    {post.media_type === "video" && post.media_url ? (
                      <VideoPost
                        url={post.media_url}
                        active={activeVideoId === post.id}
                      />
                    ) : post.media_type === "image" && post.media_url ? (
                      <img
                        src={post.media_url}
                        alt="Campus post"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-950 via-zinc-950 to-black p-10">
                        <p className="max-w-xl text-center text-2xl font-semibold leading-relaxed sm:text-4xl">
                          {post.content}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* GRADIENT */}

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/20" />

                  {/* CREATOR AND CAPTION */}

                  <div className="absolute bottom-7 left-4 right-20 z-10">
                    <div className="mb-3 flex items-center gap-3">
                      <Avatar name={post.display_name} />

                      <div>
                        <p className="font-bold">
                          {post.display_name}
                        </p>
                        <p className="text-xs text-white/60">
                          {post.university || "CampusLink Student"}
                          {" · "}
                          {timeAgo(post.created_at)}
                        </p>
                      </div>
                    </div>

                    {post.content &&
                      (post.media_type === "image" ||
                        post.media_type === "video") && (
                        <p className="max-w-xl whitespace-pre-wrap text-sm leading-relaxed">
                          {post.content}
                        </p>
                      )}

                    {post.user_id === userId && (
                      <button
                        onClick={() => void deletePost(post)}
                        className="mt-3 rounded-lg bg-black/50 px-3 py-2 text-xs text-red-300"
                      >
                        Delete post
                      </button>
                    )}
                  </div>

                  {/* ACTION BUTTONS */}

                  <div className="absolute bottom-9 right-3 z-20 flex flex-col items-center gap-6">
                    <button
                      onClick={() => void toggleLike(post)}
                      className="flex flex-col items-center gap-1"
                    >
                      <span className="text-3xl">
                        {liked ? "❤️" : "🤍"}
                      </span>
                      <span className="text-xs">
                        {post.likes_count || 0}
                      </span>
                    </button>

                    <button
                      onClick={() => void openComments(post)}
                      className="flex flex-col items-center gap-1"
                    >
                      <span className="text-3xl">💬</span>
                      <span className="text-xs">
                        {post.comments_count || 0}
                      </span>
                    </button>

                    <button
                      onClick={() => void sharePost(post)}
                      className="flex flex-col items-center gap-1"
                    >
                      <span className="text-3xl">↗️</span>
                      <span className="text-xs">Share</span>
                    </button>

                    <button
                      onClick={() => toggleSave(post.id)}
                      className="flex flex-col items-center gap-1"
                    >
                      <span className="text-3xl">
                        {saved ? "🔖" : "📑"}
                      </span>
                      <span className="text-xs">
                        {saved ? "Saved" : "Save"}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* CREATE BUTTON */}

      <button
        onClick={() => setShowCreate(true)}
        className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-emerald-600 px-7 py-4 font-bold shadow-xl shadow-emerald-950/50"
      >
        <span className="text-xl">＋</span>
        Create
      </button>

      {/* CREATE POST MODAL */}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center">
          <form
            onSubmit={createPost}
            className="w-full max-w-lg rounded-3xl border border-white/10 bg-zinc-950 p-5"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">Create a post</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-2xl text-white/50"
              >
                ×
              </button>
            </div>

            <div className="mb-4 flex items-center gap-3">
              <Avatar name={displayName} />
              <div>
                <p className="font-semibold">{displayName}</p>
                <p className="text-xs text-white/50">
                  {university || "CampusLink"}
                </p>
              </div>
            </div>

            <textarea
              value={newContent}
              onChange={(event) => setNewContent(event.target.value)}
              placeholder="What's happening on campus?"
              rows={5}
              className="w-full resize-none rounded-xl border border-white/10 bg-zinc-900 p-4 text-sm outline-none focus:border-emerald-500"
            />

            <label className="mt-4 flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-white/20 bg-zinc-900 p-5 text-sm hover:border-emerald-500">
              <span className="text-2xl">📷</span>
              <span>
                {mediaFile
                  ? mediaFile.name
                  : "Add a photo or video"}
              </span>

              <input
                type="file"
                accept="image/*,video/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {mediaFile && (
              <button
                type="button"
                onClick={() => setMediaFile(null)}
                className="mt-2 text-xs text-red-400"
              >
                Remove selected media
              </button>
            )}

            <button
              type="submit"
              disabled={publishing}
              className="mt-5 w-full rounded-xl bg-emerald-600 py-4 font-bold disabled:opacity-50"
            >
              {publishing ? "Publishing..." : "Publish post"}
            </button>
          </form>
        </div>
      )}

      {/* COMMENTS PANEL */}

      {commentsPost && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 sm:items-center">
          <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl border border-white/10 bg-zinc-950 sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-white/10 p-5">
              <h2 className="font-bold">Comments</h2>
              <button
                onClick={() => setCommentsPost(null)}
                className="text-2xl text-white/50"
              >
                ×
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {loadingComments ? (
                <p className="text-center text-sm text-white/50">
                  Loading comments...
                </p>
              ) : comments.length === 0 ? (
                <p className="py-10 text-center text-sm text-white/50">
                  No comments yet. Start the conversation.
                </p>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3">
                    <Avatar name={comment.display_name} />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold">
                          {comment.display_name}
                        </p>
                        <span className="text-xs text-white/40">
                          {timeAgo(comment.created_at)}
                        </span>
                      </div>

                      <p className="mt-1 whitespace-pre-wrap text-sm text-white/80">
                        {comment.content}
                      </p>

                      {comment.user_id === userId && (
                        <button
                          onClick={() => void deleteComment(comment)}
                          className="mt-2 text-xs text-red-400"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={addComment}
              className="flex gap-2 border-t border-white/10 p-4"
            >
              <input
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                placeholder="Add a comment..."
                className="min-w-0 flex-1 rounded-full bg-zinc-900 px-4 py-3 text-sm outline-none focus:ring-1 focus:ring-emerald-500"
              />

              <button
                type="submit"
                disabled={!commentText.trim()}
                className="rounded-full bg-emerald-600 px-5 text-sm font-bold disabled:opacity-40"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MESSAGE */}

      {message && (
        <div className="fixed bottom-24 left-1/2 z-[80] max-w-[90%] -translate-x-1/2 rounded-xl border border-white/10 bg-zinc-800 px-5 py-3 text-center text-sm shadow-xl">
          {message}

          <button
            onClick={() => setMessage("")}
            className="ml-3 text-white/50"
          >
            ×
          </button>
        </div>
      )}
    </main>
  );
}