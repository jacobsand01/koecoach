"use client";

import { useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

interface AudioPlayerProps {
  label: string;
  src: string;
}

export function AudioPlayer({ label, src }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleEnded = () => setIsPlaying(false);
    audio.addEventListener("ended", handleEnded);
    return () => audio.removeEventListener("ended", handleEnded);
  }, []);

  async function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      if (!isPlaying) {
        await audio.play();
        setIsPlaying(true);
      } else {
        audio.pause();
        setIsPlaying(false);
      }
    } catch (err) {
      console.error("Audio play error:", err);
    }
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-md bg-slate-900/60 px-3 py-2">
      <div className="flex flex-col">
        <span className="text-xs font-medium text-slate-200">{label}</span>
        <span className="text-[11px] text-slate-500">Tap to compare audio</span>
      </div>

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant={isPlaying ? "secondary" : "default"}
          onClick={togglePlay}
          className="rounded-full px-3 text-xs"
        >
          {isPlaying ? "Pause" : "Play"}
        </Button>
        {/* Hidden native player; we control it with our button */}
        <audio ref={audioRef} src={src} className="hidden" />
      </div>
    </div>
  );
}
