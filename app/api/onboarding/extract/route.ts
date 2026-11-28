import { NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import { getData as getPdfWorkerData } from "pdf-parse/worker";
import mammoth from "mammoth";
import { createClient } from "@/lib/supabase/server";
import { extractProfile } from "@/lib/services/llm";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export const maxDuration = 60;

// Embed the pdf.js worker so it works on Vercel (the worker file is not
// traced into the serverless bundle otherwise).
PDFParse.setWorker(getPdfWorkerData());

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase is not configured." },
        { status: 503 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const pastedText = formData.get("text");

    let rawText = "";
    let resumeStoragePath: string | null = null;

    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: "Resume file must be 5 MB or smaller." },
          { status: 400 }
        );
      }

      const lowerName = file.name.toLowerCase();
      const isPdf =
        lowerName.endsWith(".pdf") || file.type === "application/pdf";
      const isDocx =
        lowerName.endsWith(".docx") ||
        file.type ===
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

      if (!isPdf && !isDocx) {
        return NextResponse.json(
          { error: "Please upload a PDF or DOCX file." },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${user.id}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(storagePath, buffer, {
          contentType: file.type || (isPdf ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
          upsert: false,
        });

      if (uploadError) {
        return NextResponse.json(
          { error: `Could not store resume: ${uploadError.message}` },
          { status: 500 }
        );
      }

      resumeStoragePath = storagePath;

      if (isPdf) {
        const parser = new PDFParse({ data: buffer });
        try {
          const parsed = await parser.getText();
          rawText = parsed.text || "";
        } finally {
          await parser.destroy();
        }
      } else {
        const result = await mammoth.extractRawText({ buffer });
        rawText = result.value || "";
      }
    } else if (typeof pastedText === "string" && pastedText.trim().length > 0) {
      rawText = pastedText.trim();
    } else {
      return NextResponse.json(
        { error: "Upload a PDF/DOCX resume or paste your background text." },
        { status: 400 }
      );
    }

    const normalizedText = rawText.replace(/\s+/g, " ").trim();
    if (normalizedText.length < 20) {
      return NextResponse.json(
        {
          error:
            "Could not read enough text from your input. Try pasting your background directly.",
        },
        { status: 400 }
      );
    }

    const profile = await extractProfile(normalizedText);

    return NextResponse.json({
      rawText: normalizedText.slice(0, 20000),
      profile,
      resumeStoragePath,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to extract profile.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
