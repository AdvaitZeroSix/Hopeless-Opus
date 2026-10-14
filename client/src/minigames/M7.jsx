import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import gsap from "gsap";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";
import { beginMinigame } from "../lib/beginMinigame.js";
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
  Server session (scoring system). The timer and hint limit come from this
  game's rule, MG7 in server/config/minigameRules.js, which the server sends
  with /minigames/status and /minigames/start. The clock runs from the
  session's startedAt, so a reload can't reset it. The board is saved in
  sessionStorage so a reload restores the puzzle.
*/
const MINIGAME_ID = "MG7";

// Used only when the server can't be reached; mirrors MG7 in minigameRules.js.
// timerSeconds 0 would mean "no timer"; maxHints 0 would mean "no limit".
const FALLBACK_RULES = { timerSeconds: 300, maxHints: 10, trackResets: true };

const STORAGE_KEY = "mg7_labyrinth_session";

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
const LOW_TIME = 30;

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
  const minigameId = session?.minigameId || MINIGAME_ID;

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

  // Server session (scoring): retries and hints over the playthrough.
  const [resets, setResets] = useState(0);
  const [hints, setHints] = useState(0);
  const [started, setStarted] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  // This game's rule from the server (MG7): timer length, hint limit, and
  // whether each Reset is recorded.
  const [rules, setRules] = useState(FALLBACK_RULES);
  const timerDuration = rules.timerSeconds || 0;
  const hasTimer = timerDuration > 0;
  const maxHints = rules.maxHints || 0;
  const hintsLeft = maxHints > 0 ? Math.max(0, maxHints - hints) : Infinity;

  // Seconds since the session started (from the server's startedAt). The
  // countdown is derived from it, so a reload picks up the same clock.
  const [elapsed, setElapsed] = useState(0);
  const startedAtRef = useRef(null);
  const [lostOnServer, setLostOnServer] = useState(false);

  // First visit: a full instructions page before the chamber opens.
  const [showIntro, setShowIntro] = useState(false);

  // The story moves on only when the player presses Continue on the win screen.
  const [continued, setContinued] = useState(false);

  const sessionInitRef = useRef(false);
  const recordedRef = useRef(false);

  const applyRules = (serverRules, game) =>
    setRules((current) => ({
      ...current,
      ...(serverRules || {}),
      ...(game?.timerSeconds !== undefined
        ? { timerSeconds: game.timerSeconds }
        : {}),
    }));

  const secondsSince = (ms) =>
    Math.max(0, Math.floor((Date.now() - ms) / 1000));

  // Sync with the server once: rules, counters, the clock from startedAt, and
  // the board from sessionStorage when a run is already in progress.
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function sync() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        const game = data?.game;
        applyRules(data?.rules, game);
        if (game?.retries !== undefined) setResets(game.retries);
        if (game?.hintsUsed !== undefined) setHints(game.hintsUsed);

        if (game?.completed) {
          clearLocalSession();
          startedAtRef.current = Date.now();
          recordedRef.current = true;
          if (!game.won) setLostOnServer(true);
          setStarted(true);
          return;
        }

        // The loader's session only allocates; begunAt (Enter pressed) or a
        // saved board marks a run in progress. Otherwise fall through to the
        // instructions page with the clock stopped.
        if (game?.startedAt && (game.begunAt || loadLocalSession())) {
          startedAtRef.current = new Date(game.startedAt).getTime();
          setElapsed(secondsSince(startedAtRef.current));

          // A run is in progress: plain reloads restore silently; the
          // instructions page shows only on a true first view.
          const saved = loadLocalSession();
          if (saved?.mirrorState) setMirrorState(saved.mirrorState);
          if (saved?.activated)
            setActivatedMirrors(new Set(saved.activated));
          if (typeof saved?.moves === "number") setMoves(saved.moves);
          if (typeof saved?.hintCursor === "number")
            setHintCursor(saved.hintCursor);
          if (saved?.message !== undefined) setMessage(saved.message);
          if (!saved) setShowIntro(true);
          setStarted(true);
          return;
        }
      } catch (err) {
        console.warn("Could not sync minigame status from server:", err);
      }

      // No server session yet: show the instructions page first. The session
      // (and the clock) starts when the player enters the chamber.
      setShowIntro(true);
    }

    sync();
  }, [minigameId, onSessionUpdate]);

  // Leaves the instructions page. Starts the server session if none is
  // running yet (single POST per playthrough).
  async function enterChamber() {
    setShowIntro(false);
    if (started) return;

    startedAtRef.current = Date.now();
    // Starts the server clock now (once per session), so the countdown and the
    // elapsed-time score exclude the time spent on the instructions.
    const game = await beginMinigame(minigameId);
    if (game) {
      applyRules(null, game);
      if (game.startedAt) startedAtRef.current = new Date(game.startedAt).getTime();
      if (game.retries !== undefined) setResets(game.retries);
      if (game.hintsUsed !== undefined) setHints(game.hintsUsed);
      onSessionUpdate?.(game);
    }
    setElapsed(secondsSince(startedAtRef.current));
    setStarted(true);
  }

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

  const secondsLeft = hasTimer ? Math.max(0, timerDuration - elapsed) : null;
  const timeUp =
    lostOnServer || (hasTimer && started && !complete && secondsLeft <= 0);
  const isLoss = started && !complete && timeUp;
  const locked = !started || complete || isLoss;

  // Tick once a second; stops on a win or when the sand runs out.
  useEffect(() => {
    if (!started || complete || timeUp) return undefined;
    const tick = setInterval(() => {
      if (startedAtRef.current === null) return;
      setElapsed(secondsSince(startedAtRef.current));
    }, 1000);
    return () => clearInterval(tick);
  }, [started, complete, timeUp]);

  const timeTaken = hasTimer ? Math.min(elapsed, timerDuration) : elapsed;

  // Single POST per playthrough, when the chamber is solved or the sand runs out.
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
        timeTakenSeconds: timeTaken,
      })
      .then(({ data }) => onSessionUpdate?.(data?.game))
      .catch((err) => {
        console.warn("Could not record minigame result on server:", err);
      });
  }, [complete, isLoss, minigameId, resets, hints, timeTaken, onSessionUpdate]);

  // A win is handed to the story once the player presses Continue (it is
  // already recorded on the server above); a loss goes after a pause.
  // Memoized so its reference only changes on a real result transition.
  const outcome = useMemo(
    () =>
      complete && continued
        ? { won: true, retries: resets, hintsUsed: hints, timeTakenSeconds: timeTaken }
        : isLoss
          ? { won: false, retries: resets, hintsUsed: hints, timeTakenSeconds: timeTaken }
          : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [complete, continued, isLoss, resets, hints],
  );
  useMinigameOutcome(outcome, onComplete, isLoss ? 3500 : 150);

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
  // Counts as a retry on the player's record; recorded on the server when
  // the rule tracks resets (MG7: trackResets).
  function reset() {
    if (!started || timeUp) return;

    setResets((value) => value + 1);
    if (rules.trackResets) {
      api
        .post("/minigames/retry-reset", { minigameId, deductLife: false })
        .then(({ data }) => {
          if (data?.retries !== undefined) setResets(data.retries);
        })
        .catch((err) => {
          console.warn("Could not record reset on server:", err);
        });
    }
    setMirrorState(makeInitialMirrorState());

    setActivatedMirrors(makeInitialActivated());

    setMoves(0);
    setMessage(null);
    setHintCursor(0);
    setHintMark(null);
    setShowWin(false);
    setContinued(false);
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

    // The rule's hint limit (MG7: maxHints) covers the whole playthrough.
    if (hintsLeft <= 0) {
      setMessage({
        text: `The Record has given all ${maxHints} of its counsels and will say no more.`,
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
      // The server counts hints for scoring and enforces maxHints.
      api.post("/minigames/hint", { minigameId }).catch((err) => {
        console.warn("Could not record hint on server:", err);
      });
      setHintMark({ mirrorId: step.mirrorId, colorId });
      setMessage({
        colorId,
        text: `Of the ${RAY_NAMES[colorId]} light, the Record speaks: at the ${
          CIRCLE_NAMES[step.cell.ring]
        } circle, turn the glass ${DIRECTION_PHRASES[step.outgoing]}. (${
          stepIndex + 1
        } of ${steps.length})${
          hintsLeft === 1 ? " That was the Record's last counsel." : ""
        }`,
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

        {/* TIMER (from the rule) + INSTRUCTIONS BUTTON */}
        <div className="absolute left-4 top-4 z-40 flex items-center gap-2 sm:left-6 sm:top-6 lg:left-7 lg:top-7">
          {hasTimer && (
            <div
              role="timer"
              aria-label={`Time remaining ${formatClock(secondsLeft)}`}
              title="The light fades when the sand runs out"
              className={`flex h-10 items-center gap-2 rounded-full border bg-[#120e08]/70 px-4 font-cinzel text-[15px] font-bold tabular-nums tracking-[0.08em] backdrop-blur-xl transition-colors ${
                started && !complete && secondsLeft <= LOW_TIME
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
          )}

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
        <aside className="absolute left-4 top-18 z-30 flex w-64 flex-col gap-3 sm:left-6 sm:top-20 lg:left-7 lg:top-21">
          <button
            type="button"
            onClick={consultRecord}
            disabled={(locked && !complete) || (hintsLeft <= 0 && !complete)}
            title={
              maxHints > 0
                ? `${hintsLeft} of ${maxHints} hints left`
                : "Consult the Record"
            }
            className="flex w-full items-center justify-between rounded-xl border border-[#d6bc7a]/25 bg-[#120e08]/60 px-4 py-3 text-left font-cinzel text-[11px] font-bold tracking-[0.14em] text-[#e5d19c] backdrop-blur-xl transition hover:bg-[#d6bc7a]/12 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>Hints</span>
            {maxHints > 0 && (
              <span className="font-serif text-[11px] font-normal italic tracking-normal text-[#d6bc7a]/80">
                {hintsLeft} of {maxHints} left
              </span>
            )}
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

            <KeeperRules timerDuration={timerDuration} maxHints={maxHints} />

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
        <M7Victory
          timeTaken={timeTaken}
          moves={moves}
          hints={hints}
          onContinue={onComplete ? () => setContinued(true) : null}
          onReplay={onComplete ? null : reset}
        />
      )}

      {/* FIRST-VISIT INSTRUCTIONS PAGE */}
      {showIntro && (
        <M7Intro
          timerDuration={timerDuration}
          maxHints={maxHints}
          timerRunning={started}
          onEnter={enterChamber}
        />
      )}
    </div>
  );
}

/* =========================================================
   THE KEEPER'S RULES
   Shared by the first-visit instructions page and the "i" pop-up.
========================================================= */

function KeeperRules({ timerDuration = 0, maxHints = 0, itemClassName = "" }) {
  const rules = [
    [
      "The task.",
      "Eight lights burn within this chamber. Lead each one home to the stone of its own colour, until the whole floor is woven with light and not one passage stands dark.",
    ],
    [
      "The light.",
      "Each light travels from chamber to chamber, around the circles or along the spokes. It halts at the first glass no hand has yet touched, and that glass glows to show where it waits.",
    ],
    [
      "The glasses.",
      "Touch a glass to turn it a quarter. Each turn sends the light a new way: toward the heart, toward the outer wall, sunwise, or against the sun.",
    ],
    [
      "The stones.",
      "A light is stopped by any stone not its own, and by the outer wall.",
    ],
    [
      "Hints.",
      `Each press of Hints turns the next glass for one light, in turn: Crimson, then Emerald, then the others.${
        maxHints > 0
          ? ` The Record grants only ${maxHints} counsels in all, and each is written in your record.`
          : ""
      }`,
    ],
    [
      "Victory.",
      "The chamber yields when every light reaches its stone and every chamber carries exactly one light — none dark, none shared.",
    ],
    timerDuration > 0
      ? [
          "The sand.",
          "The hourglass begins to run when you enter. If it empties before the chamber yields, the light fades and the trial is lost.",
        ]
      : null,
    [
      "Reset.",
      `Reset clears every glass and begins anew${
        timerDuration > 0 ? ", but the sand keeps falling" : ""
      }. Each Reset is written in your record.`,
    ],
  ].filter(Boolean);

  return (
    <ol className="space-y-3 font-serif text-[14px] leading-relaxed text-[#eadcbd]/90">
      {rules.map(([title, text]) => (
        <li key={title} className={itemClassName}>
          <span className="font-cinzel font-bold text-[#e5d19c]">{title}</span>{" "}
          {text}
        </li>
      ))}
    </ol>
  );
}


/* =========================================================
   FIRST-VISIT INSTRUCTIONS PAGE
   Shown before the chamber opens; the player enters when ready.
========================================================= */

function M7Intro({ timerDuration, maxHints, timerRunning, onEnter }) {
  const rootRef = useRef(null);
  const [leaving, setLeaving] = useState(false);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.from(".i-reveal", { autoAlpha: 0, duration: 0.5 });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .from(".i-veil", { autoAlpha: 0, duration: 0.6 })
          .from(".i-card", { autoAlpha: 0, y: 30, scale: 0.96, duration: 0.8 }, 0.1)
          .from(".i-label", { autoAlpha: 0, letterSpacing: "0.6em", duration: 0.8 }, 0.3)
          .from(".i-title-char", {
            autoAlpha: 0,
            yPercent: 90,
            rotationX: -80,
            transformOrigin: "50% 100%",
            duration: 0.6,
            stagger: 0.035,
          }, 0.45)
          .from(".i-light", {
            scale: 0,
            autoAlpha: 0,
            duration: 0.4,
            stagger: 0.08,
            ease: "back.out(3)",
          }, 0.9)
          .from(".i-rule", { autoAlpha: 0, x: -14, duration: 0.45, stagger: 0.08 }, 1.1)
          .from(".i-enter", { autoAlpha: 0, y: 14, duration: 0.6 }, 1.7);

        gsap.to(".i-light", {
          opacity: 0.45,
          duration: 1.1,
          stagger: { each: 0.14, repeat: -1, yoyo: true },
          ease: "sine.inOut",
          delay: 2.4,
        });

        gsap.to(".i-enter-glow", {
          xPercent: 260,
          duration: 2.2,
          repeat: -1,
          repeatDelay: 1.4,
          ease: "power2.inOut",
          delay: 2.4,
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const enter = () => {
    if (leaving) return;
    setLeaving(true);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      onEnter();
      return;
    }

    // The fade plays alongside; a plain timer (not the tween's onComplete)
    // opens the chamber, so it never waits on animation frames.
    gsap.to(rootRef.current, {
      autoAlpha: 0,
      scale: 1.04,
      duration: 0.55,
      ease: "power2.in",
    });
    window.setTimeout(onEnter, 550);
  };

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-70 flex items-center justify-center overflow-y-auto px-4 py-8"
    >
      <div
        className="i-veil fixed inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url('${assetMap["spbackground.png"]}')` }}
      />
      <div className="i-veil fixed inset-0 bg-[#0b0905]/80 backdrop-blur-sm" />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="m7-intro-title"
        className="i-card i-reveal relative w-full max-w-xl rounded-2xl border border-[#d6bc7a]/30 bg-[#120e08]/90 p-6 text-left shadow-[0_25px_90px_rgba(0,0,0,0.7)] sm:p-9"
      >
        <div className="i-label text-center font-cinzel text-[10px] font-bold tracking-[0.3em] text-[#d6bc7a]/75">
          The Keeper&apos;s Instructions
        </div>

        <h1
          id="m7-intro-title"
          aria-label="Labyrinth of Lights"
          className="mt-3 text-center font-cinzel text-[30px] font-bold leading-tight tracking-[0.04em] text-[#f0e4c8] [perspective:600px] sm:text-[38px]"
        >
          {"Labyrinth of Lights".split("").map((ch, i) => (
            <span key={i} aria-hidden="true" className="i-title-char inline-block">
              {ch === " " ? " " : ch}
            </span>
          ))}
        </h1>

        <div className="mt-4 flex justify-center gap-2" aria-hidden="true">
          {HINT_ORDER.map((id) => (
            <span
              key={id}
              className="i-light h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: COLOR_BY_ID[id].hex,
                boxShadow: `0 0 12px ${COLOR_BY_ID[id].hex}`,
              }}
            />
          ))}
        </div>

        <div className="mx-auto my-5 h-px w-24 bg-[#c9a957]/40" />

        <KeeperRules timerDuration={timerDuration} maxHints={maxHints} itemClassName="i-rule" />

        <div className="i-enter mt-7 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={enter}
            disabled={leaving}
            className="relative w-full overflow-hidden rounded-xl border border-[#d6bc7a]/45 bg-[#d6bc7a]/12 px-4 py-3.5 font-cinzel text-[12px] font-bold tracking-[0.22em] text-[#f0dfb4] shadow-[0_0_30px_rgba(214,188,122,0.18)] transition hover:bg-[#d6bc7a]/22 hover:shadow-[0_0_40px_rgba(214,188,122,0.32)]"
          >
            <span
              aria-hidden="true"
              className="i-enter-glow pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-[#fff3cf]/25 to-transparent"
            />
            Enter the Chamber
          </button>
          <p className="font-serif text-[12px] italic text-[#d6bc7a]/60">
            {timerDuration > 0
              ? timerRunning
                ? "The sand has already begun to fall."
                : "The sand begins to fall when you enter."
              : "No sand runs here. Take what time you need."}
          </p>
        </div>
      </div>
    </div>
  );
}


/* =========================================================
   VICTORY SCREEN
   ---------------------------------------------------------
   The eight lights shoot out from the heart of the chamber and
   come to rest in their stones; then the title is struck letter
   by letter and the record counts up.
   Interactive: the emblem tilts toward the pointer, hovering a
   stone names its light, clicking it scatters sparks of that
   colour, and "Relight" plays the scene again.
========================================================= */

const WIN_BEAM_LENGTH = 118;

const WIN_LIGHTS = HINT_ORDER.map((id, index) => {
  const angle = (-90 + index * 45) * (Math.PI / 180);
  return {
    id,
    hex: COLOR_BY_ID[id].hex,
    name: RAY_NAMES[id],
    x: Math.cos(angle) * WIN_BEAM_LENGTH,
    y: Math.sin(angle) * WIN_BEAM_LENGTH,
  };
});

const WIN_MOTES = 18;

function M7Victory({ timeTaken, moves, hints, onContinue, onReplay }) {
  const rootRef = useRef(null);
  const introRef = useRef(null);
  const tiltRef = useRef(null);
  const [named, setNamed] = useState(null);
  const [leaving, setLeaving] = useState(false);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(".w-line", { strokeDashoffset: 0 });
        gsap.set(".w-flash, .w-mote", { autoAlpha: 0 });
        gsap.utils.toArray(".w-count").forEach((el) => {
          el.textContent = el.dataset.final;
        });
        gsap.from(".w-reveal", { autoAlpha: 0, duration: 0.5 });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        tl.from(".w-veil", { autoAlpha: 0, duration: 0.6 })
          .fromTo(".w-ring",
            { strokeDashoffset: 1 },
            { strokeDashoffset: 0, duration: 1.1, stagger: 0.14, ease: "power2.inOut" },
            0.2)
          .from(".w-spoke", {
            autoAlpha: 0,
            duration: 0.4,
            stagger: { each: 0.03, from: "random" },
          }, 0.5)
          .fromTo(".w-beam",
            { strokeDashoffset: 1 },
            { strokeDashoffset: 0, duration: 0.45, stagger: 0.13, ease: "power2.out" },
            1.0)
          .from(".w-stone", {
            scale: 0,
            transformOrigin: "50% 50%",
            duration: 0.5,
            stagger: 0.13,
            ease: "back.out(3)",
          }, 1.3)
          .fromTo(".w-flash",
            { autoAlpha: 0, scale: 0.2 },
            { autoAlpha: 1, scale: 2.2, duration: 0.35, ease: "power2.out" },
            2.25)
          .to(".w-flash", { autoAlpha: 0, duration: 0.8 }, 2.6)
          .from(".w-core", {
            scale: 0,
            rotation: -180,
            transformOrigin: "50% 50%",
            duration: 0.7,
            ease: "back.out(2)",
          }, 2.3)
          .from(".w-label-char", { autoAlpha: 0, y: 10, duration: 0.4, stagger: 0.025 }, 2.5)
          .from(".w-title-char", {
            autoAlpha: 0,
            yPercent: 110,
            rotationX: -95,
            transformOrigin: "50% 100%",
            duration: 0.75,
            stagger: 0.05,
            ease: "back.out(1.6)",
          }, 2.7)
          .from(".w-line-word", {
            autoAlpha: 0,
            y: 8,
            filter: "blur(6px)",
            duration: 0.5,
            stagger: 0.05,
          }, 3.3)
          .from(".w-stat", { autoAlpha: 0, y: 14, duration: 0.5, stagger: 0.1 }, 3.6)
          .add(() => {
            gsap.utils.toArray(".w-count").forEach((el) => {
              const final = Number(el.dataset.value);
              const counter = { value: 0 };
              gsap.to(counter, {
                value: final,
                duration: 1.1,
                ease: "power2.out",
                onUpdate: () => {
                  const n = Math.round(counter.value);
                  el.textContent =
                    el.dataset.kind === "time" ? formatClock(n) : String(n);
                },
              });
            });
          }, 3.7)
          .from(".w-action", { autoAlpha: 0, y: 16, duration: 0.6 }, 4.1);

        introRef.current = tl;

        // Idle motion, independent of the intro so "Relight" can replay it.
        gsap.to(".w-beams", {
          rotation: 360,
          svgOrigin: "0 0",
          duration: 60,
          repeat: -1,
          ease: "none",
          delay: 4.5,
        });
        gsap.to(".w-ticks", {
          rotation: -360,
          svgOrigin: "0 0",
          duration: 120,
          repeat: -1,
          ease: "none",
        });
        gsap.to(".w-halo", {
          scale: 1.6,
          autoAlpha: 0.15,
          transformOrigin: "50% 50%",
          duration: 1.4,
          repeat: -1,
          yoyo: true,
          stagger: 0.17,
          ease: "sine.inOut",
          delay: 4.5,
        });
        gsap.to(".w-title", {
          textShadow: "0 0 26px rgba(240,210,140,0.55), 0 4px 18px rgba(0,0,0,0.9)",
          duration: 2.4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: 4.5,
        });

        gsap.utils.toArray(".w-mote").forEach((mote) => {
          const rise = gsap.utils.random(7, 12);
          const startX = gsap.utils.random(-320, 320);
          gsap
            .timeline({ repeat: -1, delay: gsap.utils.random(2.5, 7) })
            .fromTo(mote,
              { x: startX, y: gsap.utils.random(140, 340) },
              { x: startX + gsap.utils.random(-60, 60), y: "-=440", duration: rise, ease: "none" })
            .fromTo(mote, { autoAlpha: 0 }, { autoAlpha: 0.75, duration: rise * 0.25 }, 0)
            .to(mote, { autoAlpha: 0, duration: rise * 0.3 }, rise * 0.7);
        });

        // Tilt the emblem toward the pointer.
        const tiltX = gsap.quickTo(tiltRef.current, "rotationX", { duration: 0.6, ease: "power3.out" });
        const tiltY = gsap.quickTo(tiltRef.current, "rotationY", { duration: 0.6, ease: "power3.out" });
        const onMove = (event) => {
          const nx = event.clientX / window.innerWidth - 0.5;
          const ny = event.clientY / window.innerHeight - 0.5;
          tiltY(nx * 22);
          tiltX(-ny * 22);
        };
        window.addEventListener("pointermove", onMove);
        return () => window.removeEventListener("pointermove", onMove);
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const reduceMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const hoverStone = (light, entering) => {
    setNamed(entering ? light : null);
    if (reduceMotion()) return;
    const el = rootRef.current?.querySelector(`[data-stone="${light.id}"]`);
    if (el) {
      gsap.to(el, {
        scale: entering ? 1.45 : 1,
        transformOrigin: "50% 50%",
        duration: 0.3,
        ease: "back.out(3)",
      });
    }
  };

  // Scatter sparks of the stone's colour from where it sits.
  const burstStone = (light) => {
    setNamed(light);
    if (reduceMotion()) return;
    const layer = rootRef.current?.querySelector(".w-burst");
    const stone = rootRef.current?.querySelector(`[data-stone="${light.id}"]`);
    if (!layer || !stone) return;

    const layerBox = layer.getBoundingClientRect();
    const stoneBox = stone.getBoundingClientRect();
    const cx = stoneBox.left + stoneBox.width / 2 - layerBox.left;
    const cy = stoneBox.top + stoneBox.height / 2 - layerBox.top;

    for (let i = 0; i < 16; i += 1) {
      const spark = document.createElement("span");
      spark.className = "pointer-events-none absolute h-1.5 w-1.5 rounded-full";
      spark.style.left = `${cx - 3}px`;
      spark.style.top = `${cy - 3}px`;
      spark.style.background = light.hex;
      spark.style.boxShadow = `0 0 10px ${light.hex}`;
      layer.appendChild(spark);
      gsap.to(spark, {
        x: gsap.utils.random(-90, 90),
        y: gsap.utils.random(-90, 90),
        scale: 0,
        opacity: 0,
        duration: gsap.utils.random(0.6, 1.1),
        ease: "expo.out",
        onComplete: () => spark.remove(),
      });
    }

    const beam = rootRef.current?.querySelector(`[data-beam="${light.id}"]`);
    if (beam) {
      gsap.fromTo(beam,
        { strokeWidth: 9 },
        { strokeWidth: 3.5, duration: 0.7, ease: "power2.out" });
    }
  };

  const relight = () => {
    if (reduceMotion()) return;
    introRef.current?.restart();
  };

  const continueOn = () => {
    if (leaving) return;
    setLeaving(true);
    if (reduceMotion()) {
      onContinue();
      return;
    }
    gsap.to(rootRef.current, {
      autoAlpha: 0,
      scale: 1.05,
      duration: 0.6,
      ease: "power2.in",
    });
    window.setTimeout(onContinue, 600);
  };

  const stats = [
    { label: "Time", value: timeTaken, kind: "time" },
    { label: "Glasses Turned", value: moves },
    { label: "Hints", value: hints },
  ];

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden px-4"
    >
      <div className="w-veil absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(40,28,12,0.85),rgba(5,4,2,0.95)_70%)] backdrop-blur-md" />

      {/* Rising motes in the eight colours */}
      <div className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden="true">
        {Array.from({ length: WIN_MOTES }, (_, i) => {
          const hex = WIN_LIGHTS[i % WIN_LIGHTS.length].hex;
          return (
            <span
              key={i}
              className="w-mote absolute h-1 w-1 rounded-full opacity-0"
              style={{ background: hex, boxShadow: `0 0 8px ${hex}` }}
            />
          );
        })}
      </div>

      <div
        role="dialog"
        aria-label="You have won. Every light walks its rightful path."
        className="w-reveal relative flex w-full max-w-2xl flex-col items-center text-center"
      >
        {/* EMBLEM */}
        <div className="relative [perspective:900px]">
          <div
            ref={tiltRef}
            className="relative aspect-square w-[min(300px,38vh,72vw)]"
            style={{ transformStyle: "preserve-3d" }}
          >
            <div className="w-flash pointer-events-none absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,244,210,0.95),rgba(240,200,110,0.4)_40%,transparent_70%)] opacity-0" />

            <svg viewBox="-160 -160 320 320" className="relative h-full w-full overflow-visible">
              <defs>
                {/* A fixed region: with the default (bounding-box) region a
                    filter on a perfectly vertical or horizontal line has zero
                    area and the beam disappears. */}
                <filter
                  id="m7WinGlow"
                  filterUnits="userSpaceOnUse"
                  x="-170"
                  y="-170"
                  width="340"
                  height="340"
                >
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <radialGradient id="m7WinCore">
                  <stop offset="0%" stopColor="#fff6d8" />
                  <stop offset="55%" stopColor="#e8c06a" />
                  <stop offset="100%" stopColor="#7a5a20" />
                </radialGradient>
              </defs>

              {[150, 122, 92, 60].map((r) => (
                <circle
                  key={r}
                  className="w-ring w-line"
                  r={r}
                  fill="none"
                  stroke="#d6bc7a"
                  strokeOpacity={r === 150 ? 0.7 : 0.3}
                  strokeWidth={r === 150 ? 1.4 : 0.8}
                  pathLength="1"
                  strokeDasharray="1"
                  strokeDashoffset="1"
                />
              ))}

              <g className="w-ticks">
                {Array.from({ length: 56 }, (_, i) => (
                  <line
                    key={i}
                    x1="0"
                    y1="-150"
                    x2="0"
                    y2={i % 4 === 0 ? -140 : -145}
                    transform={`rotate(${i * (360 / 56)})`}
                    stroke="#d6bc7a"
                    strokeOpacity="0.5"
                    strokeWidth={i % 4 === 0 ? 1.2 : 0.6}
                  />
                ))}
              </g>

              {Array.from({ length: SECTORS }, (_, i) => (
                <line
                  key={i}
                  className="w-spoke"
                  x1="0"
                  y1="-60"
                  x2="0"
                  y2="-150"
                  transform={`rotate(${i * ANGLE_PER_SECTOR})`}
                  stroke="#d6bc7a"
                  strokeOpacity="0.16"
                  strokeWidth="0.8"
                />
              ))}

              <g className="w-beams">
                {WIN_LIGHTS.map((light) => (
                  <line
                    key={light.id}
                    data-beam={light.id}
                    className="w-beam w-line"
                    x1="0"
                    y1="0"
                    x2={light.x}
                    y2={light.y}
                    stroke={light.hex}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    filter="url(#m7WinGlow)"
                    pathLength="1"
                    strokeDasharray="1"
                    strokeDashoffset="1"
                  />
                ))}

                {WIN_LIGHTS.map((light) => (
                  <g key={light.id} transform={`translate(${light.x} ${light.y})`}>
                    <g className="w-stone">
                      <g
                        data-stone={light.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`${light.name} light`}
                        className="cursor-pointer outline-none"
                        onMouseEnter={() => hoverStone(light, true)}
                        onMouseLeave={() => hoverStone(light, false)}
                        onFocus={() => hoverStone(light, true)}
                        onBlur={() => hoverStone(light, false)}
                        onClick={() => burstStone(light)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            burstStone(light);
                          }
                        }}
                      >
                        <circle className="w-halo" r="13" fill={light.hex} opacity="0.35" />
                        <circle r="8.5" fill={light.hex} stroke="#fff6dc" strokeOpacity="0.7" strokeWidth="1.2" filter="url(#m7WinGlow)" />
                        <circle r="16" fill="transparent" />
                      </g>
                    </g>
                  </g>
                ))}
              </g>

              <g className="w-core">
                <circle r="24" fill="url(#m7WinCore)" filter="url(#m7WinGlow)" />
                <path
                  d="M0 -15 L4 -4 L15 0 L4 4 L0 15 L-4 4 L-15 0 L-4 -4 Z"
                  fill="#3a2608"
                  opacity="0.75"
                />
              </g>
            </svg>

            <div className="w-burst pointer-events-none absolute inset-0" />
          </div>
        </div>

        {/* Name of the hovered stone */}
        <div className="mt-2 h-5 font-cinzel text-[11px] font-bold tracking-[0.3em]" aria-live="polite">
          {named && (
            <span style={{ color: named.hex, textShadow: `0 0 12px ${named.hex}` }}>
              The {named.name} Light
            </span>
          )}
        </div>

        <p
          className="mt-2 font-cinzel text-[10px] font-bold tracking-[0.35em] text-[#d6bc7a]/75"
          aria-hidden="true"
        >
          {"The Chamber of Lights".split("").map((ch, i) => (
            <span key={i} className="w-label-char inline-block">
              {ch === " " ? " " : ch}
            </span>
          ))}
        </p>

        <h2
          aria-hidden="true"
          className="w-title mt-2 font-cinzel text-[40px] font-bold leading-[1] tracking-[0.05em] text-[#f6e6bd] [perspective:800px] [text-shadow:0_4px_18px_rgba(0,0,0,0.9)] sm:text-[56px]"
        >
          {"You Have Won".split("").map((ch, i) => (
            <span key={i} className="w-title-char inline-block">
              {ch === " " ? " " : ch}
            </span>
          ))}
        </h2>

        <p className="mt-3 font-serif text-[15px] italic text-[#e5d19c]/90" aria-hidden="true">
          {"Every light walks its rightful path.".split(" ").map((word, i) => (
            <span key={i} className="w-line-word inline-block">
              {word}&nbsp;
            </span>
          ))}
        </p>

        {/* Record */}
        <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-2">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="w-stat rounded-xl border border-[#d6bc7a]/20 bg-[#120e08]/70 px-3 py-3"
            >
              <div className="font-cinzel text-[8px] font-bold tracking-[0.2em] text-[#d6bc7a]/60">
                {stat.label}
              </div>
              <div
                className="w-count mt-1 font-cinzel text-xl font-bold tabular-nums text-[#f0e4c8]"
                data-value={stat.value}
                data-kind={stat.kind}
                data-final={stat.kind === "time" ? formatClock(stat.value) : String(stat.value)}
              >
                {stat.kind === "time" ? formatClock(stat.value) : stat.value}
              </div>
            </div>
          ))}
        </div>

        <div className="w-action mt-6 flex flex-wrap items-center justify-center gap-3">
          {onContinue && (
            <button
              type="button"
              onClick={continueOn}
              disabled={leaving}
              className="rounded-xl border border-[#d6bc7a]/50 bg-[#d6bc7a]/15 px-8 py-3 font-cinzel text-[12px] font-bold tracking-[0.22em] text-[#f0dfb4] shadow-[0_0_30px_rgba(214,188,122,0.2)] transition hover:bg-[#d6bc7a]/25"
            >
              Continue →
            </button>
          )}

          {onReplay && (
            <button
              type="button"
              onClick={onReplay}
              className="rounded-xl border border-[#d6bc7a]/50 bg-[#d6bc7a]/15 px-6 py-3 font-cinzel text-[11px] font-bold tracking-[0.18em] text-[#f0dfb4] transition hover:bg-[#d6bc7a]/25"
            >
              Walk the Labyrinth Again
            </button>
          )}

          <button
            type="button"
            onClick={relight}
            className="rounded-xl border border-[#d6bc7a]/20 bg-transparent px-5 py-3 font-cinzel text-[10px] font-bold tracking-[0.2em] text-[#d6bc7a]/75 transition hover:bg-[#d6bc7a]/10"
          >
            ✦ Relight
          </button>
        </div>

        <p className="mt-3 font-serif text-[11px] italic text-[#d6bc7a]/45">
          Touch a stone to stir its light.
        </p>
      </div>
    </div>
  );
}
