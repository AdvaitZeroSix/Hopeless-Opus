import React, { Suspense } from "react";
import { Loader2, AlertTriangle, CheckCircle, XCircle, ShieldCheck } from "lucide-react";

/**
 * MinigameLoader.jsx
 * Dynamic puzzle bridge lazy-loading minigames by ID with story flow navigation HUD.
 */
const MAP = {
  M1A: React.lazy(() => import("../minigames/M1A.jsx")),
  M1B: React.lazy(() => import("../minigames/M1b.jsx")),
  M1b: React.lazy(() => import("../minigames/M1b.jsx")),
  M2: React.lazy(() => import("../minigames/M2.jsx")),
  M3: React.lazy(() => import("../minigames/M3.jsx")),
  M4A: React.lazy(() => import("../minigames/M4A.jsx")),
  M4B: React.lazy(() => import("../minigames/M4B.jsx")),
  M4C: React.lazy(() => import("../minigames/M4c.jsx")),
  M4c: React.lazy(() => import("../minigames/M4c.jsx")),
  M5: React.lazy(() => import("../minigames/M5.jsx")),
  M6: React.lazy(() => import("../minigames/M6.jsx")),
  M7: React.lazy(() => import("../minigames/M6.jsx")),
  WHIRLPOOL: React.lazy(() => import("../minigames/M4B.jsx")),
  Whirlpool: React.lazy(() => import("../minigames/M4B.jsx")),
  whirlpool: React.lazy(() => import("../minigames/M4B.jsx")),
  SANCTUARY: React.lazy(() => import("../minigames/M4A.jsx")),
  sanctuary: React.lazy(() => import("../minigames/M4A.jsx")),
};

const TITLE_MAP = {
  M1A: "The Locked Volume",
  M1B: "Restricted Archive",
  M1b: "Restricted Archive",
  M2: "Fragment Assembly",
  M3: "Bridge Network",
  M4A: "Vishnu Sanctuary",
  M4B: "The Drowned Bloom",
  M4C: "Temple Shape Grid",
  M4c: "Temple Shape Grid",
  M5: "The Lighthouse Signal",
  M6: "Sequence Lock",
  M7: "Final Sequence",
  WHIRLPOOL: "The Drowned Bloom",
};

export default function MinigameLoader({ id, onComplete }) {
  const normalizedRaw = (id || "").trim();
  // Strip MG prefix if present: MG1A -> M1A, MG2 -> M2, etc.
  const cleaned = normalizedRaw.toUpperCase().replace(/^MG/, "M");

  const resolvedKey = Object.keys(MAP).find(
    (k) => k.toUpperCase() === cleaned || k.toUpperCase() === normalizedRaw.toUpperCase()
  );

  const Component = resolvedKey ? MAP[resolvedKey] : null;
  const puzzleTitle = TITLE_MAP[resolvedKey] || TITLE_MAP[cleaned] || cleaned;

  if (!Component) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-gray-950/95 border border-amber-500/40 rounded-2xl max-w-md mx-auto text-center text-amber-300 font-mono shadow-2xl">
        <AlertTriangle className="w-12 h-12 text-amber-400 mb-3 animate-pulse" />
        <h3 className="text-lg font-bold mb-2">Unknown Minigame Protocol</h3>
        <p className="text-xs text-gray-300 mb-4">
          Challenge ID <span className="font-bold text-amber-400 font-mono">"{id}"</span> could not be resolved in the index.
        </p>
        <button
          type="button"
          onClick={() => onComplete && onComplete(true)}
          className="px-4 py-2 bg-amber-500/20 hover:bg-amber-500/40 border border-amber-500/50 rounded-lg text-xs font-bold transition-all text-amber-200"
        >
          Skip / Continue Story
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center">
      {/* Floating Story Progression Bar for Seamless Flow */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-black/85 backdrop-blur-md border border-amber-500/40 px-4 py-2 rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.8)] font-sans text-xs">
        <div className="flex items-center gap-1.5 text-amber-300 font-mono font-bold tracking-wider uppercase">
          <ShieldCheck className="w-4 h-4 text-amber-400" />
          <span>Challenge: {cleaned} ({puzzleTitle})</span>
        </div>
        <span className="text-white/20">|</span>
        <button
          type="button"
          onClick={() => onComplete && onComplete(true)}
          className="flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/50 text-emerald-300 font-bold transition-all hover:scale-105"
          title="Win challenge and proceed to next dialogue"
        >
          <CheckCircle className="w-3.5 h-3.5" />
          <span>Pass Challenge</span>
        </button>
        <button
          type="button"
          onClick={() => onComplete && onComplete(false)}
          className="flex items-center gap-1 px-3 py-1 rounded-full bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-300 font-bold transition-all hover:scale-105"
          title="Fail challenge and take alternative branch"
        >
          <XCircle className="w-3.5 h-3.5" />
          <span>Fail Branch</span>
        </button>
      </div>

      <Suspense
        fallback={
          <div className="flex flex-col items-center justify-center p-12 bg-gray-950/80 border border-cyan-500/30 rounded-2xl max-w-md mx-auto text-center font-mono">
            <Loader2 className="w-8 h-8 text-cyan-400 animate-spin mb-3" />
            <p className="text-xs text-cyan-300 tracking-widest uppercase">
              Initializing {puzzleTitle}...
            </p>
          </div>
        }
      >
        <div className="w-full h-full">
          <Component onComplete={onComplete} />
        </div>
      </Suspense>
    </div>
  );
}
