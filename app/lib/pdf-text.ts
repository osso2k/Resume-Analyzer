const MAX_PAGES = 25;
const MAX_TEXT_LENGTH = 60_000;

type PdfJsLibrary = typeof import("pdfjs-dist");
let pdfLibrary: Promise<PdfJsLibrary> | null = null;

async function getPdfLibrary() {
  // PDF.js ships declarations at the package root but not for this build subpath.
  // @ts-expect-error The runtime build module matches the package root API types.
  pdfLibrary ??= import("pdfjs-dist/build/pdf.mjs").then((library: PdfJsLibrary) => {
    library.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    return library;
  });
  return pdfLibrary;
}

export async function extractResumeText(file: File): Promise<string> {
  const pdfjs = await getPdfLibrary();
  const pdf = await pdfjs.getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
  }).promise;

  if (pdf.numPages > MAX_PAGES) {
    await pdf.destroy();
    throw new Error(`This file has ${pdf.numPages} pages. Please use a PDF with ${MAX_PAGES} pages or fewer.`);
  }

  const pages: string[] = [];
  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = content.items
        .map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : " ") : ""))
        .join("");
      pages.push(text);
      page.cleanup();
    }
  } finally {
    await pdf.destroy();
  }

  const resumeText = pages.join("\n\n").replace(/[^\S\n]+/g, " ").replace(/ *\n */g, "\n").trim();
  if (resumeText.length < 80) {
    throw new Error("We couldn't find readable text in this PDF. Try an exported PDF instead of a scan.");
  }
  if (resumeText.length > MAX_TEXT_LENGTH) {
    throw new Error("This PDF contains too much text. Please upload a shorter resume.");
  }
  return resumeText;
}
