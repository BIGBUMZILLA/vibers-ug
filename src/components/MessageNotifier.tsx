import { useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { playMeow } from "@/lib/meow";
import { publicUsername } from "@/lib/public-identity";

type Prefs = { message_notifications: boolean; group_notifications: boolean; notification_sound: boolean; notification_preview: boolean };
const DEFAULTS: Prefs = { message_notifications: true, group_notifications: true, notification_sound: true, notification_preview: true };

/** Shows a themed in-app alert (and a system alert when the tab is hidden) for incoming messages. */
export function MessageNotifier() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    const askPermission = () => {
      if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission();
    };
    window.addEventListener("pointerdown", askPermission, { once: true });

    const channel = supabase
      .channel(`notify-${user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, async (payload) => {
        const m = payload.new as { conversation_id: string; sender_id: string; content: string | null; image_url: string | null; file_url: string | null };
        if (m.sender_id === user.id) return;
        const onThisChat = window.location.pathname === `/chat/${m.conversation_id}` && document.visibilityState === "visible";
        if (onThisChat) return;

        const [{ data: settings }, { data: convo }, { data: sender }] = await Promise.all([
          supabase.from("user_settings").select("message_notifications, group_notifications, notification_sound, notification_preview").eq("user_id", user.id).maybeSingle(),
          supabase.from("conversations").select("is_group, title").eq("id", m.conversation_id).maybeSingle(),
          supabase.from("profiles").select("username, display_name").eq("id", m.sender_id).maybeSingle(),
        ]);
        const prefs: Prefs = { ...DEFAULTS, ...(settings ?? {}) };
        const isGroup = convo?.is_group ?? false;
        if (isGroup ? !prefs.group_notifications : !prefs.message_notifications) return;

        const name = publicUsername(sender);
        const title = isGroup ? `${name} · ${convo?.title ?? "Group"}` : name;
        const body = !prefs.notification_preview ? "New message" : m.content?.trim() || (m.image_url ? "📷 Photo" : m.file_url ? "📎 File" : "New message");

        if (prefs.notification_sound) playMeow();
        const open = () => { window.location.href = `/chat/${m.conversation_id}`; };

        if (document.visibilityState === "hidden" && "Notification" in window && Notification.permission === "granted") {
          const n = new Notification(title, { body, icon: "/favicon.png", tag: m.conversation_id });
          n.onclick = () => { window.focus(); open(); };
        } else {
          toast.custom((id) => (
            <button
              type="button"
              onClick={() => { toast.dismiss(id); open(); }}
              className="flex w-[min(360px,90vw)] items-center gap-3 rounded-2xl border border-primary/40 bg-card p-3 text-left shadow-lg shadow-primary/20"
            >
              <span className="cat-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-lg">🐈</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-sm font-bold text-primary">{title}</span>
                <span className="block truncate text-sm text-foreground">{body}</span>
              </span>
            </button>
          ), { duration: 5000 });
        }
      })
      .subscribe();

    return () => {
      window.removeEventListener("pointerdown", askPermission);
      void supabase.removeChannel(channel);
    };
  }, [user]);

  return null;
}
