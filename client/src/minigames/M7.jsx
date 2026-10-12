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
  ]),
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
    ENDPOINTS[color.id].map((cell) => keyOf(cell.ring, cell.sector)),
  ),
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
  ]),
);

const MIRROR_CELLS = Array.from({ length: RINGS * SECTORS }, (_, index) => {
  const ring = Math.floor(index / SECTORS);
  const sector = index % SECTORS;

  return {
    id: `mirror-${index + 1}`,
    ring,
    sector,
  };
}).filter(
  (mirror) =>
    isPlayableCell(mirror.ring, mirror.sector) &&
    !ENDPOINT_KEYS.has(keyOf(mirror.ring, mirror.sector)),
);

const MIRROR_BY_CELL = new Map(
  MIRROR_CELLS.map((mirror) => [keyOf(mirror.ring, mirror.sector), mirror]),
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

  if (to.ring === from.ring - 1 && to.sector === from.sector) {
    return 0;
  }

  if (to.ring === from.ring + 1 && to.sector === from.sector) {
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

    const outgoing = cellVector(mirrorCell, neighbour);

    const outgoingAngle = angleFromVector(outgoing);

    const surfaceAngle =
      normalizeAngle(
        incomingAngle +
          (((outgoingAngle - incomingAngle + 540) % 360) - 180) / 2,
      ) % 180;

    choices.push({
      direction,
      surfaceAngle,
    });
  }

  return Array.from(
    { length: 4 },
    (_, direction) =>
      choices.find((choice) => choice.direction === direction) || null,
  );
}

function getReflectionChoice(mirrorCell, incomingDirection, state) {
  const choices = mirrorAnglesForIncoming(mirrorCell, incomingDirection);

  const valid = choices.filter(Boolean);

  if (!valid.length) return null;

  return choices[state % 4] || valid[state % valid.length];
}

const MIRROR_ORIENTATIONS = [180, 120, 360, 60];

function makeInitialMirrorState() {
  return Object.fromEntries(MIRROR_CELLS.map((mirror) => [mirror.id, 0]));
}

function makeInitialActivated() {
  return new Set();
}

function traceRay(colorId, mirrorState, activatedMirrors) {
  const source = ENDPOINTS[colorId][0];
  const target = ENDPOINTS[colorId][1];
  const first = FIRST_MIRRORS[colorId];

  const segments = [];

  if (
    !source ||
    !target ||
    !first ||
    !isPlayableCell(first.ring, first.sector)
  ) {
    return {
      segments,
      cells: [],
      connected: false,
      waitingAt: null,
      bounced: 0,
    };
  }

  const launchDirection = directionBetween(source, first);

  if (launchDirection == null) {
    return {
      segments,
      cells: [],
      connected: false,
      waitingAt: null,
      bounced: 0,
    };
  }

  let current = source;
  let direction = launchDirection;

  let waitingAt = null;
  let bounced = 0;

  // Every cell the ray occupies, source and receiver included, in order.
  const cells = [keyOf(source.ring, source.sector)];

  const visited = new Set();

  const maxSteps = RINGS * SECTORS * 8;

  for (let step = 0; step < maxSteps; step += 1) {
    const next = moveCell(current, direction);

    if (!next) break;

    const fromPoint = cellCenter(current.ring, current.sector);

    const toPoint = cellCenter(next.ring, next.sector);

    segments.push({
      from: fromPoint,
      to: toPoint,
      direction,
    });

    const nextKey = keyOf(next.ring, next.sector);
    cells.push(nextKey);

    if (nextKey === keyOf(target.ring, target.sector)) {
      return {
        segments,
        cells,
        connected: true,
        waitingAt: null,
        bounced,
      };
    }

    if (ENDPOINT_KEYS.has(nextKey)) {
      break;
    }

    const mirror = MIRROR_BY_CELL.get(nextKey);

    if (mirror) {
      if (!activatedMirrors.has(mirror.id)) {
        waitingAt = mirror.id;
        break;
      }

      const state = mirrorState[mirror.id] ?? 0;

      const choice = getReflectionChoice(next, direction, state);

      if (!choice) break;

      const reflectedDirection = choice.direction;

      const visitKey = `${mirror.id}:${direction}:${state}:${reflectedDirection}`;

      if (visited.has(visitKey)) {
        break;
      }

      visited.add(visitKey);

      const mirrorPoint = cellCenter(next.ring, next.sector);

      const incomingAngle = directionAngle(direction);

      const reflectedAngle = directionAngle(reflectedDirection);

      segments.push({
        from: {
          x: mirrorPoint.x - Math.cos((incomingAngle * Math.PI) / 180) * 7,
          y: mirrorPoint.y - Math.sin((incomingAngle * Math.PI) / 180) * 7,
        },
        to: mirrorPoint,
        direction,
        reflection: true,
      });

      segments.push({
        from: mirrorPoint,
        to: {
          x: mirrorPoint.x + Math.cos((reflectedAngle * Math.PI) / 180) * 7,
          y: mirrorPoint.y + Math.sin((reflectedAngle * Math.PI) / 180) * 7,
        },
        direction: reflectedDirection,
        reflection: true,
      });

      current = next;
      direction = reflectedDirection;

      bounced += 1;
      continue;
    }

    current = next;
  }

  return {
    segments,
    cells,
    connected: false,
    waitingAt,
    bounced,
  };
}

