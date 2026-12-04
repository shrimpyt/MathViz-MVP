// identifyLesson.ts
// Identify which Euclid lessons an uploaded lesson or test covers, from its
// extracted text alone. Pure and deterministic: no AI, no network. Any text
// source can feed it (a PDF text layer today; OCR or a vision transcript
// later) and the caller always confirms the match before generating.
//
// Signals, strongest first:
//   1. Standard codes printed on the page (TEKS, Common Core, and the other
//      frameworks in standards.ts), matched against every framework's
//      crosswalk for each catalog entry.
//   2. Phrases: lesson title bigrams and Classical Notes definition terms
//      appearing verbatim in the text.
//   3. Weighted keyword overlap between the text and the entry's title,
//      description, and definition terms (IDF-weighted across the catalog).

import { CURRICULUM_REGISTRY, type RegisteredEntry } from "../modules/CurriculumRegistry";
import { FRAMEWORKS, standardsFor, type StandardsFramework } from "./standards";
import { getClassicalDefinitions } from "./classicalDefinitions";

export interface LessonMatch {
  entryId: string;
  title: string;
  score: number;
  /** Standard codes found in the text that belong to this entry. */
  codes: string[];
  /** Content phrases and terms found in the text. */
  terms: string[];
}

const STOP = new Set([
  "the", "and", "for", "with", "from", "that", "this", "then", "than", "into",
  "your", "you", "are", "was", "were", "will", "each", "which", "when", "what",
  "find", "give", "given", "show", "write", "use", "using", "used", "one", "two",
  "all", "any", "its", "it", "in", "on", "of", "to", "a", "an", "is", "be", "by",
  "or", "as", "at", "if", "so", "do", "does", "did", "can", "how", "why", "who",
  "let", "per", "via", "etc", "also", "must", "may", "get", "got", "set", "put",
]);

function stem(w: string): string {
  let s = w.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (s.length > 4 && s.endsWith("ies")) s = s.slice(0, -3) + "y";
  else if (s.length > 3 && s.endsWith("es")) s = s.slice(0, -2);
  else if (s.length > 3 && s.endsWith("s")) s = s.slice(0, -1);
  return s;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map(stem)
    .filter((t) => t.length >= 3 && !STOP.has(t));
}

const CODE_PATTERNS: RegExp[] = [
  /\bHS[A-Z]-[A-Z]+\.[A-Z]\.\d+\b/g, // HSA-REI.B.4
  /\b\d{1,2}\.[A-Z]{1,3}\.[A-Z]\.\d+\b/g, // 6.EE.B.5
  /\b[AG]\.\d+\([A-Z]\)/g, // G.6(E)
  /\b[A-Z]\.\d{1,2}[A-Z]\b/g, // A.10E
  /\b\d{1,2}\.\d{1,2}[A-Z]\b/g, // 6.9A
];

/** Standard codes appearing in a block of text, normalized for comparison. */
export function extractStandardCodes(text: string): string[] {
  const found = new Set<string>();
  const upper = text.toUpperCase();
  for (const re of CODE_PATTERNS) {
    for (const m of upper.matchAll(re)) found.add(m[0].replace(/\s+/g, ""));
  }
  return [...found];
}

/** Every standard code an entry answers to, across all frameworks. */
function entryCodes(entry: RegisteredEntry): Set<string> {
  const codes = new Set<string>();
  const addRaw = (raw: string) => {
    for (const m of raw.toUpperCase().matchAll(/[A-Z0-9][A-Z0-9.\-()]*[A-Z0-9)]/g)) {
      const c = m[0].replace(/\s+/g, "");
      if (/\d/.test(c) && /[A-Z]/.test(c)) codes.add(c);
    }
  };
  addRaw(entry.teks);
  for (const fw of FRAMEWORKS) {
    const label = standardsFor(entry.id, entry.teks, fw.id as StandardsFramework);
    if (label.includes("no direct equivalent")) continue;
    addRaw(label);
  }
  return codes;
}

interface EntryIndex {
  entry: RegisteredEntry;
  codes: Set<string>;
  phrases: string[];
  keywords: Map<string, number>; // stem -> occurrences in this entry's text
}

let INDEX: EntryIndex[] | null = null;
let DF: Map<string, number> | null = null;

