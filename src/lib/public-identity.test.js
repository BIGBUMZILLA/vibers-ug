import { expect, test } from "bun:test";
import { publicUsername } from "./public-identity";

test("public identity uses only the username even when the name contains an email", () => {
  const profile = { username: "kampala_friend", display_name: "private@example.com" };
  expect(publicUsername(profile)).toBe("@kampala_friend");
});

test("an email stored as a legacy username is never exposed", () => {
  expect(publicUsername({ username: "private@example.com" })).toBe("Someone");
});

test("missing usernames never fall back to another identity field", () => {
  expect(publicUsername({ username: "", display_name: "private@example.com" })).toBe("Someone");
  expect(publicUsername(null)).toBe("Someone");
});