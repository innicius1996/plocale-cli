import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { main, parseArgs } from "../src/cli.ts";

function capture() {
  const out: string[] = [];
  const err: string[] = [];
  const io = {
    out: (line: string) => out.push(line),
    err: (line: string) => err.push(line),
  };
  return { out, err, io };
}

test("parseArgs reads ratio and extensions", () => {
  const options = parseArgs(["prompts", "--min-ratio", "0.3", "--ext", "txt,jsonl"]);
  assert.equal(options.minRatio, 0.3);
  assert.deepEqual([...options.extensions].sort(), [".jsonl", ".txt"]);
  assert.deepEqual(options.targets, ["prompts"]);
});

test("parseArgs rejects out of range ratio", () => {
  assert.throws(() => parseArgs(["--min-ratio", "2"]), /between 0 and 1/);
});

test("main flags mixed lines in a temp folder", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "plocale-"));
  try {
    await writeFile(path.join(dir, "prompt.txt"), "hello there\n你好世界 hello\n", "utf8");
    await writeFile(path.join(dir, "stream.jsonl"), `${JSON.stringify({ text: "Привет world" })}\n`, "utf8");
    const { out, io } = capture();
    const code = await main([dir, "--min-ratio", "0.2"], io);
    assert.equal(code, 0);
    assert.equal(out.length, 2);
    const first = JSON.parse(out[0]) as { file: string; line: number };
    assert.equal(first.file.endsWith("prompt.txt"), true);
    assert.equal(first.line, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("main returns two when paths are missing", async () => {
  const { io } = capture();
  const code = await main([], io);
  assert.equal(code, 2);
});
