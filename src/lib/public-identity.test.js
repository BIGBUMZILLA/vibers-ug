import { expect, test } from "bun:test";
import { publicUsername } from "./public-identity";

test("shows the person's own name, not an email or @handle", () => {
  expect(publicUsername({ username: "onekajeremiah2911", display_name: "oneka James" })).toBe("oneka James");
});

test("a name that is an email is never shown", () => {
  expect(publicUsername({ username: "kampala_friend", display_name: "private@example.com" })).toBe("kampala_friend");
});

test("an email stored as a legacy username is never exposed", () => {
  expect(publicUsername({ username: "private@example.com", display_name: "" })).toBe("Someone");
  expect(publicUsername(null)).toBe("Someone");
});
