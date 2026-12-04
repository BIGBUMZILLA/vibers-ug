/** Public identity never falls back to a name or an account email. */
export function publicUsername(profile: { username: string } | null | undefined): string {
  const username = profile?.username.trim() ?? "";
  return /^[a-z0-9_]+$/i.test(username) ? `@${username}` : "Someone";
}