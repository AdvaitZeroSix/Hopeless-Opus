import { Suspense } from "react";
import { Loader2 } from "lucide-react";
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
};

/**
 * Mounts the game for an MG* story node. The game reports its own result through
 * `onComplete(success)`; GameSlide only mounts nodes the registry has a game for.
 */
export default function MinigameLoader({ id, onComplete }) {
  const key = (id || "").toUpperCase();
  const game = minigameFor(key);
  const Component = game?.Component;
  const puzzleTitle = TITLE_MAP[key] || key;

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center">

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
