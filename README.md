# plocale-cli

A small TypeScript tool that reads prompt files line by line and reports lines
that mix writing systems, which usually means a translation or a copy paste
went sideways. It walks folders, understands `.jsonl` records, and prints one
JSON object per flagged line.

```sh
node --experimental-strip-types src/cli.ts prompts/ --min-ratio 0.2
```

Each record carries the file, line number, dominant script, mix ratio and
per-script counts. Exit code 0 means the scan finished, 2 means bad flags or a
missing path. Tests run with
`node --experimental-strip-types --test tests/*.test.ts`.
