import {
  useMemo,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
} from "react";
import gsap from "gsap";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";

import { M13_ASSETS } from "./minigameAssets.js";

const DEFAULT_DURATION = 15 * 60;
const STORAGE_KEY = "m13_astral_session";

function saveLocalSession(state) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

function clearLocalSession() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function loadLocalSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors
  }
  return null;
}

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

// Server-authoritative remaining time: reloads derive it from startedAt,
// never from persisted local state, so the clock can't be reset.
function remainingFrom(startedAt, duration) {
  if (!startedAt) return duration;
  const elapsed = Math.max(
    0,
    Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000),
  );
  return Math.max(0, duration - elapsed);
}

const {
  stage1Background,
  stage1Revealed,
  stage2Background,
  gearSystemBackground,
  magnetsImage,
  gearImage1,
  gearImage2,
  gearImage3,
  gearImage4,
  gearImage5,
  gearImage6,
  gearImage7,
  gearImage8,
  gearImage9,
  gearImage10,
  gearImage11,
  transitionVideo,
  finalVideo,
} = M13_ASSETS;

const blueprintImage = stage1Revealed;



const MAGNETS = [
  { id: "m2a", intensity: 2 },
  { id: "m2b", intensity: 2 },
  { id: "m3a", intensity: 3 },
  { id: "m3b", intensity: 3 },
  { id: "m5a", intensity: 5 },
  { id: "m5b", intensity: 5 },
  { id: "m7a", intensity: 7 },
  { id: "m7b", intensity: 7 },
];

const MAGNET_COLOR_INDEX = {
  2: 0,
  3: 1,
  5: 2,
  7: 3,
};

/*
 * Where each magnet rests on the table (viewport %),
 * scattered on the wood either side of the lotus box.
 */
const TABLE_MAGNET_POSITIONS = {
  m2a: [21, 33],
  m5a: [25.5, 46],
  m3b: [21, 59],
  m7a: [25.5, 72],
  m3a: [74.5, 33],
  m7b: [79, 46],
  m2b: [74.5, 59],
  m5b: [79, 72],
};

const getMagnetSpriteIndex = (intensity) =>
  MAGNET_COLOR_INDEX[intensity] ?? 0;

const PETAL_SOLUTION = {
  1: 7,
  2: 3,
  3: 5,
  4: 2,
  5: 3,
};


const GEAR_PIECES = [
  {
    id: "gear-orange-1",
    family: "orange",
    image: gearImage1,
    size: 52,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },
  {
    id: "gear-gold-1",
    family: "orangeGold",
    image: gearImage2,
    size: 55,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },
  {
    id: "gear-split-1",
    family: "split",
    image: gearImage3,
    size: 58,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },
  {
    id: "gear-split-2",
    family: "split",
    image: gearImage4,
    size: 54,
    teeth: 10,
    offsetX: 0,
    offsetY: 25,
  },
  {
    id: "gear-split-3",
    family: "split",
    image: gearImage5,
    size: 56,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },
  {
    id: "gear-split-4",
    family: "split",
    image: gearImage6,
    size: 56,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },
  {
    id: "gear-split-5",
    family: "split",
    image: gearImage7,
    size: 53,
    teeth: 10,
    offsetX: 0,
    offsetY: 25,
  },
  {
    id: "gear-orange-2",
    family: "orange",
    image: gearImage8,
    size: 56,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },
  {
    id: "gear-orange-3",
    family: "orange",
    image: gearImage9,
    size: 52,
    teeth: 10,
    offsetX: 0,
    offsetY: 25,
  },
  {
    id: "gear-red-1",
    family: "red",
    image: gearImage10,
    size: 58,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },
  {
    id: "gear-11",
    family: "pink",
    image: gearImage11,
    size: 56,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },
];


/*
 * Accepted gear(s) for each node. Nodes 3 and 5 take the
 * two near-identical silver/orange gears (gear6, gear7)
 * in either order.
 */
const GEAR_NODE_SOLUTION = {
  1: ["gear-orange-1"],
  2: ["gear-split-1"],
  3: ["gear-split-4", "gear-split-5"],
  4: ["gear-split-2"],
  5: ["gear-split-4", "gear-split-5"],
  6: ["gear-orange-2"],
  7: ["gear-orange-3"],
  8: ["gear-red-1"],
  9: ["gear-gold-1"],
  10: ["gear-split-3"],
  11: ["gear-11"],
};


/*
 * Tray slots (viewport %) for gears 1–11: six on the
 * top row, five on the bottom row.
 */
const TRAY_POSITIONS = [
  [23.5, 74.0],
  [34.22, 74.0],
  [45.0, 74.0],
  [55.72, 74.0],
  [66.0, 74.0],
  [76.5, 74.0],
  [28.44, 85.5],
  [39.5, 85.5],
  [50.5, 85.5],
  [61.0, 85.5],
  [71.5, 85.5],
];


const GEAR_NODES = [
  { id: 1, x: 32.020, y: 19.956 },
  { id: 2, x: 41.815, y: 19.956 },
  { id: 3, x: 57.696, y: 19.845 },
  { id: 4, x: 32.743, y: 48.663 },
  { id: 5, x: 49.471, y: 34.105 },
  { id: 6, x: 57.378, y: 34.105 },
  { id: 7, x: 65.992, y: 34.215 },
  { id: 8, x: 72.379, y: 34.215 },
  { id: 9, x: 41.898, y: 47.481 },
  { id: 10, x: 49.848, y: 47.481 },
  { id: 11, x: 65.992, y: 47.591 },
];


