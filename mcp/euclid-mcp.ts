// euclid-mcp.ts
// MCP server that lets Claude (Claude Code, Claude Desktop, or any MCP
// client) drive Euclid Engine directly: list lessons, identify a lesson
// from pasted text, and generate real worksheet PDFs through the same
// generate -> render pipeline the website uses. Claude gives the orders;
// the engine does the math, so every answer key stays verified.
//
// Run it via the repo's .mcp.json (Claude Code picks it up automatically
// when the repo is the working directory), or by hand:
//   npm run mcp
//
// Generated PDFs land in ./euclid-output/ unless a call passes `out`.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import * as path from "path";
import { DOC_TYPES, generateWorksheetPdf, listLessons, slugify } from "../scripts/generate-core";
import { identifyLessons } from "../src/lib/identifyLesson";

const server = new McpServer({ name: "euclid-engine", version: "1.0.0" });

function text(t: string) {
  return { content: [{ type: "text" as const, text: t }] };
}

function failure(e: unknown) {
  return {
    content: [
      { type: "text" as const, text: e instanceof Error ? e.message : String(e) },
    ],
    isError: true,
  };
}

server.tool(
  "list_lessons",
  "List Euclid Engine lessons (id, title, topic). Pass a query to filter by id, title, or topic substring; omit it to list everything.",
  {
    query: z.string().optional().describe("Filter text, e.g. 'factoring' or 'grade 6'"),
    limit: z.number().int().min(1).max(400).optional().describe("Max results (default 400)"),
  },
  async ({ query, limit }) => {
    try {
      const lessons = listLessons(query ?? "", limit ?? 400);
      const lines = lessons.map((l) => `${l.id} — ${l.title} (${l.topicTitle})`);
      return text(`${lines.join("\n")}\n${lessons.length} lesson(s)`);
    } catch (e) {
      return failure(e);
    }
  }
);

server.tool(
  "generate_worksheet",
  "Generate a real Euclid Engine worksheet or test PDF from lesson ids (get ids from list_lessons). Returns the PDF file path. Problems and answer keys come from Euclid's verified generators, never from the model.",
  {
    lessons: z.array(z.string()).min(1).describe("Lesson ids, e.g. ['ms6-3-3-equations-inequalities']"),
    count: z.number().int().min(1).max(40).optional().describe("Problems per lesson (default 10)"),
    doc: z.enum(DOC_TYPES).optional().describe("Document kind (default 'worksheet')"),
    key: z
      .enum(["none", "answers", "worked", "questions"])
      .optional()
      .describe("Answer key style: none, answers only, worked solutions, or questions + worked solutions (default 'answers')"),
    seed: z.number().int().optional().describe("Problem seed (default 42); change it for a fresh set"),
    difficulty: z.number().int().min(1).max(3).optional().describe("1 easy, 2 medium, 3 hard (default 2)"),
    title: z.string().optional().describe("Document title (default: the lesson title)"),
    out: z.string().optional().describe("Output PDF path (default ./euclid-output/<title>.pdf)"),
  },
  async (args) => {
    try {
      const out =
        args.out ??
        path.join(
          process.cwd(),
          "euclid-output",
          `${slugify(args.title ?? args.lessons.join("-"))}-${args.doc ?? "worksheet"}.pdf`
        );
      const result = await generateWorksheetPdf({
        lessons: args.lessons,
        count: args.count,
        doc: args.doc,
        key: args.key,
        seed: args.seed,
        difficulty: (args.difficulty as 1 | 2 | 3 | undefined) ?? undefined,
        title: args.title,
        out,
      });
      const per = result.perLesson.map((p) => `${p.id}: ${p.count}`).join(", ");
      return text(
        `Wrote ${result.path} with ${result.totalProblems} problems (${per}). Key style: ${args.key ?? "answers"}.`
      );
    } catch (e) {
      return failure(e);
    }
  }
);

server.tool(
  "identify_lesson",
  "Identify which Euclid Engine lesson(s) a pasted homework or worksheet text belongs to. Returns ranked matches with the evidence (standard codes and terms) behind each.",
  {
    text: z.string().min(1).describe("The pasted lesson or worksheet text"),
    limit: z.number().int().min(1).max(10).optional().describe("Max matches (default 5)"),
  },
  async ({ text: input, limit }) => {
    try {
      const matches = identifyLessons(input, limit ?? 5);
      if (matches.length === 0) {
        return text("No confident lesson match for that text.");
      }
      const lines = matches.map(
        (m) =>
          `${m.entryId} — ${m.title} (score ${m.score})` +
          (m.codes.length ? `\n  standards: ${m.codes.join(", ")}` : "") +
          (m.terms.length ? `\n  terms: ${m.terms.join(", ")}` : "")
      );
      return text(lines.join("\n"));
    } catch (e) {
      return failure(e);
    }
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("euclid-engine MCP server running on stdio");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
