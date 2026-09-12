import React, { Suspense } from "react";
import { Loader2, AlertTriangle } from "lucide-react";

/**
 * Task 8 - MinigameLoader.jsx
 * Dynamic puzzle bridge lazy-loading minigames by ID with fallback.
 */
const MAP = {
  M1: React.lazy(() => import("../Minigames/M1.jsx")),
};

export default function MinigameLoader({ id, onComplete }) {
  const Component = MAP[id];

  if (!Component) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-gray-950/90 border border-amber-500/40 rounded-2xl max-w-md mx-auto text-center text-amber-300 font-mono">
        <AlertTriangle className="w-12 h-12 text-amber-400 mb-3 animate-pulse" />
        <h3 className="text-lg font-bold mb-2">Unknown Minigame Protocol</h3>
        <p className="text-xs text-gray-300 mb-4">
          Minigame with ID <span className="font-bold text-amber-400 font-mono">"{id}"</span> is not registered in the system index.
        </p>
        <button
          type="button"
          onClick={() => onComplete && onComplete(true)}
          className="px-4 py-2 bg-amber-500/20 hover:bg-amber-500/40 border border-amber-500/50 rounded-lg text-xs font-bold transition-all text-amber-200"
        >
          Skip / Bypass Node
        </button>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center p-12 bg-gray-950/80 border border-cyan-500/30 rounded-2xl max-w-md mx-auto text-center font-mono">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin mb-3" />
          <p className="text-xs text-cyan-300 tracking-widest uppercase">
            Initializing Minigame Protocol {id}...
          </p>
        </div>
      }
    >
      <Component onComplete={onComplete} />
    </Suspense>
  );
}
