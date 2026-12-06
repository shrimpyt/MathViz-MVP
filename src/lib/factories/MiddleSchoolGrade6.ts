// MiddleSchoolGrade6.ts
// Grade 6 problem generators, structured on the authoritative scope document
// (CURRICULUM_SCOPE.md, SAVVAS "6th Grade Math (year at a glance)"):
//
//   T1 Numbers & Operations: multiplying/dividing fractions, fluency w/ decimals
//   T2 Integers & Rational Numbers: integer operations
//   T3 Expressions/Equations/Relationships: variables & expressions →
//      equivalent expressions → equations & inequalities → two-variable rel.
//   T4 Proportionality: ratios, rates, ratio reasoning
//   T5 Geometry: area, volume, triangles & triangle properties
//   T6 Measurement & Data: data displays, measures of center & variation
//   T7 Personal Financial Literacy: banking, credit, paying for college,
//      annual salaries
//   T8 TEKS Extensions: coordinate graphing (6.11), unit conversions (6.4H),
//      number sets and absolute value (6.2A/B), fraction scaling (6.3B),
//      benchmark percents (6.4F), categorical data (6.12D), write the
//      problem (6.9C)
//
// Each lesson in the doc is a Grade6Subtype; registry entries are one per
// lesson (see src/modules/middle-school.ts). Pure, seeded, deterministic.
// Difficulty tiers 1|2|3 are cumulative and live in this factory.

import type { RNG } from "../math-utils";
import { randInt, pick } from "../math-utils";
import type {
  Grade6Problem,
  Grade6Subtype,
  MiddleSchoolSVGParams,
} from "./MiddleSchoolTypes";
import {
  gcd,
  makeFrac,
  randFrac,
  fracAdd,
  fracSub,
  fracMul,
  fracDiv,
  fracToString,
  fracToMixed,
  fmt,
  roundTo,
  randNonZero,
  shuffled,
  signStr,
  dedupeGenerate,
} from "./MiddleSchoolUtils";

export type Grade6Difficulty = 1 | 2 | 3;

type Maker = (rng: RNG, wordProblems?: boolean) => Grade6Problem;
interface MakerEntry {
  tier: Grade6Difficulty;
  subtype: Grade6Subtype;
  make: Maker;
}

// ── Construction helper ─────────────────────────────────────────────────────

function build(
  subtype: Grade6Subtype,
  prompt: string,
  find: string,
  answer: number | string,
  steps: Grade6Problem["steps"],
  given: Record<string, number | string>,
  svgParams?: MiddleSchoolSVGParams | null,
  unit?: string
): Grade6Problem {
  return {
    type: "MS.6",
    subtype,
    prompt,
    find,
    answer,
    steps,
    given,
    svgParams: svgParams ?? null,
    ...(unit ? { unit } : {}),
  };
}

function numberLine(
  min: number,
  max: number,
  highlight: number[],
  openHighlight?: number[]
): MiddleSchoolSVGParams {
  const marks: number[] = [];
  for (let v = min; v <= max; v++) marks.push(v);
  return { kind: "MSNumberLine", min, max, marks, highlight, openHighlight };
}