export default function M13({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG13";
  const [stage, setStage] = useState(1);

  const [timerDurationSeconds, setTimerDurationSeconds] = useState(
    session?.timerSeconds || DEFAULT_DURATION
  );
  // Lazy init from the loader session: correct remaining time on first paint,
  // no full-timer flash before the mount sync resolves.
  const [secondsLeft, setSecondsLeft] = useState(() =>
    remainingFrom(session?.startedAt, session?.timerSeconds || DEFAULT_DURATION),
  );
  const [lost, setLost] = useState(false);
  const [won, setWon] = useState(false);

  // First-visit help: open only when neither the backend session (loader
  // session counts — it already POSTed /start) nor a local snapshot exists.
  // Any reload carries startedAt, so the popup stays closed.
  const [autoHelp, setAutoHelp] = useState(
    () => !session?.startedAt && !loadLocalSession(),
  );
  // Full-screen intro until this browser has saved any progress. Keyed on
  // the local snapshot alone: the loader always POSTs /start first, so
  // session.startedAt is set even on a true first visit. It replaces the
  // auto-opened help card, so starting the game clears autoHelp too.
  const [showInstructions, setShowInstructions] = useState(
    () => !loadLocalSession(),
  );

  const [blueLightOn, setBlueLightOn] = useState(false);
  const [stage1ReadyToContinue, setStage1ReadyToContinue] = useState(false);

  const [selectedMagnet, setSelectedMagnet] = useState(null);
  const [placedMagnets, setPlacedMagnets] = useState({});
  const [magnetComplete, setMagnetComplete] = useState(false);

  const [selectedGear, setSelectedGear] = useState(null);
  const [placedGears, setPlacedGears] = useState({});
  const [gearComplete, setGearComplete] = useState(false);
  const [finalVideoPlayed, setFinalVideoPlayed] = useState(false);

  const sessionInitRef = useRef(false);
  const handleEndRef = useRef(false);
  const startedAtRef = useRef(session?.startedAt || null);

  // --- Server sync: prefer loader session (zero hits); 1 GET only when
  // standalone without one; 1 POST start only when no backend session yet.
  // MG13 rules: 900s timer, no lives, no hints, no skip, no resets.
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function syncSession() {
      try {
        // Loader already POSTed /start and hands us startedAt — skip the GET.
        const preloaded = session?.startedAt ? session : null;
        const { data } = preloaded
          ? { data: { game: preloaded, rules: null } }
          : await api.get(`/minigames/status/${minigameId}`);
        const game = data?.game;
        const rules = data?.rules;
        const duration =
          game?.timerSeconds || rules?.timerSeconds || DEFAULT_DURATION;
        setTimerDurationSeconds(duration);
        startedAtRef.current = game?.startedAt || null;
        setSecondsLeft(remainingFrom(game?.startedAt, duration));

        if (game?.completed) {
          clearLocalSession();
          setAutoHelp(false);
          handleEndRef.current = true;
          if (game.won) setWon(true);
          else setLost(true);
          return;
        }

        if (game?.startedAt) {
          const remaining = remainingFrom(game.startedAt, duration);
          if (remaining <= 0) {
            clearLocalSession();
            setAutoHelp(false);
            setLost(true);
          } else {
            const saved = loadLocalSession();
            if (saved) {
              // Returning player — never auto-open help again.
              setAutoHelp(false);
              if (saved.stage !== undefined) setStage(saved.stage);
              if (typeof saved.blueLightOn === "boolean")
                setBlueLightOn(saved.blueLightOn);
              if (saved.placedMagnets) setPlacedMagnets(saved.placedMagnets);
              if (saved.placedGears) setPlacedGears(saved.placedGears);
              if (typeof saved.stage1ReadyToContinue === "boolean")
                setStage1ReadyToContinue(saved.stage1ReadyToContinue);
            } else {
              // Backend session exists but no local snapshot (e.g. fresh
              // login on another device) — not first visit.
              setAutoHelp(false);
            }
          }
          return;
        }

        // No backend session yet = true first visit. Loader will POST /start.
        // Nothing to do here — the MinigameLoader already started it.
      } catch {
        // Ignore storage errors — offline/test play continues locally
      }
    }

    syncSession();
  }, [minigameId, onSessionUpdate, session]);

  useEffect(() => {
    if (won || lost) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setLost(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [won, lost]);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!startedAtRef.current) return;
    const tick = window.setInterval(() => {
      setElapsedSeconds((Date.now() - new Date(startedAtRef.current).getTime()) / 1000);
    }, 1000);
    return () => window.clearInterval(tick);
  }, []);

  const outcome = useMemo(() => {
    if (won)
      return { won: true, retries: 0, hintsUsed: 0, timeTakenSeconds: Math.round(elapsedSeconds) };
    if (lost)
      return { won: false, retries: 0, hintsUsed: 0, timeTakenSeconds: Math.round(elapsedSeconds) };
    return null;
  }, [won, lost, elapsedSeconds]);

  useMinigameOutcome(outcome, onComplete);

  // Record loss once (timer expiry). Minimal: single POST /complete.
  useEffect(() => {
    if (!lost || won || handleEndRef.current) return;
    handleEndRef.current = true;
    clearLocalSession();
    api
      .post("/minigames/complete", {
        minigameId,
        won: false,
        retries: 0,
        hintsUsed: 0,
        timeTakenSeconds: Math.round(elapsedSeconds),
      })
      .catch(() => {
        // Ignore storage errors
      });
  }, [lost, won, minigameId, elapsedSeconds]);

  // Record win once, before the story advances (avoids 403 race).
  useEffect(() => {
    if (!won || handleEndRef.current) return;
    handleEndRef.current = true;
    clearLocalSession();
    api
      .post("/minigames/complete", {
        minigameId,
        won: true,
        retries: 0,
        hintsUsed: 0,
        timeTakenSeconds: Math.round(elapsedSeconds),
      })
      .catch(() => {
        // Ignore storage errors
      });
  }, [won, minigameId, elapsedSeconds]);


  /* =======================================================
     STAGE 1 — BLUE LIGHT VISUAL
  ======================================================= */

  // Persist frontend progress (stage + placements). Timer stays
  // server-authoritative via startedAt, so reloads can't reset it.
  useEffect(() => {
    if (won || lost || showInstructions) return;
    saveLocalSession({
      stage,
      blueLightOn,
      stage1ReadyToContinue,
      placedMagnets,
      placedGears,
    });
  }, [
    stage,
    blueLightOn,
    stage1ReadyToContinue,
    placedMagnets,
    placedGears,
    won,
    lost,
    showInstructions,
  ]);


  const activateBlueLight = () => {
    if (blueLightOn) return;

    setBlueLightOn(true);
    setStage1ReadyToContinue(false);

    window.setTimeout(() => {
      setStage1ReadyToContinue(true);
    }, 950);
  };


  const continueFromStage1 = () => {
    if (!blueLightOn) return;
    setStage(2);
  };


  const placeMagnet = (petalId) => {
    if (!selectedMagnet) return;

    const magnet = MAGNETS.find(
      (item) => item.id === selectedMagnet
    );

    if (!magnet) return;

    setPlacedMagnets((previous) => ({
      ...previous,
      [petalId]: {
        ...magnet,
      },
    }));

    setSelectedMagnet(null);
  };


  useEffect(() => {
    const count = Object.keys(placedMagnets).length;

    if (count !== 5) {
      setMagnetComplete(false);
      return;
    }

    const correct = Object.entries(PETAL_SOLUTION).every(
      ([petal, intensity]) =>
        placedMagnets[petal]?.intensity === intensity
    );

    setMagnetComplete(correct);
  }, [placedMagnets]);


  /*
   * Once every magnet is correct, give the player a moment
   * to see the "Configuration Matched" message, then play
   * the transition video.
   */
  useEffect(() => {
    if (stage !== 2 || !magnetComplete) return;

    const timer = window.setTimeout(() => {
      setStage("video");
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [stage, magnetComplete]);


  const videoRef = useRef(null);

  /*
   * Once the gear system is solved, show the completed
   * box briefly, then play the final video before the
   * win screen.
   */
  useEffect(() => {
    if (stage !== 3 || !gearComplete || finalVideoPlayed) return;

    const timer = window.setTimeout(() => {
      setStage("finalVideo");
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [stage, gearComplete, finalVideoPlayed]);


  useEffect(() => {
    if (stage !== "video" && stage !== "finalVideo") return;

    const video = videoRef.current;
    if (!video) return;

    /*
     * Browsers may block autoplay with sound.
     * Fall back to muted playback if that happens.
     */
    video.play().catch(() => {
      video.muted = true;
      video.play().catch(() => {});
    });
  }, [stage]);


  const finishVideo = () => {
    setStage(3);
  };


  const finishFinalVideo = () => {
    setFinalVideoPlayed(true);
    setStage(3);
  };


  const getFieldRadius = (intensity) => {
    const radii = {
      2: 30,
      3: 48,
      5: 70,
      7: 94,
    };

    return radii[intensity] || 30;
  };


  const getFieldLineCount = (intensity) => {
    const counts = {
      2: 2,
      3: 4,
      5: 5,
      7: 7,
    };

    return counts[intensity] || 2;
  };


  const getFieldOpacity = (intensity) => {
    const opacity = {
      2: 0.42,
      3: 0.58,
      5: 0.72,
      7: 0.88,
    };

    return opacity[intensity] || 0.42;
  };


  const getFieldLineWidth = (intensity) => {
    const widths = {
      2: 1,
      3: 1.4,
      5: 1.7,
      7: 2,
    };

    return widths[intensity] || 1;
  };


  /* =======================================================
     ROBUST GEAR WIN CHECK
  ======================================================= */

  const isWinningGearArrangement = (configuration) => {
    const nodeIds = Object.keys(GEAR_NODE_SOLUTION);

    if (Object.keys(configuration).length !== 11) {
      return false;
    }

    return nodeIds.every(
      (nodeId) =>
        GEAR_NODE_SOLUTION[nodeId].includes(
          configuration[nodeId]
        )
    );
  };


  const selectGear = (gearId) => {
    if (gearComplete) return;

    setSelectedGear(gearId);
  };


  const placeGearOnNode = (
    nodeId,
    gearId = selectedGear
  ) => {
    if (gearComplete) return;
    if (!gearId) return;

    const gear = GEAR_PIECES.find(
      (item) => item.id === gearId
    );

    if (!gear) return;

    setPlacedGears((previous) => {
      const next = { ...previous };

      /*
       * Find where this gear currently sits (if it is
       * already on the board) so it can be moved.
       */
      const sourceNode = Object.keys(next).find(
        (key) => String(next[key]) === String(gearId)
      );

      if (String(sourceNode) === String(nodeId)) {
        setSelectedGear(null);
        return previous;
      }

      const displacedGear = next[nodeId];

      if (sourceNode) {
        delete next[sourceNode];
      }

      next[nodeId] = gearId;

      /*
       * Moving a gear onto an occupied node swaps them.
       * A gear coming from the tray sends the displaced
       * gear back to the tray instead.
       */
      if (displacedGear && sourceNode) {
        next[sourceNode] = displacedGear;
      }

      /*
       * IMPORTANT:
       * Check the completed arrangement immediately.
       * This means the win screen does not have to wait
       * for another click or another render.
       */
      if (isWinningGearArrangement(next)) {
        setGearComplete(true);
        setSelectedGear(null);
      } else {
        setGearComplete(false);
        setSelectedGear(null);
      }

      return next;
    });
  };


  const handleGearDragStart = (
    event,
    gearId
  ) => {
    if (gearComplete) return;

    event.dataTransfer.setData(
      "gearId",
      gearId
    );

    event.dataTransfer.effectAllowed =
      "move";

    setSelectedGear(gearId);
  };


  const handleNodeDrop = (
    event,
    nodeId
  ) => {
    event.preventDefault();
    event.stopPropagation();

    if (gearComplete) return;

    const gearId =
      event.dataTransfer.getData(
        "gearId"
      );

    if (!gearId) return;

    placeGearOnNode(
      nodeId,
      gearId
    );
  };


  const handleNodeDragOver = (
    event
  ) => {
    if (gearComplete) return;

    event.preventDefault();

    event.dataTransfer.dropEffect =
      "move";
  };


  /*
   * Secondary safety check.
   */
  useEffect(() => {
    if (
      isWinningGearArrangement(
        placedGears
      )
    ) {
      setGearComplete(true);
      setSelectedGear(null);
    }
  }, [placedGears]);


  const handleNodeClick = (
    nodeId,
    placedId
  ) => {
    if (gearComplete) return;

    if (selectedGear) {
      /*
       * Clicking the selected gear's own node
       * simply deselects it.
       */
      if (selectedGear === placedId) {
        setSelectedGear(null);
        return;
      }

      placeGearOnNode(nodeId);
      return;
    }

    /*
     * Nothing selected: pick up the gear on this node
     * so it can be moved to another node.
     */
    if (placedId) {
      setSelectedGear(placedId);
    }
  };


  /*
   * Dropping a placed gear anywhere off the nodes
   * returns it to the tray.
   */
  const handleBoardDragOver = (event) => {
    if (gearComplete) return;

    event.preventDefault();
  };


  const handleBoardDrop = (event) => {
    event.preventDefault();

    if (gearComplete) return;

    const gearId =
      event.dataTransfer.getData("gearId");

    if (!gearId) return;

    setPlacedGears((previous) => {
      const next = { ...previous };

      Object.keys(next).forEach((key) => {
        if (String(next[key]) === String(gearId)) {
          delete next[key];
        }
      });

      return next;
    });

    setSelectedGear(null);
  };


  const resetGearGame = () => {
    setSelectedGear(null);
    setPlacedGears({});
    setGearComplete(false);
  };


  const resetGame = () => {
    clearLocalSession();
    setStage(1);
    setSecondsLeft(timerDurationSeconds);
    setLost(false);
    setWon(false);
    handleEndRef.current = false;

    setBlueLightOn(false);
    setStage1ReadyToContinue(false);

    setSelectedMagnet(null);
    setPlacedMagnets({});
    setMagnetComplete(false);

    setSelectedGear(null);
    setPlacedGears({});
    setGearComplete(false);
    setFinalVideoPlayed(false);
  };


  if (showInstructions && !won && !lost) {
    return (
      <M13Instructions
        onStart={() => {
          setShowInstructions(false);
          setAutoHelp(false);
        }}
      />
    );
  }


  /* =======================================================
     STAGE 1
  ======================================================= */

  if (stage === 1) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-black text-[#f3e4bf]">

        <InfoButton key={`help-1-${autoHelp}`} stage={1} defaultOpen={autoHelp} />

        <div
          className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-[950ms] ease-in-out ${
            blueLightOn
              ? "opacity-0"
              : "opacity-100"
          }`}
          style={{
            backgroundImage:
              `url(${stage1Background})`,
          }}
        />

        <div
          className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-[950ms] ease-in-out ${
            blueLightOn
              ? "opacity-100"
              : "opacity-0"
          }`}
          style={{
            backgroundImage:
              `url(${stage1Revealed})`,
          }}
        />

        <div
          className={`pointer-events-none absolute inset-0 transition-all duration-[950ms] ${
            blueLightOn
              ? "bg-blue-950/5"
              : "bg-black/10"
          }`}
        />

        <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-black/55 via-black/15 to-transparent" />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

        <div
          className={`pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/10 blur-[90px] transition-all duration-[1200ms] ${
            blueLightOn
              ? "scale-125 opacity-100"
              : "scale-75 opacity-0"
          }`}
        />

        <div className="absolute left-1/2 top-7 z-20 w-[90%] -translate-x-1/2 text-center">

          <p className="font-mono text-[10px] uppercase tracking-[0.5em] text-[#d0b789]/75">
            Restoration Chamber
          </p>

          <div className="mt-1 flex items-center justify-center gap-2">
            <span className="rounded border border-[#c0a365]/60 bg-[#101522]/80 px-3 py-1 font-mono text-xs font-bold text-[#f4e6c4]">
              Time: {formatTime(secondsLeft)}
            </span>
          </div>

          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-[0.12em] text-[#f4e6c4] drop-shadow-[0_3px_10px_rgba(0,0,0,0.8)] md:text-4xl">
            The Astral Mechanism
          </h1>

          <p className="mt-2 text-[11px] text-[#d4c09a]/70">
            {blueLightOn
              ? "The hidden blueprint has been revealed"
              : "Recover the lost construction blueprint"}
          </p>

        </div>


        <div className="absolute bottom-8 left-1/2 z-30 -translate-x-1/2">

          {!blueLightOn ? (
            <button
              type="button"
              onClick={activateBlueLight}
              className="group relative flex min-w-[250px] items-center gap-4 rounded-2xl border border-blue-200/35 bg-[#101522]/85 px-5 py-4 shadow-[0_15px_45px_rgba(0,0,0,0.55),0_0_35px_rgba(40,100,255,0.12)] backdrop-blur-md transition-all duration-300 hover:border-blue-200/70 hover:bg-[#111d35]/95"
            >

              <div className="relative flex h-14 w-14 items-center justify-center">

                <div className="absolute h-12 w-12 rounded-full bg-blue-400/10 blur-xl transition group-hover:bg-blue-400/25" />

                <div className="relative flex h-11 w-5 items-end justify-center rounded-b-md border border-blue-200/30 bg-gradient-to-b from-[#9ba5ae] via-[#52616e] to-[#222a31] shadow-[0_0_15px_rgba(65,130,255,0.25)]">

                  <div className="absolute -top-2 h-5 w-8 rounded-full border border-blue-200/50 bg-[#53677c] shadow-[0_0_15px_rgba(80,150,255,0.5)]" />

                  <div className="absolute -bottom-1 h-1.5 w-3 rounded-full bg-blue-300 shadow-[0_0_12px_rgba(90,170,255,0.9)]" />

                </div>

              </div>

              <div className="text-left">

                <div className="text-[9px] uppercase tracking-[0.28em] text-blue-100/75">
                  Blue Light
                </div>

                <div className="mt-1 text-sm text-[#d9e9f8]">
                  Reveal Blueprint
                </div>

                <div className="mt-1 text-[8px] uppercase tracking-[0.16em] text-blue-200/45">
                  Click to activate
                </div>

              </div>

              <div className="ml-auto text-blue-200/70 transition-transform duration-300 group-hover:translate-x-1">
                →
              </div>

            </button>
          ) : (
            <div className="flex flex-col items-center gap-3">

              <div className="rounded-full border border-blue-200/30 bg-[#101522]/70 px-5 py-2 text-[9px] uppercase tracking-[0.24em] text-blue-100/70 backdrop-blur-md">
                Blueprint revealed
              </div>

              <button
                type="button"
                onClick={continueFromStage1}
                disabled={!stage1ReadyToContinue}
                className={`rounded-md border px-7 py-3 text-[9px] uppercase tracking-[0.25em] transition-all duration-500 ${
                  stage1ReadyToContinue
                    ? "border-[#c1a361] bg-[#b79652]/15 text-[#dbc68d] shadow-[0_0_25px_rgba(205,167,88,0.12)] hover:bg-[#b79652]/25"
                    : "cursor-wait border-[#71654f]/40 bg-black/20 text-[#766b57]"
                }`}
              >
                {stage1ReadyToContinue
                  ? "Continue to Magnetic Testing →"
                  : "Reading Blueprint…"}
              </button>

            </div>
          )}

        </div>


        <div className="absolute bottom-8 left-7 z-20 hidden md:block">

          <div className="rounded-lg border border-white/10 bg-black/25 px-4 py-3 backdrop-blur-sm">

            <div className="font-mono text-[7px] uppercase tracking-[0.3em] text-[#c7b38d]/55">
              M-13 · STAGE 01
            </div>

            <div className="mt-1 text-[10px] text-[#dfd0b0]/65">
              {blueLightOn
                ? "Optical reconstruction active"
                : "Blueprint awaiting illumination"}
            </div>

          </div>

        </div>

        {lost && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="rounded-xl border border-red-500/50 bg-[#17100b] p-6 text-center shadow-2xl">
              <h3 className="font-serif text-2xl text-red-300">Time Expired</h3>
              <p className="mt-2 text-sm text-[#e0d6c5]">The astral mechanism went dark.</p>
              <button
                type="button"
                onClick={resetGame}
                className="mt-4 rounded-md border border-[#b98a3c] bg-[#17100b] px-6 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#e2c27e] hover:bg-[#8d5e20]/40"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

      </div>
    );
  }


  /* =======================================================
     STAGE 2
  ======================================================= */

  if (stage === 2) {
    const PETALS = [
      { id: 1, x: 52, y: 32 },
      { id: 2, x: 43, y: 43 },
      { id: 3, x: 60.5, y: 43 },
      { id: 4, x: 46, y: 63 },
      { id: 5, x: 57, y: 60 },
    ];

    return (
      <div
        className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#090604] bg-center bg-no-repeat text-[#eee3cc]"
        style={{
          backgroundImage:
            `url("${stage2Background}")`,
          backgroundSize: "100% 100%",
        }}
      >

        <InfoButton key={`help-2-${autoHelp}`} stage={2} defaultOpen={autoHelp} />

        <BlueprintViewer />

        {/* Magnets resting on the table either side of the box */}
        {MAGNETS.map((magnet) => {

          const used = Object.values(
            placedMagnets
          ).some(
            (item) =>
              item?.id === magnet.id
          );

          if (used) return null;

          const isSelected =
            selectedMagnet === magnet.id;

          const [left, top] =
            TABLE_MAGNET_POSITIONS[magnet.id];

          return (
            <button
              key={magnet.id}
              type="button"
              aria-label="Magnetic ring"
              onClick={() =>
                setSelectedMagnet(
                  isSelected
                    ? null
                    : magnet.id
                )
              }
              className={`fixed z-40 h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-center bg-no-repeat transition-all duration-200 ${
                isSelected
                  ? "scale-110 border-[#9cc8f5] shadow-[0_0_0_4px_rgba(121,169,220,0.25),0_0_32px_rgba(121,169,220,0.6)]"
                  : "border-[#b68a5a] shadow-[0_10px_22px_rgba(0,0,0,0.7)] hover:scale-105 hover:border-[#e0b47a]"
              }`}
              style={{
                left: `${left}%`,
                top: `${top}%`,
                backgroundImage:
                  `url("${magnetsImage}")`,
                backgroundSize:
                  "400% auto",
                backgroundPosition:
                  `${
                    getMagnetSpriteIndex(
                      magnet.intensity
                    ) * 33.333333
                  }% 50%`,
              }}
            />
          );
        })}



        <main className="relative z-10 h-screen overflow-hidden">

          <div className="flex h-screen flex-col items-center overflow-hidden px-7 pb-4 pt-4">

            <div className="mb-2 text-center">

              <div className="text-[8px] uppercase tracking-[0.5em] text-[#c1a47d]/70">
                Magnetic Testing Chamber
              </div>

              <div className="mt-1 flex items-center justify-center gap-2">
                <span className="rounded border border-[#c0a365]/60 bg-[#17120e]/80 px-3 py-1 font-mono text-xs font-bold text-[#f0e2c8]">
                  Time: {formatTime(secondsLeft)}
                </span>
              </div>

              <h2 className="mt-1 font-serif text-3xl text-[#f0e2c8] drop-shadow-[0_3px_12px_rgba(0,0,0,0.85)]">
                The Five-Point Lotus
              </h2>

              <p className="mt-0.5 text-[9px] text-[#b4a28b]">
                {selectedMagnet
                  ? "Ring selected — click a petal to place it."
                  : "Pick up a magnetic ring from the table and place it on a petal."}
              </p>

            </div>


            <div className="relative h-[calc(100vh-92px)] w-full max-w-[1250px]">

              <div className="fixed inset-0 z-10 pointer-events-none">

                <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/10 via-transparent to-black/20" />

                {PETALS.map((petal) => {

                  const placed =
                    placedMagnets[petal.id];

                  const radius = placed
                    ? getFieldRadius(
                        placed.intensity
                      )
                    : 0;

                  const lineCount = placed
                    ? getFieldLineCount(
                        placed.intensity
                      )
                    : 0;

                  const opacity = placed
                    ? getFieldOpacity(
                        placed.intensity
                      )
                    : 0;

                  const width = placed
                    ? getFieldLineWidth(
                        placed.intensity
                      )
                    : 1;

                  return (
                    <button
                      key={petal.id}
                      type="button"
                      aria-label={`Petal ${petal.id}${
                        placed
                          ? `, intensity ${placed.intensity}`
                          : ", empty"
                      }`}
                      onClick={() =>
                        placeMagnet(petal.id)
                      }
                      className="fixed z-30 -translate-x-1/2 -translate-y-1/2 pointer-events-auto outline-none"
                      style={{
                        left: `${petal.x}%`,
                        top: `${petal.y}%`,
                        width: 120,
                        height: 120,
                      }}
                    >

                      {placed && (
                        <div
  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
  style={{
    left: "calc(65% - 48px)",
    top: "50%",
    width: radius * 2,
    height: radius * 2,
  }}
>

                          {Array.from(
                            {
                              length:
                                lineCount,
                            },
                            (_, ring) => {

                              const progress =
                                (ring + 1) /
                                lineCount;

                              const size =
                                Math.max(
                                  24,
                                  radius *
                                    2 *
                                    progress
                                );

                              return (
                                <div
                                  key={ring}
                                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                                  style={{
                                    width: size,
                                    height: size,
                                    border: `${width}px solid rgba(93,167,235,${opacity})`,
                                    boxShadow: `0 0 9px rgba(75,147,226,${
                                      opacity * 0.7
                                    })`,
                                  }}
                                />
                              );
                            }
                          )}

                        </div>
                      )}


                      {!placed && (
                        <div className="relative z-40 flex h-[66px] w-[66px] items-center justify-center rounded-full border border-[#f0c879]/80 bg-[#2a170c]/60 shadow-[0_0_0_4px_rgba(25,12,5,0.18),0_0_26px_rgba(238,186,91,0.25)] backdrop-blur-[1px] transition-all duration-200 hover:scale-105 hover:border-[#ffe0a0]">

                          <span className="text-[25px] font-light leading-none text-[#f1ce82]">
                            +
                          </span>

                        </div>
                      )}


                      {placed && (
                        <div
                          className="relative z-50 h-[68px] w-[68px] rounded-full border-2 border-[#c79a68] bg-center bg-no-repeat shadow-[0_7px_24px_rgba(0,0,0,0.7)]"
                          style={{
                            backgroundImage:
                              `url("${magnetsImage}")`,
                            backgroundSize:
                              "400% auto",
                            backgroundPosition:
                              `${
                                getMagnetSpriteIndex(
                                  placed.intensity
                                ) *
                                33.333333
                              }% 50%`,
                            mixBlendMode:
                              "screen",
                          }}
                        />
                      )}

                    </button>
                  );
                })}

              </div>


              {magnetComplete && (
                <div className="fixed left-1/2 top-[14%] z-[90] -translate-x-1/2 rounded-lg border border-[#527d5d] bg-[#203126]/95 px-6 py-3 text-center shadow-[0_0_24px_rgba(74,142,89,0.25)]">

                  <div className="text-[9px] uppercase tracking-[0.2em] text-[#8fc39a]">
                    Configuration Matched
                  </div>

                  <div className="mt-1 text-[9px] text-[#769a7d]">
                    Five-point field synchronized.
                  </div>

                </div>
              )}

            </div>


            {magnetComplete && (
              <button
                type="button"
                onClick={() => setStage("video")}
                className="fixed bottom-5 left-1/2 z-[100] -translate-x-1/2 rounded-md border border-[#c0a365] bg-[#17100b]/95 px-8 py-3 text-[10px] uppercase tracking-[0.25em] text-[#ddc78d] shadow-[0_0_28px_rgba(192,163,101,0.3)] backdrop-blur-md transition-all duration-200 hover:bg-[#b79551]/25"
              >
                Continue to Gear Box →
              </button>
            )}

            {lost && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
                <div className="rounded-xl border border-red-500/50 bg-[#17100b] p-6 text-center shadow-2xl">
                  <h3 className="font-serif text-2xl text-red-300">Time Expired</h3>
                  <p className="mt-2 text-sm text-[#e0d6c5]">The astral mechanism went dark.</p>
                  <button
                    type="button"
                    onClick={resetGame}
                    className="mt-4 rounded-md border border-[#b98a3c] bg-[#17100b] px-6 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#e2c27e] hover:bg-[#8d5e20]/40"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            )}

          </div>

        </main>

      </div>
    );
  }


  /* =======================================================
     TRANSITION VIDEO (between Stage 2 and Stage 3)
  ======================================================= */

  if (stage === "video") {
    return (
      <div className="fixed inset-0 z-[300] flex h-screen w-screen items-center justify-center overflow-hidden bg-black">

        <video
          ref={videoRef}
          src={transitionVideo}
          autoPlay
          playsInline
          onEnded={finishVideo}
          onError={finishVideo}
          className="absolute inset-0 h-full w-full object-cover"
        />

        <button
          type="button"
          onClick={finishVideo}
          className="absolute bottom-6 right-6 z-10 rounded-md border border-[#c0a365]/70 bg-[#17100b]/80 px-6 py-2.5 text-[9px] uppercase tracking-[0.25em] text-[#ddc78d] backdrop-blur-md transition-all duration-200 hover:bg-[#b79551]/25"
        >
          Skip →
        </button>

      </div>
    );
  }


  /* =======================================================
     FINAL VIDEO (after the gear system is solved)
  ======================================================= */

  if (stage === "finalVideo") {
    return (
      <div className="fixed inset-0 z-[300] flex h-screen w-screen items-center justify-center overflow-hidden bg-black">

        <video
          ref={videoRef}
          src={finalVideo}
          autoPlay
          playsInline
          onEnded={finishFinalVideo}
          onError={finishFinalVideo}
          className="absolute inset-0 h-full w-full object-cover"
        />

        <button
          type="button"
          onClick={finishFinalVideo}
          className="absolute bottom-6 right-6 z-10 rounded-md border border-[#c0a365]/70 bg-[#17100b]/80 px-6 py-2.5 text-[9px] uppercase tracking-[0.25em] text-[#ddc78d] backdrop-blur-md transition-all duration-200 hover:bg-[#b79551]/25"
        >
          Skip →
        </button>

      </div>
    );
  }


  /* =======================================================
     STAGE 3
  ======================================================= */

  return (
    <div
      className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#120b08] text-[#f1dfb7]"
      style={{
        backgroundImage:
          `url("${gearSystemBackground}")`,
        backgroundSize: "100% 100%",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >

      <div
        className="absolute inset-0 h-full w-full overflow-hidden"
        onDragOver={handleBoardDragOver}
        onDrop={handleBoardDrop}
      >

        {!gearComplete && <InfoButton key={`help-3-${autoHelp}`} stage={3} defaultOpen={autoHelp} />}


        <span className="absolute left-[2.5%] top-[3%] z-[100] rounded border border-[#b98a3c]/60 bg-[#17100b]/90 px-3 py-1.5 font-mono text-xs font-bold text-[#e2c27e]">
          Time: {formatTime(secondsLeft)}
        </span>


        {!gearComplete && (
          <button
            type="button"
            onClick={resetGearGame}
            className="absolute right-[calc(2.5%+52px)] top-[3%] z-[100] rounded-md border border-[#b98a3c]/80 bg-[#17100b]/90 px-5 py-2.5 text-[9px] uppercase tracking-[0.25em] text-[#e2c27e] shadow-[0_0_22px_rgba(185,138,60,0.2)] backdrop-blur-sm transition-all duration-200 hover:border-[#d5ad5d] hover:bg-[#8d5e20]/40 hover:shadow-[0_0_30px_rgba(185,138,60,0.32)] active:scale-95"
            aria-label="Reset gear game"
          >
            ↻ Reset Gears
          </button>
        )}


        {GEAR_NODES.map((node) => {

          const placedId =
            placedGears[node.id];

          const placedGear =
            placedId
              ? GEAR_PIECES.find(
                  (gear) =>
                    gear.id ===
                    placedId
                )
              : null;

          return (
            <div
              key={node.id}
              className="absolute z-30 -translate-x-1/2 -translate-y-1/2 transition-transform"
              style={{
                left: `${node.x}%`,
                top: `${node.y}%`,
              }}
              onDragOver={
                handleNodeDragOver
              }
              onDrop={(event) =>
                handleNodeDrop(
                  event,
                  node.id
                )
              }
              onClick={() =>
                handleNodeClick(
                  node.id,
                  placedId
                )
              }
            >

              {!placedGear && (
                <div
                  className={`flex h-[52px] w-[52px] cursor-pointer items-center justify-center rounded-full border-2 transition ${
                    selectedGear
                      ? "border-[#ffd15a] bg-[#e8a928]/20 shadow-[0_0_24px_rgba(244,181,58,0.45)]"
                      : "border-[#d6a73d]/70 bg-[#8d5a1b]/15"
                  }`}
                >
                  <div className="h-3 w-3 rounded-full bg-[#f5c45a] shadow-[0_0_12px_rgba(255,194,66,0.9)]" />
                </div>
              )}


              {placedGear && (
                <div
                  draggable={!gearComplete}
                  onDragStart={(event) =>
                    handleGearDragStart(
                      event,
                      placedGear.id
                    )
                  }
                  onDragEnd={() =>
                    setSelectedGear(null)
                  }
                  className={`rounded-full transition ${
                    gearComplete
                      ? "cursor-default"
                      : "cursor-grab active:cursor-grabbing"
                  } ${
                    selectedGear === placedGear.id
                      ? "shadow-[0_0_30px_rgba(255,209,90,0.75)] ring-2 ring-[#ffd15a]"
                      : ""
                  }`}
                >
                  <GearVisual
                    image={
                      placedGear.image
                    }
                    size={Math.round(
                      placedGear.size *
                        1.9
                    )}
                    placed
                  />
                </div>
              )}

            </div>
          );
        })}


        {GEAR_PIECES.map(
          (gear, index) => {

            const isPlaced =
              Object.values(
                placedGears
              ).includes(
                gear.id
              );

            const isSelected =
              selectedGear ===
              gear.id;

          const [left, top] =
            TRAY_POSITIONS[index];

          return (

            <button
              key={gear.id}
              type="button"
              draggable={!isPlaced && !gearComplete}
              onDragStart={(event) =>
                handleGearDragStart(event, gear.id)
              }
              onClick={() =>
                !isPlaced &&
                !gearComplete &&
                selectGear(gear.id)
              }
              disabled={isPlaced || gearComplete}
              className={`absolute z-20 h-[9.6%] w-[13.2%] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-lg transition ${
                isPlaced
                  ? "cursor-default opacity-20"
                  : isSelected
                  ? "bg-[#5b2d0e]/40 shadow-[0_0_25px_rgba(235,164,57,0.35)]"
                  : "hover:bg-[#51250e]/20"
              }`}
              style={{
                left: `${left}%`,
                top: `${top}%`,
              }}
              aria-label={`Gear ${index + 1}`}
            >

              <GearVisual
                image={gear.image}
                size={54}
              />

            </button>
          );
        })}


        {/* ===================================================
            COMPLETION MESSAGE
        =================================================== */}

        {gearComplete && finalVideoPlayed && !lost && (
          <M13Victory
            onContinue={() => setWon(true)}
            onReplay={resetGame}
            continued={won}
          />
        )}

        {lost && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="rounded-xl border border-red-500/50 bg-[#17100b] p-6 text-center shadow-2xl">
              <h3 className="font-serif text-2xl text-red-300">Time Expired</h3>
              <p className="mt-2 text-sm text-[#e0d6c5]">The astral mechanism went dark.</p>
              <button
                type="button"
                onClick={resetGame}
                className="mt-4 rounded-md border border-[#b98a3c] bg-[#17100b] px-6 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#e2c27e] hover:bg-[#8d5e20]/40"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}


/* =========================================================
   VICTORY SCREEN
   ---------------------------------------------------------
   The eleven gears fly in and lock into a ring around an
   astrolabe dial, light bursts from the centre, then the
   title is struck letter by letter. Everything keeps
   turning gently afterwards.
========================================================= */

const VICTORY_TITLE = "Restored";
const VICTORY_LINE = "Eleven wheels turn as one, and the heavens keep time once more.";
const VICTORY_RING_RADIUS = 122;
const VICTORY_SPARKS = 28;
const VICTORY_MOTES = 16;
const CINZEL = { fontFamily: "'Cinzel', serif" };

/*
  onContinue records the win (server + story hand-off); once it has
  been pressed, `continued` disables the button and hides restart.
*/
function M13Victory({ onContinue, onReplay, continued }) {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const gears = gsap.utils.toArray(".v-gear");
      const ringX = (i) =>
        Math.cos((i / gears.length) * Math.PI * 2 - Math.PI / 2) *
        VICTORY_RING_RADIUS;
      const ringY = (i) =>
        Math.sin((i / gears.length) * Math.PI * 2 - Math.PI / 2) *
        VICTORY_RING_RADIUS;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(gears, { x: ringX, y: ringY });
        gsap.set(".v-spark, .v-flash, .v-mote", { autoAlpha: 0 });
        gsap.set(".v-dial-line", { strokeDashoffset: 0 });
        gsap.from(".v-reveal", { autoAlpha: 0, duration: 0.6 });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        tl.from(".v-veil", { autoAlpha: 0, duration: 0.7 })
          .from(".v-frame", { autoAlpha: 0, scale: 0.9, duration: 0.9 }, 0.15)
          .from(".v-corner", {
            autoAlpha: 0,
            scale: 0,
            rotation: -90,
            duration: 0.6,
            stagger: 0.08,
            ease: "back.out(2.2)",
          }, 0.45)

          // Astrolabe dial draws itself in
          .to(".v-dial-line", {
            strokeDashoffset: 0,
            duration: 1.1,
            stagger: 0.12,
            ease: "power2.inOut",
          }, 0.5)
          .from(".v-tick", {
            autoAlpha: 0,
            scale: 0,
            transformOrigin: "50% 50%",
            duration: 0.3,
            stagger: { each: 0.025, from: "random" },
          }, 0.9)

          // Gears fly in from all sides and lock into the ring
          .fromTo(gears, {
            x: (i) => ringX(i) * 4.5 + gsap.utils.random(-120, 120),
            y: (i) => ringY(i) * 4.5 + gsap.utils.random(-120, 120),
            rotation: () => gsap.utils.random(-540, 540),
            scale: 0.3,
            autoAlpha: 0,
          }, {
            x: ringX,
            y: ringY,
            rotation: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 0.9,
            stagger: 0.07,
            ease: "back.out(1.3)",
          }, 1.0)
          .to(gears, {
            scale: 1.18,
            duration: 0.14,
            yoyo: true,
            repeat: 1,
            stagger: 0.03,
            ease: "power1.inOut",
          }, 2.55)

          // Light bursts from the centre as the last gear locks
          .fromTo(".v-flash",
            { autoAlpha: 0, scale: 0.2 },
            { autoAlpha: 1, scale: 2.4, duration: 0.35, ease: "power2.out" },
            2.6)
          .to(".v-flash", { autoAlpha: 0, duration: 0.9 }, 2.95)
          .fromTo(".v-spark",
            { x: 0, y: 0, scale: 1, autoAlpha: 1 },
            {
              x: () => gsap.utils.random(-260, 260),
              y: () => gsap.utils.random(-260, 260),
              scale: 0,
              autoAlpha: 0,
              duration: () => gsap.utils.random(0.9, 1.6),
              ease: "expo.out",
            },
            2.62)
          .from(".v-emblem", {
            scale: 0,
            rotation: -180,
            autoAlpha: 0,
            duration: 0.8,
            ease: "back.out(2)",
          }, 2.65)

          // Text
          .from(".v-label-char", {
            autoAlpha: 0,
            y: 10,
            duration: 0.4,
            stagger: 0.03,
          }, 2.9)
          .from(".v-title-char", {
            yPercent: 110,
            rotationX: -95,
            autoAlpha: 0,
            transformOrigin: "50% 100%",
            duration: 0.8,
            stagger: 0.07,
            ease: "back.out(1.6)",
          }, 3.15)
          .from(".v-divider", { scaleX: 0, duration: 0.8, ease: "power2.inOut" }, 3.7)
          .from(".v-line-word", {
            autoAlpha: 0,
            y: 8,
            filter: "blur(6px)",
            duration: 0.5,
            stagger: 0.05,
          }, 3.9)
          .from(".v-action", { autoAlpha: 0, y: 18, duration: 0.6 }, 4.5);

        // Idle loops once everything has settled
        tl.add(() => {
          gsap.to(".v-orbit", {
            rotation: 360,
            duration: 90,
            repeat: -1,
            ease: "none",
          });
          gsap.to(".v-gear-img", {
            rotation: (i) => (i % 2 ? -360 : 360),
            duration: 14,
            repeat: -1,
            ease: "none",
          });
          gsap.to(".v-dial", {
            rotation: -360,
            duration: 120,
            repeat: -1,
            ease: "none",
          });
          gsap.to(".v-emblem", {
            scale: 1.08,
            duration: 2.2,
            yoyo: true,
            repeat: -1,
            ease: "sine.inOut",
          });
          gsap.to(".v-glow", {
            autoAlpha: 0.55,
            scale: 1.12,
            duration: 3,
            yoyo: true,
            repeat: -1,
            ease: "sine.inOut",
          });
          gsap.to(".v-title", {
            textShadow:
              "0 0 26px rgba(240,200,110,0.55), 0 4px 18px rgba(0,0,0,0.9)",
            duration: 2.4,
            yoyo: true,
            repeat: -1,
            ease: "sine.inOut",
          });
        }, 5.1);

        gsap.utils.toArray(".v-mote").forEach((mote) => {
          const rise = gsap.utils.random(7, 12);
          const startX = gsap.utils.random(-300, 300);

          gsap.timeline({
            repeat: -1,
            delay: gsap.utils.random(2.6, 7),
          })
            .fromTo(mote,
              { x: startX, y: gsap.utils.random(120, 320) },
              {
                x: startX + gsap.utils.random(-60, 60),
                y: "-=420",
                duration: rise,
                ease: "none",
              })
            .fromTo(mote,
              { autoAlpha: 0 },
              { autoAlpha: gsap.utils.random(0.4, 0.8), duration: rise * 0.25 },
              0)
            .to(mote, { autoAlpha: 0, duration: rise * 0.3 }, rise * 0.7);
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={rootRef}
      className="absolute inset-0 z-[200] flex items-center justify-center overflow-hidden"
    >

      {/* Veil over the gear board */}
      <div className="v-veil absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(40,24,10,0.82),rgba(0,0,0,0.94)_70%)] backdrop-blur-[5px]" />

      {/* Rising gold dust */}
      <div className="pointer-events-none absolute left-1/2 top-1/2">
        {Array.from({ length: VICTORY_MOTES }, (_, i) => (
          <span
            key={i}
            className="v-mote absolute h-1 w-1 rounded-full bg-[#f2d38a] opacity-0 shadow-[0_0_8px_rgba(242,211,138,0.9)]"
          />
        ))}
      </div>

      <div
        className="v-frame v-reveal relative flex w-[min(600px,92vw)] flex-col items-center px-6 pb-10 pt-8 text-center"
        role="dialog"
        aria-label="The Astral Mechanism is restored"
      >

        {/* Ornate double border */}
        <div className="pointer-events-none absolute inset-0 rounded-sm border border-[#b9904a]/70 bg-[linear-gradient(180deg,rgba(33,21,10,0.96),rgba(17,10,5,0.97))] shadow-[0_0_90px_rgba(214,173,89,0.28),inset_0_0_60px_rgba(0,0,0,0.75)]" />
        <div className="pointer-events-none absolute inset-[7px] rounded-sm border border-[#b9904a]/30" />

        {[
          "left-0 top-0",
          "right-0 top-0 rotate-90",
          "bottom-0 right-0 rotate-180",
          "bottom-0 left-0 -rotate-90",
        ].map((position) => (
          <div
            key={position}
            className={`absolute ${position} h-12 w-12`}
          >
            <svg
              viewBox="0 0 48 48"
              className="v-corner h-full w-full text-[#d6ad59]"
              aria-hidden="true"
            >
              <path
                d="M3 30 V3 H30 M9 22 V9 H22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M3 3 L13 13"
                stroke="currentColor"
                strokeWidth="1"
              />
              <circle cx="15" cy="15" r="2.5" fill="currentColor" />
            </svg>
          </div>
        ))}


        {/* Gear ring around the astrolabe */}
        <div className="relative h-[300px] w-[300px] max-[420px]:scale-[0.82]">

          <div className="v-glow absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#d99a3a]/25 opacity-30 blur-3xl" />

          <svg
            viewBox="-100 -100 200 200"
            className="v-dial absolute left-1/2 top-1/2 h-[200px] w-[200px] -translate-x-1/2 -translate-y-1/2 text-[#d6ad59]"
            aria-hidden="true"
          >
            {[92, 74, 46].map((r) => (
              <circle
                key={r}
                className="v-dial-line"
                r={r}
                fill="none"
                stroke="currentColor"
                strokeOpacity={r === 74 ? 0.45 : 0.8}
                strokeWidth={r === 92 ? 1.4 : 0.8}
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset="1"
              />
            ))}
            {[0, 45, 90, 135].map((angle) => (
              <line
                key={angle}
                className="v-dial-line"
                x1="-92"
                y1="0"
                x2="92"
                y2="0"
                transform={`rotate(${angle})`}
                stroke="currentColor"
                strokeOpacity="0.3"
                strokeWidth="0.6"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset="1"
              />
            ))}
            {Array.from({ length: 24 }, (_, i) => (
              <line
                key={i}
                className="v-tick"
                x1="0"
                y1="-92"
                x2="0"
                y2={i % 2 ? -86 : -80}
                transform={`rotate(${i * 15})`}
                stroke="currentColor"
                strokeWidth={i % 2 ? 0.8 : 1.4}
              />
            ))}
          </svg>

          {/* Central sun emblem */}
          <div className="v-emblem absolute left-1/2 top-1/2 -ml-8 -mt-8 flex h-16 w-16 items-center justify-center rounded-full border border-[#e6c27a] bg-[radial-gradient(circle,#5a3a14,#24160a)] shadow-[0_0_40px_rgba(230,180,90,0.6)]">
            <svg viewBox="-20 -20 40 40" className="h-9 w-9 text-[#f4d58d]" aria-hidden="true">
              <path
                d="M0 -16 L4 -4 L16 0 L4 4 L0 16 L-4 4 L-16 0 L-4 -4 Z"
                fill="currentColor"
              />
              <circle r="3.5" fill="#24160a" />
            </svg>
          </div>

          {/* Flash and sparks */}
          <div className="pointer-events-none absolute left-1/2 top-1/2">
            <div className="v-flash absolute -ml-20 -mt-20 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(255,240,200,0.95),rgba(240,190,90,0.45)_40%,transparent_70%)] opacity-0" />
            {Array.from({ length: VICTORY_SPARKS }, (_, i) => (
              <span
                key={i}
                className="v-spark absolute -ml-[3px] -mt-[3px] h-1.5 w-1.5 rounded-full bg-[#ffe3a3] opacity-0 shadow-[0_0_10px_rgba(255,214,130,1)]"
              />
            ))}
          </div>

          {/* The eleven restored gears */}
          <div className="v-orbit absolute left-1/2 top-1/2 h-0 w-0">
            {GEAR_PIECES.map((gear) => (
              <div
                key={gear.id}
                className="v-gear absolute -ml-6 -mt-6 h-12 w-12 drop-shadow-[0_4px_6px_rgba(0,0,0,0.7)]"
              >
                <img
                  src={gear.image}
                  alt=""
                  draggable={false}
                  className="v-gear-img h-full w-full select-none object-contain"
                />
              </div>
            ))}
          </div>

        </div>


        {/* Text */}
        <div className="relative mt-2">

          <p
            className="text-[11px] uppercase tracking-[0.45em] text-[#c9a560]"
            aria-label="The Astral Mechanism"
            style={CINZEL}
          >
            {"The Astral Mechanism".split("").map((ch, i) => (
              <span key={i} aria-hidden="true" className="v-label-char inline-block">
                {ch === " " ? " " : ch}
              </span>
            ))}
          </p>

          <h1
            className="v-title mt-3 text-4xl font-bold uppercase tracking-[0.16em] text-[#f6e2ae] [perspective:800px] [text-shadow:0_4px_18px_rgba(0,0,0,0.9)] sm:text-6xl"
            aria-label={VICTORY_TITLE}
            style={CINZEL}
          >
            {VICTORY_TITLE.split("").map((ch, i) => (
              <span key={i} aria-hidden="true" className="v-title-char inline-block">
                {ch}
              </span>
            ))}
          </h1>

          <div className="v-divider mx-auto my-5 flex w-56 items-center gap-3">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#d6ad59]" />
            <div className="h-1.5 w-1.5 rotate-45 bg-[#d6ad59]" />
            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#d6ad59]" />
          </div>

          <p
            className="mx-auto max-w-sm font-serif text-base italic leading-relaxed text-[#d8c393]"
            aria-label={VICTORY_LINE}
          >
            {VICTORY_LINE.split(" ").map((word, i) => (
              <span key={i} aria-hidden="true" className="v-line-word inline-block">
                {word}&nbsp;
              </span>
            ))}
          </p>

          <div className="v-action mt-8 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={onContinue}
              disabled={continued}
              className="border border-[#c9a560] bg-[#1a1008]/90 px-9 py-3 text-xs uppercase tracking-[0.3em] text-[#ecd08f] shadow-[0_0_28px_rgba(201,165,96,0.25)] transition-all duration-200 hover:bg-[#c9a560]/20 hover:shadow-[0_0_40px_rgba(201,165,96,0.45)] disabled:cursor-default disabled:opacity-60 disabled:hover:bg-[#1a1008]/90"
              style={CINZEL}
            >
              {continued ? "The heavens turn…" : "Continue →"}
            </button>

            {!continued && (
              <button
                type="button"
                onClick={onReplay}
                className="text-[10px] uppercase tracking-[0.3em] text-[#a88e62] transition hover:text-[#ecd08f]"
                style={CINZEL}
              >
                ↻ Turn the Wheels Again
              </button>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}


/*
 * Full-screen intro shown on first visit. Also exported for the
 * public /m13-instructions route in App.jsx.
 */
export function M13Instructions({ onStart, startLabel = "Start Game" }) {
  const introSteps = [
    "Activate the blue light to reveal the hidden blueprint beneath the chamber glass.",
    "Match each magnetic ring to its correct petal strength in the five-point lotus puzzle.",
    "Place every gear in its correct node to restore the astral mechanism.",
  ];

  return (
    <main className="fixed inset-0 z-[400] flex min-h-screen items-center justify-center overflow-y-auto bg-[#090806]/95 p-5 text-[#f4e6c4] backdrop-blur-sm">
      <section className="w-full max-w-[560px] rounded-xl border border-[#d6ad59]/70 bg-[#130d08]/95 p-7 shadow-[0_0_40px_rgba(214,173,89,0.2)]">
        <div className="mb-3 text-center text-[10px] font-semibold uppercase tracking-[0.5em] text-[#d6ad59]">
          M13
        </div>

        <h1 className="text-center font-serif text-3xl uppercase tracking-[0.14em] text-[#f8e8bf]">
          The Astral Mechanism
        </h1>

        <p className="mt-4 text-center text-sm leading-relaxed text-[#d9c39b]">
          Restore the lost machinery by working through three linked stages:
          reveal the blueprint, align the magnetic lotus, and rebuild the gear system.
        </p>

        <ol className="mt-6 space-y-3 text-left text-sm leading-relaxed text-[#e4d5a8]">
          {introSteps.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#d6ad59]/80 bg-[#2a190d] font-mono text-[10px] text-[#f0cf83]">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={onStart}
            className="rounded-md border border-[#d6ad59] bg-[#20150c] px-8 py-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#f0cf83] shadow-[0_0_20px_rgba(214,173,89,0.25)] transition hover:bg-[#31210d]"
          >
            {startLabel}
          </button>
        </div>
      </section>
    </main>
  );
}


const STAGE_INSTRUCTIONS = {
  1: {
    title: "Stage 01 · The Blueprint",
    steps: [
      "The construction blueprint is hidden from plain sight.",
      "Click the Blue Light at the bottom of the screen to reveal it.",
      "Once the blueprint has been read, click Continue to Magnetic Testing.",
    ],
  },
  2: {
    title: "Stage 02 · The Five-Point Lotus",
    steps: [
      "Eight magnetic rings rest on the table, in pairs of four strengths.",
      "Click a ring to pick it up, then click a petal to place it.",
      "Each placed ring shows its field strength as rings of light.",
      "Placing a ring on an occupied petal returns the old ring to the table.",
      "Fill all five petals with the correct strengths to synchronise the lotus.",
    ],
  },
  3: {
    title: "Stage 03 · The Gear System",
    steps: [
      "Drag a gear from the tray onto a gold node, or click a gear and then a node.",
      "Placed gears can be dragged — or clicked, then placed — onto another node. Dropping onto an occupied node swaps the two.",
      "Drag a placed gear off the board to return it to the tray.",
      "Use Reset Gears to clear the whole board.",
      "Place all 11 gears in their correct positions to restore the mechanism.",
    ],
  },
};


function InfoButton({ stage, defaultOpen = false }) {
  // Remounted via key when defaultOpen flips, so lazy init is enough.
  const [open, setOpen] = useState(defaultOpen);

  const info = STAGE_INSTRUCTIONS[stage];

  if (!info) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="How to play"
        aria-expanded={open}
        className={`fixed right-[2.5%] top-[3%] z-[150] flex h-10 w-10 items-center justify-center rounded-full border font-serif text-lg italic shadow-[0_0_22px_rgba(185,138,60,0.2)] backdrop-blur-sm transition-all duration-200 ${
          open
            ? "border-[#e2c27e] bg-[#8d5e20]/50 text-[#f4dc9f]"
            : "border-[#b98a3c]/80 bg-[#17100b]/90 text-[#e2c27e] hover:border-[#d5ad5d] hover:bg-[#8d5e20]/40"
        }`}
      >
        i
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-[140]"
            onClick={() => setOpen(false)}
          />

          <div className="fixed right-[2.5%] top-[calc(3%+52px)] z-[150] w-[min(340px,90vw)] rounded-xl border border-[#b98a3c]/70 bg-[#17100b]/95 p-5 text-left shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur-md">

            <div className="flex items-start justify-between gap-3">

              <div>
                <div className="text-[8px] uppercase tracking-[0.35em] text-[#8e7954]">
                  How to Play
                </div>

                <div className="mt-1 font-serif text-lg text-[#f0dcae]">
                  {info.title}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close instructions"
                className="text-lg leading-none text-[#a88e62] transition hover:text-[#f0dcae]"
              >
                ×
              </button>

            </div>

            <ol className="mt-4 space-y-2.5">
              {info.steps.map((step, index) => (
                <li
                  key={index}
                  className="flex gap-3 text-[11px] leading-relaxed text-[#cdb98f]"
                >
                  <span className="font-mono text-[10px] text-[#d6ad59]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

          </div>
        </>
      )}
    </>
  );
}


function BlueprintViewer() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", handleKey);

    return () =>
      window.removeEventListener("keydown", handleKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-[calc(2.5%+52px)] top-[3%] z-[100] flex h-10 items-center rounded-md border border-[#b98a3c]/80 bg-[#17100b]/90 px-5 text-[9px] uppercase tracking-[0.25em] text-[#e2c27e] shadow-[0_0_22px_rgba(185,138,60,0.2)] backdrop-blur-sm transition-all duration-200 hover:border-[#d5ad5d] hover:bg-[#8d5e20]/40"
      >
        View Blueprint
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[250] flex items-center justify-center bg-black/85 p-6 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >

          <img
            src={blueprintImage}
            alt="Construction blueprint"
            onClick={(event) => event.stopPropagation()}
            className="max-h-full max-w-full rounded-lg border border-[#b98a3c]/60 object-contain shadow-[0_0_60px_rgba(0,0,0,0.8)]"
          />

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close blueprint"
            className="absolute right-[2.5%] top-[3%] flex h-10 w-10 items-center justify-center rounded-full border border-[#b98a3c]/80 bg-[#17100b]/90 text-xl leading-none text-[#e2c27e] transition hover:bg-[#8d5e20]/40"
          >
            ×
          </button>

        </div>
      )}
    </>
  );
}


function GearVisual({
  image,
  size = 56,
  fixed = false,
  placed = false,
}) {
  return (
    <div
      className={`relative flex items-center justify-center ${
        fixed
          ? ""
          : "drop-shadow-[0_5px_5px_rgba(0,0,0,0.55)]"
      }`}
      style={{
        width: size,
        height: size,
      }}
    >
      <img
        src={image}
        alt=""
        draggable={false}
        className="h-full w-full object-contain pointer-events-none select-none"
      />
    </div>
  );
}