/*
 * The answer: every colour's path, source → receiver, as [ring, sector]
 * (1-based, same as LEVEL_ENDPOINT_CELLS). Read off the reference solution
 * image; together the eight paths cover all 84 cells exactly once.
 */
const SOLUTION_PATHS = {
  red: [
    [4, 13],
    [4, 12],
    [4, 11],
    [3, 11],
    [3, 10],
    [3, 9],
    [3, 8],
    [3, 7],
    [2, 7],
    [2, 6],
  ],
  orange: [
    [5, 4],
    [5, 3],
    [4, 3],
    [4, 2],
    [4, 1],
    [4, 14],
    [3, 14],
    [3, 13],
    [3, 12],
    [2, 12],
    [2, 11],
    [2, 10],
    [2, 9],
    [2, 8],
    [1, 8],
    [1, 7],
    [1, 6],
    [1, 5],
    [2, 5],
    [3, 5],
    [3, 6],
    [4, 6],
    [4, 7],
    [4, 8],
    [4, 9],
    [5, 9],
    [6, 9],
    [6, 8],
  ],
  yellow: [
    [6, 11],
    [6, 10],
    [5, 10],
    [4, 10],
  ],
  green: [
    [1, 3],
    [1, 4],
    [2, 4],
    [3, 4],
    [4, 4],
    [4, 5],
    [5, 5],
    [5, 6],
    [5, 7],
    [5, 8],
  ],
  cyan: [
    [6, 12],
    [6, 13],
    [6, 14],
    [6, 1],
    [6, 2],
    [6, 3],
    [6, 4],
    [6, 5],
    [6, 6],
    [6, 7],
  ],
  blue: [
    [5, 11],
    [5, 12],
    [5, 13],
    [5, 14],
    [5, 1],
    [5, 2],
  ],
  magenta: [
    [1, 14],
    [1, 1],
    [1, 2],
    [2, 2],
    [2, 3],
    [3, 3],
  ],
  maroon: [
    [3, 2],
    [3, 1],
    [2, 1],
    [2, 14],
    [2, 13],
    [1, 13],
    [1, 12],
    [1, 11],
    [1, 10],
    [1, 9],
  ],
};

// One step per mirror on a path: the ray arrives from `incoming` and has to
// leave towards `outgoing`.
const SOLUTION_STEPS = Object.fromEntries(
  Object.entries(SOLUTION_PATHS).map(([colorId, path]) => {
    const cells = path.map(([ring, sector]) => ({
      ring: ring - 1,
      sector: sector - 1,
    }));
    const steps = cells.slice(1, -1).map((cell, index) => ({
      cell,
      mirrorId: MIRROR_BY_CELL.get(keyOf(cell.ring, cell.sector)).id,
      incoming: directionBetween(cells[index], cell),
      outgoing: directionBetween(cell, cells[index + 2]),
    }));
    return [colorId, steps];
  }),
);

function isStepSet(step, mirrorState, activatedMirrors) {
  if (!activatedMirrors.has(step.mirrorId)) return false;
  const choice = getReflectionChoice(
    step.cell,
    step.incoming,
    mirrorState[step.mirrorId] ?? 0,
  );
  return choice?.direction === step.outgoing;
}

/*
  Server session (scoring system). The timer is server-authoritative: its
  start time comes from the backend, so a reload can't reset it. The board
  is saved in sessionStorage so a reload restores the puzzle.
*/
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

const formatClock = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// The clock turns red and pulses for the last seconds.
const LOW_TIME = 20;

// The Hints button gives one step per colour, in this order.
const HINT_ORDER = [
  "red",
  "green",
  "orange",
  "yellow",
  "cyan",
  "blue",
  "magenta",
  "maroon",
];

const COLOR_BY_ID = Object.fromEntries(
  COLORS.map((color) => [color.id, color]),
);

const PLAYABLE_CELL_COUNT = MIRROR_CELLS.length + ENDPOINT_KEYS.size;

