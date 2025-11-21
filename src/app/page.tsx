import { RecorderPanel } from "@/components/RecorderPanel";
import { HistoryList } from "@/components/HistoryList";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 pb-8 pt-10 sm:px-6 lg:px-0">
        {/* Header */}
        <header className="mb-6 space-y-2">
          <p className="text-[11px] font-semibold tracking-[0.25em] text-sky-400 uppercase">
            KoeCoach
          </p>
          <h1 className="text-3xl font-semibold sm:text-4xl">
            Speak better Japanese, faster.
          </h1>
          <p className="max-w-xl text-sm text-slate-400">
            Record a short phrase and get instant AI feedback on grammar,
            natural phrasing, and pronunciation — plus a native-like reading you
            can compare against.
          </p>
        </header>

        <main className="flex flex-1 flex-col gap-4">
          {/* Main interaction card */}
          <RecorderPanel />

          {/* History card */}
          <HistoryList />
        </main>
      </div>
    </div>
  );
}
