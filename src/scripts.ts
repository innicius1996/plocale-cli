export type ScriptCounts = Record<string, number>;

export type LineAnalysis = {
  counts: ScriptCounts;
  total: number;
  dominant: string;
  ratio: number;
  scripts: string[];
};

type Range = { name: string; start: number; end: number };

const RANGES: Range[] = [
  { name: "latin", start: 0x0041, end: 0x024f },
  { name: "latin", start: 0x1e00, end: 0x1eff },
  { name: "greek", start: 0x0370, end: 0x03ff },
  { name: "cyrillic", start: 0x0400, end: 0x04ff },
  { name: "hebrew", start: 0x0590, end: 0x05ff },
  { name: "arabic", start: 0x0600, end: 0x06ff },
  { name: "arabic", start: 0x0750, end: 0x077f },
  { name: "devanagari", start: 0x0900, end: 0x097f },
  { name: "thai", start: 0x0e00, end: 0x0e7f },
  { name: "hiragana", start: 0x3040, end: 0x309f },
  { name: "katakana", start: 0x30a0, end: 0x30ff },
  { name: "hangul", start: 0x1100, end: 0x11ff },
  { name: "hangul", start: 0xac00, end: 0xd7af },
  { name: "han", start: 0x3400, end: 0x4dbf },
  { name: "han", start: 0x4e00, end: 0x9fff },
  { name: "han", start: 0xf900, end: 0xfaff },
];

const LETTER = /\p{L}/u;

export function scriptOf(char: string): string | null {
  const code = char.codePointAt(0);
  if (code === undefined) return null;
  for (const range of RANGES) {
    if (code >= range.start && code <= range.end) return range.name;
  }
  return null;
}

export function analyzeLine(text: string): LineAnalysis {
  const counts: ScriptCounts = {};
  let total = 0;

  for (const char of text) {
    if (!LETTER.test(char)) continue;
    const name = scriptOf(char);
    if (name === null) continue;
    counts[name] = (counts[name] ?? 0) + 1;
    total += 1;
  }

  const scripts = Object.keys(counts).sort((left, right) => {
    const diff = counts[right] - counts[left];
    return diff !== 0 ? diff : left.localeCompare(right);
  });
  const dominant = scripts.length > 0 ? scripts[0] : "none";
  const dominantCount = scripts.length > 0 ? counts[dominant] : 0;
  const ratio = total === 0 ? 0 : (total - dominantCount) / total;

  return { counts, total, dominant, ratio, scripts };
}

export function shouldFlag(analysis: LineAnalysis, minRatio: number): boolean {
  if (analysis.total < 2) return false;
  if (analysis.scripts.length < 2) return false;
  return analysis.ratio >= minRatio;
}

export function formatRecord(file: string, line: number, analysis: LineAnalysis): string {
  return JSON.stringify({
    file,
    line,
    dominant: analysis.dominant,
    ratio: Number(analysis.ratio.toFixed(3)),
    scripts: analysis.scripts,
    counts: analysis.counts,
  });
}
