import { useEffect, useState, type ReactNode } from "react";
import { WifiOff, ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { CatBrand } from "@/components/CatBrand";
import { publicUsername } from "@/lib/public-identity";
import { readOfflineList, readOfflineRoom, type OfflineRoom } from "@/lib/offline-cache";
import type { ConversationSummary } from "@/lib/chat";

/** Offline is a local read-only surface, never a replacement auth gate. */
export function OfflineAccess({ children }: { children: ReactNode }) {
  const [offline, setOffline] = useState(false);
  const { user, loading } = useAuth();
  const [list, setList] = useState<ConversationSummary[]>([]);
  const [room, setRoom] = useState<OfflineRoom | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  useEffect(() => {
    let cancelled = false;
    setList([]); setRoom(null); setSelected(null); setLoaded(false);
    if (!offline || !user) return;
    void readOfflineList(user.id).then((value) => { if (!cancelled) { setList(value ?? []); setLoaded(true); } }).catch(() => { if (!cancelled) setLoaded(true); });
    return () => { cancelled = true; };
  }, [offline, user?.id]);
  useEffect(() => {
    let cancelled = false;
    setRoom(null);
    if (!offline || !user || !selected) return;
    void readOfflineRoom(user.id, selected).then((value) => { if (!cancelled) setRoom(value); }).catch(() => {});
    return () => { cancelled = true; };
  }, [offline, user?.id, selected]);
  if (!offline) return children;
  return <main className="relative z-10 mx-auto min-h-screen max-w-2xl border-x bg-background px-4 py-6 pb-32">
    <header className="flex items-center gap-3 border-b pb-4"><CatBrand compact /><h1 className="font-display text-xl font-bold">VIBERS offline</h1></header>
    <div role="status" className="my-4 flex gap-3 rounded-xl border border-primary/30 bg-card p-4 text-sm"><WifiOff className="h-5 w-5 shrink-0 text-primary" /><p>You’re offline. Read saved chats here. Sending, receiving, photos and GARRY need internet. Your live app returns when you reconnect.</p></div>
    {loading || (user && !loaded) ? <p className="text-muted-foreground">Loading saved chats…</p> : !user ? <p className="text-muted-foreground">Connect to the internet to sign in. Offline chats are only available on the device where you signed in.</p> : selected ? <section>
      <Button variant="ghost" onClick={() => setSelected(null)}><ArrowLeft />Back to saved chats</Button>
      <h2 className="my-4 font-display text-lg font-bold">{list.find((c) => c.id === selected)?.is_group ? list.find((c) => c.id === selected)?.title ?? "Group" : publicUsername(list.find((c) => c.id === selected)?.others[0])}</h2>
      {room ? <><p className="mb-4 text-xs text-muted-foreground">Saved on this device · {new Date(room.savedAt).toLocaleString()}</p><div className="space-y-3">{room.messages.map((m) => <div key={m.id} className={`flex ${m.sender_id === user.id ? "justify-end" : "justify-start"}`}><div className={`max-w-[85%] rounded-2xl p-3 text-sm ${m.sender_id === user.id ? "bg-bubble-out text-bubble-out-foreground" : "bg-bubble-in text-bubble-in-foreground"}`}><p className="whitespace-pre-wrap break-words">{m.is_deleted ? "This message was deleted" : m.content ?? "Photo · reconnect to view"}</p><p className="mt-1 text-right text-[10px] opacity-70">{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p></div></div>)}</div></> : <p className="text-muted-foreground">Open this conversation while online first to save its messages on this device.</p>}
    </section> : list.length ? <section aria-label="Saved chats" className="divide-y">{list.map((c) => <button key={c.id} onClick={() => setSelected(c.id)} className="block w-full py-4 text-left"><span className="block font-semibold">{c.is_group ? c.title ?? "Group" : publicUsername(c.others[0])}</span><span className="block truncate text-sm text-muted-foreground">{c.lastMessage?.is_deleted ? "This message was deleted" : c.lastMessage?.content ?? "Saved conversation"}</span></button>)}</section> : <p className="text-muted-foreground">No chats saved yet. Open your chat list and conversations while connected to save them for offline reading.</p>}
  </main>;
}