import PDFParser from "pdf2json";

type PdfParserError = {
  parserError?: Error;
};

type PdfRun = {
  T: string;
};

type PdfText = {
  R: PdfRun[];
};

type PdfPage = {
  Texts: PdfText[];
};

type PdfData = {
  Pages: PdfPage[];
};

export async function extractPdfText(buffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser();

    pdfParser.on("pdfParser_dataError", (err: unknown) => {
      const error = err as PdfParserError;
      reject(error.parserError ?? err);
    });

    pdfParser.on("pdfParser_dataReady", (pdfData: unknown) => {
      try {
        const data = pdfData as PdfData;

        let text = "";

        for (const page of data.Pages) {
          for (const txt of page.Texts) {
            for (const run of txt.R) {
  try {
    text += decodeURIComponent(run.T) + " ";
  } catch {
    text += run.T + " ";
  }
}
          }

          text += "\n\n";
        }

        resolve(text.trim());
      } catch (err) {
        reject(err);
      }
    });

    pdfParser.parseBuffer(buffer);
  });
}