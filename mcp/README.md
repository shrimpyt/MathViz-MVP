# Euclid Engine: command line and Claude (MCP) access

Two ways to generate worksheets without opening the website. Both run
the same generate -> render pipeline the site uses, so the PDFs are the
site's own documents (minus account features: no watermark, no IEP
versions, no saved shelf).

## Route 1: the one-command generator

From the repo root:

```bash
npm install            # once, on a fresh clone
npm run generate -- --list factoring
npm run generate -- --lesson a1-7-4-factor-x2bxc --count 10 --key questions
npm run generate -- --lesson ms6-3-3-equations-inequalities --doc test --seed 7 --out ~/Desktop/quiz.pdf
```

Options: `--lesson` (repeatable or comma-separated), `--count`
(problems per lesson, default 10), `--doc` (worksheet, test, review,
guided-notes, classical-notes, sat-practice, proof-two-column,
proof-fill-reasons, proof-elements, proof-blank), `--key` (none,
answers, worked, questions), `--seed` (default 42; change it for a
fresh set), `--difficulty` (1-3), `--title`, `--out` (default
`./euclid-output/`).

Proof lessons (ids starting `proofs-`) always generate
fill-in-the-blank (statements printed, reasons blank) unless a proof
doc kind is picked on purpose, on the command line and over MCP alike,
matching the website's default.

## Route 2: Claude over MCP

The repo root carries a `.mcp.json`, so Claude Code started in this
repo picks the Euclid server up automatically (approve it when Claude
Code asks). Claude Desktop or another MCP client can register the same
server manually: command `npx`, args `tsx mcp/euclid-mcp.ts`, working
directory = the repo root.

Tools Claude gets:

- `list_lessons` (query, limit): find lesson ids.
- `generate_worksheet` (lessons, count, doc, key, seed, difficulty,
  title, out): build a real PDF and return its path.
- `identify_lesson` (text, limit): ranked lesson matches for pasted
  homework text, with the evidence behind each match.

Try asking Claude: "Use Euclid to list the factoring lessons, then make
me a 10-problem worksheet on factoring x^2+bx+c with the questions and
worked solutions key."

Generated PDFs land in `./euclid-output/` unless a call passes `out`.
That folder is git-ignored.
