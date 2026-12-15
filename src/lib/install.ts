export type InstallPlatform = "ios" | "android" | "desktop";

export function installPlatform(userAgent: string, touchPoints = 0): InstallPlatform {
  if (/iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && touchPoints > 1)) return "ios";
  return /Android/i.test(userAgent) ? "android" : "desktop";
}

export function isStandalone(displayMode: boolean, iosStandalone = false) {
  return displayMode || iosStandalone;
}