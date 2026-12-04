// identify-lesson.ts
// Cases for src/lib/identifyLesson.ts: realistic lesson/test text in,
// expected catalog lesson in the top ranks out. Run: npx tsx tests/identify-lesson.ts

import { identifyLessons, extractStandardCodes } from "../src/lib/identifyLesson";

let failures = 0;
function expectTop(text: string, want: string, topN: number, label: string) {
  const got = identifyLessons(text, 5);
  const rank = got.findIndex((m) => m.entryId === want);
  const ok = rank >= 0 && rank < topN;
  if (!ok) failures++;
  console.log(
    `${ok ? "ok  " : "FAIL"} ${label}: want ${want} in top ${topN}, got [${got
      .map((m) => `${m.entryId}(${m.score})`)
      .join(", ")}]`
  );
}

// 1. Grade 6 inequalities page, with the TEKS codes printed on it (as the
// Pearson Topic 7 test prints them).
expectTop(
  `Lesson 7-5: Write and graph inequalities. Graph each inequality on a number
   line. Decide whether the circle is open or closed, and which direction the
   shading goes. x > 4, n <= 10, a number is at most 7. TEKS 6.9A 6.9B 6.10A`,
  "ms6-3-3-equations-inequalities",
  2,
  "inequalities with TEKS codes"
);

// 2. The same lesson with no codes at all: words alone must carry it.
expectTop(
  `Graph the inequality on a number line. Use an open circle for < and > and a
   closed circle for at least and at most. Shade the side of the number line
   that makes the inequality true. Write an inequality for the graph shown.`,
  "ms6-3-3-equations-inequalities",
  3,
  "inequalities, words only"
);

// 3. Factoring homework.
expectTop(
  `Factor completely. Each trinomial is the product of two binomials. Check
   your factoring by multiplying with FOIL. x^2 + 3x - 18, x^2 - x - 6,
   9x^2 - 9x + 2. Find two numbers that multiply to the constant term and add
   to the coefficient of x.`,
  "a1-7-4-factor-x2bxc",
  3,
  "factor trinomials"
);

// 4a. A pure solve-by-factoring page.
expectTop(
  `Solve each equation by factoring. Set each factor equal to zero and use the
   zero product property. Check both answers in the original equation.`,
  "a1-8-6-factoring-solve",
  3,
  "solve by factoring, pure"
);

// 4b. A mixed unit-test page (factoring + formula + discriminant on one
// page, the way real tests are built). Several lessons legitimately match;
// the engine's job is recall into the pick list the user confirms from, so
// every lesson the page covers must appear in the returned 8.
{
  const got = identifyLessons(
    `Solve each equation by factoring. Set each factor equal to zero and use
     the zero product property. Then solve using the quadratic formula and
     compute the discriminant to describe the nature of the solutions.`,
    8
  );
  const ids = got.map((m) => m.entryId);
  const want = ["a1-8-6-factoring-solve", "a1-8-9-formula-discriminant", "a2-5-8-quad-formula"];
  const ok = want.every((w) => ids.includes(w));
  if (!ok) failures++;
  console.log(
    `${ok ? "ok  " : "FAIL"} mixed quadratics page: all covered lessons in the 8, got [${got
      .map((m) => `${m.entryId}(${m.score})`)
      .join(", ")}]`
  );
}

// 5. Quadrilateral classification quiz.
expectTop(
  `Using only the markings, list every name the quadrilateral must have:
   parallelogram, rectangle, rhombus, square. The diagonals bisect each other.
   Tick marks show congruent sides. Explain which marks you used.`,
  "ch6-classify-quadrilaterals",
  3,
  "classify quadrilaterals"
);

// 6. Midsegments.
expectTop(
  `The segment joining the midpoints of two sides of a triangle is a
   midsegment. Find the length of the midsegment and the perimeter of the
   medial triangle formed by the three midsegments.`,
  "ch5-1-midsegments",
  3,
  "midsegments"
);

// 7. A page from a different lesson must not crown the inequalities lesson.
{
  const got = identifyLessons(
    `Find the slope of the line through the two points and write the equation
     in slope-intercept form. Graph the line and state the y-intercept.`,
    3
  );
  const bad = got.length > 0 && got[0].entryId === "ms6-3-3-equations-inequalities";
  if (bad) failures++;
  console.log(`${bad ? "FAIL" : "ok  "} slope page does not top-match inequalities: [${got.map((m) => m.entryId).join(", ")}]`);
}

// 8. Code extraction sanity.
{
  const codes = extractStandardCodes("TEKS 6.9A and G.6(E), also 6.EE.B.5 and A.10E");
  const want = ["6.9A", "G.6(E)", "6.EE.B.5", "A.10E"];
  const ok = want.every((w) => codes.includes(w));
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"} code extraction: [${codes.join(", ")}]`);
}

console.log(failures === 0 ? "\nidentify-lesson: all cases pass" : `\nidentify-lesson: ${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
