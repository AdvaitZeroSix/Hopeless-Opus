import { useEffect, useMemo, useRef, useState } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";
import assetMap from "../story/cloudinaryAssetMap.json";

const RINGS = 6;
const SECTORS = 14;
const ANGLE_PER_SECTOR = 360 / SECTORS;
const SIZE = 760;
const CX = SIZE / 2;
const CY = SIZE / 2;
const INNER_RADIUS = 78;
const OUTER_RADIUS = 342;
const RING_WIDTH = (OUTER_RADIUS - INNER_RADIUS) / RINGS;

const HIDDEN_CELLS = new Set();

const COLORS = [
  { id: "red", label: "RED", hex: "#ff263b" },
  { id: "orange", label: "ORANGE", hex: "#ff9718" },
  { id: "yellow", label: "YELLOW", hex: "#ffe500" },
  { id: "green", label: "GREEN", hex: "#20e466" },
  { id: "cyan", label: "CYAN", hex: "#16f5ff" },
  { id: "blue", label: "DARK BLUE", hex: "#2857ff" },
  { id: "magenta", label: "MAGENTA", hex: "#ff20d8" },
  { id: "maroon", label: "DARK RED / MAROON", hex: "#b8424e" },
];

const LEVEL_ENDPOINT_CELLS = {
  red: [
    [4, 13],
    [2, 6],
  ],
  orange: [
    [5, 4],
    [6, 8],
  ],
  yellow: [
    [6, 11],
    [4, 10],
  ],
  green: [
    [1, 3],
    [5, 8],
  ],
  cyan: [
    [6, 12],
    [6, 7],
  ],
  blue: [
    [5, 11],
    [5, 2],
  ],
  magenta: [
    [1, 14],
    [3, 3],
  ],
  maroon: [
    [3, 2],
    [1, 9],
  ],
};

const ENDPOINTS = Object.fromEntries(
  COLORS.map((color) => [
    color.id,
    LEVEL_ENDPOINT_CELLS[color.id].map(([ring, sector]) => ({
      ring: ring - 1,
      sector: sector - 1,
    })),
  ])
);

const keyOf = (ring, sector) => `${ring}-${sector}`;

const isPlayableCell = (ring, sector) =>
  ring >= 0 &&
  ring < RINGS &&
  sector >= 0 &&
  sector < SECTORS &&
  !HIDDEN_CELLS.has(keyOf(ring, sector));

const ENDPOINT_KEYS = new Set(
  COLORS.flatMap((color) =>
    ENDPOINTS[color.id].map((cell) => keyOf(cell.ring, cell.sector))
  )
);

function polarPoint(radius, angleDeg) {
  const angle = ((angleDeg - 90) * Math.PI) / 180;

  return {
    x: CX + radius * Math.cos(angle),
    y: CY + radius * Math.sin(angle),
  };
}

function sectorPath(ring, sector, inset = 1.5) {
  const r0 = INNER_RADIUS + ring * RING_WIDTH + inset;
  const r1 = INNER_RADIUS + (ring + 1) * RING_WIDTH - inset;

  const a0 = sector * ANGLE_PER_SECTOR + 0.7;
  const a1 = (sector + 1) * ANGLE_PER_SECTOR - 0.7;

  const p0 = polarPoint(r0, a0);
  const p1 = polarPoint(r0, a1);
  const p2 = polarPoint(r1, a1);
  const p3 = polarPoint(r1, a0);

  return [
    `M ${p0.x} ${p0.y}`,
    `A ${r0} ${r0} 0 0 1 ${p1.x} ${p1.y}`,
    `L ${p2.x} ${p2.y}`,
    `A ${r1} ${r1} 0 0 0 ${p3.x} ${p3.y}`,
    "Z",
  ].join(" ");
}

function cellCenter(ring, sector) {
  const radius = INNER_RADIUS + (ring + 0.5) * RING_WIDTH;
  const angle = (sector + 0.5) * ANGLE_PER_SECTOR;

  return polarPoint(radius, angle);
}

const FIRST_MIRROR_CELLS = {
  red: [4, 12],
  orange: [5, 3],
  yellow: [6, 10],
  green: [1, 4],
  cyan: [6, 13],
  blue: [5, 12],
  magenta: [1, 1],
  maroon: [3, 1],
};

const FIRST_MIRRORS = Object.fromEntries(
  COLORS.map((color) => [
    color.id,
    {
      ring: FIRST_MIRROR_CELLS[color.id][0] - 1,
      sector: FIRST_MIRROR_CELLS[color.id][1] - 1,
    },
  ])
);

const MIRROR_CELLS = Array.from(
  { length: RINGS * SECTORS },
  (_, index) => {
    const ring = Math.floor(index / SECTORS);
    const sector = index % SECTORS;

    return {
      id: `mirror-${index + 1}`,
      ring,
      sector,
    };
  }
).filter(
  (mirror) =>
    isPlayableCell(mirror.ring, mirror.sector) &&
    !ENDPOINT_KEYS.has(keyOf(mirror.ring, mirror.sector))
);

const MIRROR_BY_CELL = new Map(
  MIRROR_CELLS.map((mirror) => [
    keyOf(mirror.ring, mirror.sector),
    mirror,
  ])
);

const DELTAS = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

