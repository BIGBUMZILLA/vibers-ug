import { useCallback, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { listConversations, touchPresence } from "@/lib/chat";
import { saveOfflineList } from "@/lib/offline-cache";

/** One shared live feed of the signed-in user's conversations. */
export function useConversations() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const meId = user?.id ?? "";
  const { data: conversations = [], isPending: loading } = useQuery({
    queryKey: ["conversations", meId],
    queryFn: () => listConversations(meId),
    enabled: Boolean(meId),
    staleTime: 30_000,
  });

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["conversations", meId] });
  }, [queryClient, meId]);

  useEffect(() => {
    if (meId && !loading) void saveOfflineList(meId, conversations).catch(() => {});
  }, [meId, loading, conversations]);

  useEffect(() => {
    if (!user) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void refresh(), 150);
    };
    void touchPresence(user.id);
    const beat = setInterval(() => void touchPresence(user.id), 45_000);
    const channel = supabase
      .channel(`shell-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () =>
        scheduleRefresh(),
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "conversations" }, () =>
        scheduleRefresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversation_participants" },
        scheduleRefresh,
      )
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles" }, (payload) => {
        if (payload.new['display_name'] !== payload.old['display_name'] || payload.new['avatar_url'] !== payload.old['avatar_url']) scheduleRefresh();
      })
      .subscribe();
    return () => {
      clearInterval(beat);
      if (timer) clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [user, refresh]);

  return { conversations, loading, refresh, meId: user?.id ?? "" };
}
