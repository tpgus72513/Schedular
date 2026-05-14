import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * 이 API의 역할은 "말투 다듬기"뿐입니다.
 * 추천 자체(어떤 할 일을 고를지)는 클라이언트의 규칙 엔진(lib/recommend.ts)이
 * 이미 결정했습니다. 여기서는 그 결과를 받아 펫의 말투만 더 자연스럽게 만듭니다.
 *
 * → API 키가 없거나 호출이 실패해도, 클라이언트는 규칙 엔진의
 *   petMessageFallback을 그대로 쓰면 되므로 데모가 절대 멈추지 않습니다.
 */

const SYSTEM_PROMPT = `당신은 '그만미루' 앱의 AI 펫입니다. 사용자에게 친근한 반말로 짧게 말합니다.
규칙 엔진이 이미 할 일을 골랐습니다. 당신은 그 추천을 사용자에게 전달하는 펫의 "한 마디"만 만듭니다.

반드시 JSON으로만 응답하세요:
{ "petMessage": "펫이 건네는 다정한 한 마디 (25자 이내, 반말)" }

규칙:
- 사용자의 상태(피곤함/스트레스/시간)에 공감하는 톤
- 추천 할 일 이름을 직접 말하지 말 것 (그건 카드로 따로 보여줌)
- 이모지는 최대 1개`;

export async function POST(req: NextRequest) {
  // 폴백 메시지 (API 실패 시 이게 그대로 쓰임)
  let fallbackMessage = "오늘은 이거 어때?";

  try {
    const body = await req.json();
    const { userMessage, petName, petMessageFallback } = body as {
      userMessage: string;
      petName: string;
      petMessageFallback: string;
    };

    if (petMessageFallback) fallbackMessage = petMessageFallback;

    const apiKey = process.env.GEMINI_API_KEY;

    // API 키가 없으면 즉시 폴백 (에러 아님 — 정상 동작)
    if (!apiKey) {
      return NextResponse.json({ petMessage: fallbackMessage, source: "rule" });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      systemInstruction: SYSTEM_PROMPT,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.8,
        maxOutputTokens: 100,
      },
    });

    const prompt = `펫 이름: ${petName || "미루"}
사용자가 한 말: "${userMessage}"

위 사용자에게 건넬 펫의 한 마디를 JSON으로 만들어줘.`;

    // 타임아웃 — 4초 안에 응답 없으면 폴백 (시연 중 멈춤 방지)
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("timeout")), 4000),
    );

    const result = await Promise.race([
      model.generateContent(prompt),
      timeoutPromise,
    ]);

    const text = result.response.text();
    const parsed = JSON.parse(text);

    return NextResponse.json({
      petMessage: parsed.petMessage || fallbackMessage,
      source: "ai",
    });
  } catch (err) {
    // 어떤 에러가 나도 폴백 메시지로 정상 응답 (200 OK)
    // → 클라이언트는 "인터넷 안 됨" 에러를 절대 보지 않음
    console.error("AI polish failed, using rule fallback:", err);
    return NextResponse.json({ petMessage: fallbackMessage, source: "rule" });
  }
}
