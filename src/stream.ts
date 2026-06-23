import { createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { createInterface } from "node:readline";
import path from "node:path";

export const TEXT_EXTENSIONS = new Set([".txt", ".md", ".prompt", ".jsonl"]);

export async function collectFiles(
  targets: string[],
  extensions: Set<string> = TEXT_EXTENSIONS,
): Promise<string[]> {
  const found: string[] = [];
  for (const target of targets) {
    const info = await stat(target);
    if (info.isDirectory()) {
      const entries = await readdir(target, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(target, entry.name);
        if (entry.isDirectory()) {
          found.push(...(await collectFiles([full], extensions)));
        } else if (extensions.has(path.extname(entry.name).toLowerCase())) {
          found.push(full);
        }
      }
    } else {
      found.push(target);
    }
  }
  return found.sort();
}

export type SourceLine = { file: string; line: number; text: string };

export function extractText(file: string, raw: string): string | null {
  if (!file.toLowerCase().endsWith(".jsonl")) return raw;
  const trimmed = raw.trim();
  if (trimmed.length === 0) return null;
  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    for (const key of ["text", "prompt", "content"]) {
      const value = parsed[key];
      if (typeof value === "string") return value;
    }
  } catch {
    return null;
  }
  return null;
}

export async function* readLines(files: string[]): AsyncGenerator<SourceLine> {
  for (const file of files) {
    const reader = createInterface({
      input: createReadStream(file, "utf8"),
      crlfDelay: Infinity,
    });
    let line = 0;
    for await (const raw of reader) {
      line += 1;
      const text = extractText(file, raw);
      if (text !== null) yield { file, line, text };
    }
  }
}
