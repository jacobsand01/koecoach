// Core pitch accent types for YomiCoach

export type PitchAccentPattern =
  | 'heiban'
  | 'atamadaka'
  | 'nakadaka'
  | 'odaka'
  | 'unknown';

export interface PitchAccentToken {
  /** The word/chunk as it appears in the corrected sentence. */
  surface: string;
  /** Optional kana reading, if available. */
  reading?: string;
  /**
   * Index of the downstep within the mora sequence.
   * null = no clear downstep (e.g. heiban) or unknown.
   */
  downstepIndex: number | null;
  /** Pitch accent class for this token. */
  pattern: PitchAccentPattern;
  /** Short human hint, e.g. "Drop after 2nd mora." */
  note?: string;
}

export interface PitchAccentInfo {
  /** Optional overall sentence-level pattern. */
  overallPattern?: PitchAccentPattern;
  /** Short summary text for the learner. */
  summary?: string;
  /** Per-word/chunk pitch accent data. */
  tokens: PitchAccentToken[];
}

// ================================
// AnalyzeResponse (API → Client)
// ================================

export interface AnalyzeResponse {
  id: string;
  transcription: string;
  corrected: string;
  englishGloss?: string;
  explanation?: string;
  pitchAccent: PitchAccentInfo;
  coachAudioBase64: string;   // <-- rename from ttsAudioBase64
  durationMs?: number;
  createdAt: string;
}


// ================================
// YomiAttempt (client-side stored)
// ================================

export interface YomiAttempt {
  id: string;                       // unique ID
  createdAt: string;                // ISO timestamp
  durationMs?: number;              // original recording length

  transcription: string;            // STT output
  corrected: string;                // corrected JP
  englishGloss?: string;            // optional short gloss
  explanation?: string;             // optional note
  pitchAccent: PitchAccentInfo;     // accent data

  userAudioBase64: string;          // base64 of learner’s audio
  coachAudioBase64: string;         // base64 of TTS audio
}

// ================================
// localStorage wrapper
// ================================

export interface YomiLocalStorageState {
  attempts: YomiAttempt[];          // last ~10 attempts
  version: number;                  // easy migrations later
}


// ================================
// AnalyzeResponse (API → Client)
// ================================

export interface AnalyzeResponse {
  id: string;                       // attempt ID from server
  transcription: string;            // Whisper STT
  corrected: string;                // GPT-corrected JP
  englishGloss?: string;            // short EN gloss
  explanation?: string;             // short feedback
  pitchAccent: PitchAccentInfo;     // structured accent info
  ttsAudioBase64: string;           // Base64 TTS audio from server
  durationMs?: number;              // optional UI nicety
  createdAt: string;                // ISO timestamp
}


