import { test } from "node:test";
import assert from "node:assert/strict";
import { CHAT_LINES, chatLine, CLOSING_LINE } from "./intro-chat.ts";
import { CATEGORIES } from "./types.ts";

test("every building type has three different lines, one per building of that type", () => {
  for (const category of CATEGORIES) {
    const lines = CHAT_LINES[category];
    assert.equal(lines.length, 3, category);
    assert.equal(new Set(lines).size, 3, `${category} repeats a line`);
    for (const line of lines) assert.ok(line.trim().length > 0, category);
  }
});

test("the line follows how many buildings of that type now stand", () => {
  assert.equal(chatLine("education", 1), CHAT_LINES.education[0]);
  assert.equal(chatLine("education", 2), CHAT_LINES.education[1]);
  assert.equal(chatLine("environment", 3), CHAT_LINES.environment[2]);
});

test("out-of-range counts stay on the first or last line", () => {
  assert.equal(chatLine("health", 0), CHAT_LINES.health[0]);
  assert.equal(chatLine("health", 9), CHAT_LINES.health[2]);
});

test("the closing line is its own and talks about places, not hands", () => {
  for (const category of CATEGORIES) assert.ok(!CHAT_LINES[category].includes(CLOSING_LINE));
  assert.doesNotMatch(CLOSING_LINE, /hand/i);
});
