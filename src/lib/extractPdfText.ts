// extractPdfText.ts
// Pull the text layer out of a PDF in the browser, for the upload-to-practice
// flow. Client-side only (dynamic pdfjs import, same loader pattern as
// PdfPagePreview). A scanned or photographed PDF has no text layer and
// returns an empty string; the caller says so plainly instead of guessing.

type PdfJs = typeof import("pdfjs-dist");
let pdfjsPromise: Promise<PdfJs> | null = null;
function loadPdfJs(): Promise<PdfJs> {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((lib) => {
      lib.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url
      ).toString();
      return lib;
    });
    pdfjsPromise.catch(() => {
      pdfjsPromise = null;
    });
  }
  return pdfjsPromise;
}

/** All text in the PDF, page by page. Empty string when there is no text layer. */
export async function extractPdfText(data: ArrayBuffer): Promise<string> {
  const lib = await loadPdfJs();
  const task = lib.getDocument({ data });
  const doc = await task.promise;
  const pages: string[] = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const line = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      pages.push(line);
    }
  } finally {
    await task.destroy();
  }
  return pages.join("\n").replace(/\s+/g, " ").trim();
}
