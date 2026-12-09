// generate.ts
// One-command worksheet generation for Euclid Engine.
//
//   npm run generate -- --lesson ms6-3-3-equations-inequalities --count 10 --key questions
//   npm run generate -- --list factoring
//   npm run generate -- --lesson a1-7-4-factor-x2bxc,a1-8-6-factoring-solve --doc test --seed 7
//
// Options:
//   --lesson <id>     Lesson id (repeatable, or comma-separated). See --list.
//   --list [query]    List lesson ids (optionally filtered) and exit.
//   --count <n>       Problems per lesson (default 10).
//   --doc <kind>      worksheet | test | review | guided-notes |
//                     classical-notes | sat-practice | proof-two-column |
//                     proof-fill-reasons | proof-elements | proof-blank
//                     (default worksheet). Proof lessons come out
//                     fill-in-the-blank under every doc kind unless a
//                     proof kind above is picked on purpose.
//   --key <style>     none | answers | worked | questions (default answers).
//                     "questions" is the questions + worked solutions key.
//   --seed <n>        Problem seed (default 42). Change it for a fresh set.
//   --difficulty <n>  1, 2, or 3 (default 2).
//   --title <text>    Document title (default: the lesson title).
//   --out <path>      Output PDF (default ./euclid-output/<title>.pdf).

import * as path from "path";
import {
  DOC_TYPES,
  generateWorksheetPdf,
  listLessons,
  slugify,
} from "./generate-core";
import type { DocKind, KeyStyleOption } from "./generate-core";

function parseArgs(argv: string[]) {
  const out: {
    lessons: string[];
    list?: string;
    count?: number;
    doc?: DocKind;
    key?: KeyStyleOption;
    seed?: number;
    difficulty?: 1 | 2 | 3;
    title?: string;
    outPath?: string;
  } = { lessons: [] };

  const needValue = (flag: string, i: number): string => {
    const v = argv[i + 1];
    if (v === undefined) throw new Error(`${flag} needs a value.`);
    return v;
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case "--lesson":
        out.lessons.push(...needValue(a, i).split(",").map((s) => s.trim()).filter(Boolean));
        i++;
        break;
      case "--list":
        out.list = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "";
        break;
      case "--count":
        out.count = parseInt(needValue(a, i), 10);
        i++;
        break;
      case "--doc": {
        const v = needValue(a, i);
        if (!(DOC_TYPES as readonly string[]).includes(v)) {
          throw new Error(`--doc must be one of: ${DOC_TYPES.join(", ")}`);
        }
        out.doc = v as DocKind;
        i++;
        break;
      }
      case "--key": {
        const v = needValue(a, i);
        if (!["none", "answers", "worked", "questions"].includes(v)) {
          throw new Error("--key must be one of: none, answers, worked, questions");
        }
        out.key = v as KeyStyleOption;
        i++;
        break;
      }
      case "--seed":
        out.seed = parseInt(needValue(a, i), 10);
        i++;
        break;
      case "--difficulty": {
        const v = parseInt(needValue(a, i), 10);
        if (![1, 2, 3].includes(v)) throw new Error("--difficulty must be 1, 2, or 3");
        out.difficulty = v as 1 | 2 | 3;
        i++;
        break;
      }
      case "--title":
        out.title = needValue(a, i);
        i++;
        break;
      case "--out":
        out.outPath = needValue(a, i);
        i++;
        break;
      default:
        throw new Error(`Unknown argument "${a}". See the header of scripts/generate.ts for usage.`);
    }
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.list !== undefined) {
    const lessons = listLessons(args.list);
    for (const l of lessons) console.log(`${l.id}\t${l.title}\t(${l.topicTitle})`);
    console.log(`${lessons.length} lesson(s)`);
    return;
  }

  if (args.lessons.length === 0) {
    throw new Error("No --lesson given. Run with --list to see lesson ids.");
  }

  const titleGuess =
    args.title ?? (args.lessons.length === 1 ? args.lessons[0] : "mixed-practice");
  const outPath =
    args.outPath ??
    path.join("euclid-output", `${slugify(titleGuess)}-${args.doc ?? "worksheet"}.pdf`);

  const result = await generateWorksheetPdf({
    lessons: args.lessons,
    count: args.count,
    doc: args.doc,
    key: args.key,
    seed: args.seed,
    difficulty: args.difficulty,
    title: args.title,
    out: outPath,
  });
  for (const p of result.perLesson) console.log(`${p.id} (${p.title}): ${p.count} problems`);
  console.log(`wrote ${result.path} (${result.totalProblems} problems total)`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
