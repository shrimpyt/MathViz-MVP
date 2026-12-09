"use client";

// QuickStart.tsx
// The front door: two choices (Worksheet or Test), a few popular lessons,
// and one Generate button. Everything else lives in the wizard behind
// "All options". Below the main flow, an upload drop zone runs a dropped
// lesson through the identification engine (lib/identifyLesson): it
// proposes, the user confirms, and only confirmed lessons generate.
// (A search box used to sit at the top; Trystan cut it on Dec 8, 2026 so
// the page stays focused on making worksheets and tests.)

import { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Divider,
  TextField,
  Typography,
} from "@mui/material";
import { CURRICULUM_REGISTRY } from "../modules/CurriculumRegistry";
import { identifyLessons, type LessonMatch } from "../lib/identifyLesson";
import { extractPdfText } from "../lib/extractPdfText";
import type { DocumentType } from "../core/types";
import { color, radius } from "../core/tokens";

const POPULAR_IDS = [
  "ms6-3-3-equations-inequalities",
  "a1-7-4-factor-x2bxc",
  "a1-8-6-factoring-solve",
  "a2-5-8-quad-formula",
  "ch6-classify-quadrilaterals",
  "ch5-1-midsegments",
];

const byId = new Map(CURRICULUM_REGISTRY.map((e) => [e.id, e]));

function titleOf(id: string): string {
  const e = byId.get(id);
  return e ? e.title : id;
}
function topicOf(id: string): string {
  const e = byId.get(id);
  return e ? e.topicTitle : "";
}

export type QuickDocKind = Extract<DocumentType, "worksheet" | "test">;

const DOC_OPTIONS: { kind: QuickDocKind; label: string; blurb: string }[] = [
  {
    kind: "worksheet",
    label: "Worksheet",
    blurb: "Practice problems for classwork, homework, or extra reps.",
  },
  {
    kind: "test",
    label: "Test",
    blurb: "A scored assessment on the same lessons, ready to print.",
  },
];

