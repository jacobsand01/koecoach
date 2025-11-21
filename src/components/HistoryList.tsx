"use client";

import { useEffect, useState } from "react";
import { ResultsView } from "@/components/ResultsView";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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

export function HistoryList() {
  const [attempts, setAttempts] = useState<StoredAttempt[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const loadAttempts = () => {
      try {
        setIsLoading(true);
        const raw = window.localStorage.getItem(HISTORY_KEY);
        if (!raw) {
          setAttempts([]);
          setSelectedId(null);
          return;
        }
        const parsed: StoredAttempt[] = JSON.parse(raw);
        setAttempts(parsed);

        if (!selectedId && parsed.length > 0) {
          setSelectedId(parsed[0].id);
        }
      } catch (err) {
        console.error("Failed to load history:", err);
      } finally {
        setIsLoading(false);
      }
    };

    loadAttempts();

    const handleUpdated = () => loadAttempts();
    window.addEventListener("koecoach-history-updated", handleUpdated);

    const handleStorage = (e: StorageEvent) => {
      if (e.key === HISTORY_KEY) {
        loadAttempts();
      }
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("koecoach-history-updated", handleUpdated);
      window.removeEventListener("storage", handleStorage);
    };
  }, [selectedId]);

  // 🔄 Skeleton while loading
  if (isLoading) {
    return (
      <Card className="border-slate-800 bg-slate-900/70">
        <CardHeader className="pb-2 pt-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-slate-100">
              History
            </CardTitle>
            <span className="text-[11px] text-slate-500">Loading…</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Fetching your recent attempts.
          </p>
        </CardHeader>
        <CardContent className="pb-4 pt-1">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)]">
            {/* List skeleton */}
            <div className="max-h-72 space-y-2 rounded-lg border border-slate-800 bg-slate-950/40 p-2">
              <div className="h-8 animate-pulse rounded bg-slate-800/80" />
              <div className="h-8 animate-pulse rounded bg-slate-800/60" />
              <div className="h-8 animate-pulse rounded bg-slate-800/60" />
            </div>
            {/* Details skeleton */}
            <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
              <div className="h-4 w-24 animate-pulse rounded bg-slate-800/80 mb-3" />
              <div className="space-y-2">
                <div className="h-3 w-3/4 animate-pulse rounded bg-slate-800/80" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-slate-800/70" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-slate-800/60" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // 💤 No attempts yet
  if (!attempts.length) {
    return (
      <Card className="border-slate-800 bg-slate-900/70">
        <CardHeader className="pb-2 pt-3">
          <CardTitle className="text-sm font-semibold text-slate-100">
            History
          </CardTitle>
        </CardHeader>
        <CardContent className="pb-4 pt-1">
          <p className="text-sm text-slate-400">
            No past attempts yet. Record something with KoeCoach to start
            building your speaking log.
          </p>
        </CardContent>
      </Card>
    );
  }

  const selectedAttempt =
    selectedId != null
      ? attempts.find((a) => a.id === selectedId) ?? null
      : null;

  const userSrc =
    selectedAttempt?.userAudioBase64 &&
    `data:audio/webm;base64,${selectedAttempt.userAudioBase64}`;
  const coachSrc =
    selectedAttempt?.coachAudioBase64 &&
    `data:audio/mp3;base64,${selectedAttempt.coachAudioBase64}`;

  return (
    <Card className="border-slate-800 bg-slate-900/70">
      <CardHeader className="pb-2 pt-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-slate-100">
            History
          </CardTitle>
          <span className="text-[11px] text-slate-500">
            Last {attempts.length} attempts
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Click an attempt to revisit the feedback and audio.
        </p>
      </CardHeader>

      <CardContent className="grid gap-3 pb-4 pt-1 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)]">
        {/* List */}
        <div className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/40 p-1">
          {attempts.map((a) => {
            const isSelected = a.id === selectedId;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() =>
                  setSelectedId((prev) => (prev === a.id ? null : a.id))
                }
                className={`flex w-full flex-col items-start gap-0.5 rounded-md px-3 py-2 text-left text-xs transition ${
                  isSelected
                    ? "bg-slate-800/90 text-slate-50"
                    : "bg-transparent text-slate-200 hover:bg-slate-800/60"
                }`}
              >
                <span className="line-clamp-1 font-medium">
                  {a.corrected || a.transcription}
                </span>
                <span className="text-[10px] text-slate-400">
                  {new Date(a.createdAt).toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>

        {/* Details */}
        {selectedAttempt && (
          <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2">
            <ResultsView
              title="Attempt details"
              transcription={selectedAttempt.transcription}
              corrected={selectedAttempt.corrected}
              romaji={selectedAttempt.romaji}
              explanation={selectedAttempt.explanation}
              userAudioSrc={userSrc || undefined}
              coachAudioSrc={coachSrc || undefined}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
