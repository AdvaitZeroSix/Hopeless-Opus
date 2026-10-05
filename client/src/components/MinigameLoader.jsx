import { Suspense } from "react";
import { Loader2, CheckCircle, XCircle, ShieldCheck } from "lucide-react";
import { minigameFor } from "../minigames/registry.js";

const TITLE_MAP = {
  MG1A: "The Locked Volume",
  MG1B: "Restricted Archive",
  MG1BD: "Restricted Archive",
  MG2: "Fragment Assembly",
  MG3: "Bridge Network",
  MG4A: "Vishnu Sanctuary",
  MG4B: "The Drowned Bloom",
  MG4C: "Temple Shape Grid",
  MG5: "The Lighthouse Signal",
  MG6: "Sequence Lock",
  MG7: "Labyrinth of Lights",
  MG12: "The Stepwell Maze",
  MG11: "The Celestial Compass",
  MG9C: "The Merchant's Web",
};

/**
 * Mounts the game for an MG* story node. The game reports its own result through
 * `onComplete(success)`; GameSlide only mounts nodes the registry has a game for.
 */
export default function MinigameLoader({ id, onComplete }) {
  const key = (id || "").toUpperCase();
  const { Component } = minigameFor(key);
  const puzzleTitle = TITLE_MAP[key] || key;

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center">
      {/* Force a result to test either branch. Dev builds only — in production this
          would let a team skip every puzzle. */}
      {import.meta.env.DEV && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-black/85 backdrop-blur-md border border-amber-500/40 px-4 py-2 rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.8)] font-sans text-xs">
          <div className="flex items-center gap-1.5 text-amber-300 font-mono font-bold tracking-wider uppercase">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>Challenge: {key} ({puzzleTitle})</span>
          </div>
          <span className="text-white/20">|</span>
          <button
            type="button"
            onClick={() => onComplete(true)}
            className="flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/50 text-emerald-300 font-bold transition-all hover:scale-105"
            title="Win challenge and proceed to next dialogue"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Pass Challenge</span>
          </button>
          <button
            type="button"
            onClick={() => onComplete(false)}
            className="flex items-center gap-1 px-3 py-1 rounded-full bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-300 font-bold transition-all hover:scale-105"
            title="Fail challenge and take alternative branch"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Fail Branch</span>
          </button>
        </div>
      )}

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
          {/* key: a fresh mount per node, so MG1B and MG1Bd never share state */}
          <Component key={key} onComplete={onComplete} />
        </div>
      </Suspense>
    </div>
  );
}
