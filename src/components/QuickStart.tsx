"use client";

// QuickStart.tsx
// The front door: one search box, an upload drop zone, a few popular
// lessons, and one Generate button. Everything else lives in the wizard
// behind "All options". Search and upload both run through the lesson
// identification engine (lib/identifyLesson): it proposes, the user
// confirms, and only confirmed lessons generate.

import { useMemo, useRef, useState } from "react";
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

/** Search fallback when the matcher finds nothing: plain title substring. */
function substringSearch(query: string): LessonMatch[] {
  const q = query.toLowerCase();
  return CURRICULUM_REGISTRY.filter(
    (e) => !e.underConstruction && `${e.title} ${e.topicTitle}`.toLowerCase().includes(q)
  )
    .slice(0, 6)
    .map((e) => ({ entryId: e.id, title: e.title, score: 1, codes: [], terms: [] }));
}

export default function QuickStart({
  onGenerate,
  onAllOptions,
  isPro,
}: {
  onGenerate: (lessonIds: string[], perLessonCount: number) => void;
  onAllOptions: () => void;
  isPro: boolean;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [count, setCount] = useState(10);
  const [proposals, setProposals] = useState<LessonMatch[] | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const results = useMemo<LessonMatch[]>(() => {
    const q = query.trim();
    if (q.length < 3) return [];
    const found = identifyLessons(q, 6);
    return found.length > 0 ? found : substringSearch(q);
  }, [query]);

  const addLesson = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev : [...prev, id]));
  const removeLesson = (id: string) =>
    setSelected((prev) => prev.filter((x) => x !== id));

  const runIdentify = (text: string, source: string) => {
    const found = identifyLessons(text, 5);
    if (found.length === 0) {
      setProposals(null);
      setUploadMsg(
        `We could not match any lesson from that ${source}. Try the search box above, or open All options to browse every lesson.`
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
            "That PDF has no readable text in it, which usually means it is a scan or a photo. Paste the lesson text instead, or find the lesson with the search box above."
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

  const rowSx = {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
    width: "100%",
    textAlign: "left",
    justifyContent: "flex-start",
    py: 1,
    px: 1.5,
    borderRadius: `${radius.md}px`,
    "&:hover": { bgcolor: color.surfaceHover ?? "action.hover" },
  } as const;

  return (
    <Box sx={{ width: "100%", maxWidth: 720, mx: "auto", px: 2, py: { xs: 3, md: 5 } }}>
      <Typography component="h2" sx={{ fontSize: "1.5rem", fontWeight: 600, color: color.text, mb: 0.5 }}>
        What are you practicing?
      </Typography>
      <Typography sx={{ color: color.textMuted, fontSize: "0.9375rem", mb: 3 }}>
        Search for a lesson, or drop in the one you are already teaching, and we will build the practice set.
      </Typography>

      <TextField
        fullWidth
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Try: graphing inequalities on a number line"
        inputProps={{ "aria-label": "Search lessons" }}
      />

      {query.trim().length >= 3 && (
        <Box sx={{ mt: 1.5 }} role="list" aria-label="Matching lessons">
          {results.length === 0 && (
            <Typography sx={{ color: color.textMuted, fontSize: "0.875rem", py: 1 }}>
              No lesson matches that yet. Try different words, or open All options to browse.
            </Typography>
          )}
          {results.map((m) => (
            <Button key={m.entryId} sx={rowSx} onClick={() => addLesson(m.entryId)}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: "0.9375rem", fontWeight: 550, color: color.text }}>
                  {titleOf(m.entryId)}
                </Typography>
                <Typography sx={{ fontSize: "0.8125rem", color: color.textMuted }}>
                  {topicOf(m.entryId)}
                  {m.codes.length > 0 && ` · matches ${m.codes.join(", ")}`}
                  {m.terms.length > 0 && ` · ${m.terms.slice(0, 3).join(", ")}`}
                </Typography>
              </Box>
              <Typography sx={{ fontSize: "0.8125rem", color: color.textMuted }}>
                {selected.includes(m.entryId) ? "Added" : "Add"}
              </Typography>
            </Button>
          ))}
        </Box>
      )}

      {query.trim().length < 3 && (
        <Box sx={{ mt: 3 }}>
          <Typography sx={{ fontSize: "0.8125rem", color: color.textMuted, mb: 1 }}>Popular right now</Typography>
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
        </Box>
      )}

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

      {selected.length > 0 && (
        <Box sx={{ mt: 4, borderTop: `1px solid ${color.border}`, pt: 3 }}>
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
            <Button variant="contained" size="large" onClick={() => onGenerate(selected, count)}>
              Generate worksheet
            </Button>
          </Box>
          <Typography sx={{ mt: 1.5, fontSize: "0.8125rem", color: color.textMuted }}>
            {isPro
              ? "Includes the answer key with worked solutions your students and parents can follow."
              : "Includes a printable worksheet. Pro adds the answer key with worked solutions."}
          </Typography>
        </Box>
      )}

      <Box sx={{ mt: 5, textAlign: "center" }}>
        <Button variant="text" onClick={onAllOptions}>
          All options: document types, IEP accommodations, versions, and more
        </Button>
      </Box>
    </Box>
  );
}
