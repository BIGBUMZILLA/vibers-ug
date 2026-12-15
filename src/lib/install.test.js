import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { installPlatform, isStandalone } from "./install";

describe("VIBERS phone installation", () => {
  test("opens the same online app in a standalone window", () => {
    const manifest = JSON.parse(readFileSync(new URL("../../public/manifest.webmanifest", import.meta.url), "utf8"));
    expect(manifest.name).toBe("VIBERS UG 256");
    expect(manifest.id).toBe("/");
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(["192x192", "512x512"]);
    for (const icon of manifest.icons) {
      expect(icon.src.startsWith("/__l5e/assets-v1/")).toBe(true);
      expect(icon.type).toBe("image/png");
      expect(icon.purpose).toBe("any maskable");
    }
  });
  test("iPhone and touch-enabled iPad use Apple home-screen steps", () => {
    expect(installPlatform("Mozilla iPhone Safari")).toBe("ios");
    expect(installPlatform("Mozilla Macintosh Safari", 5)).toBe("ios");
    expect(installPlatform("Mozilla Macintosh Safari", 0)).toBe("desktop");
  });
  test("Android uses the Android installation path", () => {
    expect(installPlatform("Mozilla Android Chrome")).toBe("android");
  });
  test("installed windows hide download controls on both platforms", () => {
    expect(isStandalone(true)).toBe(true);
    expect(isStandalone(false, true)).toBe(true);
    expect(isStandalone(false, false)).toBe(false);
  });
});