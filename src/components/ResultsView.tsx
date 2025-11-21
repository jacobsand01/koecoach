"use client";

import { AudioPlayer } from "@/components/AudioPlayer";

interface ResultsViewProps {
  title?: string;
  transcription: string;
  corrected: string;
  romaji?: string;
  explanation?: string;
  userAudioSrc?: string;
  coachAudioSrc?: string;
}

/**
 * Compact “Latest attempt / Attempt details” panel.
 * Used inside the main Recorder card and inside History.
 */
export function ResultsView({
  title = "Result",
  transcription,
  corrected,
  romaji,
  explanation,
  userAudioSrc,
  coachAudioSrc,
}: ResultsViewProps) {
  const hasAudio = userAudioSrc || coachAudioSrc;

  return (
    <section className="mt-3 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 shadow-inner shadow-slate-950/40">
      <header className="mb-2 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
          {title}
        </h2>
      </header>

      {/* A/B Audio */}
      {hasAudio && (
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          {userAudioSrc && (
            <AudioPlayer label="Your Recording" src={userAudioSrc} />
          )}
          {coachAudioSrc && (
            <AudioPlayer label="Coach (KoeCoach)" src={coachAudioSrc} />
          )}
        </div>
      )}

      {/* Text feedback */}
      <div className="space-y-1 border-t border-slate-800 pt-2 text-sm">
        <p className="text-slate-300">
          <span className="font-semibold text-slate-100">
            Transcription:
          </span>{" "}
          {transcription}
        </p>
        <p className="text-slate-300">
          <span className="font-semibold text-slate-100">Corrected:</span>{" "}
          {corrected}
        </p>
        {romaji && (
          <p className="text-xs text-slate-300">
            <span className="font-semibold text-slate-100">Romaji:</span>{" "}
            <span className="font-mono">{romaji}</span>
          </p>
        )}
        {explanation && (
          <p className="pt-1 text-xs text-slate-400">{explanation}</p>
        )}
      </div>
    </section>
  );
}
