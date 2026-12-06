"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Member = {
  conversation_id: number;
  user_id: string;
};

type Profile = {
  id: string;
  full_name: string;
  university: string | null;
  avatar_url?: string | null;
};

type Message = {
  id: number;
  conversation_id: number;
  sender_id: string;
  content: string | null;
  created_at: string;
  read_at: string | null;
};

type InboxItem = {
  conversationId: number;
  friend: Profile;
  lastMessage: Message | null;
  unreadCount: number;
};

export default function MessagesPage() {
  const router = useRouter();

  const [userId, setUserId] = useState("");
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadInbox = useCallback(async (currentUserId: string) => {
    setLoading(true);
    setMessage("");

    try {
      const { data: memberRows, error: memberError } = await supabase
        .from("conversation_members")
        .select("conversation_id,user_id")
        .eq("user_id", currentUserId);

      if (memberError) throw memberError;

      const members = (memberRows || []) as Member[];

      const conversationIds = [
        ...new Set(members.map((item) => item.conversation_id)),
      ];

      if (conversationIds.length === 0) {
        setInbox([]);
        return;
      }

      const { data: allMembers, error: allMembersError } = await supabase
        .from("conversation_members")
        .select("conversation_id,user_id")
        .in("conversation_id", conversationIds);

      if (allMembersError) throw allMembersError;

      const otherMembers = ((allMembers || []) as Member[]).filter(
        (item) => item.user_id !== currentUserId
      );

      const friendIds = [
        ...new Set(otherMembers.map((item) => item.user_id)),
      ];

      if (friendIds.length === 0) {
        setInbox([]);
        return;
      }

      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id,full_name,university,avatar_url")
        .in("id", friendIds);

      if (profilesError) throw profilesError;

      const profileMap = new Map(
        ((profiles || []) as Profile[]).map((profile) => [
          profile.id,
          profile,
        ])
      );

      const { data: messages, error: messagesError } = await supabase
        .from("messages")
        .select("*")
        .in("conversation_id", conversationIds)
        .order("created_at", { ascending: false });

      if (messagesError) throw messagesError;

      const allMessages = (messages || []) as Message[];

      const items: InboxItem[] = [];

      for (const member of otherMembers) {
        const friend = profileMap.get(member.user_id);

        if (!friend) continue;

        const conversationMessages = allMessages.filter(
          (item) => item.conversation_id === member.conversation_id
        );

        const lastMessage = conversationMessages[0] || null;

        const unreadCount = conversationMessages.filter(
          (item) =>
            item.sender_id !== currentUserId && item.read_at === null
        ).length;

        items.push({
          conversationId: member.conversation_id,
          friend,
          lastMessage,
          unreadCount,
        });
      }

      items.sort((a, b) => {
        const dateA = a.lastMessage
          ? new Date(a.lastMessage.created_at).getTime()
          : 0;

        const dateB = b.lastMessage
          ? new Date(b.lastMessage.created_at).getTime()
          : 0;

        return dateB - dateA;
      });

      setInbox(items);
    } catch (error) {
      console.error("Messages inbox error:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Could not load your messages."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function initialise() {
      const { data, error } = await supabase.auth.getUser();

      if (!active) return;

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      setUserId(data.user.id);
      await loadInbox(data.user.id);
    }

    void initialise();

    return () => {
      active = false;
    };
  }, [loadInbox, router]);

  const filteredInbox = inbox.filter((item) => {
    const query = search.toLowerCase();

    return (
      item.friend.full_name.toLowerCase().includes(query) ||
      (item.friend.university || "").toLowerCase().includes(query)
    );
  });

  function formatTime(date: string) {
    const value = new Date(date);

    if (Number.isNaN(value.getTime())) return "";

    return value.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <main className="min-h-screen bg-[#090909] text-white">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <Link
              href="/dashboard"
              className="mb-3 inline-block text-sm text-amber-400"
            >
              ← Dashboard
            </Link>

            <h1 className="text-3xl font-black tracking-tight">
              Messages<span className="text-amber-400">.</span>
            </h1>

            <p className="mt-1 text-sm text-gray-400">
              Your private conversations on CampusLink.
            </p>
          </div>

          <button
            onClick={() => userId && void loadInbox(userId)}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/10"
          >
            Refresh
          </button>
        </header>

        <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#141414]">
          <div className="border-b border-white/10 p-5">
            <input
              type="search"
              placeholder="Search friends or universities..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#090909] px-4 py-3 text-sm outline-none focus:border-amber-400"
            />
          </div>

          <div className="p-3">
            {loading ? (
              <div className="py-16 text-center text-sm text-gray-400">
                Loading your conversations...
              </div>
            ) : message ? (
              <div className="py-12 text-center">
                <p className="text-sm text-red-400">{message}</p>

                <button
                  onClick={() => userId && void loadInbox(userId)}
                  className="mt-4 rounded-xl bg-amber-400 px-5 py-2 text-sm font-bold text-black"
                >
                  Try again
                </button>
              </div>
            ) : filteredInbox.length === 0 ? (
              <div className="py-16 text-center">
                <div className="mb-4 text-5xl">💬</div>

                <h2 className="text-xl font-bold">
                  {search ? "No results found" : "No conversations yet"}
                </h2>

                <p className="mx-auto mt-2 max-w-sm text-sm text-gray-400">
                  {search
                    ? "Try searching with another name or university."
                    : "Connect with students through Friends. Once you become friends, you can start private conversations here."}
                </p>

                {!search && (
                  <Link
                    href="/socialfeed"
                    className="mt-6 inline-block rounded-xl bg-amber-400 px-6 py-3 text-sm font-black text-black"
                  >
                    Find Students
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                {filteredInbox.map((item) => (
                  <Link
                    key={item.conversationId}
                    href={`/messages/${item.conversationId}`}
                    className="flex items-center gap-4 rounded-2xl p-4 transition hover:bg-white/5"
                  >
                    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-amber-400/10 text-xl font-black text-amber-400">
                      {item.friend.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.friend.avatar_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        item.friend.full_name.charAt(0).toUpperCase()
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="truncate font-bold">
                          {item.friend.full_name}
                        </h3>

                        <span className="shrink-0 text-xs text-gray-500">
                          {item.lastMessage
                            ? formatTime(item.lastMessage.created_at)
                            : ""}
                        </span>
                      </div>

                      <p className="mt-1 truncate text-sm text-gray-400">
                        {item.lastMessage
                          ? item.lastMessage.sender_id === userId
                            ? `You: ${item.lastMessage.content || "Media"}`
                            : item.lastMessage.content || "Media message"
                          : "Start a conversation"}
                      </p>

                      <p className="mt-1 truncate text-xs text-gray-600">
                        {item.friend.university || "University not specified"}
                      </p>
                    </div>

                    {item.unreadCount > 0 && (
                      <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-400 px-2 text-xs font-black text-black">
                        {item.unreadCount}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        <p className="mt-5 text-center text-xs text-gray-600">
          CONNECT. DISCOVER. TRADE. BELONG.
        </p>
      </div>
    </main>
  );
}