export default function QuickStart({
  onGenerate,
  onAllOptions,
  isPro,
}: {
  onGenerate: (lessonIds: string[], perLessonCount: number, kind: QuickDocKind) => void;
  onAllOptions: () => void;
  isPro: boolean;
}) {
  const [docKind, setDocKind] = useState<QuickDocKind>("worksheet");
  const [selected, setSelected] = useState<string[]>([]);
  const [count, setCount] = useState(10);
  const [proposals, setProposals] = useState<LessonMatch[] | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const lessonsRef = useRef<HTMLElement>(null);
  const generateRef = useRef<HTMLDivElement>(null);
  const prevSelectedCount = useRef(0);

  // On a phone the Generate block appears below the fold when a lesson is
  // picked, which reads as "nothing happened". Bring it to the user the
  // moment the first lesson lands.
  useEffect(() => {
    if (selected.length > 0 && prevSelectedCount.current === 0) {
      generateRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
    prevSelectedCount.current = selected.length;
  }, [selected.length]);

  const addLesson = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev : [...prev, id]));
  const removeLesson = (id: string) =>
    setSelected((prev) => prev.filter((x) => x !== id));

  const runIdentify = (text: string, source: string) => {
    const found = identifyLessons(text, 5);
    if (found.length === 0) {
      setProposals(null);
      setUploadMsg(
        `We could not match any lesson from that ${source}. Pick one of the popular lessons above, or open All options to browse every lesson.`
      );
      return;
    }
    setProposals(found);
    setChecked(new Set(found.filter((m) => m.score >= 45).map((m) => m.entryId)));
    setUploadMsg(null);
  };

  const handleFile = async (file: File) => {
    setBusy(true);
    setUploadMsg(null);
    setProposals(null);
    try {
      if (file.type === "text/plain" || file.name.toLowerCase().endsWith(".txt")) {
        runIdentify(await file.text(), "file");
      } else {
        const text = await extractPdfText(await file.arrayBuffer());
        if (text.length < 40) {
          setUploadMsg(
            "That PDF has no readable text in it, which usually means it is a scan or a photo. Paste the lesson text instead, or pick from the popular lessons above."
          );
        } else {
          runIdentify(text, "PDF");
        }
      }
    } catch {
      setUploadMsg("We could not read that file. Try a different PDF, or paste the lesson text instead.");
    } finally {
      setBusy(false);
    }
  };

  const addCheckedProposals = () => {
    for (const id of checked) addLesson(id);
    setProposals(null);
    setUploadMsg(null);
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 720, mx: "auto", px: 2, py: { xs: 3, md: 5 } }}>
      <Typography component="h2" sx={{ fontSize: "1.5rem", fontWeight: 600, color: color.text, mb: 0.5 }}>
        Make a worksheet or a test
      </Typography>
      <Typography sx={{ color: color.textMuted, fontSize: "0.9375rem", mb: 3 }}>
        Pick what you are making, pick a lesson, and we will build it with an answer key that shows its work.
      </Typography>

      <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", mb: 4 }} role="group" aria-label="What are you making?">
        {DOC_OPTIONS.map((opt) => {
          const active = docKind === opt.kind;
          return (
            <Box
              key={opt.kind}
              component="button"
              type="button"
              onClick={() => {
                setDocKind(opt.kind);
                // Move him forward: bring the lesson picker into view so
                // the next step is on screen, not a scroll away.
                requestAnimationFrame(() =>
                  lessonsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                );
              }}
              aria-pressed={active}
              sx={{
                flex: "1 1 240px",
                textAlign: "left",
                cursor: "pointer",
                font: "inherit",
                color: "inherit",
                bgcolor: active ? (color.surfaceHover ?? "action.hover") : color.surface,
                border: `2px solid ${active ? color.accent : color.border}`,
                borderRadius: `${radius.xl}px`,
                p: 2.5,
              }}
            >
              <Typography sx={{ fontSize: "1.125rem", fontWeight: 700, color: color.text, mb: 0.5 }}>
                {opt.label}
              </Typography>
              <Typography sx={{ fontSize: "0.875rem", color: color.textMuted, lineHeight: 1.5 }}>
                {opt.blurb}
              </Typography>
            </Box>
          );
        })}
      </Box>

      <Typography ref={lessonsRef} sx={{ fontSize: "0.8125rem", color: color.textMuted, mb: 1, scrollMarginTop: 16 }}>
        Pick a lesson to start
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {POPULAR_IDS.filter((id) => byId.has(id)).map((id) => (
          <Chip
            key={id}
            label={titleOf(id)}
            onClick={() => addLesson(id)}
            variant={selected.includes(id) ? "filled" : "outlined"}
          />
        ))}
      </Box>

      <Divider sx={{ my: 4 }} />

      <Typography sx={{ fontSize: "1rem", fontWeight: 600, color: color.text, mb: 0.5 }}>
        Already have the lesson?
      </Typography>
      <Typography sx={{ color: color.textMuted, fontSize: "0.875rem", mb: 2 }}>
        Drop the worksheet, homework, or test as a PDF and we will identify the lesson and build matching practice.
      </Typography>
      <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center" }}>
        <Button variant="outlined" onClick={() => fileRef.current?.click()} disabled={busy}>
          {busy ? "Reading…" : "Drop a PDF"}
        </Button>
        <Button variant="text" onClick={() => setPasteOpen((v) => !v)}>
          or paste the lesson text
        </Button>
        {busy && <CircularProgress size={18} />}
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,.pdf,text/plain,.txt"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = "";
          }}
        />
      </Box>

      {pasteOpen && (
        <Box sx={{ mt: 2 }}>
          <TextField
            fullWidth
            multiline
            minRows={4}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder="Paste the problems or the lesson text here"
            inputProps={{ "aria-label": "Paste lesson text" }}
          />
          <Button
            sx={{ mt: 1 }}
            variant="outlined"
            disabled={pasteText.trim().length < 20}
            onClick={() => runIdentify(pasteText, "text")}
          >
            Find the lesson
          </Button>
        </Box>
      )}

      {uploadMsg && (
        <Typography sx={{ mt: 2, fontSize: "0.875rem", color: color.textMuted }}>{uploadMsg}</Typography>
      )}

      {proposals && (
        <Box sx={{ mt: 2, border: `1px solid ${color.border}`, borderRadius: `${radius.md}px`, p: 1.5 }}>
          <Typography sx={{ fontSize: "0.875rem", fontWeight: 600, color: color.text, mb: 1 }}>
            We think this is:
          </Typography>
          {proposals.map((m) => (
            <Box key={m.entryId} sx={{ display: "flex", alignItems: "flex-start", gap: 1, py: 0.5 }}>
              <Checkbox
                size="small"
                checked={checked.has(m.entryId)}
                onChange={(e) => {
                  setChecked((prev) => {
                    const next = new Set(prev);
                    if (e.target.checked) next.add(m.entryId);
                    else next.delete(m.entryId);
                    return next;
                  });
                }}
                inputProps={{ "aria-label": `Include ${titleOf(m.entryId)}` }}
              />
              <Box>
                <Typography sx={{ fontSize: "0.9375rem", color: color.text }}>{titleOf(m.entryId)}</Typography>
                <Typography sx={{ fontSize: "0.8125rem", color: color.textMuted }}>
                  {topicOf(m.entryId)}
                  {m.codes.length > 0 && ` · matched ${m.codes.join(", ")}`}
                  {m.terms.length > 0 && ` · ${m.terms.slice(0, 3).join(", ")}`}
                </Typography>
              </Box>
            </Box>
          ))}
          <Button sx={{ mt: 1 }} variant="contained" size="small" disabled={checked.size === 0} onClick={addCheckedProposals}>
            Add selected lessons
          </Button>
        </Box>
      )}

      <Box sx={{ mt: 5, textAlign: "center" }}>
        <Button variant="text" onClick={onAllOptions}>
          All options: document types, IEP accommodations, versions, and more
        </Button>
      </Box>

      {selected.length > 0 && (
        <Box
          ref={generateRef}
          sx={{
            // The action bar rides at the bottom of the screen once a
            // lesson is picked, so the Generate button is always in
            // reach instead of hiding below the fold.
            position: "sticky",
            bottom: 0,
            zIndex: 2,
            mt: 4,
            pt: 2,
            pb: 1,
            bgcolor: color.surface,
            borderTop: `1px solid ${color.border}`,
            scrollMarginBottom: 24,
          }}
        >
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
            {selected.map((id) => (
              <Chip key={id} label={titleOf(id)} onDelete={() => removeLesson(id)} />
            ))}
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Button size="small" variant="outlined" disabled={count <= 1} onClick={() => setCount(count - 1)} aria-label="Fewer problems">
                −
              </Button>
              <Typography sx={{ fontSize: "0.9375rem", minWidth: 110, textAlign: "center" }}>
                {count} problems each
              </Typography>
              <Button size="small" variant="outlined" disabled={count >= 25} onClick={() => setCount(count + 1)} aria-label="More problems">
                +
              </Button>
            </Box>
            <Button variant="contained" size="large" onClick={() => onGenerate(selected, count, docKind)}>
              Generate {docKind === "test" ? "test" : "worksheet"}
            </Button>
          </Box>
          <Typography sx={{ mt: 1.5, fontSize: "0.8125rem", color: color.textMuted }}>
            {isPro
              ? "Includes the answer key with worked solutions your students and parents can follow."
              : `Includes a printable ${docKind === "test" ? "test" : "worksheet"}. Pro adds the answer key with worked solutions.`}
          </Typography>
        </Box>
      )}
    </Box>
  );
}