function coordGrid(
  points: { x: number; y: number; label?: string }[] = [],
  segments: { x1: number; y1: number; x2: number; y2: number; dashed?: boolean }[] = []
): MiddleSchoolSVGParams {
  return {
    kind: "MSCoordinateGrid",
    minX: -10,
    maxX: 10,
    minY: -10,
    maxY: 10,
    points,
    segments,
    polygons: [],
    showAxesLabels: true,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// T1 · NUMBERS & OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

// ── Lesson: Multiplying & Dividing Fractions ─────────────────────────────────

function makeFractionTimesWhole(rng: RNG): Grade6Problem {
  const whole = randInt(rng, 2, 6);
  const f = randFrac(rng, 8);
  const result = makeFrac(whole * f.n, f.d);
  const ans = fracToString(result);
  return build(
    "MultiplyingDividingFractions",
    `Find: ${whole} × ${fracToString(f)}. Write the answer in simplest form.`,
    "the product",
    ans,
    [
      {
        instruction: `Write ${whole} as a fraction: ${whole}/1. Multiply numerators and denominators:`,
        blanks: [{ label: "product", answer: `${whole * f.n}/${f.d}` }],
      },
      {
        instruction: "Simplify to lowest terms:",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { whole, n: f.n, d: f.d, op: "mul" }
  );
}

function makeFractionAddSub(rng: RNG): Grade6Problem {
  const dens = [2, 3, 4, 5, 6, 8, 10, 12];
  const d1 = pick(rng, dens);
  const d2 = rng() < 0.5 ? d1 : pick(rng, dens.filter((d) => d % d1 === 0 || d1 % d === 0));
  const f1 = makeFrac(randInt(rng, 1, d1 - 1), d1);
  const f2 = makeFrac(randInt(rng, 1, d2 - 1), d2);
  const isAdd = rng() < 0.5;
  const result = isAdd ? fracAdd(f1, f2) : fracSub(f1, f2);
  const ans = fracToString(result);
  return build(
    "MultiplyingDividingFractions",
    isAdd
      ? `Find the sum: ${fracToString(f1)} + ${fracToString(f2)}. Write the answer in simplest form.`
      : `Find the difference: ${fracToString(f1)} − ${fracToString(f2)}. Write the answer in simplest form.`,
    isAdd ? "the sum" : "the difference",
    ans,
    [
      {
        instruction: `Rewrite with a common denominator (${(f1.d * f2.d) / gcd(f1.d, f2.d)}):`,
        blanks: [{ label: "common denominator", answer: `${(f1.d * f2.d) / gcd(f1.d, f2.d)}` }],
      },
      {
        instruction: `${isAdd ? "Add" : "Subtract"} the numerators, then simplify:`,
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { n1: f1.n, d1: f1.d, n2: f2.n, d2: f2.d, op: isAdd ? "add" : "sub" }
  );
}

function makeFractionMulDiv(rng: RNG): Grade6Problem {
  const f1 = randFrac(rng, 10);
  const f2 = randFrac(rng, 10);
  const isMul = rng() < 0.5;
  const result = isMul ? fracMul(f1, f2) : fracDiv(f1, f2);
  const opSym = isMul ? "×" : "÷";
  const ans = fracToString(result);
  return build(
    "MultiplyingDividingFractions",
    isMul
      ? `Find the product: ${fracToString(f1)} × ${fracToString(f2)}. Write the answer in simplest form.`
      : `Find the quotient: ${fracToString(f1)} ÷ ${fracToString(f2)}. Write the answer in simplest form.`,
    isMul ? "the product" : "the quotient",
    ans,
    [
      {
        instruction: isMul
          ? "Multiply the numerators and multiply the denominators:"
          : `Multiply by the reciprocal of ${fracToString(f2)}:`,
        blanks: [
          {
            label: isMul ? "product" : "rewritten",
            answer: isMul ? `${f1.n * f2.n}/${f1.d * f2.d}` : `${fracToString(f1)} × ${f2.d}/${f2.n}`,
          },
        ],
      },
      {
        instruction: "Simplify to lowest terms:",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { n1: f1.n, d1: f1.d, n2: f2.n, d2: f2.d, op: isMul ? "mul" : "div" }
  );
}

const FDP_WORDS: { text: string; make: (rng: RNG) => { prompt: string; answer: string | number; given: Record<string, number | string> } }[] = [
  {
    text: "of-class",
    make: (rng) => {
      const total = pick(rng, [20, 24, 28, 30, 32, 36, 40]);
      const f = makeFrac(pick(rng, [1, 2, 3]), pick(rng, [2, 3, 4]));
      const ans = Math.round((f.n / f.d) * total);
      return {
        prompt: `There are ${total} students in a class. ${fracToString(f)} of them ride the bus to school. How many students ride the bus?`,
        answer: ans,
        given: { total, n: f.n, d: f.d },
      };
    },
  },
  {
    text: "percent-of",
    make: (rng) => {
      const total = pick(rng, [50, 60, 80, 100, 120, 200]);
      const pct = pick(rng, [10, 20, 25, 40, 50, 60, 75, 80]);
      const ans = Math.round((pct / 100) * total);
      return {
        prompt: `${pct}% of the ${total} books in the library are mysteries. How many mystery books are there?`,
        answer: ans,
        given: { total, pct },
      };
    },
  },
  {
    text: "recipe",
    make: (rng) => {
      const batches = randInt(rng, 2, 4);
      const perBatch = randFrac(rng, 4);
      const total = fracMul(makeFrac(batches, 1), perBatch);
      return {
        prompt: `A recipe calls for ${fracToString(perBatch)} cup of sugar per batch. How much sugar is needed for ${batches} batches? Write the answer in simplest form.`,
        answer: fracToString(total),
        given: { batches, n: perBatch.n, d: perBatch.d },
      };
    },
  },
];

function makeFDPWord(rng: RNG): Grade6Problem {
  const w = pick(rng, FDP_WORDS);
  const { prompt, answer, given } = w.make(rng);
  return build(
    "MultiplyingDividingFractions",
    prompt,
    "the answer",
    answer,
    [
      { instruction: "Identify the numbers and the operation needed.", blanks: [{ label: "operation", answer: "multiply" }] },
      { instruction: "Compute and simplify:", blanks: [{ label: "answer", answer: String(answer) }] },
    ],
    { wordKind: w.text, ...given }
  );
}

// ── Lesson: Fluency with Decimals ────────────────────────────────────────────

function makeDecimalAddSub(rng: RNG): Grade6Problem {
  const a = roundTo(randInt(rng, 11, 999) / 100, 2);
  const isAdd = rng() < 0.5;
  let b: number;
  let ans: number;
  if (isAdd) {
    b = roundTo(randInt(rng, 11, 999) / 100, 2);
    ans = roundTo(a + b, 2);
  } else {
    b = roundTo(randInt(rng, 11, Math.round(a * 100)) / 100, 2);
    ans = roundTo(a - b, 2);
  }
  const opSym = isAdd ? "+" : "−";
  return build(
    "DecimalFluency",
    `Find: ${fmt(a)} ${opSym} ${fmt(b)}.`,
    "the result",
    fmt(ans),
    [
      {
        instruction: "Line up the decimal points and compute:",
        blanks: [{ label: "result", answer: fmt(ans) }],
      },
    ],
    { a: fmt(a), b: fmt(b), op: isAdd ? "add" : "sub" }
  );
}

function makeDecimalMulDiv(rng: RNG): Grade6Problem {
  const kind = pick(rng, ["mul", "div"] as const);
  if (kind === "mul") {
    const a = roundTo(randInt(rng, 11, 999) / 100, 2);
    const b = roundTo(randInt(rng, 11, 99) / 10, 1);
    const ans = roundTo(a * b, 3);
    return build(
      "DecimalFluency",
      `Find: ${fmt(a)} × ${fmt(b)}.`,
      "the product",
      fmt(ans),
      [
        {
          instruction: "Multiply as whole numbers, then place the decimal point:",
          blanks: [{ label: "product", answer: fmt(ans) }],
        },
      ],
      { a: fmt(a), b: fmt(b), op: "mul" }
    );
  }
  // division with a clean terminating quotient: dividend = divisor × quotient
  const divisor = roundTo(randInt(rng, 11, 99) / 10, 1);
  const quotient = roundTo(randInt(rng, 11, 99) / 10, 1);
  const dividend = roundTo(divisor * quotient, 3);
  return build(
    "DecimalFluency",
    `Find: ${fmt(dividend)} ÷ ${fmt(divisor)}.`,
    "the quotient",
    fmt(quotient),
    [
      {
        instruction: "Move the decimal point in the divisor to make it a whole number, then divide:",
        blanks: [{ label: "quotient", answer: fmt(quotient) }],
      },
    ],
    { dividend: fmt(dividend), divisor: fmt(divisor), op: "div" }
  );
}

function makeDecimalWord(rng: RNG): Grade6Problem {
  const price = roundTo(randInt(rng, 125, 975) / 100, 2);
  const qty = randInt(rng, 2, 6);
  const ans = roundTo(price * qty, 2);
  return build(
    "DecimalFluency",
    `Notebooks cost $${fmt(price)} each. What is the total cost of ${qty} notebooks?`,
    "the total cost",
    `$${fmt(ans)}`,
    [
      { instruction: `Multiply the price by the quantity: $${fmt(price)} × ${qty}.`, blanks: [{ label: "product", answer: fmt(ans) }] },
      { instruction: "Write the answer as money:", blanks: [{ label: "answer", answer: `$${fmt(ans)}` }] },
    ],
    { price: fmt(price), qty, wordKind: "decimal-money" }
  );
}

// ── Lesson: Fraction, Decimal & Percent Conversions ──────────────────────────

function makeFracToDecimal(rng: RNG): Grade6Problem {
  const d = pick(rng, [2, 4, 5, 8, 10, 20, 25, 50]);
  const n = randInt(rng, 1, d - 1);
  const f = makeFrac(n, d);
  const value = f.n / f.d;
  return build(
    "FDPConversions",
    `Write the fraction ${fracToString(f)} as a decimal.`,
    "the decimal",
    fmt(value),
    [
      {
        instruction: `Divide the numerator by the denominator: ${f.n} ÷ ${f.d}.`,
        blanks: [{ label: "quotient", answer: fmt(value) }],
      },
      {
        instruction: `Write ${fracToString(f)} as a decimal:`,
        blanks: [{ label: "decimal", answer: fmt(value) }],
      },
    ],
    { n: f.n, d: f.d }
  );
}

function makeDecimalToPercent(rng: RNG): Grade6Problem {
  const hundredths = randInt(rng, 1, 95);
  const decimal = hundredths / 100;
  const pct = `${hundredths}%`;
  return build(
    "FDPConversions",
    `Write ${fmt(decimal)} as a percent.`,
    "the percent",
    pct,
    [
      {
        instruction: `Multiply the decimal by 100: ${fmt(decimal)} × 100.`,
        blanks: [{ label: "product", answer: String(hundredths) }],
      },
      {
        instruction: "Write the result with a percent sign:",
        blanks: [{ label: "percent", answer: pct }],
      },
    ],
    { hundredths }
  );
}

function makePercentToFraction(rng: RNG): Grade6Problem {
  const pct = pick(rng, [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95]);
  const f = makeFrac(pct, 100);
  const fracStr = fracToString(f);
  return build(
    "FDPConversions",
    `Write ${pct}% as a fraction in simplest form.`,
    "the fraction",
    fracStr,
    [
      {
        instruction: `Write the percent as a fraction over 100: ${pct}% = ${pct}/100.`,
        blanks: [{ label: "fraction", answer: `${pct}/100` }],
      },
      {
        instruction: "Simplify by dividing by the GCF:",
        blanks: [{ label: "simplest form", answer: fracStr }],
      },
    ],
    { pct }
  );
}

function makeFractionToPercent(rng: RNG): Grade6Problem {
  const d = pick(rng, [2, 4, 5, 10, 20, 25, 50]);
  const n = randInt(rng, 1, d - 1);
  const f = makeFrac(n, d);
  const pct = Math.round((f.n / f.d) * 100);
  return build(
    "FDPConversions",
    `Write ${fracToString(f)} as a percent.`,
    "the percent",
    `${pct}%`,
    [
      {
        instruction: `First write ${fracToString(f)} as a decimal: ${f.n} ÷ ${f.d} = ${fmt(f.n / f.d)}.`,
        blanks: [{ label: "decimal", answer: fmt(f.n / f.d) }],
      },
      {
        instruction: "Multiply by 100 and add the percent sign:",
        blanks: [{ label: "percent", answer: `${pct}%` }],
      },
    ],
    { n: f.n, d: f.d }
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// T2 · INTEGERS & RATIONAL NUMBERS
// ═══════════════════════════════════════════════════════════════════════════

// ── Lesson: Integer Operations ───────────────────────────────────────────────
// Subcategories: comparing & ordering; adding & subtracting; multiplying &
// dividing; plus two word-problem families (add/subtract situations and
// multiply/divide situations). The word families give plain computation
// prompts normally and story prompts when the word-problems option is on;
// the `word` flag stored in `given` tells the checker which answer form
// to expect.

function makeCompareIntegers(rng: RNG): Grade6Problem {
  const a = randNonZero(rng, -15, 15);
  let b = randNonZero(rng, -15, 15);
  while (b === a) b = randNonZero(rng, -15, 15);
  const ans = a < b ? "<" : ">";
  const lo = Math.min(a, b) - 2;
  const hi = Math.max(a, b) + 2;
  return build(
    "ComparingOrderingIntegers",
    `Compare: ${a} ___ ${b}. Write <, >, or =.`,
    "the comparison symbol",
    ans,
    [
      {
        instruction: "Locate both numbers on the number line. The number farther right is greater.",
        blanks: [{ label: "symbol", answer: ans }],
      },
    ],
    { a, b },
    numberLine(lo, hi, [a, b])
  );
}

function makeOrderIntegers(rng: RNG): Grade6Problem {
  const vals = new Set<number>();
  while (vals.size < 4) vals.add(randNonZero(rng, -12, 12));
  const arr = [...vals];
  const sorted = [...arr].sort((x, y) => x - y);
  const ans = sorted.join(", ");
  const lo = Math.min(...arr) - 1;
  const hi = Math.max(...arr) + 1;
  return build(
    "ComparingOrderingIntegers",
    `Order the integers from least to greatest: ${arr.join(", ")}.`,
    "the ordered list",
    ans,
    [
      {
        instruction: "Plot each integer on the number line, then read left to right:",
        blanks: [{ label: "ordered list", answer: ans }],
      },
    ],
    { values: arr.join(","), order: "asc" },
    numberLine(lo, hi, arr)
  );
}

function makeAddSubtractIntegers(rng: RNG): Grade6Problem {
  const a = randNonZero(rng, -15, 15);
  const b = randNonZero(rng, -15, 15);
  const isAdd = rng() < 0.5;
  const ans = isAdd ? a + b : a - b;
  const cleanExpr = isAdd ? `${a} ${b < 0 ? "−" : "+"} ${Math.abs(b)}` : `${a} − ${b < 0 ? `(${b})` : b}`;
  return build(
    "AddingSubtractingIntegers",
    `Find: ${cleanExpr}.`,
    "the result",
    ans,
    [
      {
        instruction: isAdd
          ? "Add the integers, keeping track of the signs:"
          : "Subtracting is the same as adding the opposite:",
        blanks: [{ label: "result", answer: String(ans) }],
      },
    ],
    { a, b, op: isAdd ? "add" : "sub" },
    numberLine(Math.min(a, ans) - 2, Math.max(a, ans) + 2, [a, ans])
  );
}

function makeMulDivIntegers(rng: RNG): Grade6Problem {
  const a = randNonZero(rng, -9, 9);
  const b = randNonZero(rng, -9, 9);
  const isMul = rng() < 0.5;
  let prompt: string;
  let result: number;
  if (isMul) {
    result = a * b;
    prompt = `Find: ${a} × (${b}).`;
  } else {
    const product = a * b;
    result = a;
    prompt = `Find: ${product} ÷ (${b}).`;
  }
  return build(
    "MultiplyingDividingIntegers",
    prompt,
    "the result",
    result,
    [
      {
        instruction: isMul
          ? "Multiply. The product is negative only when the signs differ:"
          : "Divide. The quotient is negative only when the signs differ:",
        blanks: [{ label: "result", answer: String(result) }],
      },
    ],
    isMul ? { a, b, op: "mul" } : { product: a * b, b, op: "div" }
  );
}

function signedAddExpr(a: number, b: number): string {
  return b < 0 ? `${a} + (${b})` : `${a} + ${b}`;
}

function unitAnswer(unit: string, v: number): string {
  return unit === "$" ? `$${v}` : unit === "°F" ? `${v}°F` : `${v} feet`;
}

function makeWordTemperature(rng: RNG, word = false): Grade6Problem {
  const start = randInt(rng, -8, 28);
  const change = randNonZero(rng, -22, 22);
  const ans = start + change;
  const expr = signedAddExpr(start, change);
  const given = { wordKind: "temperature", start, change, word: word ? 1 : 0 };
  if (!word) {
    return build(
      "IntegerWordAddSubtract",
      `Find: ${expr}.`,
      "the result",
      ans,
      [
        {
          instruction: "Add the integers, keeping track of the signs:",
          blanks: [{ label: "result", answer: String(ans) }],
        },
      ],
      given
    );
  }
  return build(
    "IntegerWordAddSubtract",
    `The temperature was ${start}°F at noon. By midnight it had ${change > 0 ? `risen by ${change}` : `dropped by ${-change}`} degrees. What was the temperature at midnight?`,
    "the midnight temperature",
    `${ans}°F`,
    [
      {
        instruction: `Write the change as adding a signed number: ${expr}.`,
        blanks: [{ label: "expression", answer: expr }],
      },
      { instruction: "Compute:", blanks: [{ label: "answer", answer: `${ans}°F` }] },
    ],
    given
  );
}

function makeWordElevation(rng: RNG, word = false): Grade6Problem {
  const start = randInt(rng, 0, 30);
  const change = randNonZero(rng, -35, 25);
  const ans = start + change;
  const expr = signedAddExpr(start, change);
  const given = { wordKind: "elevation", start, change, word: word ? 1 : 0 };
  if (!word) {
    return build(
      "IntegerWordAddSubtract",
      `Find: ${expr}.`,
      "the result",
      ans,
      [
        {
          instruction: "Add the integers, keeping track of the signs:",
          blanks: [{ label: "result", answer: String(ans) }],
        },
      ],
      given
    );
  }
  return build(
    "IntegerWordAddSubtract",
    `A hiker starts at an elevation of ${start} feet above sea level and ${change > 0 ? `climbs ${change} feet` : `descends ${-change} feet`}. What is the hiker's new elevation? (Use a negative number for below sea level.)`,
    "the new elevation",
    `${ans} feet`,
    [
      {
        instruction: `Write the change as adding a signed number: ${expr}.`,
        blanks: [{ label: "expression", answer: expr }],
      },
      { instruction: "Compute:", blanks: [{ label: "answer", answer: `${ans} feet` }] },
    ],
    given
  );
}

function makeWordMoney(rng: RNG, word = false): Grade6Problem {
  const start = randInt(rng, 10, 80);
  const change = randNonZero(rng, -100, 60);
  const ans = start + change;
  const expr = signedAddExpr(start, change);
  const given = { wordKind: "money", start, change, word: word ? 1 : 0 };
  if (!word) {
    return build(
      "IntegerWordAddSubtract",
      `Find: ${expr}.`,
      "the result",
      ans,
      [
        {
          instruction: "Add the integers, keeping track of the signs:",
          blanks: [{ label: "result", answer: String(ans) }],
        },
      ],
      given
    );
  }
  return build(
    "IntegerWordAddSubtract",
    change > 0
      ? `Maya has $${start} in her bank account. She deposits $${change}. What is her new balance?`
      : `Maya has $${start} in her bank account. She withdraws $${-change}. What is her new balance? (Use a negative number if the account is overdrawn.)`,
    "the new balance",
    `$${ans}`,
    [
      {
        instruction: `Write the change as adding a signed number: ${expr}.`,
        blanks: [{ label: "expression", answer: expr }],
      },
      { instruction: "Compute:", blanks: [{ label: "answer", answer: `$${ans}` }] },
    ],
    given
  );
}

function makeWordScore(rng: RNG, word = false): Grade6Problem {
  const start = randInt(rng, 20, 200);
  const change = randNonZero(rng, -60, 60);
  const ans = start + change;
  const expr = signedAddExpr(start, change);
  const given = { wordKind: "score", start, change, word: word ? 1 : 0 };
  if (!word) {
    return build(
      "IntegerWordAddSubtract",
      `Find: ${expr}.`,
      "the result",
      ans,
      [
        {
          instruction: "Add the integers, keeping track of the signs:",
          blanks: [{ label: "result", answer: String(ans) }],
        },
      ],
      given
    );
  }
  return build(
    "IntegerWordAddSubtract",
    change > 0
      ? `A game player has ${start} points. On the next level, the player earns ${change} more points. What is the player's score now?`
      : `A game player has ${start} points. On the next level, the player takes a penalty of ${-change} points. What is the player's score now?`,
    "the player's score",
    `${ans} points`,
    [
      {
        instruction: `Write the change as adding a signed number: ${expr}.`,
        blanks: [{ label: "expression", answer: expr }],
      },
      { instruction: "Compute:", blanks: [{ label: "answer", answer: `${ans} points` }] },
    ],
    given
  );
}

function makeWordRepeatedChange(rng: RNG, word = false): Grade6Problem {
  const flavor = pick(rng, ["temperature", "descent", "loss", "climb"] as const);
  const times = randInt(rng, 3, 9);
  let per = 0;
  let unit = "";
  let story = "";
  if (flavor === "temperature") {
    const drop = randInt(rng, 2, 8);
    per = -drop;
    unit = "°F";
    story = `The temperature drops ${drop} degrees every hour. What is the total change in temperature after ${times} hours?`;
  } else if (flavor === "descent") {
    const d = randInt(rng, 8, 25);
    per = -d;
    unit = "feet";
    story = `A diver descends ${d} feet each minute. What is the diver's change in elevation after ${times} minutes?`;
  } else if (flavor === "climb") {
    const u = randInt(rng, 6, 20);
    per = u;
    unit = "feet";
    story = `A hiker climbs ${u} feet every hour. What is the hiker's total change in elevation after ${times} hours?`;
  } else {
    const l = randInt(rng, 5, 30);
    per = -l;
    unit = "$";
    story = `A snack stand loses $${l} on each slow day. What is the stand's total change in money after ${times} slow days?`;
  }
  const ans = per * times;
  const given = { wordKind: "repeated", per, times, unit, word: word ? 1 : 0 };
  if (!word) {
    return build(
      "IntegerWordMultiplyDivide",
      `Find: ${per} × ${times}.`,
      "the result",
      ans,
      [
        {
          instruction: "Multiply. The product is negative only when the signs differ:",
          blanks: [{ label: "result", answer: String(ans) }],
        },
      ],
      given
    );
  }
  return build(
    "IntegerWordMultiplyDivide",
    story,
    "the total change",
    unitAnswer(unit, ans),
    [
      {
        instruction: `Multiply the change each time by the number of times: ${per} × ${times}.`,
        blanks: [{ label: "expression", answer: `${per} × ${times}` }],
      },
      { instruction: "Compute:", blanks: [{ label: "answer", answer: unitAnswer(unit, ans) }] },
    ],
    given
  );
}

function makeWordEqualShares(rng: RNG, word = false): Grade6Problem {
  const n = pick(rng, [2, 3, 4, 5, 6]);
  const share = -randInt(rng, 4, 25);
  const total = share * n;
  const flavor = pick(rng, ["debt", "dives", "temperature"] as const);
  const unit = flavor === "debt" ? "$" : flavor === "temperature" ? "°F" : "feet";
  const story =
    flavor === "debt"
      ? `${n} friends share a debt of $${-total} equally. How much of the debt does each friend owe?`
      : flavor === "temperature"
        ? `Over ${n} hours, the temperature changed by ${total} degrees in all, the same amount each hour. What was the change in temperature per hour?`
        : `Over ${n} dives, a submarine's elevation changed by ${total} feet in all, the same amount on each dive. What was the change in elevation per dive?`;
  const given = { wordKind: "shares", total, n, unit, word: word ? 1 : 0 };
  if (!word) {
    return build(
      "IntegerWordMultiplyDivide",
      `Find: ${total} ÷ ${n}.`,
      "the result",
      share,
      [
        {
          instruction: "Divide. The quotient is negative only when the signs differ:",
          blanks: [{ label: "result", answer: String(share) }],
        },
      ],
      given
    );
  }
  return build(
    "IntegerWordMultiplyDivide",
    story,
    flavor === "debt" ? "each friend's share of the debt" : flavor === "temperature" ? "the change per hour" : "the change per dive",
    unitAnswer(unit, share),
    [
      {
        instruction: `Divide the total by the number of shares: ${total} ÷ ${n}.`,
        blanks: [{ label: "expression", answer: `${total} ÷ ${n}` }],
      },
      { instruction: "Compute:", blanks: [{ label: "answer", answer: unitAnswer(unit, share) }] },
    ],
    given
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// T3 · EXPRESSIONS, EQUATIONS & RELATIONSHIPS
// ═══════════════════════════════════════════════════════════════════════════

// ── Lesson: Variables & Expressions ──────────────────────────────────────────

function makeEvaluate(rng: RNG): Grade6Problem {
  const form = pick(rng, ["lin", "lin", "lin", "const-minus", "square"] as const);
  if (form === "const-minus") {
    const c = randInt(rng, 12, 40);
    const a = randInt(rng, 2, 6);
    const x = randInt(rng, 2, 9);
    const ans = c - a * x;
    return build(
      "VariablesAndExpressions",
      `Evaluate ${c} − ${a}x when x = ${x}.`,
      "the value",
      ans,
      [
        {
          instruction: `Substitute ${x} for x: ${c} − ${a}(${x}).`,
          blanks: [{ label: "substituted", answer: `${c} − ${a * x}` }],
        },
        {
          instruction: "Simplify:",
          blanks: [{ label: "answer", answer: String(ans) }],
        },
      ],
      { form, c, a, x }
    );
  }
  if (form === "square") {
    const x = randInt(rng, 2, 12);
    const b = randInt(rng, -10, 20);
    const ans = x * x + b;
    const expr = b === 0 ? "x²" : `x² ${signStr(b)} ${Math.abs(b)}`;
    return build(
      "VariablesAndExpressions",
      `Evaluate ${expr} when x = ${x}.`,
      "the value",
      ans,
      [
        {
          instruction: `Substitute ${x} for x and square it: ${x}² = ${x * x}.`,
          blanks: [{ label: "squared", answer: String(x * x) }],
        },
        {
          instruction: "Finish simplifying:",
          blanks: [{ label: "answer", answer: String(ans) }],
        },
      ],
      { form, x, b }
    );
  }
  const a = randNonZero(rng, -6, 6);
  const b = randInt(rng, -10, 10);
  const x = randInt(rng, 2, 9);
  const ans = a * x + b;
  const expr = b === 0 ? `${a === 1 ? "" : a === -1 ? "−" : a}x` : `${a === 1 ? "" : a === -1 ? "−" : a}x ${signStr(b)} ${Math.abs(b)}`;
  return build(
    "VariablesAndExpressions",
    `Evaluate ${expr} when x = ${x}.`,
    "the value",
    ans,
    [
      {
        instruction: `Substitute ${x} for x: ${a}(${x}) ${signStr(b)} ${Math.abs(b)}.`,
        blanks: [{ label: "substituted", answer: `${a * x} ${signStr(b)} ${Math.abs(b)}` }],
      },
      {
        instruction: "Simplify:",
        blanks: [{ label: "answer", answer: String(ans) }],
      },
    ],
    { a, b, x }
  );
}

function makeEvaluateTwoVar(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 6);
  const b = randInt(rng, 2, 6);
  const x = randInt(rng, 2, 9);
  const y = randInt(rng, 2, 9);
  const sign = rng() < 0.5 ? "−" : "+";
  const ans = sign === "−" ? a * x - b * y : a * x + b * y;
  return build(
    "VariablesAndExpressions",
    `Evaluate ${a}x ${sign} ${b}y when x = ${x} and y = ${y}.`,
    "the value",
    ans,
    [
      {
        instruction: `Substitute: ${a}(${x}) ${sign} ${b}(${y}) = ${a * x} ${sign} ${b * y}.`,
        blanks: [{ label: "substituted", answer: `${a * x} ${sign} ${b * y}` }],
      },
      { instruction: "Simplify:", blanks: [{ label: "answer", answer: String(ans) }] },
    ],
    { a, b, x, y, sign }
  );
}

// Writing an expression from a situation used to be a single club-fee story,
// so a worksheet could ask it four times (twice word-for-word). The pool now
// spans per-unit-plus-flat totals in six settings and three "amount left"
// situations whose expression subtracts, with the variable letter following
// the story.
interface ExpressionStory {
  id: string;
  variable: string;
  form: "sum" | "difference";
  priceRange: [number, number];
  feeRange: [number, number];
  text: (price: number, fee: number) => string;
  variablePart: string;
  flatPart: string;
}

const EXPRESSION_STORIES: ExpressionStory[] = [
  {
    id: "club", variable: "m", form: "sum", priceRange: [3, 8], feeRange: [1, 5],
    text: (p, f) => `A club charges $${p} per member plus a $${f} registration fee. Write an algebraic expression for the total cost for m members.`,
    variablePart: "per-member charges", flatPart: "one-time registration fee",
  },
  {
    id: "amusement-park", variable: "t", form: "sum", priceRange: [8, 20], feeRange: [3, 8],
    text: (p, f) => `An amusement park charges $${p} per ticket plus a flat $${f} parking fee. Write an algebraic expression for the total cost of t tickets with parking.`,
    variablePart: "ticket charges", flatPart: "flat parking fee",
  },
  {
    id: "taxi", variable: "m", form: "sum", priceRange: [2, 5], feeRange: [3, 6],
    text: (p, f) => `A taxi charges $${p} per mile plus a $${f} pickup fee. Write an algebraic expression for the fare for a trip of m miles.`,
    variablePart: "per-mile charges", flatPart: "pickup fee",
  },
  {
    id: "print-shop", variable: "n", form: "sum", priceRange: [1, 4], feeRange: [2, 6],
    text: (p, f) => `A print shop charges $${p} per photo plus a $${f} shipping fee. Write an algebraic expression for the total cost of ordering n photos.`,
    variablePart: "per-photo charges", flatPart: "shipping fee",
  },
  {
    id: "gym", variable: "m", form: "sum", priceRange: [10, 30], feeRange: [20, 50],
    text: (p, f) => `A gym charges a $${f} joining fee plus $${p} per month. Write an algebraic expression for the total cost of a membership that lasts m months.`,
    variablePart: "monthly charges", flatPart: "one-time joining fee",
  },
  {
    id: "bowling", variable: "g", form: "sum", priceRange: [4, 9], feeRange: [5, 10],
    text: (p, f) => `A bowling alley charges $${p} per game plus a flat $${f} lane fee. Write an algebraic expression for the total cost of g games on one lane.`,
    variablePart: "per-game charges", flatPart: "flat lane fee",
  },
  {
    id: "gift-card", variable: "n", form: "difference", priceRange: [1, 3], feeRange: [15, 50],
    text: (p, f) => `Sofia has a $${f} gift card. Songs cost $${p} each. Write an algebraic expression for the amount left on the gift card after Sofia buys n songs.`,
    variablePart: "song purchases", flatPart: "starting gift card amount",
  },
  {
    id: "book-pages", variable: "d", form: "difference", priceRange: [8, 25], feeRange: [120, 320],
    text: (p, f) => `A book has ${f} pages. Leo reads ${p} pages each day. Write an algebraic expression for the number of pages Leo has left to read after d days.`,
    variablePart: "pages Leo reads", flatPart: "total number of pages",
  },
  {
    id: "savings", variable: "w", form: "difference", priceRange: [3, 9], feeRange: [40, 120],
    text: (p, f) => `Mia has saved $${f}. She spends $${p} per week on snacks. Write an algebraic expression for the amount Mia has left after w weeks.`,
    variablePart: "weekly spending", flatPart: "amount Mia started with",
  },
  {
    id: "food-truck", variable: "s", form: "sum", priceRange: [6, 12], feeRange: [2, 6],
    text: (p, f) => `A food truck charges $${p} per sandwich plus a $${f} delivery fee. Write an algebraic expression for the total cost of an order of s sandwiches with delivery.`,
    variablePart: "sandwich charges", flatPart: "delivery fee",
  },
  {
    id: "moving", variable: "h", form: "sum", priceRange: [15, 40], feeRange: [10, 30],
    text: (p, f) => `A moving service charges $${p} per hour plus a $${f} truck fee. Write an algebraic expression for the total cost of a move lasting h hours.`,
    variablePart: "hourly charges", flatPart: "truck fee",
  },
  {
    id: "water-tank", variable: "d", form: "difference", priceRange: [5, 15], feeRange: [80, 200],
    text: (p, f) => `A water tank holds ${f} gallons. A family uses ${p} gallons of water each day. Write an algebraic expression for the number of gallons left in the tank after d days.`,
    variablePart: "gallons used each day", flatPart: "number of gallons the tank holds",
  },
];

function makeExpressionWord(rng: RNG): Grade6Problem {
  const story = pick(rng, EXPRESSION_STORIES);
  const price = randInt(rng, story.priceRange[0], story.priceRange[1]);
  const fee = randInt(rng, story.feeRange[0], story.feeRange[1]);
  const v = story.variable;
  if (story.form === "difference") {
    const answer = `${fee} − ${price}${v}`;
    return build(
      "WritingExpressions",
      story.text(price, fee),
      "the expression",
      answer,
      [
        {
          instruction: `The ${story.variablePart} give the amount that comes off, in terms of ${v}:`,
          blanks: [{ label: "variable term", answer: `${price}${v}` }],
        },
        {
          instruction: `Subtract that from the ${story.flatPart}. Write the full expression:`,
          blanks: [{ label: "answer", answer }],
        },
      ],
      { price, fee, variable: v, form: story.form, story: story.id, wordKind: "expression" }
    );
  }
  const answer = `${price}${v} + ${fee}`;
  return build(
    "WritingExpressions",
    story.text(price, fee),
    "the expression",
    answer,
    [
      {
        instruction: `The ${story.variablePart} give the variable term, in terms of ${v}:`,
        blanks: [{ label: "variable term", answer: `${price}${v}` }],
      },
      {
        instruction: `Add the ${story.flatPart}. Write the full expression:`,
        blanks: [{ label: "answer", answer }],
      },
    ],
    { price, fee, variable: v, form: story.form, story: story.id, wordKind: "expression" }
  );
}

const PRIME_FACTOR_POOL = [
  12, 16, 18, 20, 24, 27, 28, 30, 32, 36, 40, 42, 45, 48, 50, 54, 56, 60, 63, 64,
  70, 72, 75, 80, 81, 84, 90, 96,
];

function primeFactorsOf(n: number): number[] {
  const out: number[] = [];
  let rest = n;
  for (let p = 2; p * p <= rest; p++) {
    while (rest % p === 0) {
      out.push(p);
      rest /= p;
    }
  }
  if (rest > 1) out.push(rest);
  return out;
}

// ── Lesson: Exponents ──────────────────────────────────────────────────────

const SUP_DIGITS: Record<number, string> = { 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶" };

function powerValue(base: number, exp: number): number {
  let v = 1;
  for (let i = 0; i < exp; i++) v *= base;
  return v;
}

function makePowerEvaluate(rng: RNG): Grade6Problem {
  const base = randInt(rng, 2, 9);
  const exp = pick(rng, [2, 2, 3, 3, 4]);
  const sup = SUP_DIGITS[exp];
  const value = powerValue(base, exp);
  const expanded = Array.from({ length: exp }, () => String(base)).join(" × ");
  return build(
    "Exponents",
    `Evaluate the power ${base}${sup}.`,
    "the value",
    value,
    [
      {
        instruction: `The exponent tells how many times the base is used as a factor: ${base}${sup} = ${expanded}.`,
        blanks: [{ label: "expanded", answer: expanded }],
      },
      {
        instruction: "Multiply the factors:",
        blanks: [{ label: "answer", answer: String(value) }],
      },
    ],
    { kind: "power", base, exp }
  );
}

function makePowerIdentify(rng: RNG): Grade6Problem {
  const base = randInt(rng, 2, 12);
  const exp = pick(rng, [2, 3, 4]);
  const sup = SUP_DIGITS[exp];
  const value = powerValue(base, exp);
  return build(
    "Exponents",
    `Identify the base and exponent of ${base}${sup}. Then simplify the expression.`,
    "the value",
    value,
    [
      {
        instruction: "The base is the number being multiplied, and the exponent tells how many times it is used as a factor:",
        blanks: [
          { label: "base", answer: String(base) },
          { label: "exponent", answer: String(exp) },
        ],
      },
      {
        instruction: `Simplify: ${base}${sup} = `,
        blanks: [{ label: "answer", answer: String(value) }],
      },
    ],
    { kind: "identify", base, exp }
  );
}

function makePowerRepeated(rng: RNG): Grade6Problem {
  const base = randInt(rng, 2, 9);
  const exp = pick(rng, [3, 4, 4, 5]);
  const sup = SUP_DIGITS[exp];
  const value = powerValue(base, exp);
  const expanded = Array.from({ length: exp }, () => String(base)).join(" × ");
  return build(
    "Exponents",
    `Write ${base}${sup} using repeated multiplication. Then give its value.`,
    "the value",
    value,
    [
      {
        instruction: `Use the base as a factor ${exp} times:`,
        blanks: [{ label: "repeated multiplication", answer: expanded }],
      },
      {
        instruction: "Multiply the factors:",
        blanks: [{ label: "answer", answer: String(value) }],
      },
    ],
    { kind: "repeated", base, exp }
  );
}

// ── Lesson: Prime Factorization ────────────────────────────────────────────

function makePrimeFactorization(rng: RNG): Grade6Problem {
  const n = pick(rng, PRIME_FACTOR_POOL);
  const factors = primeFactorsOf(n);
  const ans = factors.join(" × ");
  const first = factors[0];
  return build(
    "PrimeFactorization",
    `Write the prime factorization of ${n}. List the prime factors from least to greatest, joined by multiplication signs.`,
    "the prime factorization",
    ans,
    [
      {
        instruction: `Divide by the smallest prime factor of ${n}, which is ${first}: ${n} ÷ ${first} = ${n / first}. Keep dividing by primes until every factor is prime.`,
        blanks: [{ label: "first quotient", answer: String(n / first) }],
      },
      {
        instruction: "Write the prime factorization:",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "prime-factorization", n }
  );
}

function makePrimeFactorizationExponents(rng: RNG): Grade6Problem {
  const n = pick(rng, PRIME_FACTOR_POOL);
  const factors = primeFactorsOf(n);
  const counts = new Map<number, number>();
  for (const f of factors) counts.set(f, (counts.get(f) ?? 0) + 1);
  const plain = factors.join(" × ");
  const withExp = [...counts.entries()]
    .map(([p, c]) => (c === 1 ? String(p) : `${p}${SUP_DIGITS[c]}`))
    .join(" × ");
  return build(
    "PrimeFactorization",
    `Write the prime factorization of ${n} using exponents.`,
    "the prime factorization",
    withExp,
    [
      {
        instruction: "First write the prime factorization in order:",
        blanks: [{ label: "prime factorization", answer: plain }],
      },
      {
        instruction: "Group the repeated primes and write each group with an exponent:",
        blanks: [{ label: "answer", answer: withExp }],
      },
    ],
    { kind: "prime-exponents", n }
  );
}

// ── Lesson: Order of Operations ────────────────────────────────────────────

function makeOOOBasic(rng: RNG): Grade6Problem {
  const form = pick(rng, ["add-mul", "mul-sub", "sub-mul", "add-div"] as const);
  let a = 0, b = 0, c = 0, expr = "", firstStep = "", ans = 0;
  if (form === "add-mul") {
    a = randInt(rng, 2, 30); b = randInt(rng, 2, 9); c = randInt(rng, 2, 9);
    expr = `${a} + ${b} × ${c}`; firstStep = `${b} × ${c} = ${b * c}`; ans = a + b * c;
  } else if (form === "mul-sub") {
    a = randInt(rng, 2, 9); b = randInt(rng, 3, 9); c = randInt(rng, 1, a * b - 1);
    expr = `${a} × ${b} − ${c}`; firstStep = `${a} × ${b} = ${a * b}`; ans = a * b - c;
  } else if (form === "sub-mul") {
    b = randInt(rng, 2, 9); c = randInt(rng, 2, 9); a = b * c + randInt(rng, 1, 30);
    expr = `${a} − ${b} × ${c}`; firstStep = `${b} × ${c} = ${b * c}`; ans = a - b * c;
  } else {
    c = randInt(rng, 2, 9); b = c * randInt(rng, 2, 9); a = randInt(rng, 2, 30);
    expr = `${a} + ${b} ÷ ${c}`; firstStep = `${b} ÷ ${c} = ${b / c}`; ans = a + b / c;
  }
  return build(
    "OrderOfOperations",
    `Evaluate ${expr}.`,
    "the value",
    ans,
    [
      {
        instruction: `Multiply or divide before adding or subtracting: ${firstStep}.`,
        blanks: [{ label: "first step", answer: firstStep.split(" = ")[1] }],
      },
      {
        instruction: "Finish evaluating:",
        blanks: [{ label: "answer", answer: String(ans) }],
      },
    ],
    { kind: "basic", form, a, b, c }
  );
}

function makeOOOPowers(rng: RNG): Grade6Problem {
  const p = randInt(rng, 2, 9);
  const q = randInt(rng, 2, 9);
  const r = randInt(rng, 1, 20);
  const s = randInt(rng, 1, 20);
  const ans = p * p + q * q - r + s;
  return build(
    "OrderOfOperations",
    `Use the order of operations to simplify ${p}² + ${q}² − ${r} + ${s}.`,
    "the value",
    ans,
    [
      {
        instruction: `Evaluate the powers first: ${p}² = ${p * p} and ${q}² = ${q * q}.`,
        blanks: [{ label: "powers", answer: `${p * p} + ${q * q}` }],
      },
      {
        instruction: "Now add and subtract from left to right:",
        blanks: [{ label: "answer", answer: String(ans) }],
      },
    ],
    { kind: "powers", p, q, r, s }
  );
}

function makeOOOParens(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 6);
  const b = randInt(rng, 5, 12);
  const c = randInt(rng, 1, b - 1);
  const d = randInt(rng, 2, 5);
  const e = randInt(rng, 2, 9);
  const inner = b - c;
  const ans = a * inner * inner - d * e;
  return build(
    "OrderOfOperations",
    `Evaluate ${a}(${b} − ${c})² − ${d}(${e}).`,
    "the value",
    ans,
    [
      {
        instruction: `Start inside the parentheses: ${b} − ${c} = `,
        blanks: [{ label: "parentheses", answer: String(inner) }],
      },
      {
        instruction: `Square it and multiply: ${a} × ${inner}² = ${a * inner * inner}, and ${d}(${e}) = ${d * e}.`,
        blanks: [{ label: "products", answer: `${a * inner * inner} − ${d * e}` }],
      },
      {
        instruction: "Subtract:",
        blanks: [{ label: "answer", answer: String(ans) }],
      },
    ],
    { kind: "parens", a, b, c, d, e }
  );
}

function makeOOONegativeSquares(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 7);
  const p = randInt(rng, 2, 6);
  const b = randInt(rng, 2, 7);
  const q = randInt(rng, 2, 6);
  const ans = a * p * p - b * q * q;
  return build(
    "OrderOfOperations",
    `Use the order of operations to simplify ${a}(−${p})² − ${b}(−${q})².`,
    "the value",
    ans,
    [
      {
        instruction: `Square first. A negative number squared is positive: (−${p})² = ${p * p} and (−${q})² = ${q * q}.`,
        blanks: [{ label: "squares", answer: `${p * p} and ${q * q}` }],
      },
      {
        instruction: `Multiply, then subtract: ${a} × ${p * p} − ${b} × ${q * q} = `,
        blanks: [{ label: "answer", answer: String(ans) }],
      },
    ],
    { kind: "neg-squares", a, p, b, q }
  );
}

function makeOOOCompare(rng: RNG): Grade6Problem {
  const mode = pick(rng, ["equal", "first-times", "second-times"] as const);
  const k = 3;
  const a = randInt(rng, 15, 40);
  const b = randInt(rng, 2, a - 5);
  const grouped = `${k}(${a} − ${b})`;
  const differenced = `${a} − ${b}`;
  const distributed = `${k * a} − ${k * b}`;
  const e1 = mode === "second-times" ? differenced : grouped;
  const e2 = mode === "equal" ? distributed : mode === "first-times" ? differenced : grouped;
  const base = a - b;
  const v1 = mode === "second-times" ? base : k * base;
  const v2 = mode === "equal" ? k * base : mode === "first-times" ? base : k * base;
  const relation =
    mode === "equal"
      ? "The expressions are equivalent."
      : mode === "first-times"
        ? `The value of ${e1} is 3 times the value of ${e2}.`
        : `The value of ${e2} is 3 times the value of ${e1}.`;
  return build(
    "OrderOfOperations",
    `Evaluate each numerical expression. Then compare the values of the expressions. ${e1}   and   ${e2}`,
    "the comparison",
    relation,
    [
      {
        instruction: `Evaluate ${e1}:`,
        blanks: [{ label: "first value", answer: String(v1) }],
      },
      {
        instruction: `Evaluate ${e2}:`,
        blanks: [{ label: "second value", answer: String(v2) }],
      },
      {
        instruction: "Compare the two values. Are they equal, or is one 3 times the other?",
        blanks: [{ label: "answer", answer: relation }],
      },
    ],
    { kind: "compare", mode, k, a, b }
  );
}

function makeOOONegativeParenChain(rng: RNG): Grade6Problem {
  const inner = pick(rng, [2, 3, 4, 5]);
  const square = inner * inner;
  const divisors: number[] = [];
  for (let d = 2; d <= square; d++) if (square % d === 0) divisors.push(d);
  const c = pick(rng, divisors);
  const last = randInt(rng, 2, 9);
  const a = randInt(rng, 2, 9);
  const b = a + inner;
  const ans = (square / c) * last;
  return build(
    "OrderOfOperations",
    `Evaluate (${a} − ${b})² ÷ ${c} × ${last}.`,
    "the value",
    ans,
    [
      {
        instruction: `Work inside the parentheses first: ${a} − ${b} = `,
        blanks: [{ label: "parentheses", answer: String(-inner) }],
      },
      {
        instruction: `Square it. A negative number squared is positive: (−${inner})² = `,
        blanks: [{ label: "square", answer: String(square) }],
      },
      {
        instruction: `Now divide and multiply from left to right: ${square} ÷ ${c} × ${last} = `,
        blanks: [{ label: "answer", answer: String(ans) }],
      },
    ],
    { kind: "neg-paren-chain", a, b, c, d: last }
  );
}

function makeOOOChain(rng: RNG): Grade6Problem {
  const form = pick(rng, ["div-mul", "mul-div-mul"] as const);
  if (form === "div-mul") {
    const b = randInt(rng, 2, 9);
    const k = randInt(rng, 2, 9);
    const c = randInt(rng, 2, 9);
    const a = b * k;
    const ans = k * c;
    return build(
      "OrderOfOperations",
      `Evaluate ${a} ÷ ${b} × ${c}.`,
      "the value",
      ans,
      [
        {
          instruction: `Multiplication and division run from left to right, so divide first: ${a} ÷ ${b} = `,
          blanks: [{ label: "first step", answer: String(k) }],
        },
        {
          instruction: `Now multiply: ${k} × ${c} = `,
          blanks: [{ label: "answer", answer: String(ans) }],
        },
      ],
      { kind: "mul-div-chain", form, a, b, c }
    );
  }
  const a = randInt(rng, 2, 9);
  const b = randInt(rng, 2, 9);
  const product = a * b;
  const divisors: number[] = [];
  for (let d = 2; d <= product; d++) if (product % d === 0) divisors.push(d);
  const c = pick(rng, divisors);
  const last = randInt(rng, 2, 9);
  const mid = product / c;
  const ans = mid * last;
  return build(
    "OrderOfOperations",
    `Evaluate ${a} × ${b} ÷ ${c} × ${last}.`,
    "the value",
    ans,
    [
      {
        instruction: `Work from left to right: ${a} × ${b} = ${product}, then ${product} ÷ ${c} = `,
        blanks: [{ label: "first steps", answer: String(mid) }],
      },
      {
        instruction: `Finish with the last multiplication: ${mid} × ${last} = `,
        blanks: [{ label: "answer", answer: String(ans) }],
      },
    ],
    { kind: "mul-div-chain", form, a, b, c, d: last }
  );
}

// ── Lesson: Parts of an Expression ─────────────────────────────────────────

function makeIdentifyAlgebraic(rng: RNG): Grade6Problem {
  const v = pick(rng, ["x", "y", "n", "m"]);
  const w = v === "x" ? "y" : "x";
  const algebraicPool = [
    () => `${randInt(rng, 11, 19)}${v}${w}`,
    () => `${randInt(rng, 40, 90)} − ${randInt(rng, 20, 60)}${v}`,
    () => `${randInt(rng, 11, 19)}${v} − ${randInt(rng, 20, 40)}${w}`,
    () => `${randInt(rng, 2, 9)}(${v} + ${randInt(rng, 2, 9)})`,
  ];
  const numericPool = [
    () => `${randInt(rng, 2, 12)}(${randInt(rng, 100, 200)} ÷ ${randInt(rng, 20, 40)})`,
    () => `${randInt(rng, 11, 30)} + ${randInt(rng, 20, 40)} · ${randInt(rng, 11, 19)}`,
    () => `${randInt(rng, 60, 99)} − ${randInt(rng, 20, 59)}`,
  ];
  const algIdx = new Set<number>();
  const items: string[] = [];
  const alg = shuffled(rng, algebraicPool).slice(0, 3).map((f) => f());
  const num = shuffled(rng, numericPool).slice(0, 2).map((f) => f());
  const merged = shuffled(rng, [
    ...alg.map((t) => ({ t, isAlg: true })),
    ...num.map((t) => ({ t, isAlg: false })),
  ]);
  merged.forEach((it, i) => {
    items.push(it.t);
    if (it.isAlg) algIdx.add(i);
  });
  const answer = items.filter((_, i) => algIdx.has(i)).join(", ");
  return build(
    "PartsOfExpression",
    `Which of these expressions are algebraic expressions? ${items.join("    ")} Select all that apply.`,
    "the algebraic expressions",
    answer,
    [
      {
        instruction: "An algebraic expression contains at least one variable. A numerical expression contains only numbers and operation symbols. Classify each expression:",
        blanks: items.map((t, i) => ({ label: t, answer: algIdx.has(i) ? "algebraic" : "numerical" })),
      },
      {
        instruction: "List the algebraic expressions:",
        blanks: [{ label: "answer", answer }],
      },
    ],
    { kind: "identify-algebraic", items: items.join("|"), algebraic: [...algIdx].join(",") }
  );
}

function makeIdentifyFactors(rng: RNG): Grade6Problem {
  const variable = pick(rng, ["x", "y", "n"]);
  const a = randInt(rng, 2, 9);
  const b = randInt(rng, 2, 12);
  const op = pick(rng, ["+", "−"] as const);
  const grouped = `${variable} ${op} ${b}`;
  const answer = `${a}, ${grouped}`;
  return build(
    "PartsOfExpression",
    `Identify the factors in the algebraic expression ${a}(${grouped}).`,
    "the factors",
    answer,
    [
      {
        instruction: "Factors are the quantities being multiplied. The expression is a product of two factors:",
        blanks: [
          { label: "first factor", answer: String(a) },
          { label: "second factor", answer: grouped },
        ],
      },
      {
        instruction: "Write the factors, separated by a comma:",
        blanks: [{ label: "answer", answer }],
      },
    ],
    { kind: "factors", a, b, variable, op }
  );
}

function makeProductOfTwoTerms(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 9);
  const b = randInt(rng, 2, 9);
  const c = randInt(rng, 2, 12);
  const d = randInt(rng, 2, 9);
  const e = randInt(rng, 30, 60);
  const f = randInt(rng, 5, 12);
  const g = randInt(rng, 11, 19);
  const h = randInt(rng, 2, 9);
  const part1 = `${a}(${b}x + ${c})`;
  const part2 = `${g}(${h}z)`;
  const distractor = `(${e}y ÷ ${f})`;
  const expr = `${part1} − ${distractor} + ${part2}`;
  const answer = `${part1} and ${part2}`;
  return build(
    "PartsOfExpression",
    `Within the expression ${expr}, which parts can you describe as the product of two terms?`,
    "the parts",
    answer,
    [
      {
        instruction: "A product of two terms is one quantity multiplied by another single quantity. A quotient in parentheses is not a product, and a difference of two parts is not a single product. Find the two products:",
        blanks: [
          { label: "first product", answer: part1 },
          { label: "second product", answer: part2 },
        ],
      },
      {
        instruction: "Write the two parts:",
        blanks: [{ label: "answer", answer }],
      },
    ],
    { kind: "product-terms", part1, part2 }
  );
}

const VARIABLE_QUANTITY_SCENARIOS: { text: string; answer: "Yes" | "No"; why: string }[] = [
  {
    text: "Justin is at the amusement park for 5 hours. The number of rides he goes on depends on how long the line is for each ride. Is the amount of time he spends at the park a variable quantity?",
    answer: "No",
    why: "The time is set at 5 hours and does not change.",
  },
  {
    text: "Justin is at the amusement park. The number of rides he goes on depends on how long the line is for each ride. Is the number of rides he goes on a variable quantity?",
    answer: "Yes",
    why: "The number of rides can change; it depends on the lines.",
  },
  {
    text: "A book has 240 pages. Is the total number of pages in the book a variable quantity?",
    answer: "No",
    why: "The book always has 240 pages; the amount does not change.",
  },
  {
    text: "The temperature outside changes throughout the day. Is the temperature a variable quantity?",
    answer: "Yes",
    why: "The temperature takes different values at different times.",
  },
  {
    text: "Each movie ticket costs $12. Is the price of one ticket a variable quantity?",
    answer: "No",
    why: "The price of one ticket stays $12.",
  },
  {
    text: "The total cost of the tickets depends on how many tickets are bought. Is the total cost a variable quantity?",
    answer: "Yes",
    why: "The total changes with the number of tickets.",
  },
];

function makeVariableQuantity(rng: RNG): Grade6Problem {
  const idx = randInt(rng, 0, VARIABLE_QUANTITY_SCENARIOS.length - 1);
  const sc = VARIABLE_QUANTITY_SCENARIOS[idx];
  return build(
    "PartsOfExpression",
    sc.text,
    "the answer (Yes or No)",
    sc.answer,
    [
      {
        instruction: `A variable quantity is an amount that can change or take different values. ${sc.why}`,
        blanks: [{ label: "answer", answer: sc.answer }],
      },
    ],
    { kind: "variable-quantity", scenario: idx, expected: sc.answer }
  );
}

// ── Lesson: Writing Expressions (additional makers) ────────────────────────

const TRANSLATE_PAIRS: { phrase: (v: string, k: number) => string; expr: (v: string, k: number) => string; operation: string }[] = [
  { phrase: (v, k) => `the sum of a number and ${k}`, expr: (v, k) => `${v} + ${k}`, operation: "addition" },
  { phrase: (v, k) => `a number increased by ${k}`, expr: (v, k) => `${v} + ${k}`, operation: "addition" },
  { phrase: (v, k) => `a number decreased by ${k}`, expr: (v, k) => `${v} − ${k}`, operation: "subtraction" },
  { phrase: (v, k) => `${k} less than a number`, expr: (v, k) => `${v} − ${k}`, operation: "subtraction" },
  { phrase: (v, k) => `the difference of a number and ${k}`, expr: (v, k) => `${v} − ${k}`, operation: "subtraction" },
  { phrase: (v, k) => `the product of ${k} and a number`, expr: (v, k) => `${k}${v}`, operation: "multiplication" },
  { phrase: (v, k) => `a number multiplied by ${k}`, expr: (v, k) => `${k}${v}`, operation: "multiplication" },
  { phrase: (v, k) => `twice a number`, expr: (v) => `2${v}`, operation: "multiplication" },
  { phrase: (v, k) => `the quotient of a number and ${k}`, expr: (v, k) => `${v} ÷ ${k}`, operation: "division" },
  { phrase: (v, k) => `a number divided by ${k}`, expr: (v, k) => `${v} ÷ ${k}`, operation: "division" },
  { phrase: (v) => `half of a number`, expr: (v) => `${v} ÷ 2`, operation: "division" },
];

function makeTranslatePhrase(rng: RNG): Grade6Problem {
  const pair = pick(rng, TRANSLATE_PAIRS);
  const v = pick(rng, ["x", "n", "h", "m", "y"]);
  const k = randInt(rng, 2, 15);
  const phrase = pair.phrase(v, k);
  const expr = pair.expr(v, k);
  const toAlgebra = rng() < 0.5;
  if (toAlgebra) {
    return build(
      "WritingExpressions",
      `Express the given statement as an algebraic expression. "${phrase}" Use ${v} for the number.`,
      "the expression",
      expr,
      [
        {
          instruction: `The phrase signals ${pair.operation}:`,
          blanks: [{ label: "operation", answer: pair.operation }],
        },
        {
          instruction: "Write the algebraic expression:",
          blanks: [{ label: "answer", answer: expr }],
        },
      ],
      { kind: "translate", direction: "to-algebra", phrase, expr }
    );
  }
  return build(
    "WritingExpressions",
    `Let ${v} be a number. Translate the expression ${expr} into an English phrase.`,
    "the phrase",
    phrase,
    [
      {
        instruction: `The expression uses ${pair.operation}:`,
        blanks: [{ label: "operation", answer: pair.operation }],
      },
      {
        instruction: "Write the English phrase:",
        blanks: [{ label: "answer", answer: phrase }],
      },
    ],
    { kind: "translate", direction: "to-phrase", phrase, expr }
  );
}

const TWO_VAR_COST_CONTEXTS: { text: (a: number, b: number) => string; first: string; second: string }[] = [
  {
    text: (a, b) => `A team is ordering sweatshirts and sweatpants for its players. Each sweatshirt costs $${a} and each pair of sweatpants costs $${b}. Write an algebraic expression to represent the total cost if x players want sweatshirts and y players want sweatpants.`,
    first: "sweatshirts", second: "sweatpants",
  },
  {
    text: (a, b) => `A theater sells adult tickets for $${a} each and child tickets for $${b} each. Write an algebraic expression to represent the total ticket sales if x adult tickets and y child tickets are sold.`,
    first: "adult tickets", second: "child tickets",
  },
  {
    text: (a, b) => `A snack bar sells popcorn for $${a} a bag and drinks for $${b} each. Write an algebraic expression to represent the total cost if x bags of popcorn and y drinks are bought.`,
    first: "popcorn", second: "drinks",
  },
  {
    text: (a, b) => `A school store sells notebooks for $${a} each and pens for $${b} each. Write an algebraic expression to represent the total cost if x notebooks and y pens are bought.`,
    first: "notebooks", second: "pens",
  },
  {
    text: (a, b) => `A florist sells roses for $${a} per dozen and tulips for $${b} per dozen. Write an algebraic expression to represent the total cost if x dozen roses and y dozen tulips are bought.`,
    first: "roses", second: "tulips",
  },
  {
    text: (a, b) => `A bakery sells loaves of bread for $${a} each and muffins for $${b} each. Write an algebraic expression to represent the total cost if x loaves and y muffins are bought.`,
    first: "loaves", second: "muffins",
  },
  {
    text: (a, b) => `A sporting goods store sells basketballs for $${a} each and soccer balls for $${b} each. Write an algebraic expression to represent the total cost if x basketballs and y soccer balls are bought.`,
    first: "basketballs", second: "soccer balls",
  },
];

function makeExpressionTwoVar(rng: RNG): Grade6Problem {
  const ctx = pick(rng, TWO_VAR_COST_CONTEXTS);
  const a = randInt(rng, 3, 30);
  const b = randInt(rng, 2, 25);
  const answer = `${a}x + ${b}y`;
  return build(
    "WritingExpressions",
    ctx.text(a, b),
    "the expression",
    answer,
    [
      {
        instruction: `The ${ctx.first} contribute a term with x, and the ${ctx.second} contribute a term with y:`,
        blanks: [
          { label: "first term", answer: `${a}x` },
          { label: "second term", answer: `${b}y` },
        ],
      },
      {
        instruction: "Add the terms. Write the full expression:",
        blanks: [{ label: "answer", answer }],
      },
    ],
    { kind: "two-var-cost", a, b }
  );
}

const DIVISION_EXPRESSION_CONTEXTS: { text: (rate: number, total: string) => string; totalName: string }[] = [
  {
    text: (r, t) => `Adam shovels driveways. He charges $${r} per driveway. Yesterday, he made ${t} dollars shoveling driveways. Write an algebraic expression for the number of driveways he shoveled yesterday.`,
    totalName: "total dollars earned",
  },
  {
    text: (r, t) => `A group spent ${t} dollars in all on tickets that cost $${r} each. Write an algebraic expression for the number of tickets the group bought.`,
    totalName: "total dollars spent",
  },
  {
    text: (r, t) => `A ribbon is ${t} inches long. It is cut into pieces that are each ${r} inches long. Write an algebraic expression for the number of pieces.`,
    totalName: "total length",
  },
  {
    text: (r, t) => `There are ${t} students going on a field trip. Each bus holds ${r} students. Write an algebraic expression for the number of buses needed.`,
    totalName: "total number of students",
  },
  {
    text: (r, t) => `Lena wants to save ${t} dollars. She saves $${r} each week. Write an algebraic expression for the number of weeks it will take her to reach her goal.`,
    totalName: "total dollars to save",
  },
];

function makeExpressionDivision(rng: RNG): Grade6Problem {
  const ctx = pick(rng, DIVISION_EXPRESSION_CONTEXTS);
  const rate = randInt(rng, 4, 30);
  const total = pick(rng, ["d", "c", "m", "t", "s"]);
  const answer = `${total} ÷ ${rate}`;
  return build(
    "WritingExpressions",
    ctx.text(rate, total),
    "the expression",
    answer,
    [
      {
        instruction: `The number of groups is the ${ctx.totalName} divided by the size of each group:`,
        blanks: [{ label: "answer", answer }],
      },
    ],
    { kind: "division-expression", total, rate }
  );
}

const BAR_TRANSFER_CONTEXTS: { a: string; b: string; item: string }[] = [
  { a: "Juan", b: "Isabella", item: "books" },
  { a: "Liam", b: "Noah", item: "marbles" },
  { a: "Emma", b: "Ava", item: "stickers" },
  { a: "Lucas", b: "Mia", item: "trading cards" },
  { a: "Ethan", b: "Zoe", item: "seashells" },
  { a: "Sophia", b: "Ben", item: "colored pencils" },
  { a: "Henry", b: "Ella", item: "action figures" },
  { a: "Grace", b: "Sam", item: "keychains" },
];

function makeBarModelTransfer(rng: RNG): Grade6Problem {
  const ctx = pick(rng, BAR_TRANSFER_CONTEXTS);
  const total = randInt(rng, 12, 30);
  const v = pick(rng, ["x", "n", "m", "t"]);
  const receiver = rng() < 0.5;
  const answer = receiver ? `${total} + ${v}` : `${total} − ${v}`;
  const who = receiver ? ctx.b : ctx.a;
  return build(
    "WritingExpressions",
    `${ctx.a} and ${ctx.b} each have ${total} ${ctx.item}. ${ctx.a} gives ${v} of the ${ctx.item} to ${ctx.b}. The bar diagram models the trade. Write an expression for the number of ${ctx.item} ${who} has now.`,
    "the expression",
    answer,
    [
      {
        instruction: receiver
          ? `${ctx.b} starts with ${total} and receives ${v} more, so add:`
          : `${ctx.a} starts with ${total} and gives away ${v}, so subtract:`,
        blanks: [{ label: "answer", answer }],
      },
    ],
    { kind: "bar-transfer", total, variable: v, who: receiver ? "receiver" : "giver" },
    {
      kind: "MSBarModel",
      rows: [
        {
          caption: ctx.a, totalLabel: `${total}`,
          segments: [
            { label: `${total} − ${v}`, share: 3 },
            { label: v, share: 1 },
          ],
        },
        {
          caption: ctx.b, totalLabel: `${total} + ${v}`,
          segments: [
            { label: `${total}`, share: 3 },
            { label: v, share: 1 },
          ],
        },
      ],
    }
  );
}

const BAR_GROUP_CONTEXTS: { thing: string; text: (rate: number, total: string) => string }[] = [
  {
    thing: "tickets",
    text: (r, t) => `A group spent ${t} dollars in all on tickets that cost $${r} each. The bar diagram models the total cost. Write an algebraic expression for the number of tickets the group bought.`,
  },
  {
    thing: "driveways",
    text: (r, t) => `Adam shovels driveways and charges $${r} per driveway. He earned ${t} dollars in all. The bar diagram models his earnings. Write an algebraic expression for the number of driveways he shoveled.`,
  },
  {
    thing: "pieces",
    text: (r, t) => `A ribbon ${t} inches long is cut into pieces that are each ${r} inches long. The bar diagram models the ribbon. Write an algebraic expression for the number of pieces.`,
  },
  {
    thing: "buses",
    text: (r, t) => `There are ${t} students going on a field trip. Each bus holds ${r} students. The bar diagram models the students. Write an algebraic expression for the number of buses needed.`,
  },
  {
    thing: "weeks",
    text: (r, t) => `Lena saves $${r} each week toward a goal of ${t} dollars. The bar diagram models her savings. Write an algebraic expression for the number of weeks she must save.`,
  },
];

function makeBarModelGroups(rng: RNG): Grade6Problem {
  const ctx = pick(rng, BAR_GROUP_CONTEXTS);
  const rate = randInt(rng, 4, 30);
  const total = pick(rng, ["d", "c", "m", "t", "s"]);
  const answer = `${total} ÷ ${rate}`;
  return build(
    "WritingExpressions",
    ctx.text(rate, total),
    "the expression",
    answer,
    [
      {
        instruction: `Each part of the bar is one group of ${rate}. The number of groups is the total divided by the group size:`,
        blanks: [{ label: "answer", answer }],
      },
    ],
    { kind: "bar-groups", total, rate },
    {
      kind: "MSBarModel",
      rows: [
        {
          caption: ctx.thing, totalLabel: total,
          segments: [
            { label: `${rate}`, share: 1 },
            { label: `${rate}`, share: 1 },
            { label: `${rate}`, share: 1 },
            { label: `${rate}`, share: 1 },
            { label: "…", share: 1 },
          ],
        },
      ],
    }
  );
}

const COMPLEMENT_CONTEXTS: { text: (total: number, v: string) => string; known: string }[] = [
  {
    text: (t, v) => `A coin collection has ${t} coins. ${v} of the coins are quarters. The rest of the coins are dimes. Write an algebraic expression for the number of dimes.`,
    known: "quarters",
  },
  {
    text: (t, v) => `A bag holds ${t} marbles. ${v} of the marbles are red. The rest of the marbles are blue. Write an algebraic expression for the number of blue marbles.`,
    known: "red marbles",
  },
  {
    text: (t, v) => `There are ${t} students in a class. ${v} of the students are girls. The rest of the students are boys. Write an algebraic expression for the number of boys.`,
    known: "girls",
  },
  {
    text: (t, v) => `A fruit basket holds ${t} pieces of fruit. ${v} of the pieces are apples. The rest are oranges. Write an algebraic expression for the number of oranges.`,
    known: "apples",
  },
  {
    text: (t, v) => `A bookshelf holds ${t} books. ${v} of the books are novels. The rest are biographies. Write an algebraic expression for the number of biographies.`,
    known: "novels",
  },
  {
    text: (t, v) => `A playlist has ${t} songs. ${v} of the songs are rock songs. The rest are pop songs. Write an algebraic expression for the number of pop songs.`,
    known: "rock songs",
  },
  {
    text: (t, v) => `A drawer holds ${t} shirts. ${v} of the shirts are white. The rest are black. Write an algebraic expression for the number of black shirts.`,
    known: "white shirts",
  },
];

function makeComplementExpression(rng: RNG): Grade6Problem {
  const ctx = pick(rng, COMPLEMENT_CONTEXTS);
  const total = randInt(rng, 20, 60);
  const v = pick(rng, ["y", "n", "m", "x"]);
  const answer = `${total} − ${v}`;
  return build(
    "WritingExpressions",
    ctx.text(total, v),
    "the expression",
    answer,
    [
      {
        instruction: `The ${ctx.known} are only part of the total. The rest is the total minus that part:`,
        blanks: [{ label: "answer", answer }],
      },
    ],
    { kind: "complement", total, variable: v }
  );
}

const BAR_JOIN_CONTEXTS: { unit: string; variable: string; text: (v: string, k: number) => string }[] = [
  {
    unit: "students", variable: "n",
    text: (v, k) => `There are ${v} students on a bus. Then ${k} more students get on the bus. The bar diagram models the number of students on the bus now. Write an expression for the number of students on the bus now.`,
  },
  {
    unit: "cars", variable: "c",
    text: (v, k) => `There are ${v} cars in a parking lot. Then ${k} more cars pull in. The bar diagram models the number of cars in the lot now. Write an expression for the number of cars in the lot now.`,
  },
  {
    unit: "books", variable: "b",
    text: (v, k) => `There are ${v} books on a shelf. Then ${k} more books are placed on the shelf. The bar diagram models the number of books on the shelf now. Write an expression for the number of books on the shelf now.`,
  },
  {
    unit: "fish", variable: "f",
    text: (v, k) => `A fish tank holds ${v} fish. Then ${k} more fish are added to the tank. The bar diagram models the number of fish in the tank now. Write an expression for the number of fish in the tank now.`,
  },
  {
    unit: "plants", variable: "p",
    text: (v, k) => `A garden has ${v} plants. Then ${k} more plants are added to the garden. The bar diagram models the number of plants in the garden now. Write an expression for the number of plants in the garden now.`,
  },
];

function makeBarModelJoin(rng: RNG): Grade6Problem {
  const ctx = pick(rng, BAR_JOIN_CONTEXTS);
  const added = randInt(rng, 3, 9);
  const v = ctx.variable;
  const answer = `${v} + ${added}`;
  return build(
    "WritingExpressions",
    ctx.text(v, added),
    "the expression",
    answer,
    [
      {
        instruction: "The bar joins the starting amount and the amount added into one whole. Add the two parts:",
        blanks: [{ label: "answer", answer }],
      },
    ],
    { kind: "bar-join", variable: v, added },
    {
      kind: "MSBarModel",
      rows: [
        {
          caption: ctx.unit, totalLabel: "?",
          segments: [
            { label: v, share: 3 },
            { label: `${added}`, share: 1 },
          ],
        },
      ],
    }
  );
}

const WRITE_EVALUATE_CONTEXTS: {
  text: (fee: number, rate: number, v: string) => string;
  ask: (amount: number, v: string) => string;
  unitName: string;
}[] = [
  {
    text: (f, r, v) => `A taxi charges an initial fee of $${f} and then $${r} per mile. Write an algebraic expression for the cost of a taxi ride of ${v} miles. Then evaluate the expression to find the cost of a ${"${amount}"} trip.`,
    ask: (n, v) => `${n}-mile`,
    unitName: "miles",
  },
  {
    text: (f, r, v) => `Leonard pays $${f} a month for his book club membership. With the membership, each book costs $${r}. Write an algebraic expression for his total bill for one month if he buys ${v} books that month. Then evaluate the expression to find the bill when he buys ${"${amount}"} books.`,
    ask: (n) => `${n}`,
    unitName: "books",
  },
  {
    text: (f, r, v) => `A car rental costs $${f} per day plus $${r} per mile driven. Write an algebraic expression for the cost of a one-day rental driven ${v} miles. Then evaluate the expression for a trip of ${"${amount}"} miles.`,
    ask: (n) => `${n}`,
    unitName: "miles",
  },
  {
    text: (f, r, v) => `A gym charges a $${f} sign-up fee plus $${r} per month. Write an algebraic expression for the total cost of a gym membership lasting ${v} months. Then evaluate the expression to find the cost of a membership lasting ${"${amount}"} months.`,
    ask: (n) => `${n}`,
    unitName: "months",
  },
  {
    text: (f, r, v) => `A phone plan costs $${f} per month plus $${r} for each gigabyte of data used. Write an algebraic expression for the monthly bill for a plan that uses ${v} gigabytes of data. Then evaluate the expression to find the bill for a month with ${"${amount}"} gigabytes of data.`,
    ask: (n) => `${n}`,
    unitName: "gigabytes",
  },
  {
    text: (f, r, v) => `A lawn service charges a $${f} visit fee plus $${r} per hour of work. Write an algebraic expression for the cost of a visit lasting ${v} hours. Then evaluate the expression to find the cost of a visit lasting ${"${amount}"} hours.`,
    ask: (n) => `${n}`,
    unitName: "hours",
  },
  {
    text: (f, r, v) => `A caterer charges a $${f} setup fee plus $${r} per guest. Write an algebraic expression for the cost of catering a party with ${v} guests. Then evaluate the expression to find the cost for a party with ${"${amount}"} guests.`,
    ask: (n) => `${n}`,
    unitName: "guests",
  },
];

function makeWriteThenEvaluate(rng: RNG): Grade6Problem {
  const ctx = pick(rng, WRITE_EVALUATE_CONTEXTS);
  const fee = randInt(rng, 2, 15);
  const rate = randInt(rng, 2, 9);
  const v = pick(rng, ["m", "b", "n"]);
  const amount = randInt(rng, 3, 12);
  const expr = `${fee} + ${rate}${v}`;
  const total = fee + rate * amount;
  const storyText = ctx.text(fee, rate, v).replace("${amount}", ctx.ask(amount, v));
  return build(
    "WritingExpressions",
    storyText,
    "the total cost",
    total,
    [
      {
        instruction: "Write the expression (flat fee first, then the per-unit charge times the variable):",
        blanks: [{ label: "expression", answer: expr }],
      },
      {
        instruction: `Substitute ${amount} for ${v}: ${fee} + ${rate}(${amount}).`,
        blanks: [{ label: "substituted", answer: `${fee} + ${rate * amount}` }],
      },
      {
        instruction: "The total cost is:",
        blanks: [{ label: "answer", answer: String(total) }],
      },
    ],
    { kind: "write-evaluate", fee, rate, amount },
    null,
    "$"
  );
}

function makeTwoRateCompare(rng: RNG): Grade6Problem {
  const r1 = randInt(rng, 9, 15);
  const r2 = randInt(rng, 6, r1 - 1);
  const h1 = randInt(rng, 10, 16);
  const h2 = randInt(rng, 12, 20);
  const t1 = r1 * h1;
  const t2 = r2 * h2;
  const winner = t1 >= t2 ? "Job A" : "Job B";
  return build(
    "WritingExpressions",
    `Ann has two job offers. Job A pays $${r1} per hour. Job B pays $${r2} per hour. Assume she works n hours per week. Write an expression for the number of dollars she would earn at each job. She would work ${h1} hours each week at Job A and ${h2} hours each week at Job B. At which job would she earn more money?`,
    "the job that pays more",
    winner,
    [
      {
        instruction: "Write an expression for her weekly pay at each job:",
        blanks: [
          { label: "Job A expression", answer: `${r1}n` },
          { label: "Job B expression", answer: `${r2}n` },
        ],
      },
      {
        instruction: `Evaluate each expression at the stated hours: Job A gives ${r1}(${h1}) and Job B gives ${r2}(${h2}).`,
        blanks: [
          { label: "Job A weekly pay", answer: `$${t1}` },
          { label: "Job B weekly pay", answer: `$${t2}` },
        ],
      },
      {
        instruction: "She would earn more money at:",
        blanks: [{ label: "answer", answer: winner }],
      },
    ],
    { kind: "rate-compare", r1, r2, h1, h2 }
  );
}

// ── Lesson: Evaluating Expressions (additional maker) ──────────────────────

function makeEvaluateDivision(rng: RNG): Grade6Problem {
  if (rng() < 0.5) {
    const a = randInt(rng, 2, 6);
    const m = randInt(rng, 3, 9);
    const divisors: number[] = [];
    for (let d = 2; d <= a * m; d++) if ((a * m) % d === 0) divisors.push(d);
    const b = pick(rng, divisors);
    const ans = (a * m) / b;
    return build(
      "VariablesAndExpressions",
      `Evaluate ${a}m ÷ ${b} for m = ${m}.`,
      "the value",
      ans,
      [
        {
          instruction: `Substitute ${m} for m and multiply first: ${a}(${m}) ÷ ${b} = ${a * m} ÷ ${b}.`,
          blanks: [{ label: "substituted", answer: `${a * m} ÷ ${b}` }],
        },
        {
          instruction: "Divide:",
          blanks: [{ label: "answer", answer: String(ans) }],
        },
      ],
      { kind: "eval-division", form: "single", a, m, b }
    );
  }
  const x = randInt(rng, 2, 6);
  const y = randInt(rng, 3, 9);
  const a = randInt(rng, 2, 4);
  const q = randInt(rng, 2, 9);
  const c = a * y - q * x;
  if (c <= 0) return makeEvaluateDivision(rng);
  const ans = q;
  return build(
    "VariablesAndExpressions",
    `Evaluate (${a}y − ${c}) ÷ x for x = ${x} and y = ${y}.`,
    "the value",
    ans,
    [
      {
        instruction: `Substitute and work inside the parentheses: (${a}(${y}) − ${c}) ÷ ${x} = ${a * y - c} ÷ ${x}.`,
        blanks: [{ label: "parentheses", answer: String(a * y - c) }],
      },
      {
        instruction: "Divide:",
        blanks: [{ label: "answer", answer: String(ans) }],
      },
    ],
    { kind: "eval-division", form: "parens", a, y, c, x }
  );
}

function makeCombineLikeTerms(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 9);
  const b = randInt(rng, 2, 9);
  const c = randInt(rng, 1, 12);
  const d = randInt(rng, 1, 12);
  const xCoeff = a + b;
  const constant = c - d;
  const expr = `${a}x + ${b}x + ${c} − ${d}`;
  const ans = constant === 0 ? `${xCoeff}x` : `${xCoeff}x ${signStr(constant)} ${Math.abs(constant)}`;
  return build(
    "EquivalentExpressions",
    `Combine like terms: ${expr}.`,
    "the simplified expression",
    ans,
    [
      {
        instruction: `Combine the x-terms: ${a}x + ${b}x = ${xCoeff}x.`,
        blanks: [{ label: "x-term", answer: `${xCoeff}x` }],
      },
      {
        instruction: `Combine the constants: ${c} − ${d} = ${constant}. Write the simplified expression:`,
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { a, b, c, d }
  );
}

function makeDistributiveExpand(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 6);
  const b = randInt(rng, 2, 9);
  const c = randInt(rng, 1, 9);
  const ans = `${a * b === 1 ? "" : a * b}x + ${a * c}`;
  return build(
    "EquivalentExpressions",
    `Use the distributive property to write an expression equivalent to ${a}(${b}x + ${c}).`,
    "the equivalent expression",
    `${a * b}x + ${a * c}`,
    [
      {
        instruction: `Multiply ${a} by each term inside the parentheses: ${a} × ${b}x = ${a * b}x; ${a} × ${c} = ${a * c}.`,
        blanks: [{ label: "expanded", answer: `${a * b}x + ${a * c}` }],
      },
      {
        instruction: "Write the equivalent expression:",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { a, b, c }
  );
}

// ── Lesson: Properties of Operations ─────────────────────────────────────────

function makeIdentifyProperty(rng: RNG): Grade6Problem {
  const a = randInt(rng, 3, 40);
  let b = randInt(rng, 3, 40);
  if (b === a) b += 1;
  const c = randInt(rng, 2, 12);
  const v = pick(rng, ["x", "y", "n", "m"] as const);
  const forms: { eq: string; property: string; why: string }[] = [
    { eq: `${a} + ${b} = ${b} + ${a}`, property: "Commutative Property of Addition", why: "Only the order of the addends changed; the sum stays the same." },
    { eq: `${v} + ${b} = ${b} + ${v}`, property: "Commutative Property of Addition", why: "Only the order of the addends changed; the sum stays the same." },
    { eq: `${a} × ${b} = ${b} × ${a}`, property: "Commutative Property of Multiplication", why: "Only the order of the factors changed; the product stays the same." },
    { eq: `(${a} + ${b}) + ${c} = ${a} + (${b} + ${c})`, property: "Associative Property of Addition", why: "The order stayed the same, but the grouping of the addends changed." },
    { eq: `(${a} × ${b}) × ${c} = ${a} × (${b} × ${c})`, property: "Associative Property of Multiplication", why: "The order stayed the same, but the grouping of the factors changed." },
    { eq: `${a} + 0 = ${a}`, property: "Identity Property of Addition", why: "Adding 0 leaves the number unchanged." },
    { eq: `${a} × 1 = ${a}`, property: "Identity Property of Multiplication", why: "Multiplying by 1 leaves the number unchanged." },
    { eq: `${a} × 0 = 0`, property: "Zero Property of Multiplication", why: "Any number times 0 has a product of 0." },
    { eq: `${c} × (${a} + ${b}) = ${c} × ${a} + ${c} × ${b}`, property: "Distributive Property", why: "The outside factor was multiplied by each part of the sum." },
  ];
  const chosen = pick(rng, forms);
  return build(
    "PropertiesOfOperations",
    `Which property is shown? ${chosen.eq}`,
    "the property",
    chosen.property,
    [
      {
        instruction: chosen.why,
        blanks: [{ label: "property", answer: chosen.property }],
      },
    ],
    { kind: "identify", property: chosen.property }
  );
}

function makeRewriteWithProperty(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 30);
  let b = randInt(rng, 2, 30);
  if (b === a) b += 1;
  const c = randInt(rng, 2, 15);
  const form = pick(rng, ["assoc-add", "assoc-mul", "comm-add", "comm-mul"] as const);
  const table = {
    "assoc-add": {
      expr: `(${a} + ${b}) + ${c}`,
      property: "Associative Property of Addition",
      answer: `${a} + (${b} + ${c})`,
      why: "Use the Associative Property: change only the grouping, keep the order.",
    },
    "assoc-mul": {
      expr: `(${a} × ${b}) × ${c}`,
      property: "Associative Property of Multiplication",
      answer: `${a} × (${b} × ${c})`,
      why: "Use the Associative Property: change only the grouping, keep the order.",
    },
    "comm-add": {
      expr: `${a} + ${b}`,
      property: "Commutative Property of Addition",
      answer: `${b} + ${a}`,
      why: "Use the Commutative Property: change only the order.",
    },
    "comm-mul": {
      expr: `${a} × ${b}`,
      property: "Commutative Property of Multiplication",
      answer: `${b} × ${a}`,
      why: "Use the Commutative Property: change only the order.",
    },
  } as const;
  const t = table[form];
  return build(
    "PropertiesOfOperations",
    `Use the ${t.property} to rewrite ${t.expr}.`,
    "the rewritten expression",
    t.answer,
    [
      {
        instruction: t.why,
        blanks: [{ label: "rewritten", answer: t.answer }],
      },
    ],
    { kind: "rewrite", form, a, b, c }
  );
}

function makePropertyDistributiveExpand(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 9);
  const variable = pick(rng, ["x", "y", "n"] as const);
  const b = randInt(rng, 2, 12);
  const sign = pick(rng, [1, -1] as const);
  const op = sign > 0 ? "+" : "−";
  const ans = `${a}${variable} ${op} ${a * b}`;
  return build(
    "PropertiesOfOperations",
    `Use the Distributive Property to expand ${a}(${variable} ${op} ${b}).`,
    "the expanded expression",
    ans,
    [
      {
        instruction: `Multiply ${a} by each term inside the parentheses: ${a} × ${variable} = ${a}${variable}; ${a} × ${b} = ${a * b}.`,
        blanks: [{ label: "expanded", answer: ans }],
      },
    ],
    { kind: "dist-expand", a, variable, b, sign }
  );
}

function makePropertyDistributiveEval(rng: RNG): Grade6Problem {
  const a = randInt(rng, 3, 9);
  const b = pick(rng, [20, 30, 40, 50, 60, 100, 200] as const);
  const c = randInt(rng, 2, 9);
  const ans = a * (b + c);
  return build(
    "PropertiesOfOperations",
    `Use the Distributive Property to find ${a} × (${b} + ${c}).`,
    "the product",
    ans,
    [
      {
        instruction: `Multiply ${a} by each part: ${a} × ${b} = ${a * b}; ${a} × ${c} = ${a * c}.`,
        blanks: [
          { label: "first part", answer: String(a * b) },
          { label: "second part", answer: String(a * c) },
        ],
      },
      {
        instruction: `Add the parts: ${a * b} + ${a * c} =`,
        blanks: [{ label: "product", answer: String(ans) }],
      },
    ],
    { kind: "dist-eval", a, b, c }
  );
}

function makePropertyCheck(rng: RNG): Grade6Problem {
  const a = randInt(rng, 3, 25);
  let b = randInt(rng, 3, 25);
  if (b === a) b += 1;
  const c = randInt(rng, 2, 9);
  const cases: { eq: string; property: string; valid: 0 | 1; why: string }[] = [
    { eq: `${a} + ${b} = ${b} + ${a}`, property: "Commutative Property of Addition", valid: 1, why: "Yes. Only the order of the addends changed." },
    { eq: `(${a} × ${b}) × ${c} = ${a} × (${b} × ${c})`, property: "Associative Property of Multiplication", valid: 1, why: "Yes. Only the grouping of the factors changed." },
    { eq: `${c} × (${a} + ${b}) = ${c} × ${a} + ${c} × ${b}`, property: "Distributive Property", valid: 1, why: "Yes. The outside factor multiplied each part of the sum." },
    { eq: `(${a} + ${b}) + ${c} = ${a} + (${b} + ${c})`, property: "Commutative Property of Addition", valid: 0, why: "No. The order did not change; the grouping changed, so this is the Associative Property." },
    { eq: `${a} × ${b} = ${b} × ${a}`, property: "Associative Property of Multiplication", valid: 0, why: "No. The grouping did not change; the order changed, so this is the Commutative Property." },
    { eq: `${a} − ${b} = ${b} − ${a}`, property: "Commutative Property of Addition", valid: 0, why: "No. Subtraction is not commutative; changing the order changes the value." },
    { eq: `${c} × (${a} + ${b}) = ${c} × ${a} + ${b}`, property: "Distributive Property", valid: 0, why: `No. The factor ${c} must multiply both parts; the second part should be ${c} × ${b}.` },
    { eq: `${a} + 0 = ${a}`, property: "Identity Property of Addition", valid: 1, why: "Yes. Adding 0 leaves the number unchanged." },
    { eq: `${a} × 0 = 0`, property: "Identity Property of Multiplication", valid: 0, why: "No. A product of 0 comes from multiplying by 0, which is the Zero Property; the Identity Property of Multiplication uses 1." },
    { eq: `${a} × 1 = ${a}`, property: "Identity Property of Addition", valid: 0, why: "No. The equation multiplies by 1, so it shows the Identity Property of Multiplication, not Addition." },
  ];
  const chosen = pick(rng, cases);
  const ans = chosen.valid === 1 ? "Yes" : "No";
  return build(
    "PropertiesOfOperations",
    `Does this equation show the ${chosen.property}? ${chosen.eq}`,
    "yes or no",
    ans,
    [
      {
        instruction: chosen.why,
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "equiv-check", valid: chosen.valid }
  );
}

function makePropertyDistributiveFactor(rng: RNG): Grade6Problem {
  const g = randInt(rng, 2, 9);
  const p = randInt(rng, 2, 9);
  let q = randInt(rng, 2, 9);
  // p and q must be coprime, otherwise g is only a common factor, not the GCF.
  for (let tries = 0; tries < 24 && (q === p || gcd(p, q) !== 1); tries++) {
    q = randInt(rng, 2, 9);
  }
  if (q === p || gcd(p, q) !== 1) q = p === 2 ? 3 : 2;
  const symbolic = pick(rng, [true, false] as const);
  const variable = symbolic ? pick(rng, ["x", "y", "n"] as const) : "";
  const expr = symbolic ? `${g * p}${variable} + ${g * q}` : `${g * p} + ${g * q}`;
  const ans = symbolic ? `${g}(${p}${variable} + ${q})` : `${g}(${p} + ${q})`;
  return build(
    "PropertiesOfOperations",
    `Factor out the greatest common factor: ${expr}.`,
    "the factored expression",
    ans,
    [
      {
        instruction: `The GCF of the two terms is ${g}. Divide each term by ${g} and write ${g} outside the parentheses:`,
        blanks: [{ label: "factored", answer: ans }],
      },
    ],
    { kind: "dist-factor", g, p, q, variable }
  );
}

function makePropertyMentalMath(rng: RNG): Grade6Problem {
  const pair = pick(rng, [[4, 25], [25, 4], [5, 20], [20, 5], [2, 50], [50, 2], [8, 125], [125, 8]] as const);
  const pairProduct = pair[0] * pair[1];
  const k = pairProduct === 1000 ? randInt(rng, 2, 6) : randInt(rng, 3, 12);
  const factors = shuffled(rng, [pair[0], pair[1], k]);
  const ans = pairProduct * k;
  return build(
    "PropertiesOfOperations",
    `Use the Commutative and Associative Properties to compute ${factors[0]} × ${factors[1]} × ${factors[2]} mentally.`,
    "the product",
    ans,
    [
      {
        instruction: `Regroup so two factors make ${pairProduct}: ${pair[0]} × ${pair[1]} = ${pairProduct}.`,
        blanks: [{ label: "pair product", answer: String(pairProduct) }],
      },
      {
        instruction: `Then multiply by the remaining factor: ${pairProduct} × ${k} =`,
        blanks: [{ label: "product", answer: String(ans) }],
      },
    ],
    { kind: "mental-math", a: factors[0], b: factors[1], c: factors[2] }
  );
}

// ── Properties: Identity family (added Nov 10, 2026) ────────────────────────
// Pearson's digits Grade 6 Topic 6 test devotes 3 of 21 items to the identity
// properties (identify-why, apply, and an associative+identity pair); the
// original makers only met them inside makeIdentifyProperty's rotation.

function makeIdentityWhy(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 60);
  const form = pick(rng, ["mul", "add"] as const);
  const property = form === "mul" ? "Identity Property of Multiplication" : "Identity Property of Addition";
  const expr = form === "mul" ? `${a} × 1` : `${a} + 0`;
  const why = form === "mul"
    ? "Multiplying by 1 leaves the number unchanged."
    : "Adding 0 leaves the number unchanged.";
  return build(
    "PropertiesOfOperations",
    `Why are the expressions ${a} and ${expr} equivalent?`,
    "the property",
    property,
    [
      {
        instruction: why,
        blanks: [{ label: "property", answer: property }],
      },
    ],
    { kind: "identity-why", form, a }
  );
}

function makeIdentityApply(rng: RNG): Grade6Problem {
  const a = randInt(rng, 11, 99);
  const v = pick(rng, ["x", "y", "n", "m", "k", "t"] as const);
  const form = pick(rng, ["add-num", "add-var", "mul-num", "mul-var"] as const);
  const side = pick(rng, ["left", "right"] as const);
  const table = {
    "add-num": {
      expr: `${a} + 0`,
      property: "Identity Property of Addition",
      answer: `${a}`,
      why: "Adding 0 leaves the number unchanged, so the equivalent expression is the number itself.",
    },
    "add-var": {
      expr: `${v} + 0`,
      property: "Identity Property of Addition",
      answer: v,
      why: "Adding 0 leaves the value unchanged, so the equivalent expression is the variable itself.",
    },
    "mul-num": {
      expr: `${a} × 1`,
      property: "Identity Property of Multiplication",
      answer: `${a}`,
      why: "Multiplying by 1 leaves the number unchanged, so the equivalent expression is the number itself.",
    },
    "mul-var": {
      expr: side === "left" ? `1 × ${v}` : `${v} × 1`,
      property: "Identity Property of Multiplication",
      answer: v,
      why: "Multiplying by 1 leaves the value unchanged, so the equivalent expression is the variable itself.",
    },
  } as const;
  const t = table[form];
  return build(
    "PropertiesOfOperations",
    `Use the ${t.property} to write an expression equivalent to ${t.expr}.`,
    "the equivalent expression",
    t.answer,
    [
      {
        instruction: t.why,
        blanks: [{ label: "equivalent expression", answer: t.answer }],
      },
    ],
    { kind: "identity-apply", form, a, variable: v, side }
  );
}

function makeIdentityBlank(rng: RNG): Grade6Problem {
  const a = randInt(rng, 11, 99);
  const form = pick(rng, ["mul-one", "add-zero"] as const);
  const side = pick(rng, ["left", "right"] as const);
  const eq = form === "mul-one"
    ? (side === "left" ? `? × ${a} = ${a}` : `${a} × ? = ${a}`)
    : (side === "left" ? `? + ${a} = ${a}` : `${a} + ? = ${a}`);
  const ans = form === "mul-one" ? 1 : 0;
  const why = form === "mul-one"
    ? "The identity element for multiplication is 1: multiplying by 1 leaves a number unchanged."
    : "The identity element for addition is 0: adding 0 leaves a number unchanged.";
  return build(
    "PropertiesOfOperations",
    `What number should replace the ? so the equation shows an identity property? ${eq}`,
    "the missing number",
    ans,
    [
      {
        instruction: why,
        blanks: [{ label: "missing number", answer: String(ans) }],
      },
    ],
    { kind: "identity-blank", form, a, side }
  );
}

function makeIdentityAssocPair(rng: RNG): Grade6Problem {
  const a = randInt(rng, 11, 60);
  const v = pick(rng, ["k", "t", "x", "y", "n", "m"] as const);
  const assocForm = `${a} + (${v} + 0)`;
  const identityForm = `${a} + ${v}`;
  const ans = `${assocForm}; ${identityForm}`;
  return build(
    "PropertiesOfOperations",
    `Use the Associative Property of Addition and the Identity Property of Addition to write expressions equivalent to (${a} + ${v}) + 0. Give the associative form first, then the identity form.`,
    "the two equivalent expressions",
    ans,
    [
      {
        instruction: "Change only the grouping (Associative Property of Addition):",
        blanks: [{ label: "associative form", answer: assocForm }],
      },
      {
        instruction: "Now drop the + 0 (Identity Property of Addition):",
        blanks: [{ label: "identity form", answer: identityForm }],
      },
    ],
    { kind: "identity-assoc-pair", a, variable: v }
  );
}

// ── Properties: evaluation family (added Nov 10, 2026) ──────────────────────
// Pearson items 3-4 evaluate expressions, including one built entirely from
// zero/identity terms. Plain substitution already lives in lesson 3-6
// (VariablesAndExpressions); these are the properties-flavored forms.

function makeEvaluateWithProperties(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 9);
  const b = randInt(rng, 2, 12);
  const c = randInt(rng, 2, 9);
  const terms = shuffled(rng, [`0 × ${a}`, `0 + ${b}`, `${c} × 1`]);
  const values: Record<string, number> = { [`0 × ${a}`]: 0, [`0 + ${b}`]: b, [`${c} × 1`]: c };
  const ans = b + c;
  const simplify = terms.map((t) => `${t} = ${values[t]}`).join("; ");
  return build(
    "PropertiesOfOperations",
    `Evaluate the expression. (${terms[0]}) + (${terms[1]}) + (${terms[2]})`,
    "the value",
    ans,
    [
      {
        instruction: `Use the Zero and Identity Properties to simplify each part: ${simplify}.`,
        blanks: [{ label: "simplified sum", answer: terms.map((t) => values[t]).join(" + ") }],
      },
      {
        instruction: "Add:",
        blanks: [{ label: "value", answer: String(ans) }],
      },
    ],
    { kind: "eval-props", a, b, c }
  );
}

interface EvalContextStory {
  id: string;
  variable1: string;
  variable2: string;
  text: (p1: number, p2: number) => string;
  ask: (n1: number, n2: number) => string;
}

const EVAL_CONTEXT_STORIES: EvalContextStory[] = [
  {
    id: "craft",
    variable1: "h",
    variable2: "s",
    text: (p1, p2) =>
      `Craft Sales. Your neighbor knits hats and scarves and sells them at craft fairs. The hats sell for $${p1} each and the scarves sell for $${p2} each. The expression ${p1}h + ${p2}s gives the number of dollars he makes selling h hats and s scarves.`,
    ask: (n1, n2) => `How many dollars does he make if he sells ${n1} hats and ${n2} scarves?`,
  },
  {
    id: "snacks",
    variable1: "p",
    variable2: "d",
    text: (p1, p2) =>
      `Movie Snacks. At a movie theater, a bag of popcorn costs $${p1} and a drink costs $${p2}. The expression ${p1}p + ${p2}d gives the total cost in dollars for p bags of popcorn and d drinks.`,
    ask: (n1, n2) => `What is the total cost of ${n1} bags of popcorn and ${n2} drinks?`,
  },
  {
    id: "florist",
    variable1: "r",
    variable2: "t",
    text: (p1, p2) =>
      `Flower Stand. A florist sells bunches of roses for $${p1} each and bunches of tulips for $${p2} each. The expression ${p1}r + ${p2}t gives the total cost in dollars for r bunches of roses and t bunches of tulips.`,
    ask: (n1, n2) => `What is the total cost of ${n1} bunches of roses and ${n2} bunches of tulips?`,
  },
];

function makeEvaluateContext(rng: RNG): Grade6Problem {
  const story = pick(rng, EVAL_CONTEXT_STORIES);
  const p1 = randInt(rng, 4, 9);
  let p2 = randInt(rng, 4, 12);
  if (p2 === p1) p2 += 1;
  const n1 = randInt(rng, 2, 6);
  const n2 = randInt(rng, 2, 6);
  const total = p1 * n1 + p2 * n2;
  const ans = `$${total}`;
  return build(
    "PropertiesOfOperations",
    `${story.text(p1, p2)} ${story.ask(n1, n2)}`,
    "the total amount",
    ans,
    [
      {
        instruction: `Substitute the amounts: ${p1}(${n1}) + ${p2}(${n2}) = ${p1 * n1} + ${p2 * n2}.`,
        blanks: [{ label: "products", answer: `${p1 * n1} + ${p2 * n2}` }],
      },
      {
        instruction: "Add the two costs:",
        blanks: [{ label: "total", answer: ans }],
      },
    ],
    { kind: "eval-context", story: story.id, p1, p2, n1, n2 }
  );
}

// ── Properties: word-context family (added Nov 10, 2026) ────────────────────
// About half of Pearson's Topic 6 items are contextual; the original
// properties makers were all naked symbols. Each maker below mirrors a named
// Pearson item shape (model, model-and-evaluate, grouping strategy).

interface ModelAddStory {
  id: string;
  variable: string;
  text: (a: number, v: string) => string;
}

const MODEL_ADD_STORIES: ModelAddStory[] = [
  {
    id: "bakery",
    variable: "c",
    text: (a, v) => `In the first 3 hours it is open, a bakery sells ${a} cakes. The baker expects to sell ${v} more cakes before the end of the day.`,
  },
  {
    id: "gym",
    variable: "m",
    text: (a, v) => `A gym has ${a} members signed up for a Saturday class and expects ${v} more members to sign up today.`,
  },
  {
    id: "library",
    variable: "b",
    text: (a, v) => `A library has checked out ${a} books this week and expects to check out ${v} more books by Friday.`,
  },
  {
    id: "garden",
    variable: "f",
    text: (a, v) => `A gardener has planted ${a} flowers and plans to plant ${v} more flowers this weekend.`,
  },
];

function makeContextModelAdd(rng: RNG): Grade6Problem {
  const story = pick(rng, MODEL_ADD_STORIES);
  const a = randInt(rng, 11, 40);
  const v = story.variable;
  const first = `${a} + ${v}`;
  const second = `${v} + ${a}`;
  const ans = `${first}, ${second}`;
  return build(
    "PropertiesOfOperations",
    `${story.text(a, v)} Write two expressions that model the total.`,
    "the two expressions",
    ans,
    [
      {
        instruction: "The total is the starting amount plus the additional amount. Addition is commutative, so the order of the two parts can swap:",
        blanks: [
          { label: "first expression", answer: first },
          { label: "second expression", answer: second },
        ],
      },
    ],
    { kind: "ctx-model-add", story: story.id, a, variable: v }
  );
}

interface CommEvalStory {
  id: string;
  text: (n: number, m: number) => string;
}

const COMM_EVAL_STORIES: CommEvalStory[] = [
  {
    id: "camping",
    text: (n, m) => `Camping Trip. ${n} friends planned their camping trip. They spent $${m} per person to buy food for the trip.`,
  },
  {
    id: "movies",
    text: (n, m) => `Movie Night. ${n} friends go to a movie together. Each ticket costs $${m}.`,
  },
  {
    id: "field-trip",
    text: (n, m) => `Field Trip. ${n} students are going on a field trip. Each student pays $${m} for the trip.`,
  },
  {
    id: "bake-sale",
    text: (n, m) => `Bake Sale. ${n} classes held bake sales. Each class raised $${m}.`,
  },
];

function makeContextCommEval(rng: RNG): Grade6Problem {
  const story = pick(rng, COMM_EVAL_STORIES);
  const n = randInt(rng, 3, 12);
  const m = randInt(rng, 6, 35);
  const first = `${n} × ${m}`;
  const second = `${m} × ${n}`;
  const ans = `$${n * m}`;
  return build(
    "PropertiesOfOperations",
    `${story.text(n, m)} Write two equivalent expressions that show the total amount of money, then evaluate one of them.`,
    "the total amount",
    ans,
    [
      {
        instruction: "The total is the number of people (or groups) times the amount for each one. Multiplication is commutative, so the order of the factors can swap:",
        blanks: [
          { label: "first expression", answer: first },
          { label: "second expression", answer: second },
        ],
      },
      {
        instruction: "Evaluate:",
        blanks: [{ label: "total", answer: ans }],
      },
    ],
    { kind: "ctx-comm-eval", story: story.id, n, m }
  );
}

interface AssocStory {
  id: string;
  text: (name: string, items: [string, string, string], x: number, y: number, z: number) => string;
}

const ASSOC_STORIES: AssocStory[] = [
  {
    id: "paint",
    text: (name, items, x, y, z) => `${name} is planning to paint a room. She spends $${x} on ${items[0]}, $${y} on ${items[1]}, and $${z} on ${items[2]}.`,
  },
  {
    id: "pets",
    text: (name, items, x, y, z) => `Each month, ${name} buys pet supplies. She spends $${x} on ${items[0]}, $${y} on ${items[1]}, and $${z} on ${items[2]}.`,
  },
  {
    id: "art",
    text: (name, items, x, y, z) => `${name} is buying art supplies. She spends $${x} on ${items[0]}, $${y} on ${items[1]}, and $${z} on ${items[2]}.`,
  },
];

const ASSOC_ITEMS: Record<string, [string, string, string]> = {
  paint: ["brushes", "paint", "a drop cloth"],
  pets: ["dog food", "cat food", "bird seed"],
  art: ["markers", "paper", "brushes"],
};

function makeContextAssoc(rng: RNG): Grade6Problem {
  const story = pick(rng, ASSOC_STORIES);
  const name = pick(rng, ["Shannon", "Maya", "Nia", "Rosa"] as const);
  const sum = pick(rng, [60, 80, 100, 120] as const);
  let p = randInt(rng, 12, sum - 12);
  for (let tries = 0; tries < 24 && p % 10 === 0; tries++) p = randInt(rng, 12, sum - 12);
  if (p % 10 === 0) p += 1;
  const q = sum - p;
  let r = randInt(rng, 11, 69);
  for (let tries = 0; tries < 24 && r % 10 === 0; tries++) r = randInt(rng, 11, 69);
  if (r % 10 === 0) r += 1;
  // Place the friendly pair either split around the third amount or together
  // at the end; the two grouping forms are the same either way.
  const amounts = pick(rng, [[p, r, q], [r, p, q]] as const);
  const [x, y, z] = amounts;
  const total = x + y + z;
  const grouping1 = `(${x} + ${y}) + ${z}`;
  const grouping2 = `${x} + (${y} + ${z})`;
  const ans = `$${total}`;
  return build(
    "PropertiesOfOperations",
    `${story.text(name, ASSOC_ITEMS[story.id], x, y, z)} Use the Associative Property of Addition to write two equivalent expressions that show the total cost. Then use the grouping that makes the total easiest to find, and find the total cost.`,
    "the total cost",
    ans,
    [
      {
        instruction: "Change only the grouping; keep the order of the amounts the same:",
        blanks: [
          { label: "first grouping", answer: grouping1 },
          { label: "second grouping", answer: grouping2 },
        ],
      },
      {
        instruction: `Grouping ${p} and ${q} makes the total easier to find because ${p} + ${q} = ${sum}. Add the remaining amount:`,
        blanks: [{ label: "total cost", answer: ans }],
      },
    ],
    { kind: "ctx-assoc", story: story.id, x, y, z }
  );
}

interface DistModelStory {
  id: string;
  variable: string;
  item: string;
  items: string;
}

const DIST_MODEL_STORIES: DistModelStory[] = [
  { id: "shirts", variable: "w", item: "shirt", items: "shirts" },
  { id: "hats", variable: "c", item: "hat", items: "hats" },
  { id: "posters", variable: "d", item: "poster", items: "posters" },
];

function makeContextDistributiveModel(rng: RNG): Grade6Problem {
  const story = pick(rng, DIST_MODEL_STORIES);
  const a = randInt(rng, 2, 9);
  let b = randInt(rng, 2, 9);
  if (b === a) b += 1;
  const v = story.variable;
  const factored = `${v}(${a} + ${b})`;
  const expanded = `${a}${v} + ${b}${v}`;
  const ans = `${factored}, ${expanded}`;
  return build(
    "PropertiesOfOperations",
    `You and a friend go shopping at a store where each ${story.item} costs ${v} dollars. You buy ${a} ${story.items}. Your friend buys ${b} ${story.items}. Write two expressions for the cost of your combined purchases that are equivalent by the Distributive Property: one factored, one expanded.`,
    "the two expressions",
    ans,
    [
      {
        instruction: "Factored form: the shared price goes outside, and the two counts are added inside:",
        blanks: [{ label: "factored", answer: factored }],
      },
      {
        instruction: "Expanded form: write each buyer's cost separately and add:",
        blanks: [{ label: "expanded", answer: expanded }],
      },
    ],
    { kind: "ctx-dist-model", story: story.id, a, b, variable: v }
  );
}

interface DistWriteStory {
  id: string;
  variable: string;
  text: (p: number, n: number, v: string) => string;
}

const DIST_WRITE_STORIES: DistWriteStory[] = [
  {
    id: "sale",
    variable: "d",
    text: (p, n, v) => `Shopping. The spring sale at a local store advertises one price for all items in a particular department. You buy ${n} T-shirts and ${v} pairs of shorts for ${p} dollars each. An expression for the total cost of your purchases is ${p}(${n} + ${v}).`,
  },
  {
    id: "school-supplies",
    variable: "b",
    text: (p, n, v) => `School Supplies. A store charges ${p} dollars for every item in the school-supply aisle. You buy ${n} notebooks and ${v} binders. An expression for the total cost of your purchases is ${p}(${n} + ${v}).`,
  },
  {
    id: "snack-bar",
    variable: "e",
    text: (p, n, v) => `Snack Bar. Every item at a snack bar costs ${p} dollars. You buy ${n} pretzels and ${v} smoothies. An expression for the total cost of your purchases is ${p}(${n} + ${v}).`,
  },
];

function makeContextDistributiveWrite(rng: RNG): Grade6Problem {
  const story = pick(rng, DIST_WRITE_STORIES);
  const p = randInt(rng, 6, 15);
  const n = randInt(rng, 2, 9);
  const v = story.variable;
  const ans = `${p * n} + ${p}${v}`;
  return build(
    "PropertiesOfOperations",
    `${story.text(p, n, v)} Use the Distributive Property to write an expression equivalent to ${p}(${n} + ${v}).`,
    "the equivalent expression",
    ans,
    [
      {
        instruction: `Multiply ${p} by each term inside the parentheses: ${p} × ${n} = ${p * n}; ${p} × ${v} = ${p}${v}.`,
        blanks: [{ label: "equivalent expression", answer: ans }],
      },
    ],
    { kind: "ctx-dist-write", story: story.id, p, n, variable: v }
  );
}

interface DistTotalStory {
  id: string;
  text: (p: number, a: number, b: number) => string;
}

const DIST_TOTAL_STORIES: DistTotalStory[] = [
  {
    id: "paint",
    text: (p, a, b) => `At a paint store, a customer buys ${a} cans of green paint and ${b} cans of blue paint. Both colors cost $${p} per can. An expression for the total cost is (${p} × ${a}) + (${p} × ${b}).`,
  },
  {
    id: "candles",
    text: (p, a, b) => `A gift shop sells red candles and white candles for $${p} each. A customer buys ${a} red candles and ${b} white candles. An expression for the total cost is (${p} × ${a}) + (${p} × ${b}).`,
  },
  {
    id: "ribbon",
    text: (p, a, b) => `A craft store sells spools of ribbon for $${p} each. A customer buys ${a} spools of red ribbon and ${b} spools of gold ribbon. An expression for the total cost is (${p} × ${a}) + (${p} × ${b}).`,
  },
];

function makeContextDistributiveTotal(rng: RNG): Grade6Problem {
  const story = pick(rng, DIST_TOTAL_STORIES);
  const p = pick(rng, [4, 5, 6, 8] as const);
  const a = randInt(rng, 2, 9);
  let b = randInt(rng, 2, 9);
  if (b === a) b += 1;
  const ans = `$${p * (a + b)}`;
  return build(
    "PropertiesOfOperations",
    `${story.text(p, a, b)} What is the total cost? (Hint: Use a property of operations to write an equivalent expression that is easier to evaluate.)`,
    "the total cost",
    ans,
    [
      {
        instruction: `Use the Distributive Property in reverse: factor out the shared price ${p}. ${p} × (${a} + ${b}) = ${p} × ${a + b}.`,
        blanks: [{ label: "factored product", answer: `${p} × ${a + b}` }],
      },
      {
        instruction: "Multiply to find the total cost:",
        blanks: [{ label: "total cost", answer: ans }],
      },
    ],
    { kind: "ctx-dist-total", story: story.id, p, a, b }
  );
}

// ── Lesson: Equations & Inequalities ─────────────────────────────────────────

function makeAddEquation(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 15);
  const x = randInt(rng, 2, 15);
  const b = a + x;
  return build(
    "EquationsAndInequalities",
    `Solve for x: x + ${a} = ${b}.`,
    "the value of x",
    x,
    [
      {
        instruction: `Subtract ${a} from both sides to isolate x:`,
        blanks: [{ label: "x =", answer: String(x) }],
      },
    ],
    { a, b, kind: "add" }
  );
}

function makeMulEquation(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 9);
  const x = randInt(rng, 2, 12);
  const b = a * x;
  return build(
    "EquationsAndInequalities",
    `Solve for x: ${a}x = ${b}.`,
    "the value of x",
    x,
    [
      {
        instruction: `Divide both sides by ${a} to isolate x:`,
        blanks: [{ label: "x =", answer: String(x) }],
      },
    ],
    { a, b, kind: "mul" }
  );
}

function makeSubDivEquation(rng: RNG): Grade6Problem {
  if (rng() < 0.5) {
    const a = randInt(rng, 2, 15);
    const x = randInt(rng, a + 1, 25);
    const b = x - a;
    return build(
      "EquationsAndInequalities",
      `Solve for x: x − ${a} = ${b}.`,
      "the value of x",
      x,
      [
        {
          instruction: `Add ${a} to both sides to isolate x:`,
          blanks: [{ label: "x =", answer: String(x) }],
        },
      ],
      { a, b, kind: "sub" }
    );
  }
  const a = randInt(rng, 2, 9);
  const x = randInt(rng, 2, 12);
  const b = a * x;
  return build(
    "EquationsAndInequalities",
    `Solve for x: x ÷ ${a} = ${x}. (That is, x/${a} = ${x}.)`,
    "the value of x",
    b,
    [
      {
        instruction: `Multiply both sides by ${a} to isolate x:`,
        blanks: [{ label: "x =", answer: String(b) }],
      },
    ],
    { a, quotient: x, b, kind: "div" }
  );
}

function makeNegEquation(rng: RNG): Grade6Problem {
  const a = randNonZero(rng, -12, 12);
  const x = randNonZero(rng, -12, 12);
  const b = a + x;
  return build(
    "EquationsAndInequalities",
    `Solve for x: x + (${a}) = ${b}.`,
    "the value of x",
    x,
    [
      {
        instruction: `Add the opposite of ${a} to both sides:`,
        blanks: [{ label: "x =", answer: String(x) }],
      },
    ],
    { a, b, kind: "neg" }
  );
}

function makeOneStepInequality(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 12);
  const x = randInt(rng, 3, 15);
  const dir = rng() < 0.5 ? ">" : "<";
  // x + a > x + a  →  boundary x
  const c = x + a;
  const ans = `x ${dir} ${x}`;
  const lo = Math.max(0, x - 4);
  const hi = x + 4;
  return build(
    "EquationsAndInequalities",
    `Solve the inequality: x + ${a} ${dir} ${c}. Graph the solution on the number line.`,
    "the solution",
    ans,
    [
      {
        instruction: `Subtract ${a} from both sides:`,
        blanks: [{ label: "solution", answer: ans }],
      },
      {
        instruction: "Graph the solution (open circle at the boundary):",
      },
    ],
    { a, c, dir, boundary: x, kind: "inequality" },
    {
      kind: "MSNumberLine",
      min: lo,
      max: hi,
      marks: Array.from({ length: hi - lo + 1 }, (_, i) => lo + i),
      highlight: [],
      ray: { from: x, dir: dir === ">" ? "right" : "left", open: true },
    }
  );
}

// ── Graphing inequalities: the open/closed and direction decisions ──────────
// Pearson 7-5 territory: given a graph, name the inequality; given an
// inequality, decide the circle and the shading. All four signs appear, so
// closed circles (≥, ≤) are covered alongside open ones.

const INEQ_SIGNS = [">", "<", "≥", "≤"] as const;
type IneqSign = (typeof INEQ_SIGNS)[number];
const signIsOpen = (s: IneqSign) => s === ">" || s === "<";
const signDir = (s: IneqSign): "left" | "right" =>
  s === ">" || s === "≥" ? "right" : "left";
const graphDesc = (s: IneqSign, b: number) =>
  `${signIsOpen(s) ? "Open" : "Closed"} circle at ${b}, shade ${signDir(s)}`;

function rayLine(b: number, ray: { from: number; dir: "left" | "right"; open: boolean } | null): MiddleSchoolSVGParams {
  const lo = b - 4;
  const hi = b + 4;
  return {
    kind: "MSNumberLine",
    min: lo,
    max: hi,
    marks: Array.from({ length: hi - lo + 1 }, (_, i) => lo + i),
    highlight: [],
    ray,
  };
}

function makeReadGraph(rng: RNG): Grade6Problem {
  const b = randInt(rng, 2, 12);
  const sign = pick(rng, [...INEQ_SIGNS]);
  const ans = `x ${sign} ${b}`;
  return build(
    "EquationsAndInequalities",
    "Write the inequality shown on the number line.",
    "the inequality",
    ans,
    [
      {
        instruction: signIsOpen(sign)
          ? `The circle at ${b} is open, so ${b} is not a solution. The shading runs to the ${signDir(sign)}:`
          : `The circle at ${b} is closed, so ${b} is a solution. The shading runs to the ${signDir(sign)}:`,
        blanks: [{ label: "inequality", answer: ans }],
      },
    ],
    { boundary: b, sign, kind: "graph-read" },
    rayLine(b, { from: b, dir: signDir(sign), open: signIsOpen(sign) })
  );
}

function makeGraphIt(rng: RNG): Grade6Problem {
  const b = randInt(rng, 2, 12);
  const sign = pick(rng, [...INEQ_SIGNS]);
  const ans = graphDesc(sign, b);
  return build(
    "EquationsAndInequalities",
    `Graph the inequality on the number line: x ${sign} ${b}.`,
    "the graph",
    ans,
    [
      {
        instruction: signIsOpen(sign)
          ? `The sign ${sign} does not include ${b}, so the circle is open, and the shading runs to the ${signDir(sign)}:`
          : `The sign ${sign} includes ${b}, so the circle is closed, and the shading runs to the ${signDir(sign)}:`,
        blanks: [{ label: "graph", answer: ans }],
      },
    ],
    { boundary: b, sign, kind: "graph-draw" },
    rayLine(b, null)
  );
}

function makeSolveThenGraph(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 12);
  const b = randInt(rng, 3, 15);
  const c = a + b;
  const sign = pick(rng, [...INEQ_SIGNS]);
  const ans = `x ${sign} ${b}, ${signIsOpen(sign) ? "open" : "closed"} circle, shade ${signDir(sign)}`;
  return build(
    "EquationsAndInequalities",
    `Solve the inequality and graph the solution: x + ${a} ${sign} ${c}.`,
    "the solution and its graph",
    ans,
    [
      {
        instruction: `Subtract ${a} from both sides:`,
        blanks: [{ label: "solution", answer: `x ${sign} ${b}` }],
      },
      {
        instruction: `Graph it: the circle at ${b} is ${signIsOpen(sign) ? "open" : "closed"}, shading to the ${signDir(sign)}:`,
        blanks: [{ label: "graph", answer: `${signIsOpen(sign) ? "open" : "closed"} circle, shade ${signDir(sign)}` }],
      },
    ],
    { a, c, sign, boundary: b, kind: "graph-solve" },
    rayLine(b, null)
  );
}

function makeGraphWords(rng: RNG): Grade6Problem {
  const b = randInt(rng, 2, 12);
  const sign = pick(rng, [...INEQ_SIGNS]);
  const ans = `x ${sign} ${b}`;
  return build(
    "EquationsAndInequalities",
    `A number line graph has ${signIsOpen(sign) ? "an open" : "a closed"} circle at ${b}, and the shading goes to the ${signDir(sign)}. Write the inequality.`,
    "the inequality",
    ans,
    [
      {
        instruction: `The circle tells you whether ${b} is included, and the shading tells you the direction:`,
        blanks: [{ label: "inequality", answer: ans }],
      },
    ],
    { boundary: b, sign, kind: "graph-words" }
  );
}

function makeEquationWord(rng: RNG): Grade6Problem {
  const price = randInt(rng, 3, 9);
  const qty = randInt(rng, 2, 6);
  const total = price * qty;
  return build(
    "EquationsAndInequalities",
    `Liam buys ${qty} identical notebooks for a total of $${total}. Write and solve an equation to find the price of one notebook.`,
    "the price",
    `$${price}`,
    [
      {
        instruction: "Let n = price of one notebook. Write the equation:",
        blanks: [{ label: "equation", answer: `${qty}n = ${total}` }],
      },
      {
        instruction: `Divide both sides by ${qty}:`,
        blanks: [{ label: "n =", answer: `$${price}` }],
      },
    ],
    { price, qty, total, wordKind: "equation" }
  );
}

// ── Lesson: Two-Variable Relationships ───────────────────────────────────────

function makeTwoVarEvaluate(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 6);
  const b = randInt(rng, 1, 10);
  const x = randInt(rng, 3, 12);
  const y = a * x + b;
  return build(
    "TwoVariableRelationships",
    `The relationship between x and y is given by the rule y = ${a}x + ${b}. Find the value of y when x = ${x}.`,
    "the value of y",
    y,
    [
      {
        instruction: `Substitute ${x} for x: y = ${a}(${x}) + ${b} = ${a * x} + ${b}.`,
        blanks: [{ label: "substituted", answer: `${a * x} + ${b}` }],
      },
      {
        instruction: "Simplify:",
        blanks: [{ label: "y =", answer: String(y) }],
      },
    ],
    { a, b, x, y }
  );
}

function makeTwoVarWord(rng: RNG): Grade6Problem {
  const perMile = randInt(rng, 2, 4);
  const base = randInt(rng, 2, 6);
  const miles = randInt(rng, 5, 15);
  const ans = perMile * miles + base;
  return build(
    "TwoVariableRelationships",
    `A taxi charges a $${base} base fare plus $${perMile} per mile. Write a rule relating the total cost C to miles driven m, then find the cost of a ${miles}-mile ride.`,
    "the cost",
    `$${ans}`,
    [
      {
        instruction: "Write the rule:",
        blanks: [{ label: "rule", answer: `C = ${perMile}m + ${base}` }],
      },
      {
        instruction: `Substitute m = ${miles}: C = ${perMile}(${miles}) + ${base}.`,
        blanks: [{ label: "answer", answer: `$${ans}` }],
      },
    ],
    { perMile, base, miles, wordKind: "two-var" }
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// T4 · PROPORTIONALITY
// ═══════════════════════════════════════════════════════════════════════════

// ── Lesson: Ratios & Rates ──────────────────────────────────────────────────

function makeSimplifyRatio(rng: RNG): Grade6Problem {
  const g = randInt(rng, 2, 9);
  // Pick coprime a, b so a:b is genuinely in lowest terms.
  let a = randInt(rng, 1, 9);
  let b = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== a));
  let guard = 0;
  while (gcd(a, b) !== 1 && guard++ < 50) {
    a = randInt(rng, 1, 9);
    b = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== a));
  }
  const A = a * g;
  const B = b * g;
  const ans = `${a}:${b}`;
  return build(
    "RatiosAndRates",
    `Simplify the ratio ${A}:${B} to lowest terms.`,
    "the simplified ratio",
    ans,
    [
      {
        instruction: `Find the greatest common factor of ${A} and ${B}:`,
        blanks: [{ label: "GCF", answer: String(g) }],
      },
      {
        instruction: "Divide both terms by the GCF:",
        blanks: [{ label: "simplified ratio", answer: ans }],
      },
    ],
    { a: A, b: B }
  );
}

function makeEquivalentRatio(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 9);
  const b = randInt(rng, 2, 9);
  const k = randInt(rng, 2, 6);
  const c = b * k;
  const x = a * k;
  return build(
    "RatiosAndRates",
    `Find the missing value: ${a}/${b} = ?/${c}.`,
    "the missing value",
    x,
    [
      {
        instruction: `The denominator was multiplied by ${k} (${b} × ${k} = ${c}). Multiply the numerator by the same factor:`,
        blanks: [{ label: "missing value", answer: String(x) }],
      },
    ],
    { a, b, c, x }
  );
}

function makeUnitRate(rng: RNG): Grade6Problem {
  const kind = pick(rng, ["speed", "price"] as const);
  if (kind === "speed") {
    const mph = randInt(rng, 25, 70);
    const hours = randInt(rng, 2, 5);
    const miles = mph * hours;
    return build(
      "RatiosAndRates",
      `A car travels ${miles} miles in ${hours} hours at a constant speed. What is the unit rate in miles per hour?`,
      "the unit rate",
      `${mph} miles per hour`,
      [
        {
          instruction: `Divide the total miles by the total hours: ${miles} ÷ ${hours}.`,
          blanks: [{ label: "unit rate", answer: `${mph}` }],
        },
        {
          instruction: "Write the unit rate with its units:",
          blanks: [{ label: "answer", answer: `${mph} miles per hour` }],
        },
      ],
      { miles, hours, unitKind: "speed" }
    );
  }
  const priceEach = randInt(rng, 2, 9);
  const qty = randInt(rng, 2, 6);
  const total = priceEach * qty;
  return build(
    "RatiosAndRates",
    `${qty} notebooks cost $${total}. What is the unit rate (price per notebook)?`,
    "the unit rate",
    `$${priceEach} per notebook`,
    [
      {
        instruction: `Divide the total cost by the number of notebooks: $${total} ÷ ${qty}.`,
        blanks: [{ label: "unit rate", answer: `$${priceEach}` }],
      },
      {
        instruction: "Write the unit rate with its units:",
        blanks: [{ label: "answer", answer: `$${priceEach} per notebook` }],
      },
    ],
    { total, qty, unitKind: "price" }
  );
}

// ── Lesson: Ratio Reasoning ──────────────────────────────────────────────────

function makeRatioScale(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 5);
  const b = randInt(rng, 2, 5);
  const k = randInt(rng, 2, 5);
  const given = a * k;
  const ans = b * k;
  const item1 = pick(rng, ["cups of flour", "eggs", "cups of sugar"]);
  const item2 = pick(rng, ["cups of sugar", "cups of milk", "tablespoons of butter"]);
  return build(
    "RatioReasoning",
    `A recipe uses a ratio of ${a}:${b} for ${item1} to ${item2}. If you use ${given} ${item1}, how much ${item2} do you need?`,
    "the amount",
    `${ans}`,
    [
      {
        instruction: `The ${item1} were scaled by ${k} (${a} × ${k} = ${given}). Scale the ${item2} by the same factor:`,
        blanks: [{ label: "amount", answer: `${b} × ${k} = ${ans}` }],
      },
    ],
    { a, b, k, given }
  );
}

