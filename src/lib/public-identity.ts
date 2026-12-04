type IdentityProfile = { username?: string | null; display_name?: string | null };

const looksLikeEmail = (value: string) => value.includes("@");

/**
 * The name other people see: the person's chosen name (e.g. "oneka James").
 * Never shows an email or an "@handle"; falls back to the plain username, then "Someone".
 */
export function publicUsername(profile: IdentityProfile | null | undefined): string {
  const name = profile?.display_name?.trim() ?? "";
  if (name && !looksLikeEmail(name)) return name;
  const username = profile?.username?.trim() ?? "";
  return /^[a-z0-9_]+$/i.test(username) ? username : "Someone";
}
