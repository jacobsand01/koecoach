import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export const runtime = "nodejs";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: NextRequest) {
  let stage: "transcription" | "gpt" | "tts" | "unknown" = "unknown";

  try {
    if (!process.env.OPENAI_API_KEY) {
      console.error("OPENAI_API_KEY is not set");
      return NextResponse.json(
        {
          errorCode: "missing_api_key",
          message:
            "Server misconfiguration: missing OpenAI API key. Please contact the developer.",
        },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const audio = formData.get("audio");

    if (!audio) {
      return NextResponse.json(
        {
          errorCode: "no_audio",
          message: "No audio was received. Please record a short phrase first.",
        },
        { status: 400 }
      );
    }

    if (typeof audio === "string") {
      return NextResponse.json(
        {
          errorCode: "invalid_audio",
          message: "The audio data looked invalid. Please try recording again.",
        },
        { status: 400 }
      );
    }

    const file = audio as File;

    // 1️⃣ Whisper STT → Japanese transcription
    stage = "transcription";
    const sttRes = await openai.audio.transcriptions.create({
      file,
      model: "whisper-1",
      language: "ja",
    });

    const transcription = (sttRes.text || "").trim();

    // 2️⃣ GPT: grammar correction + romaji + explanation
    stage = "gpt";

    const systemPrompt = `
You are a friendly but precise Japanese teacher for N5–N3 learners.
Given a student's spoken Japanese transcription, you will:

1) Correct it into natural, polite Japanese (です・ます調) unless it's clearly a casual phrase.
2) Use normal kanji/kana where appropriate.
3) Provide a very short English gloss.
4) Provide a brief explanation of the most important correction or improvement.
5) Provide the romaji reading of the corrected sentence using standard Hepburn-style romaji.

You MUST respond with a single strict JSON object with this exact shape:

{
  "original": "<original transcription>",
  "corrected": "<corrected Japanese>",
  "english_gloss": "<very short English gloss>",
  "romaji": "<romaji reading of the corrected sentence>",
  "explanation": "<1-2 sentence explanation>"
}

The explanation should clearly reference the *actual* change you made (for example, wrong particle, wrong verb form, or unnatural word choice).
Do NOT include any commentary outside the JSON.
`.trim();

    const userPrompt = `
Transcription:
${transcription}
`.trim();

    const gptRes = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const content = gptRes.choices[0]?.message?.content;
    if (!content) {
      throw new Error("Empty GPT response");
    }

    let parsed: any;
    try {
      parsed = JSON.parse(content);
    } catch (e) {
      console.error("Failed to parse GPT JSON:", content);
      throw new Error("GPT returned invalid JSON");
    }

    const corrected: string = parsed.corrected ?? transcription;
    const explanation: string = parsed.explanation ?? "";
    const englishGloss: string = parsed.english_gloss ?? "";
    const romaji: string = parsed.romaji ?? "";

    // 3️⃣ TTS: generate coach audio for corrected Japanese
    stage = "tts";
    const ttsRes = await openai.audio.speech.create({
      model: "gpt-4o-mini-tts",
      voice: "alloy", // or "verse"
      input: corrected,
    });

    const audioBytes = await ttsRes.arrayBuffer();
    const coachAudioBase64 = Buffer.from(audioBytes).toString("base64");

    // 4️⃣ Return full response
    return NextResponse.json({
      id: "attempt-" + Date.now().toString(),
      transcription,
      corrected,
      explanation,
      englishGloss,
      romaji,
      coachAudioBase64,
      createdAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("Analyze error:", err);

    let errorCode = "server_error";
    let message = "Something went wrong on our side. Please try again.";

    if (stage === "transcription") {
      errorCode = "stt_failed";
      message =
        "We couldn’t understand that audio clearly. Try speaking a bit louder or closer to the mic.";
    } else if (stage === "gpt") {
      errorCode = "gpt_failed";
      message =
        err?.message === "GPT returned invalid JSON"
          ? "Our Japanese coach got confused formatting its answer. Please try again."
          : "We had trouble analyzing your Japanese. Please try again.";
    } else if (stage === "tts") {
      errorCode = "tts_failed";
      message =
        "We couldn’t generate the coach audio this time. The text is still correct, so you can still practice reading it.";
    }

    return NextResponse.json(
      {
        errorCode,
        message,
      },
      { status: 500 }
    );
  }
}