function moveCell(cell, direction) {
  const [dr, ds] = DELTAS[direction];

  const ring = cell.ring + dr;
  const sector = (cell.sector + ds + SECTORS) % SECTORS;

  if (!isPlayableCell(ring, sector)) return null;

  return {
    ring,
    sector,
  };
}

function directionBetween(from, to) {
  if (!from || !to) return null;

  if (
    to.ring === from.ring - 1 &&
    to.sector === from.sector
  ) {
    return 0;
  }

  if (
    to.ring === from.ring + 1 &&
    to.sector === from.sector
  ) {
    return 2;
  }

  if (
    (to.sector - from.sector + SECTORS) % SECTORS === 1 &&
    to.ring === from.ring
  ) {
    return 1;
  }

  if (
    (from.sector - to.sector + SECTORS) % SECTORS === 1 &&
    to.ring === from.ring
  ) {
    return 3;
  }

  return null;
}

function directionAngle(direction) {
  return [270, 0, 90, 180][direction];
}

function vectorFromAngle(angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;

  return {
    x: Math.cos(rad),
    y: Math.sin(rad),
  };
}

function angleFromVector(vector) {
  return (Math.atan2(vector.y, vector.x) * 180) / Math.PI;
}

function normalizeAngle(angle) {
  let value = angle % 360;

  if (value < 0) value += 360;

  return value;
}

function cellVector(from, to) {
  const a = cellCenter(from.ring, from.sector);
  const b = cellCenter(to.ring, to.sector);

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;

  return {
    x: dx / length,
    y: dy / length,
  };
}

function reflectVector(incomingVector, mirrorSurfaceAngle) {
  const surfaceRad = (mirrorSurfaceAngle * Math.PI) / 180;

  const tx = Math.cos(surfaceRad);
  const ty = Math.sin(surfaceRad);

  const dot =
    incomingVector.x * tx +
    incomingVector.y * ty;

  return {
    x: 2 * dot * tx - incomingVector.x,
    y: 2 * dot * ty - incomingVector.y,
  };
}

function directionVector(direction) {
  return vectorFromAngle(directionAngle(direction));
}

function mirrorAnglesForIncoming(mirrorCell, incomingDirection) {
  const incoming = directionVector(incomingDirection);
  const incomingAngle = angleFromVector(incoming);

  const choices = [];

  for (let direction = 0; direction < 4; direction += 1) {
    const neighbour = moveCell(mirrorCell, direction);

    if (!neighbour) continue;

    const outgoing = cellVector(
      mirrorCell,
      neighbour
    );

    const outgoingAngle = angleFromVector(outgoing);

    const surfaceAngle =
      normalizeAngle(
        incomingAngle +
          ((((outgoingAngle -
            incomingAngle +
            540) %
            360) -
            180) /
            2)
      ) % 180;

    choices.push({
      direction,
      surfaceAngle,
    });
  }

  return Array.from(
    { length: 4 },
    (_, direction) =>
      choices.find(
        (choice) =>
          choice.direction === direction
      ) || null
  );
}

function getReflectionChoice(
  mirrorCell,
  incomingDirection,
  state
) {
  const choices = mirrorAnglesForIncoming(
    mirrorCell,
    incomingDirection
  );

  const valid = choices.filter(Boolean);

  if (!valid.length) return null;

  return (
    choices[state % 4] ||
    valid[state % valid.length]
  );
}

const MIRROR_ORIENTATIONS = [
  180,
  120,
  360,
  60,
];

function reflectDirection(
  incomingDirection,
  mirrorState,
  mirrorCell = null
) {
  if (mirrorCell) {
    const choice = getReflectionChoice(
      mirrorCell,
      incomingDirection,
      mirrorState
    );

    return choice
      ? choice.direction
      : incomingDirection;
  }

  const incoming =
    directionVector(incomingDirection);

  const reflected = reflectVector(
    incoming,
    MIRROR_ORIENTATIONS[
      mirrorState % 4
    ]
  );

  const angle = normalizeAngle(
    angleFromVector(reflected)
  );

  const candidates = [
    270,
    0,
    90,
    180,
  ];

  let best = 0;
  let error = Infinity;

  candidates.forEach(
    (candidate, index) => {
      const d = Math.abs(
        ((angle -
          candidate +
          180) %
          360) -
          180
      );

      if (d < error) {
        error = d;
        best = index;
      }
    }
  );

  return best;
}

const MIRROR_STATE_COUNT = 4;

function makeInitialMirrorState() {
  return Object.fromEntries(
    MIRROR_CELLS.map(
      (mirror) => [mirror.id, 0]
    )
  );
}

function makeInitialActivated() {
  return new Set();
}

const DEFAULT_DURATION = 120; // MG4A rule: timerSeconds 120
const STORAGE_KEY = "mg4a_labyrinth_session";

function saveLocalSession(data) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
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