const RAY_NAMES = {
  red: "Crimson",
  orange: "Saffron",
  yellow: "Golden",
  green: "Emerald",
  cyan: "Turquoise",
  blue: "Lapis",
  magenta: "Rose",
  maroon: "Garnet",
};

const CIRCLE_NAMES = ["first", "second", "third", "fourth", "fifth", "sixth"];

const DIRECTION_PHRASES = [
  "toward the heart of the chamber",
  "sunwise",
  "toward the outer wall",
  "against the sun",
];

export default function M7({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG4A";

  const [mirrorState, setMirrorState] = useState(makeInitialMirrorState);

  const [activatedMirrors, setActivatedMirrors] =
    useState(makeInitialActivated);

  const [moves, setMoves] = useState(0);

  // { text, colorId? } — the latest word from the Record, or null.
  const [message, setMessage] = useState(null);

  // Next colour the Record speaks of, and the mirror it just set (pulses).
  const [hintCursor, setHintCursor] = useState(0);
  const [hintMark, setHintMark] = useState(null);
  useEffect(() => {
    if (!hintMark) return undefined;
    const timer = setTimeout(() => setHintMark(null), 2600);
    return () => clearTimeout(timer);
  }, [hintMark]);

  // Server session (scoring): timer, retries and hints over the playthrough.
  const [resets, setResets] = useState(0);
  const [hints, setHints] = useState(0);
  const [timerDuration, setTimerDuration] = useState(DEFAULT_DURATION);
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_DURATION);
  const [started, setStarted] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  const sessionInitRef = useRef(false);
  const recordedRef = useRef(false);

  // Sync with the server once: restore remaining time from startedAt so a
  // reload keeps the timer, and the board from sessionStorage.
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
        if (game?.hintsUsed !== undefined) setHints(game.hintsUsed);

        if (game?.completed) {
          clearLocalSession();
          setStarted(true);
          recordedRef.current = true;
          if (!game.won) setTimeUp(true);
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
            setTimeUp(true);
          } else {
            // A run is in progress: plain reloads restore silently; the
            // instructions open only on a true first view.
            const saved = loadLocalSession();
            if (saved?.mirrorState) setMirrorState(saved.mirrorState);
            if (saved?.activated)
              setActivatedMirrors(new Set(saved.activated));
            if (typeof saved?.moves === "number") setMoves(saved.moves);
            if (typeof saved?.hints === "number") setHints(saved.hints);
            if (typeof saved?.hintCursor === "number")
              setHintCursor(saved.hintCursor);
            if (saved?.message !== undefined) setMessage(saved.message);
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

  // Save the board so a reload restores the puzzle.
  useEffect(() => {
    if (!started || recordedRef.current) return;
    saveLocalSession({
      mirrorState,
      activated: [...activatedMirrors],
      moves,
      resets,
      hints,
      hintCursor,
      message,
    });
  }, [
    mirrorState,
    activatedMirrors,
    moves,
    resets,
    hints,
    hintCursor,
    message,
    started,
  ]);

  const rays = useMemo(
    () =>
      Object.fromEntries(
        COLORS.map((color) => [
          color.id,
          traceRay(color.id, mirrorState, activatedMirrors),
        ]),
      ),
    [mirrorState, activatedMirrors],
  );

  // Solved by the Flow Free rules, judged on the traced rays themselves: every
  // ray reaches its receiver, and together they fill all 84 cells exactly once.
  // The reference answer (SOLUTION_PATHS) satisfies this; so would any other
  // arrangement that obeys the same rules.
  const allConnected = COLORS.every((color) => rays[color.id].connected);
  const litCells = COLORS.flatMap((color) => rays[color.id].cells);
  const fillsBoard =
    litCells.length === PLAYABLE_CELL_COUNT &&
    new Set(litCells).size === PLAYABLE_CELL_COUNT;
  const complete = allConnected && fillsBoard;

  const isLoss = started && !complete && timeUp;
  const locked = !started || complete || isLoss;

  // Count down; the clock freezes on a win so the outcome stays stable.
  useEffect(() => {
    if (!started || timeUp || complete) return undefined;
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
  }, [started, timeUp, complete]);

  const timeTaken = Math.max(0, timerDuration - secondsLeft);

  // Single POST per playthrough, with retries and hints bundled in.
  useEffect(() => {
    if ((!complete && !isLoss) || recordedRef.current) return;
    recordedRef.current = true;
    clearLocalSession();
    api
      .post("/minigames/complete", {
        minigameId,
        won: complete,
        retries: resets,
        hintsUsed: hints,
        timeTakenSeconds: complete ? timeTaken : timerDuration,
      })
      .then(({ data }) => onSessionUpdate?.(data?.game))
      .catch((err) => {
        console.warn("Could not record minigame result on server:", err);
      });
  }, [
    complete,
    isLoss,
    minigameId,
    resets,
    hints,
    timeTaken,
    timerDuration,
    onSessionUpdate,
  ]);

  // Memoized so its reference only changes on a real result transition;
  // the clock is read when the result appears, then left out on purpose.
  const outcome = useMemo(
    () =>
      complete
        ? { won: true, retries: resets, hintsUsed: hints, timeTakenSeconds: timeTaken }
        : isLoss
          ? { won: false, retries: resets, hintsUsed: hints, timeTakenSeconds: timerDuration }
          : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [complete, isLoss, resets, hints, timerDuration],
  );
  useMinigameOutcome(outcome, onComplete);

  // Let the final rays land on the board before the victory screen covers it.
  const [showWin, setShowWin] = useState(false);
  useEffect(() => {
    if (!complete) return undefined;
    const timer = setTimeout(() => setShowWin(true), 1200);
    return () => clearTimeout(timer);
  }, [complete]);

  useEffect(() => {
    if (!showInstructions) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setShowInstructions(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showInstructions]);

  function rotateMirror(id) {
    if (locked) return;

    const currentState = mirrorState[id] ?? 0;

    const nextState = (currentState + 1) % 4;

    setMirrorState((current) => ({
      ...current,
      [id]: nextState,
    }));

    setActivatedMirrors((current) => {
      const next = new Set(current);

      next.add(id);

      return next;
    });

    setMoves((value) => value + 1);

    setMessage(null);
  }

  // Counts as a retry on the player's record (scoring).
  function reset() {
    if (!started || timeUp) return;

    setResets((value) => value + 1);
    setMirrorState(makeInitialMirrorState());

    setActivatedMirrors(makeInitialActivated());

    setMoves(0);
    setMessage(null);
    setHintCursor(0);
    setHintMark(null);
    setShowWin(false);
  }

  // Sets the next unsolved mirror for one colour, then moves on to the next
  // colour, so repeated presses walk red → green → … one step at a time.
  function consultRecord() {
    if (!started || isLoss) return;

    if (complete) {
      setMessage({
        text: "The Record has nothing more to tell. Every light walks its rightful path.",
      });
      return;
    }

    for (let offset = 0; offset < HINT_ORDER.length; offset += 1) {
      const orderIndex = (hintCursor + offset) % HINT_ORDER.length;
      const colorId = HINT_ORDER[orderIndex];
      const steps = SOLUTION_STEPS[colorId];
      const stepIndex = steps.findIndex(
        (step) => !isStepSet(step, mirrorState, activatedMirrors),
      );

      if (stepIndex === -1) continue; // this light is already true

      const step = steps[stepIndex];

      setMirrorState((current) => ({
        ...current,
        [step.mirrorId]: step.outgoing,
      }));
      setActivatedMirrors((current) => new Set(current).add(step.mirrorId));
      setMoves((value) => value + 1);
      setHintCursor((orderIndex + 1) % HINT_ORDER.length);
      setHints((value) => value + 1);
      setHintMark({ mirrorId: step.mirrorId, colorId });
      setMessage({
        colorId,
        text: `Of the ${RAY_NAMES[colorId]} light, the Record speaks: at the ${
          CIRCLE_NAMES[step.cell.ring]
        } circle, turn the glass ${DIRECTION_PHRASES[step.outgoing]}. (${
          stepIndex + 1
        } of ${steps.length})`,
      });
      return;
    }

    // Unreachable while the reference answer satisfies the win rule, but say
    // something rather than ignore the press.
    setMessage({
      text: "The Record falls silent. Restore the chamber and begin anew.",
    });
  }

  // All eight lights arrive but the floor is not yet woven correctly: explain
  // why the chamber has not yielded instead of staying silent.
  const darkCells = PLAYABLE_CELL_COUNT - new Set(litCells).size;
  const sharedCells = litCells.length - new Set(litCells).size;
  const unsolvedNotice =
    allConnected && !complete
      ? [
          "Every light has found its stone, yet the chamber does not yield.",
          darkCells > 0
            ? `${darkCells} ${darkCells === 1 ? "chamber stands" : "chambers stand"} dark — every chamber must carry a light.`
            : null,
          sharedCells > 0
            ? `${sharedCells} ${sharedCells === 1 ? "chamber is" : "chambers are"} crossed twice — no two lights may share a chamber.`
            : null,
        ]
          .filter(Boolean)
          .join(" ")
      : null;

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#0b0905] text-[#eee3c7]">
      {/* BACKGROUND */}
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url('${assetMap["spbackground.png"]}')`,
        }}
      />

      <div className="pointer-events-none fixed inset-0 z-1 bg-[#2b210f]/20" />

      <div className="pointer-events-none fixed inset-0 z-1 bg-[radial-gradient(circle_at_50%_50%,transparent_24%,rgba(20,12,4,0.12)_62%,rgba(15,8,2,0.62)_100%)]" />

      <div className="pointer-events-none fixed inset-0 z-1 bg-[radial-gradient(circle_at_50%_40%,rgba(255,214,130,0.08),transparent_42%),radial-gradient(circle_at_80%_20%,rgba(170,120,45,0.08),transparent_30%)]" />

      {/* MAIN FULL-SCREEN AREA */}
      <main className="relative z-20 h-screen w-full overflow-hidden p-4 sm:p-6 lg:p-7">
        <section className="relative h-full min-h-0 min-w-0">
          {/* GAME TITLE */}
          <h1 className="pointer-events-none absolute left-0 top-19 z-30 font-cinzel text-[24px] font-bold leading-[1.05] tracking-[0.04em] text-[#f0e4c8] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] sm:top-21 sm:text-[28px] lg:top-23 lg:text-[30px]">
            LABYRINTH
            <br />
            OF LIGHTS
          </h1>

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
              <div className="pointer-events-none absolute inset-0 rounded-full bg-[#c9a957]/2.5 blur-3xl" />

              <svg
                viewBox={`0 0 ${SIZE} ${SIZE}`}
                className="relative h-full w-full select-none"
              >
                <defs>
                  <filter id="softGlow">
                    <feGaussianBlur stdDeviation="5" result="blur" />

                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>

                  <filter id="beamGlow">
                    <feGaussianBlur stdDeviation="4" result="blur" />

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
                    length: RINGS * SECTORS,
                  },
                  (_, index) => {
                    const ring = Math.floor(index / SECTORS);

                    const sector = index % SECTORS;

                    if (!isPlayableCell(ring, sector)) {
                      return null;
                    }

                    return (
                      <path
                        key={keyOf(ring, sector)}
                        d={sectorPath(ring, sector)}
                        fill="rgba(45,32,15,0.08)"
                        stroke="rgba(211,182,115,0.18)"
                        strokeWidth="1"
                      />
                    );
                  },
                )}

                {/* RINGS */}

                {Array.from(
                  {
                    length: RINGS + 1,
                  },
                  (_, index) => {
                    const radius = INNER_RADIUS + index * RING_WIDTH;

                    return (
                      <circle
                        key={`ring-${index}`}
                        cx={CX}
                        cy={CY}
                        r={radius}
                        fill="none"
                        stroke="rgba(211,182,115,0.25)"
                        strokeWidth={index === 0 || index === RINGS ? 2 : 1}
                      />
                    );
                  },
                )}

                {/* SECTORS */}

                {Array.from(
                  {
                    length: SECTORS,
                  },
                  (_, sector) => {
                    const angle = sector * ANGLE_PER_SECTOR;

                    const start = polarPoint(INNER_RADIUS, angle);

                    const end = polarPoint(OUTER_RADIUS, angle);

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
                  },
                )}

                {/* LIGHT RAYS */}

                {COLORS.map((color) => {
                  const ray = rays[color.id];

                  return (
                    <g key={`ray-${color.id}`} pointerEvents="none">
                      {ray.segments.map((segment, index) => (
                        <g key={`${color.id}-segment-${index}`}>
                          <line
                            x1={segment.from.x}
                            y1={segment.from.y}
                            x2={segment.to.x}
                            y2={segment.to.y}
                            stroke={color.hex}
                            strokeWidth="13"
                            opacity="0.18"
                            filter="url(#beamGlow)"
                          />

                          <line
                            x1={segment.from.x}
                            y1={segment.from.y}
                            x2={segment.to.x}
                            y2={segment.to.y}
                            stroke={color.hex}
                            strokeWidth="5.5"
                            strokeLinecap="round"
                          />

                          <line
                            x1={segment.from.x}
                            y1={segment.from.y}
                            x2={segment.to.x}
                            y2={segment.to.y}
                            stroke="white"
                            strokeWidth="1.3"
                            strokeLinecap="round"
                            opacity="0.25"
                          />
                        </g>
                      ))}
                    </g>
                  );
                })}

                {/* MIRRORS */}

                {MIRROR_CELLS.map((mirror) => {
                  const point = cellCenter(mirror.ring, mirror.sector);

                  const state = mirrorState[mirror.id] ?? 0;

                  const activated = activatedMirrors.has(mirror.id);

                  const waitingColor = COLORS.find(
                    (color) => rays[color.id].waitingAt === mirror.id,
                  );

                  let angle = MIRROR_ORIENTATIONS[state];

                  if (waitingColor) {
                    const waitingRay = rays[waitingColor.id];

                    const incomingDirection =
                      waitingRay.segments.length > 0
                        ? waitingRay.segments[waitingRay.segments.length - 1]
                            .direction
                        : null;

                    if (incomingDirection != null) {
                      const choice = getReflectionChoice(
                        mirror,
                        incomingDirection,
                        state,
                      );

                      if (choice) {
                        angle = choice.surfaceAngle;
                      }
                    }
                  }

                  const rad = (angle * Math.PI) / 180;

                  const half = 10.5;

                  const dx = Math.cos(rad) * half;

                  const dy = Math.sin(rad) * half;

                  const isWaiting = COLORS.some(
                    (color) => rays[color.id].waitingAt === mirror.id,
                  );

                  return (
                    <g
                      key={mirror.id}
                      onClick={() => rotateMirror(mirror.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r="15"
                        fill="transparent"
                      />

                      {hintMark?.mirrorId === mirror.id && (
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="16"
                          fill="none"
                          stroke={COLOR_BY_ID[hintMark.colorId].hex}
                          strokeWidth="3"
                          pointerEvents="none"
                          filter="url(#softGlow)"
                        >
                          <animate
                            attributeName="r"
                            values="13;21;13"
                            dur="1.2s"
                            repeatCount="indefinite"
                          />
                          <animate
                            attributeName="opacity"
                            values="1;0.35;1"
                            dur="1.2s"
                            repeatCount="indefinite"
                          />
                        </circle>
                      )}

                      <circle
                        cx={point.x}
                        cy={point.y}
                        r={isWaiting ? 12 : 9}
                        fill={
                          isWaiting
                            ? "rgba(255,248,220,0.10)"
                            : "rgba(255,248,220,0.045)"
                        }
                        stroke={
                          isWaiting ? "rgba(255,236,190,0.22)" : "transparent"
                        }
                        strokeWidth="1"
                      />

                      <line
                        x1={point.x - dx}
                        y1={point.y - dy}
                        x2={point.x + dx}
                        y2={point.y + dy}
                        stroke={activated ? "#fff7dc" : "#f4ead2"}
                        strokeWidth="5"
                        strokeLinecap="round"
                        opacity={activated ? 0.98 : 0.72}
                      />

                      <circle
                        cx={point.x + dx * 0.72}
                        cy={point.y + dy * 0.72}
                        r="2"
                        fill={activated ? "#d6bc7a" : "#cbd5e1"}
                      />
                    </g>
                  );
                })}

                {/* ENDPOINTS */}

                {COLORS.map((color) =>
                  ENDPOINTS[color.id].map((cell, endpointIndex) => {
                    const point = cellCenter(cell.ring, cell.sector);

                    const connected =
                      endpointIndex === 1 && rays[color.id].connected;

                    return (
                      <g
                        key={`${color.id}-endpoint-${endpointIndex}`}
                        pointerEvents="none"
                      >
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="17"
                          fill={color.hex}
                          opacity="0.15"
                          filter="url(#softGlow)"
                        />

                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="9"
                          fill={color.hex}
                          stroke="rgba(255,248,225,0.90)"
                          strokeWidth="1.5"
                          opacity={connected ? 1 : 0.97}
                        />

                        <circle
                          cx={point.x - 2.5}
                          cy={point.y - 2.5}
                          r="2"
                          fill="white"
                          opacity="0.82"
                        />
                      </g>
                    );
                  }),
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

              {complete && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="rounded-full border border-[#d6bc7a]/30 bg-[#d6bc7a]/10 px-5 py-2 text-[10px] font-black tracking-[0.2em] text-[#f0dfb4] backdrop-blur-md">
                    The Lights Are Restored
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* TIMER + INSTRUCTIONS BUTTON */}
        <div className="absolute right-4 top-4 z-40 flex items-center gap-2 sm:right-6 sm:top-6 lg:right-7 lg:top-7">
          <div
            role="timer"
            aria-label={`Time remaining ${formatClock(secondsLeft)}`}
            title="The light fades when the sand runs out"
            className={`flex h-10 items-center gap-2 rounded-full border bg-[#120e08]/70 px-4 font-cinzel text-[15px] font-bold tabular-nums tracking-[0.08em] backdrop-blur-xl transition-colors ${
              secondsLeft <= LOW_TIME && !complete
                ? "animate-pulse border-[#e0644a]/70 text-[#ff9b84]"
                : "border-[#d6bc7a]/40 text-[#f0e4c8]"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <path d="M6 3h12M6 21h12M7 3c0 5 10 6 10 9s-10 4-10 9M17 3c0 5-10 6-10 9s10 4 10 9" />
            </svg>
            {formatClock(secondsLeft)}
          </div>

          <button
            type="button"
            onClick={() => setShowInstructions(true)}
            aria-label="The Keeper's instructions"
            title="The Keeper's instructions"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d6bc7a]/40 bg-[#120e08]/70 font-serif text-lg font-bold italic text-[#e5d19c] backdrop-blur-xl transition hover:border-[#d6bc7a]/70 hover:bg-[#d6bc7a]/15"
          >
            i
          </button>
        </div>

        {/* HINTS */}
        <aside className="absolute right-4 top-18 z-30 flex w-64 flex-col gap-3 sm:right-6 sm:top-20 lg:right-7 lg:top-21">
          <button
            type="button"
            onClick={consultRecord}
            disabled={locked && !complete}
            className="w-full rounded-xl border border-[#d6bc7a]/25 bg-[#120e08]/60 px-4 py-3 text-left font-cinzel text-[11px] font-bold tracking-[0.14em] text-[#e5d19c] backdrop-blur-xl transition hover:bg-[#d6bc7a]/12 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Hints
          </button>

          <button
            type="button"
            onClick={reset}
            disabled={!started || timeUp}
            className="w-full rounded-xl border border-[#d6bc7a]/15 bg-[#120e08]/45 px-4 py-2.5 text-left font-cinzel text-[10px] font-bold tracking-[0.14em] text-[#eadfca]/75 backdrop-blur-xl transition hover:bg-[#eee3c7]/8 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Reset
          </button>

          {unsolvedNotice && (
            <div
              role="status"
              className="rounded-2xl border border-[#e0a35a]/35 bg-[#2a1608]/75 p-4 font-serif text-[13px] italic leading-relaxed text-[#f0c995] backdrop-blur-xl"
            >
              {unsolvedNotice}
            </div>
          )}

          {message && (
            <div
              className={`flex gap-3 rounded-2xl border p-4 font-serif text-[13px] italic leading-relaxed backdrop-blur-xl ${
                complete
                  ? "border-[#b8d59a]/25 bg-[#18200f]/70 text-[#d3e6bd]"
                  : "border-[#d6bc7a]/20 bg-[#120e08]/70 text-[#eadcbd]"
              }`}
            >
              {message.colorId && (
                <span
                  className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: COLOR_BY_ID[message.colorId].hex,
                    boxShadow: `0 0 10px ${COLOR_BY_ID[message.colorId].hex}`,
                  }}
                />
              )}
              <span>{message.text}</span>
            </div>
          )}
        </aside>
      </main>

      {/* INSTRUCTIONS */}
      {showInstructions && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-[#0b0905]/75 px-6 backdrop-blur-sm"
          onClick={() => setShowInstructions(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="m7-instructions-title"
            className="relative w-full max-w-lg rounded-2xl border border-[#d6bc7a]/25 bg-[#120e08]/95 p-6 text-left shadow-[0_25px_80px_rgba(0,0,0,0.6)] sm:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              aria-label="Close instructions"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-[#d6bc7a]/25 text-[#e5d19c] transition hover:bg-[#d6bc7a]/15"
            >
              ×
            </button>

            <div className="font-cinzel text-[10px] font-bold tracking-[0.3em] text-[#d6bc7a]/75">
              The Keeper&apos;s Instructions
            </div>

            <h2
              id="m7-instructions-title"
              className="mt-2 font-cinzel text-2xl font-bold tracking-[0.04em] text-[#f0e4c8]"
            >
              Labyrinth of Lights
            </h2>

            <div className="my-4 h-px w-20 bg-[#c9a957]/40" />

            <ol className="space-y-3 font-serif text-[14px] leading-relaxed text-[#eadcbd]/90">
              <li>
                <span className="font-cinzel font-bold text-[#e5d19c]">
                  The task.
                </span>{" "}
                Eight lights burn within this chamber. Lead each one home to the
                stone of its own colour, until the whole floor is woven with
                light and not one passage stands dark.
              </li>
              <li>
                <span className="font-cinzel font-bold text-[#e5d19c]">
                  The light.
                </span>{" "}
                Each light travels from chamber to chamber, around the circles
                or along the spokes. It halts at the first glass no hand has yet
                touched, and that glass glows to show where it waits.
              </li>
              <li>
                <span className="font-cinzel font-bold text-[#e5d19c]">
                  The glasses.
                </span>{" "}
                Touch a glass to turn it a quarter. Each turn sends the light a
                new way: toward the heart, toward the outer wall, sunwise, or
                against the sun.
              </li>
              <li>
                <span className="font-cinzel font-bold text-[#e5d19c]">
                  The stones.
                </span>{" "}
                A light is stopped by any stone not its own, and by the outer
                wall.
              </li>
              <li>
                <span className="font-cinzel font-bold text-[#e5d19c]">
                  Hints.
                </span>{" "}
                Each press of Hints turns the next glass for one light, in turn:
                Crimson, then Emerald, then the others.
              </li>
              <li>
                <span className="font-cinzel font-bold text-[#e5d19c]">
                  Victory.
                </span>{" "}
                The chamber yields when every light reaches its stone and every
                chamber carries exactly one light — none dark, none shared.
              </li>
              <li>
                <span className="font-cinzel font-bold text-[#e5d19c]">
                  The sand.
                </span>{" "}
                The hourglass above runs for {formatClock(timerDuration)}. If
                it empties before the chamber yields, the light fades and the
                trial is lost. Reset begins anew without stopping the sand, and
                each Reset is written in your record.
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="mt-6 w-full rounded-xl border border-[#d6bc7a]/30 bg-[#d6bc7a]/10 px-4 py-3 font-cinzel text-[11px] font-bold tracking-[0.18em] text-[#e5d19c] transition hover:bg-[#d6bc7a]/18"
            >
              I Understand
            </button>
          </div>
        </div>
      )}

      {/* TIME RAN OUT */}
      {isLoss && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0905]/80 px-6 backdrop-blur-md animate-[m7FadeIn_700ms_ease-out]">
          <style>{`
            @keyframes m7FadeIn {
              from { opacity: 0; }
              to { opacity: 1; }
            }
          `}</style>

          <div role="alert" className="flex max-w-md flex-col items-center text-center">
            <div className="font-cinzel text-[10px] font-bold tracking-[0.3em] text-[#d6bc7a]/60">
              The Chamber of Lights
            </div>
            <h2 className="mt-4 font-cinzel text-[36px] font-bold leading-tight tracking-[0.04em] text-[#e8c9a4] sm:text-[44px]">
              The Light Has Faded
            </h2>
            <div className="my-5 h-px w-20 bg-[#c9a957]/40" />
            <p className="font-serif text-[15px] italic leading-relaxed text-[#e5d19c]/80">
              The sand ran out before every light found its stone.
            </p>
          </div>
        </div>
      )}

      {/* VICTORY SCREEN */}
      {complete && showWin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0905]/80 px-6 backdrop-blur-md animate-[m7WinIn_700ms_ease-out]">
          <style>{`
            @keyframes m7WinIn {
              from { opacity: 0; transform: scale(0.98); }
              to { opacity: 1; transform: scale(1); }
            }
          `}</style>

          <div className="flex w-full max-w-xl flex-col items-center text-center">
            <div className="mb-5 font-cinzel text-[10px] font-bold tracking-[0.3em] text-[#d6bc7a]/75">
              The Chamber of Lights
            </div>

            <div className="mb-6 flex gap-1.5">
              {COLORS.map((color) => (
                <span
                  key={`win-${color.id}`}
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: color.hex,
                    boxShadow: `0 0 10px ${color.hex}`,
                  }}
                />
              ))}
            </div>

            <h2 className="font-cinzel text-[44px] font-bold leading-[0.95] tracking-[0.04em] text-[#f0e4c8] sm:text-[56px]">
              You Have Won
            </h2>

            <p className="mt-4 font-serif text-[15px] italic text-[#e5d19c]/90">
              Every light walks its rightful path. The labyrinth is illuminated.
            </p>

            <div className="my-8 h-px w-24 bg-[#c9a957]/40" />

            <div className="grid w-full max-w-sm grid-cols-2 overflow-hidden rounded-2xl border border-[#d6bc7a]/20 bg-[#120e08]/70">
              <div className="border-r border-[#d6bc7a]/15 px-5 py-5">
                <div className="font-cinzel text-[9px] font-bold tracking-[0.2em] text-[#d6bc7a]/60">
                  Lights Restored
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#eee3c7]">
                  {COLORS.length}/{COLORS.length}
                </div>
              </div>

              <div className="px-5 py-5">
                <div className="font-cinzel text-[9px] font-bold tracking-[0.2em] text-[#d6bc7a]/60">
                  Glasses Turned
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#eee3c7]">
                  {String(moves).padStart(3, "0")}
                </div>
              </div>
            </div>

            {!onComplete && (
              <button
                type="button"
                onClick={reset}
                className="mt-8 rounded-xl border border-[#d6bc7a]/30 bg-[#d6bc7a]/10 px-6 py-3 font-cinzel text-[11px] font-bold tracking-[0.18em] text-[#e5d19c] transition hover:bg-[#d6bc7a]/18"
              >
                Walk the Labyrinth Again
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
