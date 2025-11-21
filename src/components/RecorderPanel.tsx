"use client";

import { useEffect, useRef, useState } from "react";
import { ResultsView } from "@/components/ResultsView";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type RecorderStatus = "idle" | "recording" | "stopped";

interface AnalyzeResult {
  transcription: string;
  corrected: string;
  romaji?: string;
  explanation?: string;
  coachAudioBase64?: string;
}

interface StoredAttempt {
  id: string;
  createdAt: string;
  transcription: string;
  corrected: string;
  romaji?: string;
  explanation?: string;
  userAudioBase64?: string;
  coachAudioBase64?: string;
}

const HISTORY_KEY = "koecoach_attempts_v1";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1] || "";
      resolve(base64);
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(blob);
  });
}

async function saveAttemptToHistory(result: AnalyzeResult, userBlob: Blob) {
  if (typeof window === "undefined") return;

  let userAudioBase64 = "";
  try {
    userAudioBase64 = await blobToBase64(userBlob);
  } catch (err) {
    console.error("Failed to encode user audio:", err);
  }

  const attempt: StoredAttempt = {
    id: `attempt-${Date.now()}`,
    createdAt: new Date().toISOString(),
    transcription: result.transcription,
    corrected: result.corrected,
    romaji: result.romaji,
    explanation: result.explanation,
    userAudioBase64,
    coachAudioBase64: result.coachAudioBase64,
  };

  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const existing: StoredAttempt[] = raw ? JSON.parse(raw) : [];
    const updated = [attempt, ...existing].slice(0, 10);
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("koecoach-history-updated"));
  } catch (err) {
    console.error("Failed to save history:", err);
  }
}

export function RecorderPanel() {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalyzeResult | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const recordStartRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  async function startRecording() {
    setError(null);
    setAudioUrl(null);
    setAudioBlob(null);
    setResult(null);

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const hasMic = devices.some((d) => d.kind === "audioinput");
      if (!hasMic) {
        setError("No microphone found. Check your input device settings.");
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      recordStartRef.current = Date.now();

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const end = Date.now();
        const start = recordStartRef.current;
        const durationMs = start ? end - start : null;

        const blob = new Blob(chunksRef.current, { type: "audio/webm" });

        if (!durationMs || durationMs < 700) {
          setError(
            "That recording was a little too short. Try speaking for at least 1 second."
          );
          setAudioBlob(null);
          setAudioUrl(null);
        } else {
          setAudioBlob(blob);
          const url = URL.createObjectURL(blob);
          setAudioUrl(url);
        }

        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setStatus("recording");
    } catch (err: any) {
      console.error(err);
      if (err?.name === "NotAllowedError" || err?.name === "SecurityError") {
        setError(
          "KoeCoach doesn’t have permission to use your mic. Please allow microphone access in your browser and try again."
        );
      } else {
        setError(
          "Could not access your microphone. Check your input device and permissions."
        );
      }
      setStatus("idle");
    }
  }

  function stopRecording() {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state === "recording") {
      recorder.stop();
      setStatus("stopped");
    }
  }

  async function analyzeRecording() {
    if (!audioBlob) {
      setError("No recording available to analyze.");
      return;
    }

    setError(null);
    setIsAnalyzing(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.webm");

      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        console.error("Analyze API error:", res.status, errData);
        const serverMessage: string | undefined =
          errData?.message ||
          (errData?.errorCode === "no_audio"
            ? "No audio was received. Please record a short phrase first."
            : undefined);

        throw new Error(
          serverMessage ||
            "Our server had trouble analyzing your audio. Please try again."
        );
      }

      const data = await res.json();
      const newResult: AnalyzeResult = {
        transcription: data.transcription,
        corrected: data.corrected,
        romaji: data.romaji,
        explanation: data.explanation,
        coachAudioBase64: data.coachAudioBase64,
      };

      setResult(newResult);
      await saveAttemptToHistory(newResult, audioBlob);
    } catch (err: any) {
      console.error(err);
      if (
        err?.name === "TypeError" ||
        (typeof err?.message === "string" &&
          err.message.toLowerCase().includes("fetch"))
      ) {
        setError(
          "Network error — please check your connection and try again."
        );
      } else {
        setError(
          err?.message ||
            "We couldn’t analyze that audio. Please try again."
        );
      }
    } finally {
      setIsAnalyzing(false);
    }
  }

  const isRecording = status === "recording";

  return (
    <Card className="border-slate-800 bg-slate-900/80 shadow-2xl shadow-slate-950/60">
      <CardHeader className="border-b border-slate-800 pb-3 pt-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-slate-100">
            Recorder
          </CardTitle>
          <span className="text-[11px] text-slate-500">
            Status:{" "}
            <span className="font-medium text-slate-200">{status}</span>
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pt-3 pb-4">
        {/* Controls row */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={startRecording}
            disabled={isRecording || isAnalyzing}
            className="px-3"
          >
            {isRecording ? "Recording…" : "Record"}
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={stopRecording}
            disabled={!isRecording}
            className="border-slate-700 px-3 text-slate-100 hover:bg-slate-800"
          >
            Stop
          </Button>

          {error && (
            <span className="ml-1 text-[11px] text-red-400">{error}</span>
          )}
        </div>

        {/* Audio preview + analyze */}
        {audioUrl && (
          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/70 p-3">
            <p className="text-xs font-medium text-slate-300">
              Last recording
            </p>
            <audio controls src={audioUrl} className="w-full" />

            <Button
              size="sm"
              onClick={analyzeRecording}
              disabled={isAnalyzing}
              className="mt-1 inline-flex items-center gap-2 bg-emerald-500 text-xs font-semibold text-emerald-950 hover:bg-emerald-400"
            >
              {isAnalyzing && (
                <span className="h-3 w-3 animate-spin rounded-full border border-emerald-950 border-t-transparent" />
              )}
              {isAnalyzing ? "Analyzing with KoeCoach…" : "Analyze with KoeCoach"}
            </Button>
          </div>
        )}

        {/* Latest result */}
        {result && (
          <ResultsView
            title="Latest attempt"
            transcription={result.transcription}
            corrected={result.corrected}
            romaji={result.romaji}
            explanation={result.explanation}
            userAudioSrc={audioUrl || undefined}
            coachAudioSrc={
              result.coachAudioBase64
                ? `data:audio/mp3;base64,${result.coachAudioBase64}`
                : undefined
            }
          />
        )}
      </CardContent>
    </Card>
  );
}
