"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ChangeEvent,
} from "react";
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
  media_type?: string | null;
  media_url?: string | null;
  media_path?: string | null;
};

type Like = {
  post_id: number;
  user_id: string;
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
  status: "pending" | "accepted" | "rejected";
  created_at: string;
};

type FeedTab = "For You" | "Friends" | "News";

const MAX_FILE_SIZE = 50 * 1024 * 1024;

function FeedVideo({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.65) {
            void video
              .play()
              .then(() => setPlaying(true))
              .catch(() => setPlaying(false));
          } else {
            video.pause();
            setPlaying(false);
          }
        });
      },
      { threshold: [0, 0.65, 1] }
    );

    observer.observe(video);

    return () => {
      observer.disconnect();
      video.pause();
    };
  }, []);

  function togglePlayback() {
    const video = videoRef.current;

    if (!video) return;

    if (video.paused) {
      void video.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    } else {
      video.pause();
      setPlaying(false);
    }
  }

  return (
    <div className="relative h-[70svh] min-h-112.5 max-h-187.5 w-full overflow-hidden bg-black sm:h-[75svh]">
      <video
        ref={videoRef}
        src={src}
        muted={muted}
        loop
        playsInline
        preload="metadata"
        onClick={togglePlayback}
        className="h-full w-full object-contain"
      />

      <div className="absolute right-4 top-4 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => setMuted((value) => !value)}
          className="rounded-full bg-black/70 px-4 py-3 text-sm font-bold text-white"
        >
          {muted ? "🔇" : "🔊"}
        </button>

        <button
          type="button"
          onClick={togglePlayback}
          className="rounded-full bg-black/70 px-4 py-3 text-sm font-bold text-white"
        >
          {playing ? "Ⅱ" : "▶"}
        </button>
      </div>
    </div>
  );
}

