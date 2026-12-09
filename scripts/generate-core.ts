// generate-core.ts
// Shared headless generation core for the Euclid command-line tool
// (scripts/generate.ts) and the Euclid MCP server (mcp/euclid-mcp.ts).
//
// Pipeline per repo AGENTS.md: generate -> MathProblem[] -> render. This
// uses the same assembly the website uses (registry generate() with
// toOutputMode(), problemToQuestion(), and the PdfDocument renderer), so
// a PDF produced here is the same document the site would export, minus
// account features (no watermark, no IEP versions, no saved shelf).

import { renderToBuffer } from "@react-pdf/renderer";
import * as fs from "fs";
import * as path from "path";
import React from "react";
import { CURRICULUM_REGISTRY } from "../src/modules/CurriculumRegistry";
import { problemToQuestion } from "../src/core/types";
import type { DocumentType } from "../src/core/types";
import PdfDocument from "../src/components/PdfDocument";
import { modeForEntry } from "../src/lib/worksheetSettings";

export const DOC_TYPES = [
  "worksheet",
  "test",
  "review",
  "guided-notes",
  "classical-notes",
  "sat-practice",
  "proof-two-column",
  "proof-fill-reasons",
  "proof-elements",
  "proof-blank",
] as const;

export type DocKind = (typeof DOC_TYPES)[number];
export type KeyStyleOption = "none" | "answers" | "worked" | "questions";

type Entry = (typeof CURRICULUM_REGISTRY)[number];

export interface LessonInfo {
  id: string;
  title: string;
  topicTitle: string;
}

/** Find lessons by id, title, or topic substring. Empty query lists all. */
export function listLessons(query = "", limit = 400): LessonInfo[] {
  const q = query.trim().toLowerCase();
  const hits = CURRICULUM_REGISTRY.filter(
    (e) =>
      !q ||
      e.id.toLowerCase().includes(q) ||
      e.title.toLowerCase().includes(q) ||
      (e.topicTitle ?? "").toLowerCase().includes(q)
  );
  return hits
    .slice(0, limit)
    .map((e) => ({ id: e.id, title: e.title, topicTitle: e.topicTitle ?? "" }));
}

function findEntry(id: string): Entry {
  const hit = CURRICULUM_REGISTRY.find((e) => e.id === id);
  if (hit) return hit;
  const near = listLessons(id.split("-")[0] ?? id, 8)
    .map((l) => l.id)
    .join(", ");
  throw new Error(
    `Unknown lesson id "${id}".${near ? ` Close matches: ${near}.` : ""} Run with --list to see every lesson id.`
  );
}

export interface GenerateOptions {
  lessons: string[];
  count?: number; // problems per lesson
  doc?: DocKind;
  key?: KeyStyleOption;
  seed?: number;
  difficulty?: 1 | 2 | 3;
  title?: string;
  out: string; // output PDF path
}

export interface GenerateResult {
  path: string;
  totalProblems: number;
  perLesson: { id: string; title: string; count: number }[];
}

/** Generate a worksheet/test PDF from registry lessons and write it out. */
export async function generateWorksheetPdf(opts: GenerateOptions): Promise<GenerateResult> {
  const count = opts.count ?? 10;
  const doc: DocKind = opts.doc ?? "worksheet";
  const key: KeyStyleOption = opts.key ?? "answers";
  const seed = opts.seed ?? 42;
  const difficulty = opts.difficulty ?? 2;

  const entries = opts.lessons.map(findEntry);

  const problems: never[] = [];
  const perLesson: GenerateResult["perLesson"] = [];
  entries.forEach((entry, i) => {
    // Same rule as the website (modeForEntry): proof lessons default to
    // fill-in-the-blank unless a proof flavor was picked explicitly.
    const got = entry.generate(modeForEntry(entry, doc as DocumentType), seed + i * 101, {
      count,
      difficulty,
      wordProblems: false,
    }) as never[];
    problems.push(...got);
    perLesson.push({ id: entry.id, title: entry.title, count: got.length });
  });
  if (problems.length === 0) throw new Error("Generation produced no problems.");

  const questions = problems.map((p, i) => problemToQuestion(p as never, i));
  const title =
    opts.title ??
    (entries.length === 1
      ? entries[0].title
      : entries.length <= 3
        ? entries.map((e) => e.title).join(", ")
        : "Mixed Practice");
  const teks = [...new Set(entries.map((e) => e.teks).filter(Boolean))].join(", ");
  const standard =
    entries.length === 1 && entries[0].topicTitle
      ? `${entries[0].topicTitle} · ${teks}`
      : teks;

  const element = React.createElement(PdfDocument, {
    title,
    questions,
    advancedProblems: problems,
    docType: doc,
    standard,
    includeAnswerKey: key !== "none",
    keyStyle: key === "none" ? "answers" : key,
    seed,
  } as never);
  const buf = await renderToBuffer(element as never);

  fs.mkdirSync(path.dirname(path.resolve(opts.out)), { recursive: true });
  fs.writeFileSync(opts.out, buf);
  return { path: opts.out, totalProblems: problems.length, perLesson };
}

/** "Equations & Inequalities" -> "equations-inequalities" for filenames. */
export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "worksheet"
  );
}
