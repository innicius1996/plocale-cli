import { pathToFileURL } from "node:url";
import { analyzeLine, formatRecord, shouldFlag } from "./scripts.ts";
import { collectFiles, readLines, TEXT_EXTENSIONS } from "./stream.ts";

export type Io = {
  out: (line: string) => void;
  err: (line: string) => void;
};

const defaultIo: Io = {
  out: (line) => process.stdout.write(`${line}\n`),
  err: (line) => process.stderr.write(`${line}\n`),
};

export type Options = {
  targets: string[];
  minRatio: number;
  extensions: Set<string>;
  help: boolean;
};

export function usage(): string {
  return [
    "plocale <paths...> [--min-ratio 0.2] [--ext .txt,.md,.jsonl]",
    "",
    "Scans prompt files and prints one JSON line per mixed-script line.",
    "  --min-ratio  share of non-dominant letters needed to flag a line",
    "  --ext        comma separated extensions to scan, dot optional",
    "  --help       print this text",
  ].join("\n");
}

export function parseArgs(argv: string[]): Options {
  const targets: string[] = [];
  let minRatio = 0.2;
  let extensions = new Set(TEXT_EXTENSIONS);
  let help = false;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      help = true;
      continue;
    }
    if (arg === "--min-ratio") {
      const next = argv[index + 1];
      if (next === undefined) throw new Error("--min-ratio needs a number");
      const parsed = Number(next);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
        throw new Error("--min-ratio must be between 0 and 1");
      }
      minRatio = parsed;
      index += 1;
      continue;
    }
    if (arg === "--ext") {
      const next = argv[index + 1];
      if (next === undefined) throw new Error("--ext needs a list of extensions");
      const items = next
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter((item) => item.length > 0)
        .map((item) => (item.startsWith(".") ? item : `.${item}`));
      extensions = new Set(items);
      index += 1;
      continue;
    }
    if (arg.startsWith("-")) throw new Error(`unknown flag: ${arg}`);
    targets.push(arg);
  }

  return { targets, minRatio, extensions, help };
}

export async function main(argv: string[], io: Io = defaultIo): Promise<number> {
  let options: Options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    io.err(`plocale: ${(error as Error).message}`);
    return 2;
  }

  if (options.help) {
    io.out(usage());
    return 0;
  }
  if (options.targets.length === 0) {
    io.err("plocale: no input paths given");
    return 2;
  }

  let files: string[];
  try {
    files = await collectFiles(options.targets, options.extensions);
  } catch (error) {
    io.err(`plocale: ${(error as Error).message}`);
    return 2;
  }

  let scanned = 0;
  let flagged = 0;
  for await (const source of readLines(files)) {
    scanned += 1;
    const analysis = analyzeLine(source.text);
    if (!shouldFlag(analysis, options.minRatio)) continue;
    flagged += 1;
    io.out(formatRecord(source.file, source.line, analysis));
  }

  io.err(`plocale: scanned ${scanned} lines in ${files.length} files, flagged ${flagged}`);
  return 0;
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  const code = await main(process.argv.slice(2));
  process.exitCode = code;
}
