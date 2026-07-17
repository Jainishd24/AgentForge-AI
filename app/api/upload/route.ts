import { NextRequest, NextResponse } from "next/server";
import { extractPdfText } from "@/lib/document/extract";
import { splitDocument } from "@/lib/document/splitter";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { error: "No file uploaded" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const text = await extractPdfText(buffer);
    const chunks = await splitDocument(text);

    console.log("========== CHUNK DEBUG ==========");
console.log("Chunks:", chunks.length);

chunks.forEach((chunk, index) => {
  console.log(`Chunk ${index + 1}:`, chunk.pageContent.length, "characters");
});

console.log("===============================");


    console.log("========== PDF DEBUG ==========");
console.log("Extracted length:", text.length);
console.log("Preview:", text.slice(0, 300));
console.log("===============================");

    return NextResponse.json({
  success: true,
  fileName: file.name,
  text,
  preview: text.slice(0, 1000),
  chunkCount: chunks.length,
  chunks: chunks.map((chunk) => chunk.pageContent),
});
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to process PDF" },
      { status: 500 }
    );
  }
}