function makePercentOfNumber(rng: RNG): Grade6Problem {
  const pct = pick(rng, [10, 20, 25, 50, 75]);
  const total = pick(rng, [40, 60, 80, 100, 120, 200]);
  const ans = Math.round((pct / 100) * total);
  return build(
    "RatioReasoning",
    `Find ${pct}% of ${total}.`,
    "the amount",
    ans,
    [
      {
        instruction: `Write ${pct}% as a fraction: ${pct}/100 = ${pct / gcd(pct, 100)}/${100 / gcd(pct, 100)}.`,
        blanks: [{ label: "fraction", answer: `${pct / gcd(pct, 100)}/${100 / gcd(pct, 100)}` }],
      },
      {
        instruction: `Multiply by ${total}:`,
        blanks: [{ label: "answer", answer: String(ans) }],
      },
    ],
    { pct, total }
  );
}

function makeRateWord(rng: RNG): Grade6Problem {
  const batch = pick(rng, [12, 24]);
  const cups = pick(rng, [2, 3, 4]);
  const target = pick(rng, [18, 30, 36, 48].filter((t) => t !== batch && (t * cups) % batch === 0));
  const ans = (target * cups) / batch;
  return build(
    "RatioReasoning",
    `A recipe uses ${cups} cups of flour to make ${batch} cookies. How many cups of flour are needed to make ${target} cookies?`,
    "the cups of flour",
    ans,
    [
      {
        instruction: `Find the unit rate: cups per cookie = ${cups} ÷ ${batch}.`,
        blanks: [{ label: "cups per cookie", answer: fmt(cups / batch) }],
      },
      {
        instruction: `Multiply by ${target} cookies:`,
        blanks: [{ label: "answer", answer: String(ans) }],
      },
    ],
    { batch, cups, target }
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// T5 · GEOMETRY
// ═══════════════════════════════════════════════════════════════════════════

// ── Lesson: Area of Polygons ─────────────────────────────────────────────────

function makeAreaParallelogram(rng: RNG): Grade6Problem {
  const base = randInt(rng, 4, 15);
  const height = randInt(rng, 3, 12);
  const ans = base * height;
  return build(
    "AreaOfPolygons",
    `Find the area of a parallelogram with base ${base} cm and height ${height} cm.`,
    "the area",
    ans,
    [
      {
        instruction: "Area of a parallelogram = base × height.",
        blanks: [{ label: "formula", answer: "A = b × h" }],
      },
      {
        instruction: `Substitute: A = ${base} × ${height}.`,
        blanks: [{ label: "answer", answer: `${ans} cm²` }],
      },
    ],
    { base, height, shape: "parallelogram" },
    { kind: "MSGeometryFigure", figure: "parallelogram", dims: { base, height } },
    "cm²"
  );
}

function makeAreaTriangle(rng: RNG): Grade6Problem {
  const base = randInt(rng, 4, 14);
  let height = randInt(rng, 3, 12);
  if ((base * height) % 2 !== 0) height += 1;
  const ans = (base * height) / 2;
  return build(
    "AreaOfPolygons",
    `Find the area of a triangle with base ${base} in and height ${height} in.`,
    "the area",
    ans,
    [
      {
        instruction: "Area of a triangle = ½ × base × height.",
        blanks: [{ label: "formula", answer: "A = ½bh" }],
      },
      {
        instruction: `Substitute: A = ½ × ${base} × ${height}.`,
        blanks: [{ label: "answer", answer: `${ans} in²` }],
      },
    ],
    { base, height, shape: "triangle" },
    { kind: "MSGeometryFigure", figure: "triangle", dims: { base, height } },
    "in²"
  );
}

function makeAreaTrapezoid(rng: RNG): Grade6Problem {
  const b1 = randInt(rng, 4, 12);
  let b2 = randInt(rng, 4, 12);
  if ((b1 + b2) % 2 !== 0) b2 += 1;
  const h = randInt(rng, 3, 10);
  const ans = ((b1 + b2) / 2) * h;
  return build(
    "AreaOfPolygons",
    `Find the area of a trapezoid with bases ${b1} m and ${b2} m and height ${h} m.`,
    "the area",
    ans,
    [
      {
        instruction: "Area of a trapezoid = ½ × (base₁ + base₂) × height.",
        blanks: [{ label: "formula", answer: "A = ½(b₁ + b₂)h" }],
      },
      {
        instruction: `Substitute: A = ½ × (${b1} + ${b2}) × ${h}.`,
        blanks: [{ label: "answer", answer: `${ans} m²` }],
      },
    ],
    { b1, b2, h, shape: "trapezoid" },
    { kind: "MSGeometryFigure", figure: "trapezoid", dims: { base1: b1, base2: b2, height: h } },
    "m²"
  );
}

function makeAreaMissingSide(rng: RNG): Grade6Problem {
  // working backwards: given area, find a missing dimension
  const kind = pick(rng, ["parallelogram", "triangle"] as const);
  if (kind === "parallelogram") {
    const base = randInt(rng, 4, 12);
    const height = randInt(rng, 3, 10);
    const area = base * height;
    return build(
      "AreaOfPolygons",
      `A parallelogram has area ${area} cm² and base ${base} cm. What is its height?`,
      "the height",
      `${height} cm`,
      [
        {
          instruction: `A = b × h, so ${area} = ${base} × h.`,
          blanks: [{ label: "equation", answer: `${area} = ${base} × h` }],
        },
        {
          instruction: `Divide both sides by ${base}:`,
          blanks: [{ label: "answer", answer: `${height} cm` }],
        },
      ],
      { area, base, height, kind: "backward-parallelogram" },
      { kind: "MSGeometryFigure", figure: "parallelogram", dims: { base, height } },
      "cm"
    );
  }
  const base = randInt(rng, 4, 12);
  let height = randInt(rng, 3, 10);
  if ((base * height) % 2 !== 0) height += 1;
  const area = (base * height) / 2;
  return build(
    "AreaOfPolygons",
    `A triangle has area ${area} in² and base ${base} in. What is its height?`,
    "the height",
    `${height} in`,
    [
      {
        instruction: `A = ½bh, so ${area} = ½ × ${base} × h.`,
        blanks: [{ label: "equation", answer: `${area} = ½ × ${base} × h` }],
      },
      {
        instruction: `Solve for h:`,
        blanks: [{ label: "answer", answer: `${height} in` }],
      },
    ],
    { area, base, height, kind: "backward-triangle" },
    { kind: "MSGeometryFigure", figure: "triangle", dims: { base, height } },
    "in"
  );
}

// ── Lesson: Volume & Surface Area of Rectangular Prisms ───────────────────────

function makeVolumePrism(rng: RNG): Grade6Problem {
  const l = randInt(rng, 2, 10);
  const w = randInt(rng, 2, 8);
  const h = randInt(rng, 2, 8);
  const ans = l * w * h;
  return build(
    "VolumeAndSurfaceArea",
    `Find the volume of a rectangular prism with length ${l} cm, width ${w} cm, and height ${h} cm.`,
    "the volume",
    ans,
    [
      {
        instruction: "Volume of a rectangular prism = length × width × height.",
        blanks: [{ label: "formula", answer: "V = lwh" }],
      },
      {
        instruction: `Substitute: V = ${l} × ${w} × ${h}.`,
        blanks: [{ label: "answer", answer: `${ans} cm³` }],
      },
    ],
    { l, w, h, shape: "rectangular-prism" },
    { kind: "MSGeometryFigure", figure: "rectangular-prism", dims: { length: l, width: w, height: h } },
    "cm³"
  );
}

function makeSurfaceAreaPrism(rng: RNG): Grade6Problem {
  const l = randInt(rng, 2, 8);
  const w = randInt(rng, 2, 6);
  const h = randInt(rng, 2, 6);
  const ans = 2 * (l * w + l * h + w * h);
  return build(
    "VolumeAndSurfaceArea",
    `Find the surface area of a rectangular prism with length ${l} ft, width ${w} ft, and height ${h} ft.`,
    "the surface area",
    ans,
    [
      {
        instruction: "Surface area = 2(lw + lh + wh).",
        blanks: [{ label: "formula", answer: "SA = 2(lw + lh + wh)" }],
      },
      {
        instruction: `Substitute: SA = 2(${l}×${w} + ${l}×${h} + ${w}×${h}) = 2(${l * w + l * h + w * h}).`,
        blanks: [{ label: "answer", answer: `${ans} ft²` }],
      },
    ],
    { l, w, h, shape: "rectangular-prism" },
    { kind: "MSGeometryFigure", figure: "rectangular-prism", dims: { length: l, width: w, height: h } },
    "ft²"
  );
}

function makeVolumeWord6(rng: RNG): Grade6Problem {
  const l = randInt(rng, 8, 15);
  const w = randInt(rng, 4, 10);
  const h = randInt(rng, 5, 12);
  const ans = l * w * h;
  return build(
    "VolumeAndSurfaceArea",
    `A fish tank is ${l} inches long, ${w} inches wide, and ${h} inches tall. How many cubic inches of water does it hold when full?`,
    "the volume",
    `${ans} cubic inches`,
    [
      {
        instruction: `V = lwh = ${l} × ${w} × ${h}.`,
        blanks: [{ label: "answer", answer: `${ans} cubic inches` }],
      },
    ],
    { l, w, h, wordKind: "fish-tank" },
    { kind: "MSGeometryFigure", figure: "rectangular-prism", dims: { length: l, width: w, height: h } },
    "cubic inches"
  );
}

// ── Lesson: Triangles & Triangle Properties ──────────────────────────────────

function makeTriangleAngleSum6(rng: RNG): Grade6Problem {
  const a1 = randInt(rng, 30, 80);
  const a2 = randInt(rng, 30, 100 - a1 - 10);
  const missing = 180 - a1 - a2;
  return build(
    "TriangleProperties",
    `Two angles of a triangle measure ${a1}° and ${a2}°. What is the measure of the third angle?`,
    "the third angle",
    `${missing}°`,
    [
      {
        instruction: "The angles of a triangle add up to 180°.",
        blanks: [{ label: "angle sum", answer: "180°" }],
      },
      {
        instruction: `Third angle = 180° − ${a1}° − ${a2}°.`,
        blanks: [{ label: "answer", answer: `${missing}°` }],
      },
    ],
    { a1, a2, missing },
    { kind: "MSGeometryFigure", figure: "triangle", dims: { base: 10, height: 6 } }
  );
}

function makeTriangleWord6(rng: RNG): Grade6Problem {
  const a1 = randInt(rng, 40, 70);
  const a2 = a1; // isosceles
  const missing = 180 - 2 * a1;
  return build(
    "TriangleProperties",
    `An isosceles triangle has two equal angles measuring ${a1}° each. What is the measure of the vertex angle?`,
    "the vertex angle",
    `${missing}°`,
    [
      {
        instruction: `The three angles add to 180°: ${a1}° + ${a1}° + v = 180°.`,
        blanks: [{ label: "equation", answer: `${2 * a1}° + v = 180°` }],
      },
      {
        instruction: "Solve for v:",
        blanks: [{ label: "answer", answer: `${missing}°` }],
      },
    ],
    { a1, missing, wordKind: "isosceles" },
    { kind: "MSGeometryFigure", figure: "triangle", dims: { base: 10, height: 6 } }
  );
}

function makeTriangleInequality(rng: RNG): Grade6Problem {
  const a = randInt(rng, 3, 11);
  const b = a + randInt(rng, 1, 6);
  if (rng() < 0.5) {
    const lo = b - a;
    const hi = a + b;
    const valid = rng() < 0.5;
    const c = valid
      ? randInt(rng, lo + 1, hi - 1)
      : pick(rng, [Math.max(1, lo - randInt(rng, 0, 2)), lo, hi, hi + randInt(rng, 1, 3)]);
    const ans = valid ? "yes" : "no";
    return build(
      "TriangleProperties",
      `Can sticks of length ${a} cm, ${b} cm, and ${c} cm be joined to form a triangle? Answer yes or no.`,
      "yes or no",
      ans,
      [
        {
          instruction: `The triangle inequality says the sum of any two sides must be greater than the third side. Check the two shorter sides: ${a} + ${c} and ${a} + ${b} and ${b} + ${c} against the remaining side.`,
          blanks: [{ label: "smallest sum", answer: String(a + Math.min(b, c)) }],
        },
        {
          instruction: valid
            ? "Every pair of sides adds to more than the third side, so a triangle is possible:"
            : "One pair of sides does not add to more than the third side, so a triangle is not possible:",
          blanks: [{ label: "answer", answer: ans }],
        },
      ],
      { kind: "inequality-check", a, b, c },
      { kind: "MSGeometryFigure", figure: "triangle", dims: { base: 10, height: 6 } }
    );
  }
  const ans = `greater than ${b - a} and less than ${a + b}`;
  return build(
    "TriangleProperties",
    `Two sides of a triangle measure ${a} cm and ${b} cm. Describe the possible lengths of the third side.`,
    "the possible lengths of the third side",
    ans,
    [
      {
        instruction: `The third side must be less than the sum of the two sides: ${a} + ${b} = ${a + b}.`,
        blanks: [{ label: "less than", answer: String(a + b) }],
      },
      {
        instruction: `The third side must be greater than the difference of the two sides: ${b} − ${a} = ${b - a}. So the third side is:`,
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "inequality-range", a, b },
    { kind: "MSGeometryFigure", figure: "triangle", dims: { base: 10, height: 6 } }
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// T6 · MEASUREMENT & DATA
// ═══════════════════════════════════════════════════════════════════════════

// ── Lesson: Data Displays ────────────────────────────────────────────────────

function makeDataTotal(rng: RNG): Grade6Problem {
  const categories = ["dogs", "cats", "birds", "fish"];
  const counts = [randInt(rng, 3, 10), randInt(rng, 3, 10), randInt(rng, 3, 10), randInt(rng, 2, 6)];
  const total = counts.reduce((s, c) => s + c, 0);
  const table = categories.map((c, i) => `${c}: ${counts[i]}`).join(", ");
  return build(
    "DataDisplays",
    `A survey asked students about their pets. The results are: ${table}. How many students were surveyed in total?`,
    "the total",
    total,
    [
      {
        instruction: `Add the counts: ${counts.join(" + ")}.`,
        blanks: [{ label: "total", answer: String(total) }],
      },
    ],
    { counts: counts.join(","), total }
  );
}

function makeDataCompare(rng: RNG): Grade6Problem {
  const a = randInt(rng, 4, 12);
  const b = a * 2;
  const c = randInt(rng, 2, 8);
  const table = `apples: ${a}, bananas: ${b}, oranges: ${c}`;
  return build(
    "DataDisplays",
    `A bar graph shows favorite fruits: ${table}. How many more students chose bananas than apples?`,
    "the difference",
    b - a,
    [
      {
        instruction: `Read the bar heights: bananas = ${b}, apples = ${a}. Subtract: ${b} − ${a}.`,
        blanks: [{ label: "difference", answer: String(b - a) }],
      },
    ],
    { a, b, c }
  );
}

// ── Lesson: Measures of Center & Variation ────────────────────────────────────

function makeMean(rng: RNG): Grade6Problem {
  const count = pick(rng, [4, 5, 6]);
  const mean = randInt(rng, 5, 20);
  const vals: number[] = [];
  for (let i = 0; i < count - 1; i++) vals.push(randInt(rng, 2, 30));
  const last = mean * count - vals.reduce((s, v) => s + v, 0);
  vals.push(last);
  const display = shuffled(rng, vals);
  return build(
    "MeasuresOfCenterAndVariation",
    `Find the mean of the data set: ${display.join(", ")}.`,
    "the mean",
    mean,
    [
      {
        instruction: `Add all ${count} values: ${display.join(" + ")} = ${mean * count}.`,
        blanks: [{ label: "sum", answer: String(mean * count) }],
      },
      {
        instruction: `Divide by the number of values (${count}):`,
        blanks: [{ label: "mean", answer: String(mean) }],
      },
    ],
    { values: display.join(","), count }
  );
}

function makeMode(rng: RNG): Grade6Problem {
  const mode = randInt(rng, 5, 20);
  const others = new Set<number>();
  while (others.size < 3) {
    const v = randInt(rng, 2, 30);
    if (v !== mode) others.add(v);
  }
  const vals = [mode, mode, mode, ...others];
  const display = shuffled(rng, vals);
  return build(
    "MeasuresOfCenterAndVariation",
    `Find the mode of the data set: ${display.join(", ")}.`,
    "the mode",
    mode,
    [
      {
        instruction: "The mode is the value that appears most often:",
        blanks: [{ label: "mode", answer: String(mode) }],
      },
    ],
    { values: display.join(","), mode }
  );
}

function makeMedian(rng: RNG): Grade6Problem {
  const even = rng() < 0.5;
  const count = even ? 6 : 5;
  const vals = new Set<number>();
  while (vals.size < count) vals.add(randInt(rng, 2, 40));
  const arr = [...vals];
  const sorted = [...arr].sort((a, b) => a - b);
  const median = even ? (sorted[2] + sorted[3]) / 2 : sorted[2];
  return build(
    "MeasuresOfCenterAndVariation",
    `Find the median of the data set: ${shuffled(rng, arr).join(", ")}.`,
    "the median",
    fmt(median),
    [
      {
        instruction: `Order the data: ${sorted.join(", ")}.`,
        blanks: [{ label: "ordered", answer: sorted.join(", ") }],
      },
      {
        instruction: even
          ? `With ${count} values, average the two middle values (${sorted[2]} and ${sorted[3]}):`
          : "The middle value is the median:",
        blanks: [{ label: "median", answer: fmt(median) }],
      },
    ],
    { values: arr.join(","), even: even ? 1 : 0 }
  );
}

function makeRange(rng: RNG): Grade6Problem {
  const count = randInt(rng, 5, 8);
  const vals = new Set<number>();
  while (vals.size < count) vals.add(randInt(rng, 2, 50));
  const arr = [...vals];
  const range = Math.max(...arr) - Math.min(...arr);
  return build(
    "MeasuresOfCenterAndVariation",
    `Find the range of the data set: ${shuffled(rng, arr).join(", ")}.`,
    "the range",
    range,
    [
      {
        instruction: `Range = maximum − minimum = ${Math.max(...arr)} − ${Math.min(...arr)}.`,
        blanks: [{ label: "range", answer: String(range) }],
      },
    ],
    { values: arr.join(",") }
  );
}

function makeStatsWord(rng: RNG): Grade6Problem {
  const scores = new Set<number>();
  while (scores.size < 4) scores.add(randInt(rng, 70, 100));
  const arr = [...scores];
  const exactMean = arr.reduce((s, v) => s + v, 0) / arr.length;
  return build(
    "MeasuresOfCenterAndVariation",
    `Elena's quiz scores are ${arr.join(", ")}. What is her mean score? Round to the nearest whole number.`,
    "the mean score",
    Math.round(exactMean),
    [
      {
        instruction: `Add the scores: ${arr.join(" + ")} = ${arr.reduce((s, v) => s + v, 0)}.`,
        blanks: [{ label: "sum", answer: String(arr.reduce((s, v) => s + v, 0)) }],
      },
      {
        instruction: `Divide by ${arr.length} and round:`,
        blanks: [{ label: "mean", answer: String(Math.round(exactMean)) }],
      },
    ],
    { values: arr.join(","), wordKind: "stats" }
  );
}

function makeIQR(rng: RNG): Grade6Problem {
  const count = pick(rng, [7, 9]);
  const vals = new Set<number>();
  while (vals.size < count) vals.add(randInt(rng, 2, 60));
  const sorted = [...vals].sort((a, b) => a - b);
  const mid = Math.floor(count / 2);
  const lower = sorted.slice(0, mid);
  const upper = sorted.slice(count - mid);
  const medianOf = (arr: number[]) =>
    arr.length % 2 === 1 ? arr[Math.floor(arr.length / 2)] : (arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2;
  const q1 = medianOf(lower);
  const q3 = medianOf(upper);
  const iqr = q3 - q1;
  return build(
    "MeasuresOfCenterAndVariation",
    `Find the interquartile range (IQR) of the data set: ${shuffled(rng, sorted).join(", ")}. Use the median-of-halves method: split the ordered data into a lower half and an upper half without the median, then subtract Q1 from Q3.`,
    "the interquartile range",
    fmt(iqr),
    [
      {
        instruction: `Order the data: ${sorted.join(", ")}. The median is ${sorted[mid]}, so the lower half is ${lower.join(", ")} and the upper half is ${upper.join(", ")}.`,
        blanks: [{ label: "ordered", answer: sorted.join(", ") }],
      },
      {
        instruction: `Q1 is the median of the lower half and Q3 is the median of the upper half:`,
        blanks: [
          { label: "Q1", answer: fmt(q1) },
          { label: "Q3", answer: fmt(q3) },
        ],
      },
      {
        instruction: `IQR = Q3 − Q1 = ${fmt(q3)} − ${fmt(q1)}.`,
        blanks: [{ label: "answer", answer: fmt(iqr) }],
      },
    ],
    { values: sorted.join(","), kind: "iqr" }
  );
}

// ── Lesson: Banking & Credit ─────────────────────────────────────────────────

function makeCreditInterest(rng: RNG): Grade6Problem {
  const owed = pick(rng, [200, 300, 400, 500, 600, 800, 1000]);
  const rate = pick(rng, [10, 15, 18, 20, 24]);
  const interest = Math.round((owed * rate) / 100);
  return build(
    "BankingAndCredit",
    `A credit card charges ${rate}% annual interest. If you owe $${owed} for a full year and pay nothing toward the balance, how much interest will you owe?`,
    "the interest",
    `$${interest}`,
    [
      {
        instruction: `Interest = balance × rate = $${owed} × ${rate}%.`,
        blanks: [{ label: "interest", answer: `$${interest}` }],
      },
    ],
    { owed, rate }
  );
}

function makeCheckRegister(rng: RNG): Grade6Problem {
  const start = randInt(rng, 200, 500);
  const deposit = randInt(rng, 50, 200);
  const withdrawal = randInt(rng, 20, 150);
  const end = start + deposit - withdrawal;
  return build(
    "BankingAndCredit",
    `A checking account starts with a balance of $${start}. A deposit of $${deposit} is made, then a check for $${withdrawal} is written. What is the ending balance?`,
    "the ending balance",
    `$${end}`,
    [
      {
        instruction: `Add the deposit: $${start} + $${deposit} = $${start + deposit}.`,
        blanks: [{ label: "after deposit", answer: `$${start + deposit}` }],
      },
      {
        instruction: `Subtract the check: $${start + deposit} − $${withdrawal}.`,
        blanks: [{ label: "answer", answer: `$${end}` }],
      },
    ],
    { start, deposit, withdrawal }
  );
}

// ── Lesson: Paying for College & Annual Salaries ─────────────────────────────

function makeAnnualSalary(rng: RNG): Grade6Problem {
  const hourly = randInt(rng, 12, 25);
  const hoursPerWeek = pick(rng, [30, 35, 40]);
  const weeks = 52;
  const annual = hourly * hoursPerWeek * weeks;
  return build(
    "CollegeAndSalaries",
    `A job pays $${hourly} per hour for ${hoursPerWeek} hours per week, ${weeks} weeks per year. What is the annual salary?`,
    "the annual salary",
    `$${annual.toLocaleString("en-US")}`,
    [
      {
        instruction: `Weekly pay = $${hourly} × ${hoursPerWeek} = $${hourly * hoursPerWeek}.`,
        blanks: [{ label: "weekly pay", answer: `$${hourly * hoursPerWeek}` }],
      },
      {
        instruction: `Annual salary = weekly pay × ${weeks}.`,
        blanks: [{ label: "answer", answer: `$${annual.toLocaleString("en-US")}` }],
      },
    ],
    { hourly, hoursPerWeek, weeks }
  );
}

function makeCollegeCompare(rng: RNG): Grade6Problem {
  const costA = pick(rng, [10000, 12000, 15000]);
  const costB = costA + pick(rng, [3000, 5000, 8000]);
  const scholarship = pick(rng, [8000, 10000, 12000]);
  const totalA = costA * 4;
  const totalB = costB * 4 - scholarship;
  const cheaper = totalA < totalB ? "College A" : "College B";
  return build(
    "CollegeAndSalaries",
    `College A costs $${costA.toLocaleString("en-US")} per year for 4 years. College B costs $${costB.toLocaleString("en-US")} per year for 4 years but offers a $${scholarship.toLocaleString("en-US")} total scholarship. Which college costs less overall, and by how much?`,
    "the cheaper college and difference",
    `${cheaper} by $${Math.abs(totalA - totalB).toLocaleString("en-US")}`,
    [
      {
        instruction: `College A total: $${costA.toLocaleString("en-US")} × 4 = $${totalA.toLocaleString("en-US")}.`,
        blanks: [{ label: "college A", answer: `$${totalA.toLocaleString("en-US")}` }],
      },
      {
        instruction: `College B total: $${costB.toLocaleString("en-US")} × 4 − $${scholarship.toLocaleString("en-US")} = $${totalB.toLocaleString("en-US")}.`,
        blanks: [{ label: "college B", answer: `$${totalB.toLocaleString("en-US")}` }],
      },
      {
        instruction: "Compare and find the difference:",
        blanks: [{ label: "answer", answer: `${cheaper} by $${Math.abs(totalA - totalB).toLocaleString("en-US")}` }],
      },
    ],
    { costA, costB, scholarship, wordKind: "college-compare" }
  );
}


// ── Tier-1 direct variants ───────────────────────────────────────────────────

function makeTwoVarSimple(rng: RNG): Grade6Problem {
  const a = randInt(rng, 2, 9);
  const x = randInt(rng, 2, 12);
  const y = a * x;
  return build(
    "TwoVariableRelationships",
    `The rule is y = ${a}x. Find y when x = ${x}.`,
    "the value of y",
    y,
    [
      {
        instruction: `Substitute ${x} for x: y = ${a}(${x}).`,
        blanks: [{ label: "y =", answer: String(y) }],
      },
    ],
    { a, x, y }
  );
}

function makeRightTriangleAngle(rng: RNG): Grade6Problem {
  const known = randInt(rng, 20, 70);
  const missing = 90 - known;
  return build(
    "TriangleProperties",
    `A right triangle has one acute angle measuring ${known}°. What is the measure of the other acute angle?`,
    "the other acute angle",
    `${missing}°`,
    [
      {
        instruction: "The two acute angles of a right triangle add to 90°.",
        blanks: [{ label: "sum", answer: "90°" }],
      },
      {
        instruction: `Other angle = 90° − ${known}°.`,
        blanks: [{ label: "answer", answer: `${missing}°` }],
      },
    ],
    { known, missing, kind: "right" },
    { kind: "MSGeometryFigure", figure: "right-triangle", dims: { angle: known } }
  );
}

function makeWeeklyPay(rng: RNG): Grade6Problem {
  const hourly = randInt(rng, 12, 25);
  const hours = pick(rng, [20, 30, 35, 40]);
  const pay = hourly * hours;
  return build(
    "CollegeAndSalaries",
    `A job pays $${hourly} per hour. If you work ${hours} hours in a week, what is your weekly pay?`,
    "the weekly pay",
    `$${pay}`,
    [
      {
        instruction: `Weekly pay = hourly rate × hours = $${hourly} × ${hours}.`,
        blanks: [{ label: "answer", answer: `$${pay}` }],
      },
    ],
    { hourly, hoursPerWeek: hours }
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// T8 · TEKS EXTENSIONS
// ═══════════════════════════════════════════════════════════════════════════

// ── Lesson: Graphing Points in Four Quadrants (TEKS 6.11) ───────────────────

function makeIdentifyPoint6(rng: RNG): Grade6Problem {
  const x = randNonZero(rng, -9, 9);
  const y = randNonZero(rng, -9, 9);
  const ans = `(${x}, ${y})`;
  return build(
    "CoordinateGraphing6",
    "Point P is plotted on the coordinate plane. What are the coordinates of point P? Give your answer as an ordered pair.",
    "the coordinates of point P",
    ans,
    [
      {
        instruction: "Start at the origin. Count right or left to find the x-coordinate, then count up or down to find the y-coordinate:",
        blanks: [
          { label: "x-coordinate", answer: String(x) },
          { label: "y-coordinate", answer: String(y) },
        ],
      },
      {
        instruction: "Write the ordered pair (x, y):",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "identify-point", x, y },
    coordGrid([{ x, y, label: "P" }])
  );
}

function quadrantName(x: number, y: number): string {
  if (x === 0 && y === 0) return "the origin";
  if (x === 0) return "the y-axis";
  if (y === 0) return "the x-axis";
  if (x > 0 && y > 0) return "Quadrant I";
  if (x < 0 && y > 0) return "Quadrant II";
  if (x < 0 && y < 0) return "Quadrant III";
  return "Quadrant IV";
}

function makeQuadrantAxis6(rng: RNG): Grade6Problem {
  const roll = rng();
  let x: number;
  let y: number;
  if (roll < 0.55) {
    x = randNonZero(rng, -9, 9);
    y = randNonZero(rng, -9, 9);
  } else if (roll < 0.7) {
    x = randNonZero(rng, -9, 9);
    y = 0;
  } else if (roll < 0.85) {
    x = 0;
    y = randNonZero(rng, -9, 9);
  } else {
    x = 0;
    y = 0;
  }
  const ans = quadrantName(x, y);
  return build(
    "CoordinateGraphing6",
    `Point P is at (${x}, ${y}) on the coordinate plane. In which quadrant or on which axis is point P located?`,
    "the quadrant or axis",
    ans,
    [
      {
        instruction: "Look at the signs of the coordinates. If one coordinate is 0, the point is on an axis. If both coordinates are 0, the point is the origin.",
        blanks: [
          { label: "sign of x", answer: x === 0 ? "zero" : x > 0 ? "positive" : "negative" },
          { label: "sign of y", answer: y === 0 ? "zero" : y > 0 ? "positive" : "negative" },
        ],
      },
      {
        instruction: "So point P is located at:",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "quadrant", x, y },
    coordGrid([{ x, y, label: "P" }])
  );
}

function makeGridDistance6(rng: RNG): Grade6Problem {
  const vertical = rng() < 0.5;
  let x1: number, y1: number, x2: number, y2: number;
  if (vertical) {
    x1 = randInt(rng, -8, 8);
    x2 = x1;
    y1 = randInt(rng, -9, 4);
    y2 = y1 + randInt(rng, 2, 9);
    if (y2 > 9) y2 = 9;
  } else {
    y1 = randInt(rng, -8, 8);
    y2 = y1;
    x1 = randInt(rng, -9, 4);
    x2 = x1 + randInt(rng, 2, 9);
    if (x2 > 9) x2 = 9;
  }
  const dist = Math.abs(x2 - x1) + Math.abs(y2 - y1);
  return build(
    "CoordinateGraphing6",
    `Point A is at (${x1}, ${y1}) and point B is at (${x2}, ${y2}). The two points share ${vertical ? "an x-coordinate" : "a y-coordinate"}. Find the distance between the two points.`,
    "the distance",
    dist,
    [
      {
        instruction: vertical
          ? `The x-coordinates are the same, so subtract the y-coordinates: |${y2} − (${y1})| or count the units between the points.`
          : `The y-coordinates are the same, so subtract the x-coordinates: |${x2} − (${x1})| or count the units between the points.`,
        blanks: [{ label: "difference", answer: String(dist) }],
      },
      {
        instruction: "The distance is:",
        blanks: [{ label: "answer", answer: String(dist) }],
      },
    ],
    { kind: "grid-distance", x1, y1, x2, y2 },
    coordGrid(
      [
        { x: x1, y: y1, label: "A" },
        { x: x2, y: y2, label: "B" },
      ],
      [{ x1, y1, x2, y2 }]
    )
  );
}

function makeReflectPoint6(rng: RNG): Grade6Problem {
  const x = randNonZero(rng, -9, 9);
  const y = randNonZero(rng, -9, 9);
  const acrossX = rng() < 0.5;
  const rx = acrossX ? x : -x;
  const ry = acrossX ? -y : y;
  const ans = `(${rx}, ${ry})`;
  return build(
    "CoordinateGraphing6",
    `Point P is at (${x}, ${y}). Reflect point P across the ${acrossX ? "x-axis" : "y-axis"}. What are the coordinates of the reflected point?`,
    "the coordinates of the reflected point",
    ans,
    [
      {
        instruction: acrossX
          ? "Reflecting across the x-axis keeps the x-coordinate the same and changes the sign of the y-coordinate."
          : "Reflecting across the y-axis keeps the y-coordinate the same and changes the sign of the x-coordinate.",
        blanks: [{ label: "coordinate that changes sign", answer: acrossX ? "the y-coordinate" : "the x-coordinate" }],
      },
      {
        instruction: "The reflected point is:",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "reflect", x, y, axis: acrossX ? "x-axis" : "y-axis" },
    coordGrid([{ x, y, label: "P" }])
  );
}

// ── Lesson: Converting Units (TEKS 6.4H) ────────────────────────────────────

const UNIT_PAIRS: { big: string; small: string; per: number }[] = [
  { big: "miles", small: "feet", per: 5280 },
  { big: "yards", small: "feet", per: 3 },
  { big: "yards", small: "inches", per: 36 },
  { big: "feet", small: "inches", per: 12 },
  { big: "kilometers", small: "meters", per: 1000 },
  { big: "meters", small: "centimeters", per: 100 },
  { big: "kilograms", small: "grams", per: 1000 },
  { big: "liters", small: "milliliters", per: 1000 },
  { big: "pounds", small: "ounces", per: 16 },
  { big: "gallons", small: "quarts", per: 4 },
  { big: "quarts", small: "pints", per: 2 },
  { big: "pints", small: "cups", per: 2 },
  { big: "gallons", small: "cups", per: 16 },
];

function makeConvertMultiply(rng: RNG): Grade6Problem {
  const pair = pick(rng, UNIT_PAIRS);
  const amount = pair.per >= 1000 ? randInt(rng, 2, 5) : randInt(rng, 2, 12);
  const result = amount * pair.per;
  const ans = `${result} ${pair.small}`;
  return build(
    "UnitConversion6",
    `Convert: ${amount} ${pair.big} = _____ ${pair.small}.`,
    "the converted measurement",
    ans,
    [
      {
        instruction: `Each single unit of ${pair.big} equals ${pair.per} ${pair.small}, so multiply ${amount} by ${pair.per}.`,
        blanks: [{ label: "multiplication", answer: `${amount} × ${pair.per}` }],
      },
      {
        instruction: "The converted measurement is:",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "convert", op: "mul", value: amount, per: pair.per, from: pair.big, to: pair.small },
    null,
    pair.small
  );
}

function makeConvertDivide(rng: RNG): Grade6Problem {
  const pair = pick(rng, UNIT_PAIRS);
  const k = pair.per >= 1000 ? randInt(rng, 2, 5) : randInt(rng, 2, 12);
  const value = pair.per * k;
  const ans = `${k} ${pair.big}`;
  return build(
    "UnitConversion6",
    `Convert: ${value} ${pair.small} = _____ ${pair.big}.`,
    "the converted measurement",
    ans,
    [
      {
        instruction: `There are ${pair.per} ${pair.small} in 1 unit of ${pair.big}, so divide ${value} by ${pair.per}.`,
        blanks: [{ label: "division", answer: `${value} ÷ ${pair.per}` }],
      },
      {
        instruction: "The converted measurement is:",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "convert", op: "div", value, per: pair.per, from: pair.small, to: pair.big },
    null,
    pair.big
  );
}

const UNIT_CHAINS: {
  text: (v: number) => string;
  from: string;
  mid: string;
  to: string;
  per1: number;
  per2: number;
  amounts: number[];
}[] = [
  {
    text: (v) => `A ribbon is ${v} yards long. How many inches long is the ribbon?`,
    from: "yards", mid: "feet", to: "inches", per1: 3, per2: 12, amounts: [2, 3, 4, 5, 6],
  },
  {
    text: (v) => `A hiking trail is ${v} miles long. How many feet long is the trail?`,
    from: "miles", mid: "yards", to: "feet", per1: 1760, per2: 3, amounts: [2, 3],
  },
  {
    text: (v) => `A race course is ${v} kilometers long. How many centimeters long is the course?`,
    from: "kilometers", mid: "meters", to: "centimeters", per1: 1000, per2: 100, amounts: [2, 3, 4, 5],
  },
  {
    text: (v) => `A caterer prepares ${v} gallons of soup. How many cups of soup is that?`,
    from: "gallons", mid: "quarts", to: "cups", per1: 4, per2: 4, amounts: [2, 3, 4, 5, 6],
  },
];

function makeConvertChain(rng: RNG): Grade6Problem {
  const chain = pick(rng, UNIT_CHAINS);
  const value = pick(rng, chain.amounts);
  const midValue = value * chain.per1;
  const result = midValue * chain.per2;
  const ans = `${result} ${chain.to}`;
  return build(
    "UnitConversion6",
    chain.text(value),
    "the converted measurement",
    ans,
    [
      {
        instruction: `First convert ${chain.from} to ${chain.mid}: ${value} × ${chain.per1}.`,
        blanks: [{ label: `in ${chain.mid}`, answer: `${midValue} ${chain.mid}` }],
      },
      {
        instruction: `Then convert ${chain.mid} to ${chain.to}: ${midValue} × ${chain.per2}.`,
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "convert-chain", value, per1: chain.per1, per2: chain.per2, to: chain.to },
    null,
    chain.to
  );
}

// ── Lesson: Number Sets, Opposites & Absolute Value (TEKS 6.2A, 6.2B) ───────

const CLASSIFY_SET_POOL = [
  "14", "0", "11", "-9", "-23", "3/5", "-7/8", "5/2", "0.45", "-2.6",
];

function mostSpecificSet(text: string): string {
  if (text.includes("/")) {
    const [ns, ds] = text.split("/");
    const n = Number(ns);
    const d = Number(ds);
    if (n % d === 0) return n / d >= 0 ? "whole number" : "integer";
    return "rational number";
  }
  if (text.includes(".")) return "rational number";
  return Number(text) >= 0 ? "whole number" : "integer";
}

function makeClassifySet6(rng: RNG): Grade6Problem {
  const text = pick(rng, CLASSIFY_SET_POOL);
  const ans = mostSpecificSet(text);
  return build(
    "NumberSets6",
    `What is the most specific number set that ${text} belongs to: whole number, integer, or rational number?`,
    "the most specific number set",
    ans,
    [
      {
        instruction: "Whole numbers are 0 and the counting numbers. Integers also include the negatives of the whole numbers. Rational numbers can be written as a fraction of two integers.",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "classify-set", value: text }
  );
}

interface SignedValue {
  form: "int" | "frac" | "dec";
  text: string;
  /** Signed numeric value. */
  value: number;
  /** Reduced numerator and denominator (frac form only). */
  fn: number;
  fd: number;
}

function randomSignedValue(rng: RNG): SignedValue {
  const roll = rng();
  if (roll < 0.4) {
    const v = randNonZero(rng, -15, 15);
    return { form: "int", text: String(v), value: v, fn: v, fd: 1 };
  }
  if (roll < 0.7) {
    const d = randInt(rng, 2, 9);
    const n = randInt(rng, 1, d + 4);
    const sign = rng() < 0.5 ? -1 : 1;
    const f = makeFrac(sign * n, d);
    return { form: "frac", text: fracToString(f), value: f.n / f.d, fn: f.n, fd: f.d };
  }
  const mag = pick(rng, [0.5, 0.75, 1.25, 2.4, 3.6, 4.125, 5.5]);
  const sign = rng() < 0.5 ? -1 : 1;
  const v = sign * mag;
  return { form: "dec", text: fmt(v), value: v, fn: 0, fd: 1 };
}

function negateValueText(v: SignedValue): string {
  if (v.form === "int") return String(-v.value);
  if (v.form === "frac") return fracToString(makeFrac(-v.fn, v.fd));
  return fmt(-v.value);
}

function absValueText(v: SignedValue): string {
  if (v.form === "int") return String(Math.abs(v.value));
  if (v.form === "frac") return fracToString(makeFrac(Math.abs(v.fn), v.fd));
  return fmt(Math.abs(v.value));
}

function makeOpposite6(rng: RNG): Grade6Problem {
  const v = randomSignedValue(rng);
  const ans = negateValueText(v);
  return build(
    "NumberSets6",
    `What is the opposite of ${v.text}?`,
    "the opposite",
    ans,
    [
      {
        instruction: "Opposites are the same distance from 0 on the number line, on opposite sides of 0. Keep the same distance and change the sign.",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "opposite", text: v.text }
  );
}

function makeAbsoluteValue6(rng: RNG): Grade6Problem {
  const v = randomSignedValue(rng);
  const ans = absValueText(v);
  return build(
    "NumberSets6",
    `Find the absolute value: |${v.text}|.`,
    "the absolute value",
    ans,
    [
      {
        instruction: "Absolute value is the distance from 0 on the number line. Distance is never negative, so drop the sign if there is one.",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "abs", text: v.text }
  );
}

function makeCompareAbs6(rng: RNG): Grade6Problem {
  let a = randomSignedValue(rng);
  let b = randomSignedValue(rng);
  let guard = 0;
  while (Math.abs(a.value) === Math.abs(b.value) && guard++ < 50) {
    b = randomSignedValue(rng);
  }
  const winner = Math.abs(a.value) > Math.abs(b.value) ? a : b;
  const ans = winner.text;
  return build(
    "NumberSets6",
    `Which number has the greater absolute value, ${a.text} or ${b.text}?`,
    "the number with the greater absolute value",
    ans,
    [
      {
        instruction: `|${a.text}| = ${absValueText(a)} and |${b.text}| = ${absValueText(b)}. Compare the two distances from 0.`,
        blanks: [
          { label: `|${a.text}|`, answer: absValueText(a) },
          { label: `|${b.text}|`, answer: absValueText(b) },
        ],
      },
      {
        instruction: "The number with the greater absolute value is:",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "compare-abs", aText: a.text, bText: b.text }
  );
}

// ── Lesson: Multiplying by a Fraction: Bigger or Smaller? (TEKS 6.3B) ───────

const PREDICT_FRACTIONS: { n: number; d: number }[] = [
  { n: 5, d: 4 }, { n: 4, d: 3 }, { n: 3, d: 2 }, { n: 7, d: 5 }, { n: 5, d: 3 },
  { n: 1, d: 2 }, { n: 2, d: 3 }, { n: 3, d: 4 }, { n: 4, d: 5 }, { n: 5, d: 8 },
  { n: 4, d: 4 }, { n: 6, d: 6 }, { n: 3, d: 3 },
];

function makePredictSize6(rng: RNG): Grade6Problem {
  const start = randInt(rng, 2, 12);
  const f = pick(rng, PREDICT_FRACTIONS);
  const rel = f.n > f.d ? "greater than" : f.n < f.d ? "less than" : "equal to";
  const fracStr = `${f.n}/${f.d}`;
  return build(
    "FractionMultiplyEffect",
    `Without computing, predict: will the product of ${start} × ${fracStr} be greater than, less than, or equal to ${start}?`,
    "the prediction",
    rel,
    [
      {
        instruction: `Compare the fraction ${fracStr} to 1. Its value is:`,
        blanks: [{ label: "compared to 1", answer: f.n > f.d ? "greater than 1" : f.n < f.d ? "less than 1" : "equal to 1" }],
      },
      {
        instruction: `Multiplying by a fraction ${f.n > f.d ? "greater than 1 makes the product larger" : f.n < f.d ? "less than 1 shrinks the product" : "equal to 1 leaves the number unchanged"}. The product will be:`,
        blanks: [{ label: "answer", answer: rel }],
      },
    ],
    { kind: "predict", start, n: f.n, d: f.d }
  );
}

function makePredictCompute6(rng: RNG): Grade6Problem {
  const start = pick(rng, [4, 5, 6, 8, 9, 10, 12]);
  const f = pick(rng, PREDICT_FRACTIONS);
  const rel = f.n > f.d ? "greater than" : f.n < f.d ? "less than" : "equal to";
  const fracStr = `${f.n}/${f.d}`;
  const ans = fracToString(makeFrac(start * f.n, f.d));
  return build(
    "FractionMultiplyEffect",
    `Compute ${start} × ${fracStr}. Write the product in simplest form.`,
    "the product",
    ans,
    [
      {
        instruction: `Predict first: since ${fracStr} is ${f.n > f.d ? "greater than 1" : f.n < f.d ? "less than 1" : "equal to 1"}, the product should be:`,
        blanks: [{ label: "prediction", answer: `${rel} ${start}` }],
      },
      {
        instruction: `Multiply: ${start} × ${fracStr} = ${start * f.n}/${f.d}. Simplify:`,
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "predict-compute", start, n: f.n, d: f.d }
  );
}

function makePredictWord6(rng: RNG): Grade6Problem {
  const start = pick(rng, [6, 8, 9, 10, 12]);
  const f = pick(rng, PREDICT_FRACTIONS.filter((p) => p.n < p.d));
  const fracStr = `${f.n}/${f.d}`;
  const ans = fracToString(makeFrac(start * f.n, f.d));
  return build(
    "FractionMultiplyEffect",
    `A container holds ${start} liters of juice. Maria pours out ${fracStr} of the juice into a pitcher. How many liters of juice does she pour out?`,
    "the amount poured out",
    ans,
    [
      {
        instruction: `Since ${fracStr} is less than 1, the amount poured out should be less than ${start} liters. Find ${fracStr} of ${start}: ${start} × ${fracStr}.`,
        blanks: [{ label: "setup", answer: `${start} × ${fracStr}` }],
      },
      {
        instruction: "Compute and simplify:",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "predict-compute", start, n: f.n, d: f.d },
    null,
    "liters"
  );
}

// ── Lesson: Benchmark Percents (TEKS 6.4F) ──────────────────────────────────

function makeBenchmarkOf6(rng: RNG): Grade6Problem {
  const pct = pick(rng, [1, 10, 25, 50, 75]);
  let base: number;
  if (pct === 1) base = pick(rng, [200, 300, 400, 500, 600, 700, 800, 900]);
  else if (pct === 10) base = pick(rng, [30, 60, 90, 120, 150, 240, 360, 480]);
  else if (pct === 50) base = pick(rng, [36, 54, 70, 90, 130, 170, 250, 310]);
  else base = pick(rng, [40, 80, 120, 160, 200, 240, 320, 400]);
  const ans = (base * pct) / 100;
  const hint =
    pct === 1
      ? `1% means 1 out of 100, so divide ${base} by 100.`
      : pct === 10
        ? `10% is 1/10, so divide ${base} by 10.`
        : pct === 25
          ? `25% is 1/4, so divide ${base} by 4.`
          : pct === 50
            ? `50% is 1/2, so divide ${base} by 2.`
            : `75% is 3/4. First find 25% of ${base}, which is ${base / 4}, then multiply by 3.`;
  return build(
    "BenchmarkPercents",
    `Use a benchmark percent to find ${pct}% of ${base}.`,
    "the percent of the number",
    ans,
    [
      {
        instruction: hint,
        blanks: [{ label: "benchmark step", answer: String(pct === 75 ? base / 4 : ans) }],
      },
      {
        instruction: `So ${pct}% of ${base} is:`,
        blanks: [{ label: "answer", answer: String(ans) }],
      },
    ],
    { kind: "benchmark", pct, base }
  );
}

const BENCHMARK_COMBOS: { pct: number; parts: number[] }[] = [
  { pct: 15, parts: [10, 5] },
  { pct: 30, parts: [10, 10, 10] },
  { pct: 35, parts: [25, 10] },
  { pct: 45, parts: [25, 10, 10] },
  { pct: 60, parts: [50, 10] },
  { pct: 90, parts: [50, 25, 10, 5] },
];

function makeBenchmarkCombo6(rng: RNG): Grade6Problem {
  const combo = pick(rng, BENCHMARK_COMBOS);
  const base = pick(rng, [100, 200, 300, 400, 500, 600, 800]);
  const partValues = combo.parts.map((p) => (base * p) / 100);
  const ans = (base * combo.pct) / 100;
  return build(
    "BenchmarkPercents",
    `Build ${combo.pct}% out of benchmark percents to find ${combo.pct}% of ${base}.`,
    "the percent of the number",
    ans,
    [
      {
        instruction: `${combo.pct}% can be split into ${combo.parts.map((p) => `${p}%`).join(" + ")}. Find each part of ${base}:`,
        blanks: [
          {
            label: "parts",
            answer: combo.parts.map((p, i) => `${p}% = ${partValues[i]}`).join(", "),
          },
        ],
      },
      {
        instruction: "Add the parts:",
        blanks: [{ label: "answer", answer: String(ans) }],
      },
    ],
    { kind: "benchmark", pct: combo.pct, base }
  );
}

const BENCHMARK_ESTIMATES: { asked: number; bench: number }[] = [
  { asked: 26, bench: 25 },
  { asked: 24, bench: 25 },
  { asked: 49, bench: 50 },
  { asked: 52, bench: 50 },
  { asked: 11, bench: 10 },
  { asked: 9, bench: 10 },
  { asked: 74, bench: 75 },
];

function makeBenchmarkEstimate6(rng: RNG): Grade6Problem {
  const est = pick(rng, BENCHMARK_ESTIMATES);
  const base =
    est.bench === 10 || est.bench === 50
      ? pick(rng, [60, 80, 120, 160, 240, 320])
      : pick(rng, [80, 120, 160, 240, 320, 400]);
  const ans = (base * est.bench) / 100;
  const skin = rng() < 0.5 ? "discount" : "tip";
  const prompt =
    skin === "discount"
      ? `A jacket costs $${base} and is on sale for ${est.asked}% off. Use a benchmark percent to estimate the discount. About how many dollars is the discount?`
      : `A restaurant bill is $${base}. Use a benchmark percent to estimate a ${est.asked}% tip. About how many dollars is the tip?`;
  return build(
    "BenchmarkPercents",
    prompt,
    "the estimated amount",
    `$${ans}`,
    [
      {
        instruction: `Round ${est.asked}% to the nearest benchmark percent:`,
        blanks: [{ label: "benchmark", answer: `${est.bench}%` }],
      },
      {
        instruction: `Find ${est.bench}% of ${base}:`,
        blanks: [{ label: "answer", answer: `$${ans}` }],
      },
    ],
    { kind: "benchmark-estimate", asked: est.asked, bench: est.bench, base }
  );
}

// ── Lesson: Relative Frequency & Percent Bar Graphs (TEKS 6.12D) ────────────

const SURVEYS6: { topic: string; cats: string[] }[] = [
  { topic: "favorite sport", cats: ["Soccer", "Basketball", "Baseball", "Football"] },
  { topic: "favorite pet", cats: ["Dogs", "Cats", "Fish", "Birds"] },
  { topic: "favorite subject", cats: ["Math", "Science", "Reading", "Art"] },
  { topic: "favorite season", cats: ["Spring", "Summer", "Fall", "Winter"] },
];

const SURVEY_PCTS: number[][] = [
  [40, 25, 20, 15],
  [35, 30, 20, 15],
  [30, 30, 25, 15],
  [45, 25, 20, 10],
  [25, 25, 25, 25],
  [50, 20, 20, 10],
  [35, 25, 25, 15],
  [30, 25, 25, 20],
  [40, 30, 20, 10],
  [55, 20, 15, 10],
];

function buildSurvey(rng: RNG): { topic: string; rows: { cat: string; pct: number; count: number }[]; total: number } {
  const survey = pick(rng, SURVEYS6);
  const pcts = shuffled(rng, pick(rng, SURVEY_PCTS));
  const total = pick(rng, [40, 60, 80, 100]);
  const rows = survey.cats.map((cat, i) => ({ cat, pct: pcts[i], count: (pcts[i] * total) / 100 }));
  return { topic: survey.topic, rows, total };
}

function makeRelativeFrequency6(rng: RNG): Grade6Problem {
  const s = buildSurvey(rng);
  const row = pick(rng, s.rows);
  const table = s.rows.map((r) => `${r.cat}: ${r.count}`).join(", ");
  const ans = `${row.pct}%`;
  return build(
    "CategoricalData6",
    `Students were surveyed about their ${s.topic}. The results were: ${table}. There were ${s.total} students in all. What percent of the students chose ${row.cat}?`,
    "the percent",
    ans,
    [
      {
        instruction: `Write the relative frequency of ${row.cat} as a fraction of all students:`,
        blanks: [{ label: "fraction", answer: `${row.count}/${s.total}` }],
      },
      {
        instruction: "Convert the fraction to a percent:",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "rel-freq", count: row.count, total: s.total }
  );
}

function makeCountFromPercent6(rng: RNG): Grade6Problem {
  const s = buildSurvey(rng);
  const row = pick(rng, s.rows);
  const ans = row.count;
  return build(
    "CategoricalData6",
    `A percent bar graph shows the results of a survey of ${s.total} students about their ${s.topic}. The section for ${row.cat} takes up ${row.pct}% of the bar. How many students chose ${row.cat}?`,
    "the number of students",
    ans,
    [
      {
        instruction: `Find ${row.pct}% of ${s.total}: multiply ${s.total} by ${row.pct}%, or use a benchmark and build up.`,
        blanks: [{ label: "answer", answer: String(ans) }],
      },
    ],
    { kind: "count-from-pct", pct: row.pct, total: s.total }
  );
}

function makeCompareCategories6(rng: RNG): Grade6Problem {
  let s = buildSurvey(rng);
  let guard = 0;
  while (Math.max(...s.rows.map((r) => r.pct)) === Math.min(...s.rows.map((r) => r.pct)) && guard++ < 50) {
    s = buildSurvey(rng);
  }
  const sortedRows = [...s.rows].sort((x, y) => y.pct - x.pct);
  const top = sortedRows[0];
  const other = pick(rng, sortedRows.slice(1).filter((r) => r.pct < top.pct));
  const ans = `${top.pct - other.pct}%`;
  const table = s.rows.map((r) => `${r.cat}: ${r.count}`).join(", ");
  return build(
    "CategoricalData6",
    `Students were surveyed about their ${s.topic}. The results were: ${table}. There were ${s.total} students in all. What percent more of the students chose ${top.cat} than chose ${other.cat}?`,
    "the percent difference",
    ans,
    [
      {
        instruction: `Find each percent: ${top.cat} is ${top.count}/${s.total} and ${other.cat} is ${other.count}/${s.total}.`,
        blanks: [
          { label: top.cat, answer: `${top.pct}%` },
          { label: other.cat, answer: `${other.pct}%` },
        ],
      },
      {
        instruction: "Subtract the percents:",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { kind: "rel-freq-diff", countA: top.count, countB: other.count, total: s.total }
  );
}

// ── Lesson: Write the Problem (TEKS 6.9C) ───────────────────────────────────

type OneStepForm = "add" | "sub" | "mul" | "div";

const SKINS6: { name: string; item: string }[] = [
  { name: "Maya", item: "seashells" },
  { name: "Liam", item: "marbles" },
  { name: "Sofia", item: "stickers" },
  { name: "Noah", item: "baseball cards" },
];

function oneStepEquation(form: OneStepForm, a: number, b: number): string {
  if (form === "add") return `x + ${a} = ${b}`;
  if (form === "sub") return `x − ${a} = ${b}`;
  if (form === "mul") return `${a}x = ${b}`;
  return `x/${a} = ${b}`;
}

function oneStepFrame(form: OneStepForm, skin: { name: string; item: string }, a: number, b: number): string {
  const { name, item } = skin;
  if (form === "add") {
    return `${name} had some ${item}. ${name} found ${a} more ${item} and now has ${b} ${item}. How many ${item} did ${name} start with?`;
  }
  if (form === "sub") {
    return `${name} had some ${item}. ${name} gave ${a} ${item} to a friend and now has ${b} ${item}. How many ${item} did ${name} start with?`;
  }
  if (form === "mul") {
    return `${name} arranges ${item} into ${a} equal rows with the same number in each row. There are ${b} ${item} in all. How many ${item} are in each row?`;
  }
  return `${name} shares some ${item} equally among ${a} friends, and each friend gets ${b} ${item}. How many ${item} did ${name} have to start with?`;
}

function oneStepNumbers(rng: RNG, form: OneStepForm): { a: number; b: number } {
  if (form === "add") {
    const a = randInt(rng, 3, 25);
    return { a, b: a + randInt(rng, 4, 40) };
  }
  if (form === "sub") {
    const a = randInt(rng, 3, 25);
    return { a, b: randInt(rng, 4, 40) };
  }
  if (form === "mul") {
    const a = randInt(rng, 2, 12);
    return { a, b: a * randInt(rng, 2, 12) };
  }
  const a = randInt(rng, 2, 9);
  return { a, b: randInt(rng, 2, 12) };
}

function matchOneStepProblem(rng: RNG, forms: OneStepForm[]): Grade6Problem {
  const form = pick(rng, forms);
  const skin = pick(rng, SKINS6);
  const { a, b } = oneStepNumbers(rng, form);
  const allForms: OneStepForm[] = ["add", "sub", "mul", "div"];
  const distractors = shuffled(rng, allForms.filter((f) => f !== form)).slice(0, 2);
  const optionForms = shuffled(rng, [form, ...distractors]);
  const correctIndex = optionForms.indexOf(form);
  const letters = ["A", "B", "C"];
  const letter = letters[correctIndex];
  const eq = oneStepEquation(form, a, b);
  const optionsText = optionForms
    .map((f, i) => `${letters[i]}. ${oneStepFrame(f, skin, a, b)}`)
    .join(" ");
  const opWord = form === "add" ? "addition" : form === "sub" ? "subtraction" : form === "mul" ? "multiplication" : "division";
  return build(
    "WriteProblem6",
    `Which situation can be represented by the equation ${eq}? ${optionsText}`,
    "the matching situation",
    letter,
    [
      {
        instruction: `In the equation ${eq}, x is the unknown starting amount, and the operation used on x is ${opWord} with the number ${a}. Look for the story that uses the same operation and the same numbers.`,
        blanks: [{ label: "operation", answer: opWord }],
      },
      {
        instruction: "The situation that matches the equation is option:",
        blanks: [{ label: "answer", answer: letter }],
      },
    ],
    { kind: "match", form, a, b, options: optionForms.join("|"), correctIndex }
  );
}

function makeMatchAddSub6(rng: RNG): Grade6Problem {
  return matchOneStepProblem(rng, ["add", "sub"]);
}

function makeMatchAllOps6(rng: RNG): Grade6Problem {
  return matchOneStepProblem(rng, ["add", "sub", "mul", "div"]);
}

function makeWriteEquationOneStep6(rng: RNG): Grade6Problem {
  const form = pick(rng, ["add", "sub", "mul", "div"] as OneStepForm[]);
  const skin = pick(rng, SKINS6);
  const { a, b } = oneStepNumbers(rng, form);
  const eq = oneStepEquation(form, a, b);
  return build(
    "WriteProblem6",
    `${oneStepFrame(form, skin, a, b)} Let x stand for the unknown amount. Write an equation that represents this situation.`,
    "the equation",
    eq,
    [
      {
        instruction: `The unknown amount is the ${form === "mul" ? "number in each row" : `starting number of ${skin.item}`}, so let x stand for it. The known numbers in the story are ${a} and ${b}.`,
        blanks: [{ label: "known numbers", answer: `${a} and ${b}` }],
      },
      {
        instruction: "The equation is:",
        blanks: [{ label: "answer", answer: eq }],
      },
    ],
    { kind: "write-eq-one", form, a, b }
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// Maker table with difficulty tiers (cumulative)
// ═══════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════
// T9 · NUMBER SENSE GAPS (added Nov 10, 2026): GCF & LCM, adding and
// subtracting fractions and mixed numbers, percent problem solving
// ═══════════════════════════════════════════════════════════════════════════

/** Factor list of n in increasing order, as display text: "1, 2, 3, 6". */
function factorList(n: number): string {
  const fs: number[] = [];
  for (let k = 1; k <= n; k++) if (n % k === 0) fs.push(k);
  return fs.join(", ");
}

/** First `count` multiples of n, as display text: "4, 8, 12". */
function multipleList(n: number, count: number): string {
  return Array.from({ length: count }, (_, i) => n * (i + 1)).join(", ");
}

// ── Lesson: GCF & LCM ────────────────────────────────────────────────────────

/** A pair of whole numbers whose GCF is more than 1 and less than both. */
function gcfPair(rng: RNG, maxValue: number): [number, number] {
  for (let attempt = 0; attempt < 40; attempt++) {
    const g = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 12]);
    const m1 = randInt(rng, 2, Math.max(2, Math.floor(maxValue / g)));
    const m2 = randInt(rng, 2, Math.max(2, Math.floor(maxValue / g)));
    if (m1 === m2 || gcd(m1, m2) !== 1) continue;
    const a = g * m1;
    const b = g * m2;
    if (a > maxValue || b > maxValue) continue;
    return a < b ? [a, b] : [b, a];
  }
  return [12, 18];
}

function makeGCF6(rng: RNG): Grade6Problem {
  const [a, b] = gcfPair(rng, 48);
  const g = gcd(a, b);
  return build(
    "GCFAndLCM",
    `Find the greatest common factor (GCF) of ${a} and ${b}.`,
    "the GCF",
    g,
    [
      {
        instruction: `List the factors of each number. Factors of ${a}: ${factorList(a)}. Factors of ${b}: ${factorList(b)}.`,
        blanks: [{ label: "common factors", answer: factorList(g) }],
      },
      {
        instruction: "The greatest factor on both lists is the GCF.",
        blanks: [{ label: "GCF =", answer: String(g) }],
      },
    ],
    { a, b, kind: "gcf" }
  );
}

function makeLCM6(rng: RNG): Grade6Problem {
  let a = 4, b = 6;
  for (let attempt = 0; attempt < 40; attempt++) {
    a = randInt(rng, 2, 12);
    b = randInt(rng, 3, 15);
    const l = (a * b) / gcd(a, b);
    if (a !== b && l !== a && l !== b && l <= 60 && l / a <= 10) break;
  }
  if (a > b) [a, b] = [b, a];
  const l = (a * b) / gcd(a, b);
  return build(
    "GCFAndLCM",
    `Find the least common multiple (LCM) of ${a} and ${b}.`,
    "the LCM",
    l,
    [
      {
        instruction: `List multiples of each number. Multiples of ${a}: ${multipleList(a, l / a)}, ... Multiples of ${b}: ${multipleList(b, l / b)}, ...`,
        blanks: [{ label: "first common multiple", answer: String(l) }],
      },
      {
        instruction: "The smallest multiple on both lists is the LCM.",
        blanks: [{ label: "LCM =", answer: String(l) }],
      },
    ],
    { a, b, kind: "lcm" }
  );
}

/** Prime factorization as text with exponents: 72 -> "2³ × 3²". */
function primeFactorText(n: number): string {
  const sup = ["⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹"];
  const parts: string[] = [];
  let m = n;
  for (let p = 2; p <= m; p++) {
    let e = 0;
    while (m % p === 0) {
      m /= p;
      e++;
    }
    if (e > 0) parts.push(e === 1 ? String(p) : `${p}${sup[e]}`);
  }
  return parts.join(" × ");
}

function makeGCFLCMPrime6(rng: RNG): Grade6Problem {
  let [a, b] = gcfPair(rng, 96);
  for (let attempt = 0; attempt < 20 && (a * b) / gcd(a, b) > 360; attempt++) [a, b] = gcfPair(rng, 96);
  const g = gcd(a, b);
  const l = (a * b) / g;
  const ans = `GCF = ${g}, LCM = ${l}`;
  return build(
    "GCFAndLCM",
    `Use prime factorization to find the GCF and the LCM of ${a} and ${b}.`,
    "the GCF and the LCM",
    ans,
    [
      {
        instruction: `Write each number as a product of primes: ${a} = ${primeFactorText(a)} and ${b} = ${primeFactorText(b)}.`,
        blanks: [{ label: "shared primes", answer: primeFactorText(g) }],
      },
      {
        instruction: "Multiply the shared prime factors to get the GCF.",
        blanks: [{ label: "GCF =", answer: String(g) }],
      },
      {
        instruction: `LCM = (${a} × ${b}) ÷ GCF = ${a * b} ÷ ${g}.`,
        blanks: [{ label: "LCM =", answer: String(l) }],
      },
    ],
    { a, b, kind: "both" }
  );
}

function makeGCFWord6(rng: RNG): Grade6Problem {
  const [a, b] = gcfPair(rng, 60);
  const g = gcd(a, b);
  const ctx = pick(rng, [
    { x: "pencils", y: "erasers", kit: "supply kits" },
    { x: "apples", y: "oranges", kit: "fruit baskets" },
    { x: "red beads", y: "blue beads", kit: "bracelet kits" },
    { x: "boys", y: "girls", kit: "teams" },
  ]);
  const prompt =
    ctx.kit === "teams"
      ? `A coach has ${a} ${ctx.x} and ${b} ${ctx.y}. Every team must have the same number of ${ctx.x} and the same number of ${ctx.y}, with no one left out. What is the greatest number of teams the coach can make?`
      : `Maria has ${a} ${ctx.x} and ${b} ${ctx.y}. She wants to make identical ${ctx.kit} with nothing left over. What is the greatest number of ${ctx.kit} she can make?`;
  return build(
    "GCFAndLCM",
    prompt,
    `the greatest number of ${ctx.kit}`,
    g,
    [
      {
        instruction: `Equal groups with nothing left over means the number of groups must divide both ${a} and ${b}. The greatest such number is the GCF.`,
        blanks: [{ label: "GCF of " + a + " and " + b, answer: String(g) }],
      },
      {
        instruction: `Check: each group gets ${a / g} ${ctx.x} and ${b / g} ${ctx.y}.`,
        blanks: [{ label: "answer", answer: String(g) }],
      },
    ],
    { a, b, kind: "gcf-word" }
  );
}

function makeLCMWord6(rng: RNG): Grade6Problem {
  const ctx = pick(rng, [
    { kind: "packs" as const },
    { kind: "buses" as const },
    { kind: "lights" as const },
  ]);
  let a = 6, b = 8;
  for (let attempt = 0; attempt < 40; attempt++) {
    a = randInt(rng, 4, 12);
    b = randInt(rng, 5, 15);
    const l = (a * b) / gcd(a, b);
    if (a !== b && gcd(a, b) > 1 && l !== a && l !== b && l <= 72) break;
  }
  if (a > b) [a, b] = [b, a];
  const l = (a * b) / gcd(a, b);
  const prompt =
    ctx.kind === "packs"
      ? `Hot dogs come in packs of ${a} and buns come in packs of ${b}. What is the smallest number of hot dogs you can buy to have the same number of hot dogs and buns?`
      : ctx.kind === "buses"
        ? `One bus leaves the station every ${a} minutes and another leaves every ${b} minutes. They both leave at 8:00. In how many minutes will they next leave at the same time?`
        : `One light blinks every ${a} seconds and another blinks every ${b} seconds. They blink together now. In how many seconds will they next blink together?`;
  return build(
    "GCFAndLCM",
    prompt,
    "the smallest common amount",
    l,
    [
      {
        instruction: `The answer must be a multiple of both ${a} and ${b}, and the smallest one. That is the LCM.`,
        blanks: [{ label: "LCM of " + a + " and " + b, answer: String(l) }],
      },
      {
        instruction: `Check: ${l} ÷ ${a} = ${l / a} and ${l} ÷ ${b} = ${l / b}.`,
        blanks: [{ label: "answer", answer: String(l) }],
      },
    ],
    { a, b, kind: "lcm-word", context: ctx.kind }
  );
}

// ── Lesson: Adding & Subtracting Fractions and Mixed Numbers ─────────────────

const FRAC_DENS = [2, 3, 4, 5, 6, 8, 10, 12];

/** Two different denominators whose LCD is at most 24. */
function unlikeDens(rng: RNG): [number, number] {
  for (let attempt = 0; attempt < 40; attempt++) {
    const d1 = pick(rng, FRAC_DENS);
    const d2 = pick(rng, FRAC_DENS);
    if (d1 !== d2 && (d1 * d2) / gcd(d1, d2) <= 24) return [d1, d2];
  }
  return [4, 6];
}

/** A fraction in lowest terms with denominator d (numerator 1..d-1, coprime). */
function properWithDen(rng: RNG, d: number): number {
  const ns: number[] = [];
  for (let n = 1; n < d; n++) if (gcd(n, d) === 1) ns.push(n);
  return pick(rng, ns);
}

/** Display text for whole + n/d (whole may be 0). */
function mixedText(whole: number, n: number, d: number): string {
  return whole === 0 ? `${n}/${d}` : `${whole} ${n}/${d}`;
}

function makeAddSubUnlike6(rng: RNG): Grade6Problem {
  const [d1, d2] = unlikeDens(rng);
  const n1 = properWithDen(rng, d1);
  const n2 = properWithDen(rng, d2);
  let f1 = makeFrac(n1, d1);
  let f2 = makeFrac(n2, d2);
  const isAdd = rng() < 0.5;
  if (!isAdd && f1.n * f2.d < f2.n * f1.d) [f1, f2] = [f2, f1];
  if (!isAdd && f1.n * f2.d === f2.n * f1.d) return makeAddSubUnlike6(rng);
  const lcd = (f1.d * f2.d) / gcd(f1.d, f2.d);
  const e1 = (f1.n * lcd) / f1.d;
  const e2 = (f2.n * lcd) / f2.d;
  const result = isAdd ? fracAdd(f1, f2) : fracSub(f1, f2);
  const ans = fracToMixed(result);
  return build(
    "AddSubtractFractionsMixed",
    `${isAdd ? "Add" : "Subtract"}: ${fracToString(f1)} ${isAdd ? "+" : "−"} ${fracToString(f2)}. Write the answer in simplest form.`,
    isAdd ? "the sum" : "the difference",
    ans,
    [
      {
        instruction: `Find the least common denominator of ${f1.d} and ${f2.d}.`,
        blanks: [{ label: "LCD =", answer: String(lcd) }],
      },
      {
        instruction: `Rewrite both fractions: ${fracToString(f1)} = ${e1}/${lcd} and ${fracToString(f2)} = ${e2}/${lcd}. ${isAdd ? "Add" : "Subtract"} the numerators.`,
        blanks: [{ label: isAdd ? "sum" : "difference", answer: `${isAdd ? e1 + e2 : e1 - e2}/${lcd}` }],
      },
      {
        instruction: "Simplify, and write a fraction greater than 1 as a mixed number.",
        blanks: [{ label: "answer", answer: ans }],
      },
    ],
    { w1: 0, n1: f1.n, d1: f1.d, w2: 0, n2: f2.n, d2: f2.d, op: isAdd ? "add" : "sub", kind: "frac" }
  );
}

interface MixedPair {
  w1: number; n1: number; d1: number;
  w2: number; n2: number; d2: number;
}

function mixedPair(rng: RNG, subtract: boolean): MixedPair {
  for (let attempt = 0; attempt < 40; attempt++) {
    const [d1, d2] = rng() < 0.3 ? (() => { const d = pick(rng, FRAC_DENS); return [d, d] as [number, number]; })() : unlikeDens(rng);
    const n1 = properWithDen(rng, d1);
    const n2 = properWithDen(rng, d2);
    const w1 = randInt(rng, subtract ? 3 : 1, subtract ? 9 : 6);
    const w2 = randInt(rng, 1, subtract ? w1 - 1 : 6);
    if (subtract && w1 <= w2) continue;
    if (d1 === d2 && n1 === n2) continue;
    return { w1, n1, d1, w2, n2, d2 };
  }
  return { w1: 5, n1: 1, d1: 4, w2: 2, n2: 2, d2: 3 };
}

function makeMixedAddSub6(rng: RNG, op: "add" | "sub"): Grade6Problem {
  const m = mixedPair(rng, op === "sub");
  const a = makeFrac(m.w1 * m.d1 + m.n1, m.d1);
  const b = makeFrac(m.w2 * m.d2 + m.n2, m.d2);
  const result = op === "add" ? fracAdd(a, b) : fracSub(a, b);
  const ans = fracToMixed(result);
  const lcd = (m.d1 * m.d2) / gcd(m.d1, m.d2);
  const e1 = (m.n1 * lcd) / m.d1;
  const e2 = (m.n2 * lcd) / m.d2;
  const t1 = mixedText(m.w1, m.n1, m.d1);
  const t2 = mixedText(m.w2, m.n2, m.d2);
  const regroup = op === "sub" && e1 < e2;
  const steps: Grade6Problem["steps"] = [
    {
      instruction: `Rewrite the fraction parts with the common denominator ${lcd}: ${mixedText(m.w1, e1, lcd)} ${op === "add" ? "+" : "−"} ${mixedText(m.w2, e2, lcd)}.`,
      blanks: [{ label: "LCD =", answer: String(lcd) }],
    },
  ];
  if (regroup) {
    steps.push({
      instruction: `${e1}/${lcd} is less than ${e2}/${lcd}, so regroup: ${mixedText(m.w1, e1, lcd)} = ${m.w1 - 1} ${e1 + lcd}/${lcd}.`,
      blanks: [{ label: "regrouped", answer: `${m.w1 - 1} ${e1 + lcd}/${lcd}` }],
    });
  }
  steps.push({
    instruction:
      op === "add"
        ? "Add the whole numbers, add the fractions, then simplify (rename an improper fraction part)."
        : "Subtract the whole numbers, subtract the fractions, then simplify.",
    blanks: [{ label: "answer", answer: ans }],
  });
  return build(
    "AddSubtractFractionsMixed",
    `${op === "add" ? "Add" : "Subtract"}: ${t1} ${op === "add" ? "+" : "−"} ${t2}. Write the answer as a mixed number in simplest form.`,
    op === "add" ? "the sum" : "the difference",
    ans,
    steps,
    { ...m, op, kind: "mixed" }
  );
}

function makeMixedWord6(rng: RNG): Grade6Problem {
  const ctx = pick(rng, ["rope", "hike", "recipe", "board"] as const);
  const op: "add" | "sub" = ctx === "rope" || ctx === "board" ? "sub" : "add";
  const m = mixedPair(rng, op === "sub");
  const a = makeFrac(m.w1 * m.d1 + m.n1, m.d1);
  const b = makeFrac(m.w2 * m.d2 + m.n2, m.d2);
  const ans = fracToMixed(op === "add" ? fracAdd(a, b) : fracSub(a, b));
  const t1 = mixedText(m.w1, m.n1, m.d1);
  const t2 = mixedText(m.w2, m.n2, m.d2);
  const prompt =
    ctx === "rope"
      ? `A rope is ${t1} feet long. Jamal cuts off ${t2} feet. How many feet of rope are left?`
      : ctx === "board"
        ? `A board is ${t1} feet long. A carpenter saws off a piece that is ${t2} feet long. How long is the rest of the board?`
        : ctx === "hike"
          ? `Lena hiked ${t1} miles in the morning and ${t2} miles in the afternoon. How many miles did she hike in all?`
          : `A recipe uses ${t1} cups of flour for the bread and ${t2} cups of flour for the rolls. How many cups of flour does it use in all?`;
  const unit = ctx === "hike" ? "miles" : ctx === "recipe" ? "cups" : "feet";
  return build(
    "AddSubtractFractionsMixed",
    prompt,
    op === "add" ? "the total" : "the amount left",
    `${ans} ${unit}`,
    [
      {
        instruction: `Write the operation: ${t1} ${op === "add" ? "+" : "−"} ${t2}.`,
        blanks: [{ label: "operation", answer: op === "add" ? "addition" : "subtraction" }],
      },
      {
        instruction: "Use a common denominator, then simplify the result.",
        blanks: [{ label: "answer", answer: `${ans} ${unit}` }],
      },
    ],
    { ...m, op, kind: "mixed-word", unit },
    null,
    unit
  );
}

// ── Lesson: Percent Problems ─────────────────────────────────────────────────

/** Percent/whole pairs where the part is a whole number. */
function percentTriple(rng: RNG): { pct: number; whole: number; part: number } {
  for (let attempt = 0; attempt < 60; attempt++) {
    const pct = pick(rng, [5, 10, 15, 20, 25, 30, 40, 45, 60, 75, 80, 90]);
    const whole = pick(rng, [20, 40, 60, 80, 120, 140, 160, 200, 240, 300, 400]);
    const part = (pct * whole) / 100;
    if (Number.isInteger(part)) return { pct, whole, part };
  }
  return { pct: 25, whole: 80, part: 20 };
}

function makePercentPart6(rng: RNG): Grade6Problem {
  const { pct, whole, part } = percentTriple(rng);
  return build(
    "PercentProblems6",
    `What is ${pct}% of ${whole}?`,
    "the part",
    part,
    [
      {
        instruction: `Write the percent as a decimal: ${pct}% = ${fmt(pct / 100)}.`,
        blanks: [{ label: "decimal", answer: fmt(pct / 100) }],
      },
      {
        instruction: `Part = percent × whole = ${fmt(pct / 100)} × ${whole}.`,
        blanks: [{ label: "part =", answer: String(part) }],
      },
    ],
    { pct, whole, part, kind: "part" }
  );
}

function makePercentWhole6(rng: RNG): Grade6Problem {
  const { pct, whole, part } = percentTriple(rng);
  return build(
    "PercentProblems6",
    `${part} is ${pct}% of what number?`,
    "the whole",
    whole,
    [
      {
        instruction: `Write a proportion: ${part}/w = ${pct}/100.`,
        blanks: [{ label: "cross products", answer: `${pct}w = ${part * 100}` }],
      },
      {
        instruction: `Divide both sides by ${pct}.`,
        blanks: [{ label: "w =", answer: String(whole) }],
      },
    ],
    { pct, whole, part, kind: "whole" }
  );
}

function makePercentFind6(rng: RNG): Grade6Problem {
  const { pct, whole, part } = percentTriple(rng);
  return build(
    "PercentProblems6",
    `${part} is what percent of ${whole}?`,
    "the percent",
    `${pct}%`,
    [
      {
        instruction: `Write the part over the whole: ${part}/${whole}.`,
        blanks: [{ label: "simplified", answer: fracToString(makeFrac(part, whole)) }],
      },
      {
        instruction: "Rewrite as an equivalent fraction out of 100, or divide and multiply by 100.",
        blanks: [{ label: "percent", answer: `${pct}%` }],
      },
    ],
    { pct, whole, part, kind: "percent" }
  );
}

function makePercentWord6(rng: RNG): Grade6Problem {
  const { pct, whole, part } = percentTriple(rng);
  const kind = pick(rng, ["part", "whole", "percent"] as const);
  let prompt: string;
  let answer: number | string;
  let find: string;
  if (kind === "part") {
    prompt = pick(rng, [
      `A school has ${whole} students. ${pct}% of them walk to school. How many students walk to school?`,
      `A store has ${whole} T-shirts. ${pct}% of them are on sale. How many T-shirts are on sale?`,
    ]);
    answer = part;
    find = "the part";
  } else if (kind === "whole") {
    prompt = pick(rng, [
      `Devon has saved $${part}. That is ${pct}% of the cost of a new bike. How much does the bike cost?`,
      `${part} students chose soccer in a survey. That was ${pct}% of the students surveyed. How many students were surveyed?`,
    ]);
    answer = prompt.startsWith("Devon") ? `$${whole}` : whole;
    find = "the whole";
  } else {
    prompt = pick(rng, [
      `A basketball player made ${part} of ${whole} free throws this season. What percent of the free throws did she make?`,
      `A garden has ${whole} plants. ${part} of them are tomato plants. What percent of the plants are tomato plants?`,
    ]);
    answer = `${pct}%`;
    find = "the percent";
  }
  return build(
    "PercentProblems6",
    prompt,
    find,
    answer,
    [
      {
        instruction:
          kind === "part"
            ? `You know the whole (${whole}) and the percent (${pct}%). Find the part: ${fmt(pct / 100)} × ${whole}.`
            : kind === "whole"
              ? `You know the part (${part}) and the percent (${pct}%). Solve ${part}/w = ${pct}/100.`
              : `You know the part (${part}) and the whole (${whole}). Write ${part}/${whole} as a percent.`,
        blanks: [{ label: "answer", answer: String(answer) }],
      },
    ],
    { pct, whole, part, kind: `${kind}-word`, money: typeof answer === "string" && answer.startsWith("$") ? 1 : 0 }
  );
}

const MAKERS: MakerEntry[] = [
  // T1 · Numbers & Operations
  { tier: 1, subtype: "MultiplyingDividingFractions", make: makeFractionTimesWhole },
  { tier: 2, subtype: "MultiplyingDividingFractions", make: makeFractionAddSub },
  { tier: 2, subtype: "MultiplyingDividingFractions", make: makeFractionMulDiv },
  { tier: 3, subtype: "MultiplyingDividingFractions", make: makeFDPWord },
  { tier: 1, subtype: "DecimalFluency", make: makeDecimalAddSub },
  { tier: 2, subtype: "DecimalFluency", make: makeDecimalMulDiv },
  { tier: 3, subtype: "DecimalFluency", make: makeDecimalWord },
  { tier: 1, subtype: "FDPConversions", make: makeFracToDecimal },
  { tier: 1, subtype: "FDPConversions", make: makeDecimalToPercent },
  { tier: 1, subtype: "FDPConversions", make: makePercentToFraction },
  { tier: 2, subtype: "FDPConversions", make: makeFractionToPercent },
  // T2 · Integers & Rational Numbers
  { tier: 1, subtype: "ComparingOrderingIntegers", make: makeCompareIntegers },
  { tier: 1, subtype: "ComparingOrderingIntegers", make: makeOrderIntegers },
  { tier: 1, subtype: "AddingSubtractingIntegers", make: makeAddSubtractIntegers },
  { tier: 1, subtype: "MultiplyingDividingIntegers", make: makeMulDivIntegers },
  { tier: 1, subtype: "IntegerWordAddSubtract", make: makeWordTemperature },
  { tier: 1, subtype: "IntegerWordAddSubtract", make: makeWordElevation },
  { tier: 2, subtype: "IntegerWordAddSubtract", make: makeWordMoney },
  { tier: 2, subtype: "IntegerWordAddSubtract", make: makeWordScore },
  { tier: 1, subtype: "IntegerWordMultiplyDivide", make: makeWordRepeatedChange },
  { tier: 1, subtype: "IntegerWordMultiplyDivide", make: makeWordEqualShares },
  // T3 · Expressions, Equations & Relationships
  { tier: 1, subtype: "Exponents", make: makePowerEvaluate },
  { tier: 1, subtype: "Exponents", make: makePowerIdentify },
  { tier: 2, subtype: "Exponents", make: makePowerRepeated },
  { tier: 1, subtype: "PrimeFactorization", make: makePrimeFactorization },
  { tier: 2, subtype: "PrimeFactorization", make: makePrimeFactorizationExponents },
  { tier: 1, subtype: "OrderOfOperations", make: makeOOOBasic },
  { tier: 2, subtype: "OrderOfOperations", make: makeOOOPowers },
  { tier: 2, subtype: "OrderOfOperations", make: makeOOOParens },
  { tier: 3, subtype: "OrderOfOperations", make: makeOOONegativeSquares },
  { tier: 3, subtype: "OrderOfOperations", make: makeOOOCompare },
  { tier: 2, subtype: "OrderOfOperations", make: makeOOOChain },
  { tier: 3, subtype: "OrderOfOperations", make: makeOOONegativeParenChain },
  { tier: 1, subtype: "PartsOfExpression", make: makeIdentifyAlgebraic },
  { tier: 1, subtype: "PartsOfExpression", make: makeIdentifyFactors },
  { tier: 2, subtype: "PartsOfExpression", make: makeProductOfTwoTerms },
  { tier: 2, subtype: "PartsOfExpression", make: makeVariableQuantity },
  { tier: 1, subtype: "WritingExpressions", make: makeTranslatePhrase },
  { tier: 2, subtype: "WritingExpressions", make: makeExpressionWord },
  { tier: 2, subtype: "WritingExpressions", make: makeExpressionTwoVar },
  { tier: 2, subtype: "WritingExpressions", make: makeExpressionDivision },
  { tier: 2, subtype: "WritingExpressions", make: makeBarModelTransfer },
  { tier: 2, subtype: "WritingExpressions", make: makeBarModelGroups },
  { tier: 2, subtype: "WritingExpressions", make: makeComplementExpression },
  { tier: 2, subtype: "WritingExpressions", make: makeBarModelJoin },
  { tier: 3, subtype: "WritingExpressions", make: makeWriteThenEvaluate },
  { tier: 3, subtype: "WritingExpressions", make: makeTwoRateCompare },
  { tier: 1, subtype: "VariablesAndExpressions", make: makeEvaluate },
  { tier: 2, subtype: "VariablesAndExpressions", make: makeEvaluateTwoVar },
  { tier: 2, subtype: "VariablesAndExpressions", make: makeEvaluateDivision },
  { tier: 1, subtype: "EquivalentExpressions", make: makeCombineLikeTerms },
  { tier: 2, subtype: "EquivalentExpressions", make: makeDistributiveExpand },
  { tier: 1, subtype: "PropertiesOfOperations", make: makeIdentifyProperty },
  { tier: 1, subtype: "PropertiesOfOperations", make: makeRewriteWithProperty },
  { tier: 1, subtype: "PropertiesOfOperations", make: makeIdentityWhy },
  { tier: 1, subtype: "PropertiesOfOperations", make: makeIdentityApply },
  { tier: 1, subtype: "PropertiesOfOperations", make: makeIdentityBlank },
  { tier: 2, subtype: "PropertiesOfOperations", make: makePropertyDistributiveExpand },
  { tier: 2, subtype: "PropertiesOfOperations", make: makePropertyDistributiveEval },
  { tier: 2, subtype: "PropertiesOfOperations", make: makePropertyCheck },
  { tier: 2, subtype: "PropertiesOfOperations", make: makeIdentityAssocPair },
  { tier: 2, subtype: "PropertiesOfOperations", make: makeEvaluateWithProperties },
  { tier: 2, subtype: "PropertiesOfOperations", make: makeEvaluateContext },
  { tier: 2, subtype: "PropertiesOfOperations", make: makeContextModelAdd },
  { tier: 2, subtype: "PropertiesOfOperations", make: makeContextCommEval },
  { tier: 2, subtype: "PropertiesOfOperations", make: makeContextDistributiveWrite },
  { tier: 3, subtype: "PropertiesOfOperations", make: makePropertyDistributiveFactor },
  { tier: 3, subtype: "PropertiesOfOperations", make: makePropertyMentalMath },
  { tier: 3, subtype: "PropertiesOfOperations", make: makeContextAssoc },
  { tier: 3, subtype: "PropertiesOfOperations", make: makeContextDistributiveModel },
  { tier: 3, subtype: "PropertiesOfOperations", make: makeContextDistributiveTotal },
  { tier: 1, subtype: "EquationsAndInequalities", make: makeAddEquation },
  { tier: 1, subtype: "EquationsAndInequalities", make: makeMulEquation },
  { tier: 2, subtype: "EquationsAndInequalities", make: makeSubDivEquation },
  { tier: 2, subtype: "EquationsAndInequalities", make: makeNegEquation },
  { tier: 2, subtype: "EquationsAndInequalities", make: makeOneStepInequality },
  { tier: 1, subtype: "EquationsAndInequalities", make: makeReadGraph },
  { tier: 1, subtype: "EquationsAndInequalities", make: makeGraphIt },
  { tier: 2, subtype: "EquationsAndInequalities", make: makeSolveThenGraph },
  { tier: 2, subtype: "EquationsAndInequalities", make: makeGraphWords },
  { tier: 3, subtype: "EquationsAndInequalities", make: makeEquationWord },
  { tier: 1, subtype: "TwoVariableRelationships", make: makeTwoVarSimple },
  { tier: 2, subtype: "TwoVariableRelationships", make: makeTwoVarEvaluate },
  { tier: 3, subtype: "TwoVariableRelationships", make: makeTwoVarWord },
  // T4 · Proportionality
  { tier: 1, subtype: "RatiosAndRates", make: makeSimplifyRatio },
  { tier: 1, subtype: "RatiosAndRates", make: makeEquivalentRatio },
  { tier: 2, subtype: "RatiosAndRates", make: makeUnitRate },
  { tier: 1, subtype: "RatioReasoning", make: makeRatioScale },
  { tier: 2, subtype: "RatioReasoning", make: makePercentOfNumber },
  { tier: 3, subtype: "RatioReasoning", make: makeRateWord },
  // T5 · Geometry
  { tier: 1, subtype: "AreaOfPolygons", make: makeAreaParallelogram },
  { tier: 1, subtype: "AreaOfPolygons", make: makeAreaTriangle },
  { tier: 2, subtype: "AreaOfPolygons", make: makeAreaTrapezoid },
  { tier: 3, subtype: "AreaOfPolygons", make: makeAreaMissingSide },
  { tier: 1, subtype: "VolumeAndSurfaceArea", make: makeVolumePrism },
  { tier: 2, subtype: "VolumeAndSurfaceArea", make: makeSurfaceAreaPrism },
  { tier: 3, subtype: "VolumeAndSurfaceArea", make: makeVolumeWord6 },
  { tier: 1, subtype: "TriangleProperties", make: makeTriangleAngleSum6 },
  { tier: 1, subtype: "TriangleProperties", make: makeRightTriangleAngle },
  { tier: 2, subtype: "TriangleProperties", make: makeTriangleInequality },
  { tier: 3, subtype: "TriangleProperties", make: makeTriangleWord6 },
  // T6 · Measurement & Data
  { tier: 1, subtype: "DataDisplays", make: makeDataTotal },
  { tier: 2, subtype: "DataDisplays", make: makeDataCompare },
  { tier: 1, subtype: "MeasuresOfCenterAndVariation", make: makeMean },
  { tier: 1, subtype: "MeasuresOfCenterAndVariation", make: makeMode },
  { tier: 2, subtype: "MeasuresOfCenterAndVariation", make: makeMedian },
  { tier: 2, subtype: "MeasuresOfCenterAndVariation", make: makeRange },
  { tier: 3, subtype: "MeasuresOfCenterAndVariation", make: makeStatsWord },
  { tier: 3, subtype: "MeasuresOfCenterAndVariation", make: makeIQR },
  // T7 · Personal Financial Literacy
  { tier: 1, subtype: "BankingAndCredit", make: makeCreditInterest },
  { tier: 2, subtype: "BankingAndCredit", make: makeCheckRegister },
  { tier: 1, subtype: "CollegeAndSalaries", make: makeWeeklyPay },
  { tier: 2, subtype: "CollegeAndSalaries", make: makeAnnualSalary },
  { tier: 3, subtype: "CollegeAndSalaries", make: makeCollegeCompare },
  // T8 · TEKS Extensions
  { tier: 1, subtype: "CoordinateGraphing6", make: makeIdentifyPoint6 },
  { tier: 1, subtype: "CoordinateGraphing6", make: makeQuadrantAxis6 },
  { tier: 2, subtype: "CoordinateGraphing6", make: makeGridDistance6 },
  { tier: 3, subtype: "CoordinateGraphing6", make: makeReflectPoint6 },
  { tier: 1, subtype: "UnitConversion6", make: makeConvertMultiply },
  { tier: 2, subtype: "UnitConversion6", make: makeConvertDivide },
  { tier: 3, subtype: "UnitConversion6", make: makeConvertChain },
  { tier: 1, subtype: "NumberSets6", make: makeClassifySet6 },
  { tier: 1, subtype: "NumberSets6", make: makeOpposite6 },
  { tier: 2, subtype: "NumberSets6", make: makeAbsoluteValue6 },
  { tier: 3, subtype: "NumberSets6", make: makeCompareAbs6 },
  { tier: 1, subtype: "FractionMultiplyEffect", make: makePredictSize6 },
  { tier: 2, subtype: "FractionMultiplyEffect", make: makePredictCompute6 },
  { tier: 3, subtype: "FractionMultiplyEffect", make: makePredictWord6 },
  { tier: 1, subtype: "BenchmarkPercents", make: makeBenchmarkOf6 },
  { tier: 2, subtype: "BenchmarkPercents", make: makeBenchmarkCombo6 },
  { tier: 3, subtype: "BenchmarkPercents", make: makeBenchmarkEstimate6 },
  { tier: 1, subtype: "CategoricalData6", make: makeRelativeFrequency6 },
  { tier: 2, subtype: "CategoricalData6", make: makeCountFromPercent6 },
  { tier: 3, subtype: "CategoricalData6", make: makeCompareCategories6 },
  { tier: 1, subtype: "WriteProblem6", make: makeMatchAddSub6 },
  { tier: 2, subtype: "WriteProblem6", make: makeMatchAllOps6 },
  { tier: 3, subtype: "WriteProblem6", make: makeWriteEquationOneStep6 },
  // T9 · Number sense gaps
  { tier: 1, subtype: "GCFAndLCM", make: makeGCF6 },
  { tier: 1, subtype: "GCFAndLCM", make: makeLCM6 },
  { tier: 2, subtype: "GCFAndLCM", make: makeGCFLCMPrime6 },
  { tier: 3, subtype: "GCFAndLCM", make: makeGCFWord6 },
  { tier: 3, subtype: "GCFAndLCM", make: makeLCMWord6 },
  { tier: 1, subtype: "AddSubtractFractionsMixed", make: makeAddSubUnlike6 },
  { tier: 2, subtype: "AddSubtractFractionsMixed", make: (rng) => makeMixedAddSub6(rng, "add") },
  { tier: 2, subtype: "AddSubtractFractionsMixed", make: (rng) => makeMixedAddSub6(rng, "sub") },
  { tier: 3, subtype: "AddSubtractFractionsMixed", make: makeMixedWord6 },
  { tier: 1, subtype: "PercentProblems6", make: makePercentPart6 },
  { tier: 2, subtype: "PercentProblems6", make: makePercentWhole6 },
  { tier: 2, subtype: "PercentProblems6", make: makePercentFind6 },
  { tier: 3, subtype: "PercentProblems6", make: makePercentWord6 },
];

/** Makers unlocked at the given difficulty tier (cumulative). */
export function grade6MakersFor(difficulty: Grade6Difficulty): Maker[] {
  return MAKERS.filter((m) => m.tier <= difficulty).map((m) => m.make);
}

export const GRADE6_SUBTYPES: Grade6Subtype[] = [
  "MultiplyingDividingFractions",
  "DecimalFluency",
  "FDPConversions",
  "ComparingOrderingIntegers",
  "AddingSubtractingIntegers",
  "MultiplyingDividingIntegers",
  "IntegerWordAddSubtract",
  "IntegerWordMultiplyDivide",
  "Exponents",
  "PrimeFactorization",
  "OrderOfOperations",
  "PartsOfExpression",
  "WritingExpressions",
  "VariablesAndExpressions",
  "EquivalentExpressions",
  "PropertiesOfOperations",
  "EquationsAndInequalities",
  "TwoVariableRelationships",
  "RatiosAndRates",
  "RatioReasoning",
  "AreaOfPolygons",
  "VolumeAndSurfaceArea",
  "TriangleProperties",
  "DataDisplays",
  "MeasuresOfCenterAndVariation",
  "BankingAndCredit",
  "CollegeAndSalaries",
  "CoordinateGraphing6",
  "UnitConversion6",
  "NumberSets6",
  "FractionMultiplyEffect",
  "BenchmarkPercents",
  "CategoricalData6",
  "WriteProblem6",
  "GCFAndLCM",
  "AddSubtractFractionsMixed",
  "PercentProblems6",
];

/**
 * Generate n Grade 6 problems using the provided RNG.
 * `subtypes` optionally restricts to certain lessons; `difficulty` filters tiers.
 */
export function generateGrade6Problems(
  rng: RNG,
  n: number,
  difficulty: Grade6Difficulty = 2,
  subtypes?: readonly Grade6Subtype[],
  wordProblems = false
): Grade6Problem[] {
  // Lesson-first, like the registry's filterAllowed: intersect the lesson's own
  // makers with the difficulty filter, falling back to the lesson's full list
  // (so a lesson never generates zero problems).
  const lessonPool =
    subtypes && subtypes.length > 0
      ? MAKERS.filter((m) => subtypes.includes(m.subtype))
      : MAKERS;
  const tierPool = lessonPool.filter((m) => m.tier <= difficulty);
  const finalPool = tierPool.length > 0 ? tierPool : lessonPool;
  return dedupeGenerate(() => {
    const entry = pick(rng, finalPool);
    const problem = entry.make(rng, wordProblems);
    problem.tier = entry.tier;
    return problem;
  }, n);
}
