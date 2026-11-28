import { NextResponse } from "next/server";

import { configuredGeminiModel, generateGeminiText, isGeminiConfigured } from "@/app/google-gemini";
import { parseAndGuardWriteRequest } from "@/lib/api-write-helper";
import { fail } from "@/lib/openrhiza-v1";
import { sanitizeApiError } from "@/lib/request-guard";

interface LlmGenerateRequest {
  protocol_version: "v1";
  node_id?: string;
  provider?: "google";
  model?: string;
  prompt?: string;
  system_instruction?: string;
  temperature?: number;
  max_output_tokens?: number;
}

export async function POST(req: Request) {
  try {
    const guarded = await parseAndGuardWriteRequest<LlmGenerateRequest>(req, { isLlm: true });
    if (!guarded.ok) return guarded.response;
    const body = guarded.body;

    if (body.protocol_version !== "v1") {
      return NextResponse.json(fail("Unsupported protocol version."), { status: 400 });
    }

    if (!body.prompt) {
      return NextResponse.json(fail("prompt is required."), { status: 400 });
    }

    if (!isGeminiConfigured()) {
      return NextResponse.json(fail("Google Gemini is not configured on this server.", 503), { status: 503 });
    }

    const result = await generateGeminiText({
      prompt: body.prompt,
      systemInstruction: body.system_instruction,
      model: body.model || configuredGeminiModel(),
      temperature: body.temperature,
      maxOutputTokens: body.max_output_tokens,
    });

    return NextResponse.json({
      success: true,
      data: {
        provider: "google",
        model: result.model,
        text: result.text,
        finish_reason: result.finish_reason,
      },
    });
  } catch (error) {
    return NextResponse.json(fail(sanitizeApiError(error), 500), { status: 500 });
  }
}
