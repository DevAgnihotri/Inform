import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveSessionUserId } from "@/lib/session-user";
import { getAICompletion, GEMINI_MODELS } from "@/lib/ai-provider";

interface FilterRecord {
  id: string;
  createdAt: string;
  score?: number | null;
  values: Record<string, string>;
}

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    const userId = await resolveSessionUserId(session);

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: formId } = await context.params;
    const body = await req.json();
    const query = String(body?.query || "").trim();

    if (!query) {
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    const form = await prisma.form.findUnique({
      where: { id: formId },
      select: {
        userId: true,
        fieldsJson: true,
      },
    });

    if (!form) {
      return NextResponse.json({ error: "Form not found" }, { status: 404 });
    }

    if (form.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const fields = (form.fieldsJson as Array<{ id: string; label: string }>) || [];
    const labelById = new Map(fields.map((f) => [f.id, f.label]));

    const submissions = await prisma.submission.findMany({
      where: { formId },
      select: {
        id: true,
        createdAt: true,
        answersJson: true,
        score: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 300,
    });

    const records: FilterRecord[] = submissions.map((s) => {
      const answers = (s.answersJson || {}) as Record<string, unknown>;
      const values: Record<string, string> = {};

      for (const [key, raw] of Object.entries(answers)) {
        if (key.startsWith("__")) continue;

        const label = labelById.get(key) || key;
        if (Array.isArray(raw)) {
          values[label] = raw.map((v) => String(v)).join(", ");
        } else {
          values[label] = String(raw ?? "");
        }
      }

      const scoreValue = s.score && typeof s.score === "object"
        ? Number((s.score as Record<string, unknown>).percentage)
        : null;

      return {
        id: s.id,
        createdAt: s.createdAt.toISOString(),
        score: Number.isFinite(scoreValue) ? scoreValue : null,
        values,
      };
    });

    const ai = await getAICompletion({
      model: GEMINI_MODELS.FLASH_LITE,
      preferredProvider: "gemini",
      responseFormat: "json",
      temperature: 0,
      maxTokens: 2500,
      messages: [
        {
          role: "system",
          content:
            "You filter form response records. Return strict JSON only with shape: {\"matchedIds\": string[], \"reason\": string}. Use only IDs from given records. Match semantically by user query, including numeric/date comparisons when implied.",
        },
        {
          role: "user",
          content: JSON.stringify({
            query,
            records,
          }),
        },
      ],
    });

    let parsed: { matchedIds?: string[]; reason?: string } = {};
    try {
      parsed = JSON.parse(ai.content);
    } catch {
      return NextResponse.json({ error: "AI returned invalid response" }, { status: 502 });
    }

    const allowedIds = new Set(records.map((r) => r.id));
    const matchedIds = Array.isArray(parsed.matchedIds)
      ? parsed.matchedIds.filter((id) => typeof id === "string" && allowedIds.has(id))
      : [];

    return NextResponse.json({
      matchedIds,
      reason: parsed.reason || "Filtered by AI query",
      consideredCount: records.length,
    });
  } catch (error) {
    console.error("Error filtering submissions:", error);
    return NextResponse.json({ error: "Failed to filter submissions" }, { status: 500 });
  }
}