function traceRay(
  colorId,
  mirrorState,
  activatedMirrors
) {
  const source = ENDPOINTS[colorId][0];
  const target = ENDPOINTS[colorId][1];
  const first = FIRST_MIRRORS[colorId];

  const segments = [];

  if (
    !source ||
    !target ||
    !first ||
    !isPlayableCell(
      first.ring,
      first.sector
    )
  ) {
    return {
      segments,
      connected: false,
      waitingAt: null,
      bounced: 0,
    };
  }

  const launchDirection =
    directionBetween(
      source,
      first
    );

  if (launchDirection == null) {
    return {
      segments,
      connected: false,
      waitingAt: null,
      bounced: 0,
    };
  }

  let current = source;
  let direction = launchDirection;

  let waitingAt = null;
  let bounced = 0;

  const visited = new Set();

  const maxSteps =
    RINGS * SECTORS * 8;

  for (
    let step = 0;
    step < maxSteps;
    step += 1
  ) {
    const next = moveCell(
      current,
      direction
    );

    if (!next) break;

    const fromPoint =
      cellCenter(
        current.ring,
        current.sector
      );

    const toPoint =
      cellCenter(
        next.ring,
        next.sector
      );

    segments.push({
      from: fromPoint,
      to: toPoint,
      direction,
    });

    const nextKey = keyOf(
      next.ring,
      next.sector
    );

    if (
      nextKey ===
      keyOf(
        target.ring,
        target.sector
      )
    ) {
      return {
        segments,
        connected: true,
        waitingAt: null,
        bounced,
      };
    }

    if (ENDPOINT_KEYS.has(nextKey)) {
      break;
    }

    const mirror =
      MIRROR_BY_CELL.get(
        nextKey
      );

    if (mirror) {
      if (
        !activatedMirrors.has(
          mirror.id
        )
      ) {
        waitingAt = mirror.id;
        break;
      }

      const state =
        mirrorState[
          mirror.id
        ] ?? 0;

      const choice =
        getReflectionChoice(
          next,
          direction,
          state
        );

      if (!choice) break;

      const reflectedDirection =
        choice.direction;

      const visitKey =
        `${mirror.id}:${direction}:${state}:${reflectedDirection}`;

      if (
        visited.has(visitKey)
      ) {
        break;
      }

      visited.add(visitKey);

      const mirrorPoint =
        cellCenter(
          next.ring,
          next.sector
        );

      const incomingAngle =
        directionAngle(direction);

      const reflectedAngle =
        directionAngle(
          reflectedDirection
        );

      segments.push({
        from: {
          x:
            mirrorPoint.x -
            Math.cos(
              (incomingAngle *
                Math.PI) /
                180
            ) *
              7,
          y:
            mirrorPoint.y -
            Math.sin(
              (incomingAngle *
                Math.PI) /
                180
            ) *
              7,
        },
        to: mirrorPoint,
        direction,
        reflection: true,
      });

      segments.push({
        from: mirrorPoint,
        to: {
          x:
            mirrorPoint.x +
            Math.cos(
              (reflectedAngle *
                Math.PI) /
                180
            ) *
              7,
          y:
            mirrorPoint.y +
            Math.sin(
              (reflectedAngle *
                Math.PI) /
                180
            ) *
              7,
        },
        direction:
          reflectedDirection,
        reflection: true,
      });

      current = next;
      direction =
        reflectedDirection;

      bounced += 1;
      continue;
    }

    current = next;
  }

  return {
    segments,
    connected: false,
    waitingAt,
    bounced,
  };
}

