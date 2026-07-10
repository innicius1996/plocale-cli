import test from "node:test";
import assert from "node:assert/strict";
import { analyzeLine, scriptOf, shouldFlag } from "../src/scripts.ts";

test("single script line has zero ratio", () => {
  const result = analyzeLine("hello world");
  assert.equal(result.dominant, "latin");
  assert.equal(result.total, 10);
  assert.equal(result.ratio, 0);
  assert.equal(result.scripts.length, 1);
});

test("mixed han and latin line is flagged", () => {
  const result = analyzeLine("你好世界 hello");
  assert.deepEqual([...result.scripts].sort(), ["han", "latin"]);
  assert.ok(result.ratio > 0.4);
  assert.equal(shouldFlag(result, 0.2), true);
});

test("digits and punctuation are ignored", () => {
  const result = analyzeLine("1234 !!! ---");
  assert.equal(result.total, 0);
  assert.equal(result.dominant, "none");
  assert.equal(shouldFlag(result, 0.2), false);
});

test("one letter line stays unflagged", () => {
  const result = analyzeLine("é");
  assert.equal(result.total, 1);
  assert.equal(shouldFlag(result, 0.1), false);
});

test("scriptOf maps symbols to null", () => {
  assert.equal(scriptOf("7"), null);
  assert.equal(scriptOf("ж"), "cyrillic");
  assert.equal(scriptOf("あ"), "hiragana");
});

test("threshold decides whether a line is flagged", () => {
  const result = analyzeLine("これは latin mix です");
  assert.equal(shouldFlag(result, 0.5), false);
  assert.equal(shouldFlag(result, 0.05), true);
});
