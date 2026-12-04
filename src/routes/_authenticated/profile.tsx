import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { getMyProfile, normalizePhone, type Profile } from "@/lib/chat";
import { publicUsername } from "@/lib/public-identity";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Your profile · VIBERS UG" },
      { name: "description", content: "Update your VIBERS UG name, photo, username and status." },
      { property: "og:title", content: "Your profile · VIBERS UG" },
      { property: "og:description", content: "Update your VIBERS UG profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    void getMyProfile(user.id).then(setProfile);
  }, [user]);

  async function save() {
    if (!profile || !user) return;
    const cleanName = profile.display_name.trim().replace(/\s+/g, " ");
    if (cleanName.length < 2 || cleanName.includes("@")) {
      toast.error("Enter your name (at least 2 letters, no email)");
      return;
    }
    const typedPhone = (profile.phone ?? "").trim();
    const e164 = typedPhone ? normalizePhone(typedPhone) : null;
    if (typedPhone && !e164) {
      toast.error("That phone number looks too short");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: cleanName,
        about: profile.about,
        phone: typedPhone || null,
        phone_e164: e164,
      })
      .eq("id", user.id);
    setSaving(false);
    if (error) {
      const duplicate = error.message.includes("duplicate");
      toast.error(
        duplicate
          ? error.message.includes("phone")
            ? "That phone number is already on another account"
            : "That username is taken"
          : "Couldn't save changes",
      );
      return;
    }
    toast.success("Profile saved");
  }

  async function uploadAvatar(file: File) {
    if (!user) return;
    const path = `${user.id}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "")}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file);
    if (error) {
      toast.error("Couldn't upload that photo");
      return;
    }
    const reference = `avatars/${path}`;
    await supabase.from("profiles").update({ avatar_url: reference }).eq("id", user.id);
    setProfile((p) => (p ? { ...p, avatar_url: reference } : p));
    toast.success("Photo updated");
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <main className="mx-auto min-h-screen max-w-2xl border-x bg-background">
      <header className="flex items-center gap-3 bg-primary px-4 py-3 text-primary-foreground">
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="text-primary-foreground hover:bg-primary-foreground/15"
        >
          <Link to="/chats" aria-label="Back to chats">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="font-display text-lg font-semibold">Your profile</h1>
      </header>

      {profile ? (
        <div className="space-y-6 p-6">
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="relative"
              aria-label="Change photo"
            >
              <UserAvatar name={publicUsername(profile)} avatar={profile.avatar_url} size={104} />
              <span className="absolute bottom-0 right-0 rounded-full bg-primary p-2 text-primary-foreground">
                <Camera className="h-4 w-4" />
              </span>
            </button>
            <p className="font-display text-xl font-bold">{publicUsername(profile)}</p>
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/50 bg-primary/10 px-3 py-1 text-xs font-semibold text-foreground">
                <span className="text-primary">✔</span> Urban Verified
              </span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadAvatar(f);
              }}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={profile.display_name}
              maxLength={40}
              placeholder="Your name"
              onChange={(e) => setProfile({ ...profile, display_name: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              This is the name everyone sees in chats.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone number</Label>
            <Input
              id="phone"
              type="tel"
              inputMode="tel"
              placeholder="+256 700 000 000"
              value={profile.phone ?? ""}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              People who know your number can start a chat with you. Your number is never shown to
              others.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="about">Status</Label>
            <Textarea
              id="about"
              rows={2}
              value={profile.about}
              onChange={(e) => setProfile({ ...profile, about: e.target.value })}
            />
          </div>

          <div className="flex gap-3">
            <Button onClick={save} disabled={saving} className="flex-1">
              {saving ? "Saving…" : "Save changes"}
            </Button>
            <Button variant="outline" onClick={signOut} className="text-destructive">
              Sign out
            </Button>
          </div>
        </div>
      ) : (
        <p className="p-6 text-sm text-muted-foreground">Loading…</p>
      )}
    </main>
  );
}