export default function M7({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG4A";
  const [
    mirrorState,
    setMirrorState,
  ] = useState(
    makeInitialMirrorState
  );

  const [
    activatedMirrors,
    setActivatedMirrors,
  ] = useState(
    makeInitialActivated
  );

  const [
    moves,
    setMoves,
  ] = useState(0);

  const [resets, setResets] = useState(0);
  const [timerDuration, setTimerDuration] = useState(DEFAULT_DURATION);
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_DURATION);
  const [started, setStarted] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  // Frontend mirrors of backend counters: persisted locally, reconciled on sync.
  // (MG4A: maxLives null → unlimited, maxHints 0 → hint stays a free local nudge.)
  const [lives, setLives] = useState(3);
  const [hints, setHints] = useState(0);
  const [showInstructions, setShowInstructions] = useState(false);

  const sessionInitRef = useRef(false);
  const recordedRef = useRef(false);

  // Sync with server once: restore remaining time from startedAt so reload keeps timer.
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function sync() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        const game = data?.game;
        const duration =
          game?.timerSeconds || data?.rules?.timerSeconds || DEFAULT_DURATION;
        setTimerDuration(duration);
        if (game?.retries !== undefined) setResets(game.retries);
        if (game?.livesLeft !== undefined) setLives(game.livesLeft);
        if (game?.hintsUsed !== undefined) setHints(game.hintsUsed);

        if (game?.completed) {
          clearLocalSession();
          setStarted(true);
          setShowInstructions(false);
          recordedRef.current = true;
          if (!game.won) {
            setTimeUp(true);
            setGameOver(true);
          } else {
            setSecondsLeft((prev) => prev);
          }
          return;
        }

        if (game?.startedAt) {
          const elapsed = Math.max(
            0,
            Math.floor(
              (Date.now() - new Date(game.startedAt).getTime()) / 1000
            )
          );
          const remaining = Math.max(0, duration - elapsed);
          setSecondsLeft(remaining);
          if (remaining <= 0) {
            clearLocalSession();
            setStarted(true);
            setShowInstructions(false);
            setTimeUp(true);
            setGameOver(true);
          } else {
            // Backend says a run is in progress: popup only on true first view
            // (no local progress yet). Plain reloads restore silently.
            const saved = loadLocalSession();
            if (saved?.mirrorState) setMirrorState(saved.mirrorState);
            if (saved?.activated)
              setActivatedMirrors(new Set(saved.activated));
            if (typeof saved?.moves === "number") setMoves(saved.moves);
            if (typeof saved?.lives === "number") setLives(saved.lives);
            if (typeof saved?.hints === "number") setHints(saved.hints);
            if (!saved) setShowInstructions(true);
            setStarted(true);
          }
          return;
        }
      } catch (err) {
        console.warn("Could not sync minigame status from server:", err);
      }

      // No server session yet: create it (single POST per playthrough).
      try {
        const { data } = await api.post("/minigames/start", { minigameId });
        const duration = data?.game?.timerSeconds || DEFAULT_DURATION;
        setTimerDuration(duration);
        setSecondsLeft(duration);
        if (data?.game?.retries !== undefined) setResets(data.game.retries);
        if (data?.game?.livesLeft !== undefined) setLives(data.game.livesLeft);
        if (data?.game?.hintsUsed !== undefined) setHints(data.game.hintsUsed);
        onSessionUpdate?.(data?.game);
      } catch (err) {
        console.warn("Could not start minigame on server:", err);
      }
      setShowInstructions(true);
      setStarted(true);
    }

    sync();
  }, [minigameId, onSessionUpdate]);

  // Persist board locally so reload restores puzzle (timer stays server-authoritative).
  useEffect(() => {
    if (!started || recordedRef.current) return;
    saveLocalSession({
      mirrorState,
      activated: [...activatedMirrors],
      moves,
      resets,
      lives,
      hints,
    });
  }, [mirrorState, activatedMirrors, moves, resets, lives, hints, started]);

  const [
    message,
    setMessage,
  ] = useState("");

  const rays = useMemo(
    () =>
      Object.fromEntries(
        COLORS.map((color) => [
          color.id,
          traceRay(
            color.id,
            mirrorState,
            activatedMirrors
          ),
        ])
      ),
    [
      mirrorState,
      activatedMirrors,
    ]
  );

  const connectedChannels =
    COLORS.filter(
      (color) =>
        rays[color.id].connected
    );

  const solved =
    connectedChannels.length ===
    COLORS.length;

  const isLoss = started && !solved && (timeUp || gameOver);

  // Clock freezes on win so the win outcome stays referentially stable and
  // useMinigameOutcome's delayed onComplete can actually fire (MG7 -> 5301).
  useEffect(() => {
    if (!started || timeUp || gameOver || solved) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setTimeUp(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [started, timeUp, gameOver, solved]);

  // Single POST per playthrough: retries bundled here (MG4A trackResets false → no per-reset hits).
  useEffect(() => {
    if ((!solved && !isLoss) || recordedRef.current) return;
    recordedRef.current = true;
    clearLocalSession();
    const timeTaken = solved
      ? Math.max(0, timerDuration - secondsLeft)
      : timerDuration;
    api
      .post("/minigames/complete", {
        minigameId,
        won: solved,
        retries: resets,
        hintsUsed: hints,
        timeTakenSeconds: timeTaken,
      })
      .then(({ data }) => onSessionUpdate?.(data?.game))
      .catch((err) => {
        console.warn("Could not record minigame result on server:", err);
      });
  }, [solved, isLoss, minigameId, resets, hints, timerDuration, secondsLeft, onSessionUpdate]);

  // Memoized so its reference only changes on a real result transition.
  // secondsLeft is intentionally excluded: it is captured at the moment
  // solved flips true, then frozen so the delayed onComplete isn't reset
  // by every clock tick.
  const outcome = useMemo(() => (
    solved
      ? { won: true, retries: resets, hintsUsed: hints, timeTakenSeconds: Math.max(0, timerDuration - secondsLeft) }
      : isLoss
      ? { won: false, retries: resets, hintsUsed: hints, timeTakenSeconds: timerDuration }
      : null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [solved, isLoss, resets, hints, timerDuration]);
  useMinigameOutcome(outcome, onComplete);

  const progress = Math.round(
    (connectedChannels.length /
      COLORS.length) *
      100
  );

  function rotateMirror(id) {
    if (!started || solved || isLoss) return;

    const currentState =
      mirrorState[id] ?? 0;

    const nextState =
      (currentState + 1) % 4;

    setMirrorState(
      (current) => ({
        ...current,
        [id]: nextState,
      })
    );

    setActivatedMirrors(
      (current) => {
        const next =
          new Set(current);

        next.add(id);

        return next;
      }
    );

    setMoves(
      (value) => value + 1
    );

    setMessage("");
  }

  function reset() {
    if (!started || timeUp) return;
    setResets((r) => r + 1);
    setMirrorState(
      makeInitialMirrorState()
    );

    setActivatedMirrors(
      makeInitialActivated()
    );

    setMoves(0);
    setMessage("");
  }

  function useHint() {
    if (solved || isLoss) {
      setMessage(
        "ALL CHANNELS ARE ALIGNED"
      );

      return;
    }

    const nextMirrorId =
      COLORS.map(
        (color) =>
          rays[color.id].waitingAt
      ).find(Boolean);

    if (!nextMirrorId) {
      setMessage(
        "NO CURRENT RAY IS AWAITING ADJUSTMENT"
      );

      return;
    }

    const oldState =
      mirrorState[nextMirrorId] ?? 0;

    setMirrorState(
      (current) => ({
        ...current,
        [nextMirrorId]:
          (oldState + 1) % 4,
      })
    );

    setActivatedMirrors(
      (current) => {
        const next =
          new Set(current);

        next.add(
          nextMirrorId
        );

        return next;
      }
    );

    setMoves(
      (value) => value + 1
    );

    setMessage(
      `${nextMirrorId.toUpperCase()} ADJUSTED BY 90°`
    );
  }

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#0b0905] text-[#eee3c7]">

      {/* BACKGROUND */}
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url('${assetMap["spbackground.png"]}')`,
        }}
      />

      <div className="pointer-events-none fixed inset-0 z-[1] bg-[#2b210f]/20" />

      <div className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(circle_at_50%_50%,transparent_24%,rgba(20,12,4,0.12)_62%,rgba(15,8,2,0.62)_100%)]" />

      <div className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(circle_at_50%_40%,rgba(255,214,130,0.08),transparent_42%),radial-gradient(circle_at_80%_20%,rgba(170,120,45,0.08),transparent_30%)]" />

      {/* MAIN FULL-SCREEN AREA */}
      <main className="relative z-20 h-screen w-full overflow-hidden p-4 sm:p-6 lg:p-7">

        <section className="relative h-full min-h-0 min-w-0">

          {/* GAME TITLE */}
          <div className="pointer-events-none absolute left-0 top-[76px] z-30 w-[245px] sm:top-[84px] sm:w-[275px] lg:top-[92px] lg:w-[315px]">

            <div className="border-l border-[#d6bc7a]/35 pl-4">

              <div className="mb-2 text-[8px] font-bold tracking-[0.32em] text-[#d6bc7a]/65">
                ARCHIVE RECORD / SP
              </div>

              <h1 className="text-[24px] font-black leading-[0.98] tracking-[-0.035em] text-[#f0e4c8] sm:text-[28px] lg:text-[30px]">
                LABYRINTH
                <br />
                OF LIGHTS
              </h1>

              <div className="mt-3 h-px w-20 bg-[#c9a957]/40" />

              <p className="mt-3 max-w-[285px] text-[9px] leading-[1.7] tracking-[0.05em] text-[#eadcbd]/55 sm:text-[10px]">
                Adjust the optical mirrors and guide
                each coloured ray toward its
                corresponding receiver according to
                the law of reflection.
              </p>

              <div className="mt-3 text-[7px] font-semibold tracking-[0.2em] text-[#c9a957]/45">
                OBSERVATION CHAMBER / ACTIVE
              </div>

            </div>
          </div>

          {/* OPTICAL BOARD */}
          <div className="pointer-events-none absolute inset-0">

            <div
              className="
                pointer-events-auto
                absolute
                left-1/2
                top-1/2
                aspect-square
                w-[min(88vh,760px)]
                min-w-[320px]
                -translate-x-1/2
                -translate-y-1/2
              "
            >

              <div className="pointer-events-none absolute inset-0 rounded-full bg-[#c9a957]/[0.025] blur-3xl" />

              <svg
                viewBox={`0 0 ${SIZE} ${SIZE}`}
                className="relative h-full w-full select-none"
              >

                <defs>

                  <filter id="softGlow">
                    <feGaussianBlur
                      stdDeviation="5"
                      result="blur"
                    />

                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>

                  <filter id="beamGlow">
                    <feGaussianBlur
                      stdDeviation="4"
                      result="blur"
                    />

                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>

                </defs>

                {/* OUTER CIRCLES */}

                <circle
                  cx={CX}
                  cy={CY}
                  r={OUTER_RADIUS + 8}
                  fill="rgba(35,25,12,0.08)"
                  stroke="rgba(229,211,166,0.30)"
                  strokeWidth="2"
                />

                <circle
                  cx={CX}
                  cy={CY}
                  r={OUTER_RADIUS}
                  fill="rgba(35,25,12,0.08)"
                  stroke="rgba(225,205,155,0.58)"
                  strokeWidth="2"
                />

                {/* GRID CELLS */}

                {Array.from(
                  {
                    length:
                      RINGS * SECTORS,
                  },
                  (_, index) => {
                    const ring =
                      Math.floor(
                        index /
                          SECTORS
                      );

                    const sector =
                      index %
                      SECTORS;

                    if (
                      !isPlayableCell(
                        ring,
                        sector
                      )
                    ) {
                      return null;
                    }

                    return (
                      <path
                        key={keyOf(
                          ring,
                          sector
                        )}
                        d={sectorPath(
                          ring,
                          sector
                        )}
                        fill="rgba(45,32,15,0.08)"
                        stroke="rgba(211,182,115,0.18)"
                        strokeWidth="1"
                      />
                    );
                  }
                )}

                {/* RINGS */}

                {Array.from(
                  {
                    length:
                      RINGS + 1,
                  },
                  (_, index) => {
                    const radius =
                      INNER_RADIUS +
                      index *
                        RING_WIDTH;

                    return (
                      <circle
                        key={`ring-${index}`}
                        cx={CX}
                        cy={CY}
                        r={radius}
                        fill="none"
                        stroke="rgba(211,182,115,0.25)"
                        strokeWidth={
                          index === 0 ||
                          index === RINGS
                            ? 2
                            : 1
                        }
                      />
                    );
                  }
                )}

                {/* SECTORS */}

                {Array.from(
                  {
                    length:
                      SECTORS,
                  },
                  (_, sector) => {
                    const angle =
                      sector *
                      ANGLE_PER_SECTOR;

                    const start =
                      polarPoint(
                        INNER_RADIUS,
                        angle
                      );

                    const end =
                      polarPoint(
                        OUTER_RADIUS,
                        angle
                      );

                    return (
                      <line
                        key={`sector-${sector}`}
                        x1={start.x}
                        y1={start.y}
                        x2={end.x}
                        y2={end.y}
                        stroke="rgba(211,182,115,0.20)"
                        strokeWidth="1"
                      />
                    );
                  }
                )}

                {/* LIGHT RAYS */}

                {COLORS.map(
                  (color) => {
                    const ray =
                      rays[color.id];

                    return (
                      <g
                        key={`ray-${color.id}`}
                        pointerEvents="none"
                      >

                        {ray.segments.map(
                          (
                            segment,
                            index
                          ) => (
                            <g
                              key={`${color.id}-segment-${index}`}
                            >

                              <line
                                x1={
                                  segment
                                    .from
                                    .x
                                }
                                y1={
                                  segment
                                    .from
                                    .y
                                }
                                x2={
                                  segment
                                    .to
                                    .x
                                }
                                y2={
                                  segment
                                    .to
                                    .y
                                }
                                stroke={
                                  color.hex
                                }
                                strokeWidth="13"
                                opacity="0.18"
                                filter="url(#beamGlow)"
                              />

                              <line
                                x1={
                                  segment
                                    .from
                                    .x
                                }
                                y1={
                                  segment
                                    .from
                                    .y
                                }
                                x2={
                                  segment
                                    .to
                                    .x
                                }
                                y2={
                                  segment
                                    .to
                                    .y
                                }
                                stroke={
                                  color.hex
                                }
                                strokeWidth="5.5"
                                strokeLinecap="round"
                              />

                              <line
                                x1={
                                  segment
                                    .from
                                    .x
                                }
                                y1={
                                  segment
                                    .from
                                    .y
                                }
                                x2={
                                  segment
                                    .to
                                    .x
                                }
                                y2={
                                  segment
                                    .to
                                    .y
                                }
                                stroke="white"
                                strokeWidth="1.3"
                                strokeLinecap="round"
                                opacity="0.25"
                              />

                            </g>
                          )
                        )}

                      </g>
                    );
                  }
                )}

                {/* MIRRORS */}

                {MIRROR_CELLS.map(
                  (mirror) => {
                    const point =
                      cellCenter(
                        mirror.ring,
                        mirror.sector
                      );

                    const state =
                      mirrorState[
                        mirror.id
                      ] ?? 0;

                    const activated =
                      activatedMirrors.has(
                        mirror.id
                      );

                    const waitingColor =
                      COLORS.find(
                        (color) =>
                          rays[
                            color.id
                          ].waitingAt ===
                          mirror.id
                      );

                    let angle =
                      MIRROR_ORIENTATIONS[
                        state
                      ];

                    if (
                      waitingColor
                    ) {
                      const waitingRay =
                        rays[
                          waitingColor.id
                        ];

                      const incomingDirection =
                        waitingRay
                          .segments
                          .length >
                        0
                          ? waitingRay
                              .segments[
                              waitingRay
                                .segments
                                .length -
                                1
                            ].direction
                          : null;

                      if (
                        incomingDirection !=
                        null
                      ) {
                        const choice =
                          getReflectionChoice(
                            mirror,
                            incomingDirection,
                            state
                          );

                        if (choice) {
                          angle =
                            choice.surfaceAngle;
                        }
                      }
                    }

                    const rad =
                      (angle *
                        Math.PI) /
                      180;

                    const half =
                      10.5;

                    const dx =
                      Math.cos(rad) *
                      half;

                    const dy =
                      Math.sin(rad) *
                      half;

                    const isWaiting =
                      COLORS.some(
                        (color) =>
                          rays[
                            color.id
                          ].waitingAt ===
                          mirror.id
                      );

                    return (
                      <g
                        key={
                          mirror.id
                        }
                        onClick={() =>
                          rotateMirror(
                            mirror.id
                          )
                        }
                        className="cursor-pointer"
                      >

                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="15"
                          fill="transparent"
                        />

                        <circle
                          cx={point.x}
                          cy={point.y}
                          r={
                            isWaiting
                              ? 12
                              : 9
                          }
                          fill={
                            isWaiting
                              ? "rgba(255,248,220,0.10)"
                              : "rgba(255,248,220,0.045)"
                          }
                          stroke={
                            isWaiting
                              ? "rgba(255,236,190,0.22)"
                              : "transparent"
                          }
                          strokeWidth="1"
                        />

                        <line
                          x1={
                            point.x -
                            dx
                          }
                          y1={
                            point.y -
                            dy
                          }
                          x2={
                            point.x +
                            dx
                          }
                          y2={
                            point.y +
                            dy
                          }
                          stroke={
                            activated
                              ? "#fff7dc"
                              : "#f4ead2"
                          }
                          strokeWidth="5"
                          strokeLinecap="round"
                          opacity={
                            activated
                              ? 0.98
                              : 0.72
                          }
                        />

                        <circle
                          cx={
                            point.x +
                            dx *
                              0.72
                          }
                          cy={
                            point.y +
                            dy *
                              0.72
                          }
                          r="2"
                          fill={
                            activated
                              ? "#d6bc7a"
                              : "#cbd5e1"
                          }
                        />

                      </g>
                    );
                  }
                )}

                {/* ENDPOINTS */}

                {COLORS.map(
                  (color) =>
                    ENDPOINTS[
                      color.id
                    ].map(
                      (
                        cell,
                        endpointIndex
                      ) => {
                        const point =
                          cellCenter(
                            cell.ring,
                            cell.sector
                          );

                        const connected =
                          endpointIndex ===
                            1 &&
                          rays[
                            color.id
                          ].connected;

                        return (
                          <g
                            key={`${color.id}-endpoint-${endpointIndex}`}
                            pointerEvents="none"
                          >

                            <circle
                              cx={
                                point.x
                              }
                              cy={
                                point.y
                              }
                              r="17"
                              fill={
                                color.hex
                              }
                              opacity="0.15"
                              filter="url(#softGlow)"
                            />

                            <circle
                              cx={
                                point.x
                              }
                              cy={
                                point.y
                              }
                              r="9"
                              fill={
                                color.hex
                              }
                              stroke="rgba(255,248,225,0.90)"
                              strokeWidth="1.5"
                              opacity={
                                connected
                                  ? 1
                                  : 0.97
                              }
                            />

                            <circle
                              cx={
                                point.x -
                                2.5
                              }
                              cy={
                                point.y -
                                2.5
                              }
                              r="2"
                              fill="white"
                              opacity="0.82"
                            />

                          </g>
                        );
                      }
                    )
                )}

                {/* CENTER HUB */}

                <circle
                  cx={CX}
                  cy={CY}
                  r={INNER_RADIUS - 5}
                  fill="#050403"
                  stroke="rgba(211,182,115,0.5)"
                  strokeWidth="2"
                />

                <circle
                  cx={CX}
                  cy={CY}
                  r="32"
                  fill="none"
                  stroke="rgba(201,169,87,0.25)"
                  strokeWidth="1"
                />

                <circle
                  cx={CX}
                  cy={CY}
                  r="17"
                  fill="#0b0905"
                  stroke="rgba(255,245,215,0.22)"
                  strokeWidth="1"
                />

                <circle
                  cx={CX}
                  cy={CY}
                  r="5"
                  fill="#d6bc7a"
                  opacity="0.8"
                  filter="url(#softGlow)"
                />

              </svg>

              {solved && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">

                  <div className="rounded-full border border-[#d6bc7a]/30 bg-[#d6bc7a]/10 px-5 py-2 text-[10px] font-black tracking-[0.2em] text-[#f0dfb4] backdrop-blur-md">
                    APPARATUS ALIGNED
                  </div>

                </div>
              )}

            </div>
          </div>

        </section>

        {/* RIGHT PANEL */}
        <aside className="absolute right-4 top-4 z-30 flex w-[300px] max-h-[calc(100%-2rem)] flex-col gap-3 overflow-y-auto sm:right-6 sm:top-6 lg:right-7 lg:top-7">

          {/* PROGRESS */}

          <div className="rounded-2xl border border-[#d6bc7a]/15 bg-[#120e08]/55 p-4 backdrop-blur-xl">

            <div className="mb-4 flex items-center justify-between">

              <span className="text-[10px] font-bold tracking-[0.22em] text-[#d6bc7a]/55">
                CHAMBER PROGRESS
              </span>

              <span className="font-mono text-xs text-[#d6bc7a]">
                {connectedChannels.length}/8
              </span>

            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-[#d6bc7a]/10">

              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8f7135] via-[#d6bc7a] to-[#eee0b9] transition-all duration-300"
                style={{
                  width: `${progress}%`,
                }}
              />

            </div>

            <div className="mt-3 flex items-center justify-between text-[9px] font-semibold tracking-[0.12em] text-[#d6bc7a]/30">

              <span>
                {connectedChannels.length}/8
                RAYS ALIGNED
              </span>

              <span>
                {progress}%
              </span>

            </div>

            <div className="mt-1 text-[8px] font-semibold tracking-[0.12em] text-[#d6bc7a]/25">
              MIRRORS SET:{" "}
              {activatedMirrors.size}/
              {MIRROR_CELLS.length}
            </div>

          </div>

          {/* SPECTRAL CHANNELS */}

          <div className="rounded-2xl border border-[#d6bc7a]/15 bg-[#120e08]/55 p-4 backdrop-blur-xl">

            <div className="mb-3 text-[10px] font-bold tracking-[0.22em] text-[#d6bc7a]/55">
              SPECTRAL CHANNELS
            </div>

            <div className="grid grid-cols-2 gap-2">

              {COLORS.map(
                (color) => {
                  const connected =
                    rays[
                      color.id
                    ].connected;

                  const waiting =
                    Boolean(
                      rays[
                        color.id
                      ].waitingAt
                    );

                  return (
                    <div
                      key={
                        color.id
                      }
                      className="flex items-center gap-2 rounded-xl border border-[#d6bc7a]/10 bg-black/15 px-2.5 py-2"
                    >

                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor:
                            color.hex,
                          boxShadow: `0 0 9px ${color.hex}`,
                        }}
                      />

                      <span className="text-[9px] font-bold tracking-[0.08em] text-[#eadfca]/55">
                        {color.label}
                      </span>

                      <span
                        className={`ml-auto text-[9px] ${
                          connected
                            ? "text-[#c8e5ad]"
                            : waiting
                            ? "text-[#e0c98e]"
                            : "text-[#d6bc7a]/25"
                        }`}
                      >
                        {connected
                          ? "SET"
                          : waiting
                          ? "NEXT"
                          : "—"}
                      </span>

                    </div>
                  );
                }
              )}

            </div>
          </div>

          {/* TIME & ADJUSTMENTS */}

          <div className="flex items-center justify-between rounded-2xl border border-[#d6bc7a]/15 bg-[#120e08]/55 p-4">

            <div>
              <div className="text-[9px] font-bold tracking-[0.2em] text-[#d6bc7a]/35">
                TIME REMAINING
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#eee3c7]">
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
              </div>
            </div>

            <div className="text-right">
              <div className="text-[9px] font-bold tracking-[0.2em] text-[#d6bc7a]/35">
                ADJUSTMENTS
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#eee3c7]">
                {String(
                  moves
                ).padStart(
                  3,
                  "0"
                )}
              </div>
            </div>

          </div>

          {/* CONTROLS */}

          <div className="rounded-2xl border border-[#d6bc7a]/15 bg-[#120e08]/55 p-4">

            <div className="mb-3 text-[10px] font-bold tracking-[0.22em] text-[#d6bc7a]/55">
              APPARATUS CONTROLS
            </div>

            <div className="space-y-2">

              <button
                type="button"
                onClick={useHint}
                className="w-full rounded-xl border border-[#d6bc7a]/20 bg-[#d6bc7a]/[0.06] px-3 py-2.5 text-left text-[10px] font-bold tracking-[0.15em] text-[#e5d19c] transition hover:bg-[#d6bc7a]/[0.12]"
              >
                CONSULT THE RECORD
              </button>

              <button
                type="button"
                onClick={reset}
                className="w-full rounded-xl border border-[#d6bc7a]/10 bg-[#eee3c7]/[0.04] px-3 py-2.5 text-left text-[10px] font-bold tracking-[0.15em] text-[#eadfca]/65 transition hover:bg-[#eee3c7]/[0.08]"
              >
                RESTORE ORIGINAL SETTING
              </button>

              <button
                type="button"
                onClick={() => setShowInstructions(true)}
                className="w-full rounded-xl border border-[#d6bc7a]/10 bg-transparent px-3 py-2.5 text-left text-[10px] font-bold tracking-[0.15em] text-[#eadfca]/45 transition hover:bg-[#eee3c7]/[0.05]"
              >
                REVIEW INSTRUCTIONS
              </button>

            </div>

          </div>

          {/* MESSAGE */}

          {message && (
            <div
              className={`rounded-2xl border p-4 text-[10px] font-bold tracking-[0.10em] leading-5 ${
                solved
                  ? "border-[#b8d59a]/25 bg-[#b8d59a]/[0.06] text-[#c8dfad]"
                  : "border-[#d6bc7a]/15 bg-[#d6bc7a]/[0.04] text-[#dfc98e]/75"
              }`}
            >
              {message}
            </div>
          )}

        </aside>

      </main>

      {/* FIRST-VIEW INSTRUCTIONS: shown once, suppressed on reload via backend status + local progress */}
      {showInstructions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#d6bc7a]/25 bg-[#120e08] p-6 shadow-2xl">
            <div className="text-[8px] font-bold tracking-[0.32em] text-[#d6bc7a]/65">
              ARCHIVE RECORD / SP
            </div>
            <h2 className="mt-2 text-xl font-black tracking-tight text-[#f0e4c8]">
              LABYRINTH OF LIGHTS
            </h2>
            <div className="mt-3 h-px w-20 bg-[#c9a957]/40" />
            <ul className="mt-4 space-y-2 text-[11px] leading-5 tracking-[0.04em] text-[#eadcbd]/75">
              <li>Rotate the optical mirrors to guide each of the 8 coloured rays to its matching receiver.</li>
              <li>Click a mirror to rotate it 90°. Markers showing NEXT indicate where a ray is waiting.</li>
              <li>Align all 8 channels before the light fades (02:00).</li>
              <li>Restoring the original setting counts as a retry on your record.</li>
            </ul>
            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="mt-5 w-full rounded-xl border border-[#d6bc7a]/30 bg-[#d6bc7a]/[0.10] px-3 py-3 text-[11px] font-bold tracking-[0.2em] text-[#f0dfb4] transition hover:bg-[#d6bc7a]/[0.18]"
            >
              BEGIN ALIGNMENT
            </button>
          </div>
        </div>
      )}
    </div>
  );
}