import { describe, expect, test } from "bun:test";
import { offlineAllowed } from "./offline-registration";
import { offlineKey, recentOfflineMessages } from "./offline-cache";

describe("Offline access boundaries", () => {
  test("published VIBERS and custom domains can open offline", () => {
    expect(offlineAllowed(true, "vibers-ug-256.lovable.app", false, "")).toBe(true);
    expect(offlineAllowed(true, "chat.example.com", false, "")).toBe(true);
    expect(offlineAllowed(true, "preview-v2--shop.example.com", false, "")).toBe(true);
  });
  test("development, embedded previews and disabled workers never register", () => {
    expect(offlineAllowed(false, "localhost", false, "")).toBe(false);
    expect(offlineAllowed(true, "vibers-ug-256.lovable.app", true, "")).toBe(false);
    expect(offlineAllowed(true, "vibers-ug-256.lovable.app", false, "?sw=off")).toBe(false);
  });
  test("all Lovable preview hosts refuse offline workers", () => {
    for (const host of ["id-preview--abc.lovable.app", "preview-v2--abc.lovable.app", "preview--abc.gpt-eng.com", "project--abc-dev.lovable.app", "a.lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"]) expect(offlineAllowed(true, host, false, "")).toBe(false);
    expect(offlineAllowed(true, "delegated.example.com", false, "", "delegated.example.com")).toBe(false);
  });
  test("saved chats have different keys for different accounts", () => {
    expect(offlineKey("alice", "room:123")).not.toBe(offlineKey("bob", "room:123"));
  });
  test("offline reading keeps the latest 200 messages without changing originals", () => {
    const messages = Array.from({ length: 230 }, (_, id) => ({ id }));
    expect(recentOfflineMessages(messages).map((m) => m.id)).toEqual(Array.from({ length: 200 }, (_, id) => id + 30));
    expect(messages.length).toBe(230);
  });
});