function buildIndex(): EntryIndex[] {
  if (INDEX) return INDEX;
  DF = new Map();
  const built: EntryIndex[] = [];
  for (const entry of CURRICULUM_REGISTRY) {
    if (entry.underConstruction) continue;
    const defs = getClassicalDefinitions(entry.id) ?? [];
    const defTerms = defs.map((d) => d.split(":")[0].trim().toLowerCase());
    const phrases = new Set<string>();
    const titleWords = tokenize(`${entry.title} ${entry.topicTitle}`);
    for (let i = 0; i + 1 < titleWords.length; i++) {
      phrases.add(`${titleWords[i]} ${titleWords[i + 1]}`);
    }
    for (const t of defTerms) {
      const tt = tokenize(t);
      if (tt.length >= 1) phrases.add(tt.join(" "));
    }
    const keywords = new Map<string, number>();
    const allText = `${entry.title} ${entry.topicTitle} ${entry.description} ${entry.story} ${defTerms.join(" ")}`;
    for (const tok of tokenize(allText)) {
      keywords.set(tok, (keywords.get(tok) ?? 0) + 1);
    }
    // Mine the lesson's own problem language: titles describe the lesson,
    // but uploaded pages carry problem wording ("using only the markings",
    // "graph on a number line", "set each factor equal to zero"), and that
    // wording is what separates neighboring lessons. A few seeded sample
    // problems per entry ground the keywords and phrases in it.
    try {
      const samples = entry.generate("Review", 4242, { count: 8, difficulty: 2 });
      for (const p of samples) {
        const prompt = (p as { prompt?: string }).prompt ?? "";
        // Step language too: worked examples and solution steps carry the
        // phrases tests actually print ("set each factor equal to zero").
        const stepText = (
          (p as { steps?: { instruction?: string; statement?: string; reason?: string }[] }).steps ?? []
        )
          .map((s) => `${s.instruction ?? ""} ${s.statement ?? ""} ${s.reason ?? ""}`)
          .join(" ");
        for (const tok of tokenize(`${prompt} ${stepText}`)) {
          keywords.set(tok, (keywords.get(tok) ?? 0) + 1);
        }
        const ptoks = tokenize(prompt);
        for (let i = 0; i + 1 < ptoks.length; i++) {
          phrases.add(`${ptoks[i]} ${ptoks[i + 1]}`);
        }
        // Step phrases and reason names ("zero product property") are the
        // most lesson-distinctive strings in the whole corpus; mine them
        // as phrases, not just keywords.
        for (const s of (p as { steps?: { instruction?: string; reason?: string }[] }).steps ?? []) {
          const rtoks = tokenize(s.reason ?? "");
          if (rtoks.length >= 2) phrases.add(rtoks.join(" "));
          const itoks = tokenize(s.instruction ?? "");
          for (let i = 0; i + 1 < itoks.length; i++) {
            phrases.add(`${itoks[i]} ${itoks[i + 1]}`);
          }
        }
      }
    } catch {
      // A lesson that cannot sample still matches on its metadata.
    }
    for (const tok of keywords.keys()) DF.set(tok, (DF.get(tok) ?? 0) + 1);
    built.push({ entry, codes: entryCodes(entry), phrases: [...phrases], keywords });
  }
  INDEX = built;
  return built;
}

/**
 * Rank catalog lessons against a block of lesson text. Returns matches with
 * score >= 15, best first. A single standard-code hit scores 60 on its own;
 * phrase and keyword evidence has to accumulate to compete with one.
 */
export function identifyLessons(text: string, limit = 5): LessonMatch[] {
  const index = buildIndex();
  const total = index.length;
  const textCodes = extractStandardCodes(text);
  const lowerText = ` ${text.toLowerCase().replace(/\s+/g, " ")} `;
  const textTokens = new Map<string, number>();
  for (const tok of tokenize(text)) textTokens.set(tok, (textTokens.get(tok) ?? 0) + 1);

  const matches: LessonMatch[] = [];
  for (const item of index) {
    let score = 0;
    const codes: string[] = [];
    for (const c of textCodes) {
      if (item.codes.has(c)) {
        codes.push(c);
        score += 60;
        if (codes.length >= 2) break;
      }
    }
    const terms: string[] = [];
    let phraseScore = 0;
    for (const phrase of item.phrases) {
      if (phraseScore >= 45) break;
      if (phrase.includes(" ") ? lowerText.includes(` ${phrase} `) || lowerText.includes(` ${phrase},`) || lowerText.includes(`${phrase} `) : textTokens.has(phrase)) {
        terms.push(phrase);
        phraseScore += phrase.includes(" ") ? 18 : 12;
      }
    }
    score += Math.min(phraseScore, 45);
    let kwScore = 0;
    let fingerprint = 0;
    for (const [tok, count] of item.keywords) {
      const inText = textTokens.get(tok);
      if (!inText) continue;
      const df = DF?.get(tok) ?? total;
      const weight = Math.log(1 + total / Math.max(1, df));
      kwScore += weight * Math.min(count, 2) * Math.min(inText, 3) * 0.9;
      // Fingerprint words: a term almost no other lesson uses (discriminant,
      // midsegment, extraneous) is near-proof when a page prints it, so it
      // scores outside the keyword cap.
      if (df <= 3) fingerprint += 8;
    }
    score += Math.min(kwScore, 35) + Math.min(fingerprint, 24);
    if (score >= 15) {
      matches.push({
        entryId: item.entry.id,
        title: item.entry.title,
        score: Math.round(score),
        codes,
        terms: terms.slice(0, 4),
      });
    }
  }
  matches.sort((a, b) => b.score - a.score || a.entryId.localeCompare(b.entryId));
  return matches.slice(0, limit);
}
