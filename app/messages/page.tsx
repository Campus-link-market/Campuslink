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