export default function SocialFeedPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [posts, setPosts] = useState<Post[]>([]);
  const [content, setContent] = useState("");

  const [userId, setUserId] = useState("");
  const [displayName, setDisplayName] = useState("Student");
  const [university, setUniversity] = useState(
    "Institution not specified"
  );

  const [activeTab, setActiveTab] = useState<FeedTab>("For You");
  const [composerOpen, setComposerOpen] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const [likeCounts, setLikeCounts] = useState<Record<number, number>>({});
  const [likedPosts, setLikedPosts] = useState<number[]>([]);
  const [likingPosts, setLikingPosts] = useState<number[]>([]);

  const [commentsByPost, setCommentsByPost] = useState<
    Record<number, Comment[]>
  >({});
  const [commentDrafts, setCommentDrafts] = useState<
    Record<number, string>
  >({});
  const [commentingPosts, setCommentingPosts] = useState<number[]>([]);
  const [openComments, setOpenComments] = useState<number[]>([]);

  // FRIENDS
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [friends, setFriends] = useState<string[]>([]);
  const [searchStudents, setSearchStudents] = useState("");
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [friendActionLoading, setFriendActionLoading] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState("");

  // LOAD FEED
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

      const [likesResult, commentsResult] = await Promise.all([
        supabase
          .from("post_likes")
          .select("post_id, user_id")
          .in("post_id", postIds),

        supabase
          .from("post_comments")
          .select("*")
          .in("post_id", postIds)
          .order("created_at", { ascending: true }),
      ]);

      if (likesResult.error) {
        console.error("Likes loading error:", likesResult.error.message);
      } else {
        const likes = (likesResult.data || []) as Like[];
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

      if (commentsResult.error) {
        console.error(
          "Comments loading error:",
          commentsResult.error.message
        );
      } else {
        const grouped: Record<number, Comment[]> = {};

        ((commentsResult.data || []) as Comment[]).forEach((comment) => {
          if (!grouped[comment.post_id]) {
            grouped[comment.post_id] = [];
          }

          grouped[comment.post_id].push(comment);
        });

        setCommentsByPost(grouped);
      }
    } else {
      setLikeCounts({});
      setLikedPosts([]);
      setCommentsByPost({});
    }

    setLoading(false);
  }, [router]);

  // LOAD FRIENDS AND STUDENTS
  const loadFriends = useCallback(async () => {
    if (!userId) return;

    setLoadingFriends(true);

    const [profilesResult, requestsResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, university")
        .neq("id", userId)
        .order("full_name", { ascending: true }),

      supabase
        .from("friend_requests")
        .select("*")
        .or(`requester_id.eq.${userId},receiver_id.eq.${userId}`),
    ]);

    if (profilesResult.error) {
      console.error("Student directory error:", profilesResult.error.message);
      setMessage("Could not load the student directory.");
    } else {
      setProfiles((profilesResult.data || []) as Profile[]);
    }

    if (requestsResult.error) {
      console.error("Friend requests error:", requestsResult.error.message);
      setMessage("Could not load friend requests.");
    } else {
      const requests = (requestsResult.data || []) as FriendRequest[];

      setFriendRequests(requests);

      const acceptedFriends = requests
        .filter((request) => request.status === "accepted")
        .map((request) =>
          request.requester_id === userId
            ? request.receiver_id
            : request.requester_id
        );

      setFriends(acceptedFriends);
    }

    setLoadingFriends(false);
  }, [userId]);

  // INITIALIZE PAGE
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void initializeFeed();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [initializeFeed]);

  // CLEAN UP PREVIEW URL
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // FILE SELECTION
  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");

    if (!isVideo && !isImage) {
      setMessage("Please select a valid image or video.");
      e.target.value = "";
      return;
    }

    const allowedTypes = [
      "video/mp4",
      "video/webm",
      "video/quicktime",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setMessage("This file format is not supported.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setMessage("File is too large. Maximum size is 50 MB.");
      e.target.value = "";
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setMessage("");
  }

  // PUBLISH POST
  async function publishPost(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!userId || (!content.trim() && !selectedFile)) {
      setMessage("Write something or select a media file.");
      return;
    }

    setPublishing(true);
    setMessage("");

    let mediaUrl: string | null = null;
    let mediaPath: string | null = null;
    let mediaType = "text";

    if (selectedFile) {
      mediaType = selectedFile.type.startsWith("video/")
        ? "video"
        : "image";

      const extension = selectedFile.name.split(".").pop() || "file";

      mediaPath = `${userId}/${Date.now()}-${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("campus-media")
        .upload(mediaPath, selectedFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: selectedFile.type,
        });

      if (uploadError) {
        setMessage("Media upload failed: " + uploadError.message);
        setPublishing(false);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from("campus-media")
        .getPublicUrl(mediaPath);

      mediaUrl = publicUrlData.publicUrl;
    }

    const { error } = await supabase.from("campus_posts").insert({
      user_id: userId,
      display_name: displayName,
      university,
      content: content.trim(),
      media_type: mediaType,
      media_url: mediaUrl,
      media_path: mediaPath,
    });

    if (error) {
      if (mediaPath) {
        await supabase.storage.from("campus-media").remove([mediaPath]);
      }

      setMessage("Your post could not be published: " + error.message);
    } else {
      setContent("");
      setSelectedFile(null);

      setPreviewUrl("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setComposerOpen(false);
      setMessage("Your post has been published successfully.");

      await initializeFeed();
    }

    setPublishing(false);
  }

  // LIKE AND UNLIKE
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

  // ADD COMMENT
  async function addComment(
    e: FormEvent<HTMLFormElement>,
    postId: number
  ) {
    e.preventDefault();

    const commentText = (commentDrafts[postId] || "").trim();

    if (!commentText || !userId || commentingPosts.includes(postId)) {
      return;
    }

    setCommentingPosts((current) => [...current, postId]);

    const { data, error } = await supabase
      .from("post_comments")
      .insert({
        post_id: postId,
        user_id: userId,
        display_name: displayName,
        content: commentText,
      })
      .select()
      .single();

    if (error) {
      setMessage("Your comment could not be published: " + error.message);
    } else if (data) {
      const newComment = data as Comment;

      setCommentsByPost((current) => ({
        ...current,
        [postId]: [...(current[postId] || []), newComment],
      }));

      setCommentDrafts((current) => ({
        ...current,
        [postId]: "",
      }));
    }

    setCommentingPosts((current) =>
      current.filter((id) => id !== postId)
    );
  }

  // DELETE COMMENT
  async function deleteComment(commentId: number, postId: number) {
    if (!window.confirm("Delete this comment?")) return;

    const { error } = await supabase
      .from("post_comments")
      .delete()
      .eq("id", commentId)
      .eq("user_id", userId);

    if (error) {
      setMessage("Could not delete comment: " + error.message);
      return;
    }

    setCommentsByPost((current) => ({
      ...current,
      [postId]: (current[postId] || []).filter(
        (comment) => comment.id !== commentId
      ),
    }));
  }

  // DELETE POST
  async function deletePost(post: Post) {
    if (!window.confirm("Are you sure you want to delete this post?")) {
      return;
    }

    const { error } = await supabase
      .from("campus_posts")
      .delete()
      .eq("id", post.id)
      .eq("user_id", userId);

    if (error) {
      setMessage("Could not delete post: " + error.message);
      return;
    }

    if (post.media_path) {
      await supabase.storage
        .from("campus-media")
        .remove([post.media_path]);
    }

    setPosts((current) =>
      current.filter((item) => item.id !== post.id)
    );

    setMessage("Post deleted successfully.");
  }

  // SHARE POST
  async function sharePost(post: Post) {
    const shareText = `${post.content}\n\nCampusLink`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "CampusLink Post",
          text: shareText,
          url: post.media_url || window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(shareText);
        setMessage("Post copied to clipboard.");
      }
    } catch {
      setMessage("Sharing was cancelled or unavailable.");
    }
  }

  // SEND FRIEND REQUEST
  async function sendFriendRequest(receiverId: string) {
    if (!userId || receiverId === userId) return;

    setFriendActionLoading((current) => [...current, receiverId]);
    setMessage("");

    const existing = friendRequests.find(
      (request) =>
        (request.requester_id === userId &&
          request.receiver_id === receiverId) ||
        (request.requester_id === receiverId &&
          request.receiver_id === userId)
    );

    if (existing?.status === "accepted") {
      setMessage("You are already friends.");
      setFriendActionLoading((current) =>
        current.filter((id) => id !== receiverId)
      );
      return;
    }

    if (existing?.status === "pending") {
      setMessage("A friend request already exists.");
      setFriendActionLoading((current) =>
        current.filter((id) => id !== receiverId)
      );
      return;
    }

    if (existing?.status === "rejected") {
      const { error: deleteError } = await supabase
        .from("friend_requests")
        .delete()
        .eq("id", existing.id);

      if (deleteError) {
        setMessage("Could not resend request: " + deleteError.message);
        setFriendActionLoading((current) =>
          current.filter((id) => id !== receiverId)
        );
        return;
      }
    }

    const { error } = await supabase.from("friend_requests").insert({
      requester_id: userId,
      receiver_id: receiverId,
      status: "pending",
    });

    if (error) {
      setMessage("Could not send friend request: " + error.message);
    } else {
      setMessage("Friend request sent successfully.");
      await loadFriends();
    }

    setFriendActionLoading((current) =>
      current.filter((id) => id !== receiverId)
    );
  }

  // ACCEPT OR REJECT FRIEND REQUEST
  async function respondToRequest(
    requestId: string,
    status: "accepted" | "rejected"
  ) {
    setFriendActionLoading((current) => [...current, requestId]);

    const { error } = await supabase
      .from("friend_requests")
      .update({ status })
      .eq("id", requestId)
      .eq("receiver_id", userId);

    if (error) {
      setMessage("Could not update friend request: " + error.message);
    } else {
      setMessage(
        status === "accepted"
          ? "Friend request accepted."
          : "Friend request rejected."
      );

      await loadFriends();
    }

    setFriendActionLoading((current) =>
      current.filter((id) => id !== requestId)
    );
  }

  // REMOVE FRIEND
  async function removeFriend(friendId: string) {
    if (!window.confirm("Are you sure you want to remove this friend?")) {
      return;
    }

    const friendship = friendRequests.find(
      (request) =>
        request.status === "accepted" &&
        ((request.requester_id === userId &&
          request.receiver_id === friendId) ||
          (request.requester_id === friendId &&
            request.receiver_id === userId))
    );

    if (!friendship) return;

    const { error } = await supabase
      .from("friend_requests")
      .delete()
      .eq("id", friendship.id);

    if (error) {
      setMessage("Could not remove friend: " + error.message);
    } else {
      setMessage("Friend removed.");
      await loadFriends();
    }
  }

  // DERIVED DATA
  const incomingRequests = friendRequests.filter(
    (request) =>
      request.receiver_id === userId &&
      request.status === "pending"
  );

  const outgoingRequests = friendRequests.filter(
    (request) =>
      request.requester_id === userId &&
      request.status === "pending"
  );

  const filteredProfiles = profiles.filter((profile) => {
    const search = searchStudents.toLowerCase();

    return (
      (profile.full_name || "").toLowerCase().includes(search) ||
      (profile.university || "").toLowerCase().includes(search)
    );
  });

  const friendsPosts = posts.filter((post) =>
    friends.includes(post.user_id)
  );

  const tabs: FeedTab[] = ["For You", "Friends", "News"];

  // POST COMPONENT
  function renderPost(post: Post) {
    const isLiked = likedPosts.includes(post.id);
    const postComments = commentsByPost[post.id] || [];
    const commentsOpen = openComments.includes(post.id);
    const isVideo = post.media_type === "video";
    const isImage = post.media_type === "image";

    return (
      <article
        key={post.id}
        className="snap-start overflow-hidden rounded-2xl border border-white/10 bg-[#1A1A1A]"
      >
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400 font-black text-black">
              {post.display_name?.charAt(0).toUpperCase() || "S"}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-black">
                {post.display_name || "Student"}
              </p>

              <p className="truncate text-xs text-gray-500">
                {post.university || "Institution not specified"}
              </p>

              <p className="mt-1 text-xs text-gray-600">
                {new Date(post.created_at).toLocaleString()}
              </p>
            </div>
          </div>

          {post.user_id === userId && (
            <button
              type="button"
              onClick={() => void deletePost(post)}
              className="rounded-lg px-3 py-2 text-xs font-bold text-red-400 hover:bg-red-400/10"
            >
              Delete
            </button>
          )}
        </div>

        {isVideo && post.media_url && (
          <FeedVideo src={post.media_url} />
        )}

        {isImage && post.media_url && (
          <div className="bg-black">
            <img
              src={post.media_url}
              alt="Campus post"
              className="mx-auto max-h-162.5 w-full object-contain"
            />
          </div>
        )}

        {post.content && (
          <div className="px-5 py-4">
            <p className="whitespace-pre-wrap wrap-break-words text-sm leading-7 text-gray-200">
              {post.content}
            </p>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-white/10 px-3 py-3">
          <button
            type="button"
            onClick={() => void toggleLike(post.id)}
            disabled={likingPosts.includes(post.id)}
            aria-pressed={isLiked}
            className={`rounded-xl px-3 py-2 text-sm font-bold ${
              isLiked
                ? "bg-amber-400/10 text-amber-400"
                : "text-gray-400 hover:bg-white/5"
            }`}
          >
            {isLiked ? "♥ Liked" : "♡ Like"} {likeCounts[post.id] || 0}
          </button>

          <button
            type="button"
            onClick={() =>
              setOpenComments((current) =>
                current.includes(post.id)
                  ? current.filter((id) => id !== post.id)
                  : [...current, post.id]
              )
            }
            className="rounded-xl px-3 py-2 text-sm font-bold text-gray-400 hover:bg-white/5 hover:text-amber-400"
          >
            💬 {postComments.length}
          </button>

          <button
            type="button"
            onClick={() => void sharePost(post)}
            className="rounded-xl px-3 py-2 text-sm font-bold text-gray-400 hover:bg-white/5 hover:text-amber-400"
          >
            ↗ Share
          </button>
        </div>

        {commentsOpen && (
          <div className="border-t border-white/10 p-5">
            <h4 className="mb-4 text-sm font-black">Conversation</h4>

            <div className="space-y-4">
              {postComments.length === 0 && (
                <p className="rounded-xl bg-[#101010] p-4 text-sm text-gray-500">
                  No comments yet. Start the conversation.
                </p>
              )}

              {postComments.map((comment) => (
                <div key={comment.id} className="flex gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#333] text-sm font-bold">
                    {comment.display_name?.charAt(0).toUpperCase() || "S"}
                  </div>

                  <div className="min-w-0 flex-1 rounded-xl bg-[#101010] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold">
                        {comment.display_name}
                      </p>

                      {comment.user_id === userId && (
                        <button
                          type="button"
                          onClick={() =>
                            void deleteComment(comment.id, post.id)
                          }
                          className="text-xs font-bold text-red-400"
                        >
                          Delete
                        </button>
                      )}
                    </div>

                    <p className="mt-2 whitespace-pre-wrap wrap-break-words text-sm leading-6 text-gray-300">
                      {comment.content}
                    </p>

                    <p className="mt-2 text-xs text-gray-600">
                      {new Date(comment.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => void addComment(e, post.id)}
              className="mt-5 flex gap-2"
            >
              <input
                value={commentDrafts[post.id] || ""}
                onChange={(e) =>
                  setCommentDrafts((current) => ({
                    ...current,
                    [post.id]: e.target.value,
                  }))
                }
                maxLength={1000}
                placeholder="Write a comment..."
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#101010] px-4 py-3 text-sm outline-none focus:border-amber-400"
              />

              <button
                type="submit"
                disabled={
                  commentingPosts.includes(post.id) ||
                  !(commentDrafts[post.id] || "").trim()
                }
                className="rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-black disabled:opacity-50"
              >
                {commentingPosts.includes(post.id) ? "..." : "Send"}
              </button>
            </form>
          </div>
        )}
      </article>
    );
  }

  return (
    <main className="min-h-screen bg-[#101010] pb-28 text-white">
      {/* NAVIGATION */}
      <nav className="sticky top-0 z-40 border-b border-white/10 bg-[#101010]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/dashboard" className="text-2xl font-black">
            Campus<span className="text-amber-400">Link</span>
          </Link>

          <div className="hidden items-center gap-6 text-sm font-semibold text-gray-400 sm:flex">
            <Link href="/dashboard" className="hover:text-amber-400">
              Dashboard
            </Link>

            <Link href="/marketplace" className="hover:text-amber-400">
              Marketplace
            </Link>

            <Link href="/communities" className="hover:text-amber-400">
              Communities
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="rounded-full bg-amber-400 px-5 py-2.5 text-sm font-black text-black hover:bg-amber-300"
          >
            + Create
          </button>
        </div>
      </nav>

      <div className="mx-auto max-w-3xl px-4 py-6">
        {/* PAGE HEADER */}
        <section className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-amber-400">
            CampusLink Community
          </p>

          <h1 className="mt-2 text-3xl font-black sm:text-4xl">
            Your campus. Your world.
          </h1>

          <p className="mt-3 text-sm text-gray-400">
            Discover videos, conversations and campus experiences.
          </p>
        </section>

        {/* USER INTRO */}
        <section className="mb-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#1A1A1A] p-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-400 text-xl font-black text-black">
            {displayName.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0 flex-1">
            <p className="font-bold">{displayName}</p>
            <p className="truncate text-xs text-gray-500">{university}</p>
          </div>

          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="rounded-full border border-amber-400/40 px-4 py-2 text-sm font-bold text-amber-400 hover:bg-amber-400/10"
          >
            Create post
          </button>
        </section>

        {/* TABS */}
        <div className="mb-6 flex border-b border-white/10">
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab}
              onClick={() => {
                setActiveTab(tab);

                if (tab === "Friends" && userId) {
                  void loadFriends();
                }
              }}
              className={`flex-1 border-b-2 py-4 text-sm font-black ${
                activeTab === tab
                  ? "border-amber-400 text-amber-400"
                  : "border-transparent text-gray-500 hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* NOTIFICATIONS */}
        {message && (
          <div className="mb-5 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">
            {message}

            <button
              type="button"
              onClick={() => setMessage("")}
              className="ml-3 font-bold text-amber-400"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* FOR YOU */}
        {activeTab === "For You" && (
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black">For You</h2>

              <button
                type="button"
                onClick={() => void initializeFeed()}
                className="text-sm font-bold text-amber-400"
              >
                ↻ Refresh
              </button>
            </div>

            {loading && (
              <div className="rounded-2xl border border-white/10 bg-[#1A1A1A] p-12 text-center">
                <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-amber-400 border-t-transparent" />
                <p className="text-sm text-gray-400">Loading feed...</p>
              </div>
            )}

            {!loading && posts.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#1A1A1A] p-12 text-center">
                <div className="mb-4 text-5xl">✦</div>
                <h3 className="text-xl font-black">Your feed starts here</h3>
                <p className="mt-2 text-sm text-gray-400">
                  Be the first to share something.
                </p>

                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="mt-5 rounded-xl bg-amber-400 px-5 py-3 text-sm font-black text-black"
                >
                  Create your first post
                </button>
              </div>
            )}

            {!loading && posts.map((post) => renderPost(post))}
          </section>
        )}

        {/* FRIENDS */}
        {activeTab === "Friends" && (
          <section className="space-y-7">
            <div>
              <h2 className="text-2xl font-black">Your Friends</h2>
              <p className="mt-2 text-sm text-gray-400">
                Connect with students across CampusLink.
              </p>
            </div>

            {/* INCOMING REQUESTS */}
            <div className="rounded-2xl border border-white/10 bg-[#1A1A1A] p-5">
              <h3 className="mb-4 text-lg font-black">
                Friend Requests
                {incomingRequests.length > 0 && (
                  <span className="ml-2 rounded-full bg-amber-400 px-2 py-1 text-xs text-black">
                    {incomingRequests.length}
                  </span>
                )}
              </h3>

              {incomingRequests.length === 0 && (
                <p className="text-sm text-gray-500">
                  You have no new friend requests.
                </p>
              )}

              {incomingRequests.map((request) => {
                const requester = profiles.find(
                  (profile) => profile.id === request.requester_id
                );

                return (
                  <div
                    key={request.id}
                    className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-4"
                  >
                    <div>
                      <p className="font-bold">
                        {requester?.full_name || "CampusLink Student"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {requester?.university || "Institution not specified"}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={friendActionLoading.includes(request.id)}
                        onClick={() =>
                          void respondToRequest(request.id, "accepted")
                        }
                        className="rounded-lg bg-amber-400 px-3 py-2 text-xs font-black text-black disabled:opacity-50"
                      >
                        Accept
                      </button>

                      <button
                        type="button"
                        disabled={friendActionLoading.includes(request.id)}
                        onClick={() =>
                          void respondToRequest(request.id, "rejected")
                        }
                        className="rounded-lg bg-white/10 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* OUTGOING REQUESTS */}
            {outgoingRequests.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#1A1A1A] p-5">
                <h3 className="mb-3 text-lg font-black">
                  Sent Requests
                </h3>

                {outgoingRequests.map((request) => {
                  const receiver = profiles.find(
                    (profile) => profile.id === request.receiver_id
                  );

                  return (
                    <div
                      key={request.id}
                      className="flex items-center justify-between border-t border-white/10 py-3"
                    >
                      <div>
                        <p className="font-bold">
                          {receiver?.full_name || "CampusLink Student"}
                        </p>
                        <p className="text-xs text-gray-500">
                          {receiver?.university || "Institution not specified"}
                        </p>
                      </div>

                      <span className="text-xs font-bold text-amber-400">
                        Pending
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ACCEPTED FRIENDS */}
            <div className="rounded-2xl border border-white/10 bg-[#1A1A1A] p-5">
              <h3 className="mb-4 text-lg font-black">
                My Friends ({friends.length})
              </h3>

              {friends.length === 0 && (
                <p className="text-sm text-gray-500">
                  You have not added any friends yet.
                </p>
              )}

              {friends.map((friendId) => {
                const friend = profiles.find(
                  (profile) => profile.id === friendId
                );

                return (
                  <div
                    key={friendId}
                    className="flex items-center justify-between gap-3 border-t border-white/10 py-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400 font-black text-black">
                        {(friend?.full_name || "S").charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-bold">
                          {friend?.full_name || "CampusLink Student"}
                        </p>
                        <p className="truncate text-xs text-gray-500">
                          {friend?.university || "Institution not specified"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void removeFriend(friendId)}
                      className="shrink-0 rounded-lg bg-red-400/10 px-3 py-2 text-xs font-bold text-red-400"
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>

            {/* STUDENT DIRECTORY */}
            <div className="rounded-2xl border border-white/10 bg-[#1A1A1A] p-5">
              <h3 className="mb-4 text-lg font-black">
                Discover Students
              </h3>

              <input
                type="search"
                value={searchStudents}
                onChange={(e) => setSearchStudents(e.target.value)}
                placeholder="Search by name or institution..."
                className="mb-5 w-full rounded-xl border border-white/10 bg-[#101010] px-4 py-3 text-sm text-white outline-none focus:border-amber-400"
              />

              {loadingFriends && (
                <p className="py-5 text-center text-sm text-gray-500">
                  Loading students...
                </p>
              )}

              {!loadingFriends && filteredProfiles.length === 0 && (
                <p className="py-5 text-center text-sm text-gray-500">
                  No students found.
                </p>
              )}

              {!loadingFriends &&
                filteredProfiles.map((profile) => {
                  const existingRequest = friendRequests.find(
                    (request) =>
                      (request.requester_id === userId &&
                        request.receiver_id === profile.id) ||
                      (request.requester_id === profile.id &&
                        request.receiver_id === userId)
                  );

                  const isFriend = friends.includes(profile.id);

                  const isIncoming =
                    existingRequest?.receiver_id === userId &&
                    existingRequest.status === "pending";

                  const isOutgoing =
                    existingRequest?.requester_id === userId &&
                    existingRequest.status === "pending";

                  return (
                    <div
                      key={profile.id}
                      className="flex items-center justify-between gap-3 border-t border-white/10 py-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#333] font-black text-white">
                          {(profile.full_name || "S").charAt(0).toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">
                            {profile.full_name || "CampusLink Student"}
                          </p>
                          <p className="truncate text-xs text-gray-500">
                            {profile.university || "Institution not specified"}
                          </p>
                        </div>
                      </div>

                      {isFriend ? (
                        <span className="shrink-0 text-xs font-bold text-green-400">
                          ✓ Friends
                        </span>
                      ) : isIncoming ? (
                        <span className="shrink-0 text-xs font-bold text-amber-400">
                          Respond above
                        </span>
                      ) : isOutgoing ? (
                        <span className="shrink-0 text-xs font-bold text-gray-500">
                          Requested
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={friendActionLoading.includes(profile.id)}
                          onClick={() => void sendFriendRequest(profile.id)}
                          className="shrink-0 rounded-lg bg-amber-400 px-3 py-2 text-xs font-black text-black disabled:opacity-50"
                        >
                          {friendActionLoading.includes(profile.id)
                            ? "..."
                            : "Add Friend"}
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>

            {/* FRIENDS FEED */}
            <div>
              <h3 className="mb-4 text-xl font-black">
                Posts from Friends
              </h3>

              {friendsPosts.length === 0 && (
                <div className="rounded-2xl border border-white/10 bg-[#1A1A1A] p-8 text-center">
                  <p className="text-gray-400">
                    Posts from your accepted friends will appear here.
                  </p>
                </div>
              )}

              <div className="space-y-6">
                {friendsPosts.map((post) => renderPost(post))}
              </div>
            </div>
          </section>
        )}

        {/* NEWS */}
        {activeTab === "News" && (
          <section className="rounded-2xl border border-white/10 bg-[#1A1A1A] p-10 text-center">
            <div className="mb-5 text-5xl">▤</div>
            <h2 className="text-2xl font-black">Campus News</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-gray-400">
              Institutional announcements and important student updates
              will appear here when the News publishing feature is added.
            </p>
          </section>
        )}
      </div>

      {/* CENTRAL CREATE BUTTON */}
      <button
        type="button"
        onClick={() => setComposerOpen(true)}
        aria-label="Create a post"
        className="fixed bottom-6 left-1/2 z-40 flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full border-4 border-[#101010] bg-amber-400 text-4xl font-light text-black shadow-2xl transition hover:scale-110 hover:bg-amber-300"
      >
        +
      </button>

      {/* CREATE MODAL */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 px-4 py-8 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg rounded-3xl border border-white/10 bg-[#1A1A1A] p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                  CampusLink
                </p>
                <h2 className="mt-1 text-2xl font-black">Create Post</h2>
              </div>

              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-xl text-gray-400 hover:bg-white/10 hover:text-white"
              >
                ×
              </button>
            </div>

            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-400 font-black text-black">
                {displayName.charAt(0).toUpperCase()}
              </div>

              <div>
                <p className="text-sm font-bold">{displayName}</p>
                <p className="text-xs text-gray-500">{university}</p>
              </div>
            </div>

            <form onSubmit={publishPost}>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write a caption or share your experience..."
                rows={4}
                maxLength={2000}
                className="w-full resize-none rounded-2xl border border-white/10 bg-[#101010] p-4 text-sm leading-7 text-white outline-none placeholder:text-gray-600 focus:border-amber-400"
              />

              {/* MEDIA PREVIEW */}
              {previewUrl && selectedFile && (
                <div className="relative mt-4 overflow-hidden rounded-2xl border border-white/10 bg-black">
                  {selectedFile.type.startsWith("video/") ? (
                    <video
                      src={previewUrl}
                      controls
                      playsInline
                      className="mx-auto max-h-72 w-full object-contain"
                    />
                  ) : (
                    <img
                      src={previewUrl}
                      alt="Selected upload preview"
                      className="mx-auto max-h-72 w-full object-contain"
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl("");

                      if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                      }
                    }}
                    className="absolute right-3 top-3 rounded-full bg-black/80 px-4 py-2 text-sm font-bold text-white"
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* FILE UPLOAD */}
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 flex w-full items-center justify-center gap-3 rounded-xl border border-dashed border-amber-400/40 bg-amber-400/5 px-4 py-4 text-sm font-bold text-amber-400 transition hover:bg-amber-400/10"
              >
                <span className="text-xl">＋</span>
                Add video or image
              </button>

              <p className="mt-2 text-center text-xs text-gray-600">
                MP4, WebM, MOV, JPG, PNG or WebP · Maximum 50 MB
              </p>

              <button
                type="submit"
                disabled={publishing || (!content.trim() && !selectedFile)}
                className="mt-6 w-full rounded-xl bg-amber-400 py-4 text-sm font-black text-black transition hover:bg-amber-300 disabled:opacity-50"
              >
                {publishing ? "Uploading and publishing..." : "Publish"}
              </button>
            </form>
          </div>
        </div>
      )}

      <footer className="border-t border-white/10 py-7 text-center text-xs text-gray-600">
        © 2026 CampusLink. CONNECT. DISCOVER. TRADE. BELONG.
      </footer>
    </main>
  );
}