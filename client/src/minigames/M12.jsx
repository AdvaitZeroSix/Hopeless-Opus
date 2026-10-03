import { useEffect, useMemo, useRef, useState } from "react";

// NOTE: the intro cinematic is a placeholder. Drop the real waterfall
// clip in `src/assets/M12/` and point WATERFALL_VIDEO at it once it exists.
const WATERFALL_VIDEO = null;

const GAME_SECONDS = 15 * 60;
const RINGS = 6;
const SECTORS = 16;
const ENTRANCE_SECTOR = 0;
const EXIT_SECTOR = SECTORS / 2;

const VIEWBOX = 420;
const CENTER = VIEWBOX / 2;
const INNER_RADIUS = 46;
const OUTER_RADIUS = 190;
const RING_WIDTH = (OUTER_RADIUS - INNER_RADIUS) / RINGS;
const SECTOR_ANGLE = (Math.PI * 2) / SECTORS;
const HALF_SECTOR = SECTOR_ANGLE / 2;
const ARROW_ZONE = 34;

const cellId = (ring, sector) => `${ring}-${sector}`;

const formatTime = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(
    seconds % 60,
  ).padStart(2, "0")}`;

const polarToXY = (radius, theta) => ({
  x: CENTER + radius * Math.sin(theta),
  y: CENTER - radius * Math.cos(theta),
});

const sectorAngles = (sector) => ({
  start: sector * SECTOR_ANGLE - HALF_SECTOR,
  end: sector * SECTOR_ANGLE + HALF_SECTOR,
});

// Builds a perfect (single-solution) circular maze with randomized Kruskal's
// algorithm: every ring/sector cell is a node, plus two virtual nodes for the
// world outside the rim (ENTRANCE) and the stepwell at the centre (CENTER).
function generateMaze() {
  const nodes = ["ENTRANCE", "CENTER"];

  for (let r = 0; r < RINGS; r += 1) {
    for (let s = 0; s < SECTORS; s += 1) nodes.push(cellId(r, s));
  }

  const parent = new Map(nodes.map((node) => [node, node]));

  const find = (node) => {
    let current = node;
    while (parent.get(current) !== current) current = parent.get(current);
    return current;
  };

  const union = (a, b) => {
    const rootA = find(a);
    const rootB = find(b);
    if (rootA === rootB) return false;
    parent.set(rootA, rootB);
    return true;
  };

  const edges = [
    { key: "entrance", a: "ENTRANCE", b: cellId(RINGS - 1, ENTRANCE_SECTOR) },
    { key: "center", a: "CENTER", b: cellId(0, EXIT_SECTOR) },
  ];

  for (let r = 0; r < RINGS; r += 1) {
    for (let s = 0; s < SECTORS; s += 1) {
      edges.push({
        key: `circ-${r}-${s}`,
        a: cellId(r, s),
        b: cellId(r, (s + 1) % SECTORS),
      });
    }
  }

  for (let r = 0; r < RINGS - 1; r += 1) {
    for (let s = 0; s < SECTORS; s += 1) {
      edges.push({
        key: `radial-${r}-${s}`,
        a: cellId(r, s),
        b: cellId(r + 1, s),
      });
    }
  }

  for (let i = edges.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    ;[edges[i], edges[j]] = [edges[j], edges[i]];
  }

  const open = new Set();
  edges.forEach(({ key, a, b }) => {
    if (union(a, b)) open.add(key);
  });

  return open;
}

function buildGraph(open) {
  const graph = new Map();

  const link = (a, b) => {
    if (!graph.has(a)) graph.set(a, new Set());
    if (!graph.has(b)) graph.set(b, new Set());
    graph.get(a).add(b);
    graph.get(b).add(a);
  };

  if (open.has("entrance")) link("ENTRANCE", cellId(RINGS - 1, ENTRANCE_SECTOR));
  if (open.has("center")) link("CENTER", cellId(0, EXIT_SECTOR));

  for (let r = 0; r < RINGS; r += 1) {
    for (let s = 0; s < SECTORS; s += 1) {
      if (open.has(`circ-${r}-${s}`)) {
        link(cellId(r, s), cellId(r, (s + 1) % SECTORS));
      }
    }
  }

  for (let r = 0; r < RINGS - 1; r += 1) {
    for (let s = 0; s < SECTORS; s += 1) {
      if (open.has(`radial-${r}-${s}`)) {
        link(cellId(r, s), cellId(r + 1, s));
      }
    }
  }

  return graph;
}

function nodeCenter(node) {
  if (node === "CENTER") return { x: CENTER, y: CENTER };

  if (node === "ENTRANCE") {
    return polarToXY(OUTER_RADIUS + ARROW_ZONE * 0.6, 0);
  }

  const [ring, sector] = node.split("-").map(Number);
  const radius = INNER_RADIUS + (ring + 0.5) * RING_WIDTH;
  return polarToXY(radius, sector * SECTOR_ANGLE);
}

function nodeAtPoint(svgElement, clientX, clientY) {
  const rect = svgElement.getBoundingClientRect();
  const scale = VIEWBOX / rect.width;
  const x = (clientX - rect.left) * scale - CENTER;
  const y = (clientY - rect.top) * scale - CENTER;
  const radius = Math.hypot(x, y);

  const rawTheta = Math.atan2(x, -y);
  const theta = rawTheta < 0 ? rawTheta + Math.PI * 2 : rawTheta;
  const sector =
    Math.floor(((theta + HALF_SECTOR) % (Math.PI * 2)) / SECTOR_ANGLE) %
    SECTORS;

  if (radius < INNER_RADIUS) return "CENTER";

  if (radius > OUTER_RADIUS) {
    if (radius > OUTER_RADIUS + ARROW_ZONE) return null;
    return sector === ENTRANCE_SECTOR ? "ENTRANCE" : null;
  }

  const ring = Math.min(
    RINGS - 1,
    Math.floor((radius - INNER_RADIUS) / RING_WIDTH),
  );

  return cellId(ring, sector);
}

function arcSegment(radius, sector) {
  const { start, end } = sectorAngles(sector);
  const p1 = polarToXY(radius, start);
  const p2 = polarToXY(radius, end);
  return `M ${p1.x} ${p1.y} A ${radius} ${radius} 0 0 1 ${p2.x} ${p2.y}`;
}

function spokeSegment(radiusStart, radiusEnd, boundaryAngle) {
  const p1 = polarToXY(radiusStart, boundaryAngle);
  const p2 = polarToXY(radiusEnd, boundaryAngle);
  return `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
}

function buildWallPath(open) {
  const segments = [];

  for (let s = 0; s < SECTORS; s += 1) {
    if (s !== ENTRANCE_SECTOR) segments.push(arcSegment(OUTER_RADIUS, s));
    if (s !== EXIT_SECTOR) segments.push(arcSegment(INNER_RADIUS, s));
  }

  for (let r = 0; r < RINGS - 1; r += 1) {
    const radius = INNER_RADIUS + (r + 1) * RING_WIDTH;
    for (let s = 0; s < SECTORS; s += 1) {
      if (!open.has(`radial-${r}-${s}`)) segments.push(arcSegment(radius, s));
    }
  }

  for (let r = 0; r < RINGS; r += 1) {
    const radiusStart = INNER_RADIUS + r * RING_WIDTH;
    const radiusEnd = radiusStart + RING_WIDTH;

    for (let b = 0; b < SECTORS; b += 1) {
      const sourceSector = (b - 1 + SECTORS) % SECTORS;
      if (!open.has(`circ-${r}-${sourceSector}`)) {
        const boundaryAngle = b * SECTOR_ANGLE - HALF_SECTOR;
        segments.push(spokeSegment(radiusStart, radiusEnd, boundaryAngle));
      }
    }
  }

  return segments.join(" ");
}

function Arrow({ radius, theta, label }) {
  const { x, y } = polarToXY(radius, theta);
  const degrees = (theta * 180) / Math.PI;

  return (
    <g transform={`translate(${x} ${y}) rotate(${degrees})`} aria-label={label}>
      <polygon
        points="0,15 -10,-9 10,-9"
        className="fill-[#141210] stroke-[#141210]"
      />
    </g>
  );
}

function WaterfallIntro({ onContinue }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top,#1c3a4c,#050b10_70%)] font-serif text-[#eaf3f6]">
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-70">
        {Array.from({ length: 10 }).map((_, index) => (
          <span
            key={index}
            className="absolute top-[-20%] h-[140%] w-[3px] animate-pulse bg-[linear-gradient(#bfe4ef00,#bfe4efaa_35%,#eafcff_100%)]"
            style={{
              left: `${6 + index * 9.4}%`,
              animationDelay: `${(index % 5) * 0.3}s`,
              animationDuration: `${1.6 + (index % 3) * 0.4}s`,
            }}
          />
        ))}
      </div>

      <section className="relative z-10 mx-4 w-full max-w-[520px] border border-[#7fa9b8]/40 bg-[#08161dcc] p-8 text-center shadow-[0_20px_60px_#000a] backdrop-blur-sm">
        {WATERFALL_VIDEO ? (
          <video
            src={WATERFALL_VIDEO}
            autoPlay
            muted
            playsInline
            className="mb-5 h-48 w-full rounded object-cover"
          />
        ) : (
          <div className="mb-5 grid h-32 place-items-center rounded border border-dashed border-[#7fa9b8]/50 bg-[#0c1c25] text-xs uppercase tracking-[0.2em] text-[#8fb7c4]">
            Waterfall cinematic coming soon
          </div>
        )}

        <h2 className="mb-3 text-lg font-bold uppercase tracking-[0.14em]">
          The Rains Over Vijayanagara
        </h2>

        <p className="mx-auto max-w-[400px] text-sm leading-relaxed text-[#cfe4ea]">
          The monsoon has broken over the old city. Its stone drains still
          remember the way to the stepwell at their heart&mdash;if the water
          can be guided there before the streets are lost.
        </p>

        <button
          type="button"
          onClick={onContinue}
          className="mt-6 border border-[#7fa9b8] bg-[linear-gradient(135deg,#2c5a6c,#0c2530)] px-8 py-3 font-bold uppercase tracking-[0.1em] text-[#eaf3f6] transition hover:brightness-110"
        >
          Continue
        </button>
      </section>
    </main>
  );
}

function Briefing({ onStart }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-5 backdrop-blur-sm"
      role="presentation"
    >
      <section
        className="w-full max-w-[430px] border-4 border-[#1c120c] bg-[#b6af99] p-7 text-center text-[#292b27] shadow-[0_0_0_2px_#77766c,0_18px_44px_#000d,inset_0_0_0_1px_#d7d0ba]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="m12-briefing-title"
      >
        <h2
          id="m12-briefing-title"
          className="mb-3 text-lg font-bold uppercase tracking-[0.1em]"
        >
          The Stepwell Maze
        </h2>

        <p className="font-bold leading-relaxed">
          Water enters where the upper arrow points. Trace its path through
          the drains to the stepwell at the centre, marked by the lower
          arrow.
        </p>

        <div className="my-4 h-px bg-[#66665c]" />

        <p className="font-bold">
          Press and hold at the entrance, then drag through open channels.
          Lifting your finger or mouse before reaching the centre resets the
          flow.
        </p>

        <div className="my-4 h-px bg-[#66665c]" />

        <dl className="mx-3 grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-left font-bold">
          <dt>Time</dt>
          <dd className="text-right">15:00</dd>
        </dl>

        <div className="my-4 h-px bg-[#66665c]" />

        <button
          className="border border-[#565b52] bg-[#30352f] px-6 py-3 font-bold text-[#e1ded0] shadow-[inset_0_1px_#85877c33,0_2px_#000] transition hover:bg-[#3b403a]"
          type="button"
          onClick={onStart}
        >
          Start Game
        </button>
      </section>
    </div>
  );
}

function Instructions({ onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-5 backdrop-blur-sm"
      role="presentation"
      onMouseDown={onClose}
    >
      <section
        className="relative w-full max-w-[430px] border-4 border-[#20221f] bg-[#b6af99] p-7 text-center text-[#292b27] shadow-[0_0_0_1px_#77766c,0_18px_44px_#000d,inset_0_0_0_1px_#d7d0ba]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="m12-instructions-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          className="absolute right-2.5 top-2.5 h-7 w-7 border border-[#4d514b] bg-[#30342f] text-xl font-bold leading-none text-[#dbd9ca]"
          type="button"
          aria-label="Close instructions"
          onClick={onClose}
        >
          ×
        </button>

        <h2
          id="m12-instructions-title"
          className="mb-3 text-lg font-bold uppercase tracking-[0.1em]"
        >
          Reading the Drains
        </h2>

        <p className="font-bold leading-relaxed">
          Press down on the arrow above the outer wall to draw water into the
          maze. Drag through the open channels toward the centre&mdash;the
          walls cannot be crossed. Backtrack by dragging over your own path.
          Reach the stepwell, marked by the lower arrow, before the time runs
          out.
        </p>
      </section>
    </div>
  );
}

function M12({ globalTimer = null, onComplete }) {
  const [stage, setStage] = useState("waterfall");
  const [seconds, setSeconds] = useState(GAME_SECONDS);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [path, setPath] = useState([]);
  const [mazeSeed, setMazeSeed] = useState(0);

  const svgRef = useRef(null);
  const draggingRef = useRef(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- mazeSeed is the intentional trigger for a fresh maze
  const openEdges = useMemo(() => generateMaze(), [mazeSeed]);
  const graph = useMemo(() => buildGraph(openEdges), [openEdges]);
  const wallPath = useMemo(() => buildWallPath(openEdges), [openEdges]);

  const timeUp = stage === "playing" && seconds === 0;
  const lost = stage === "lost" || timeUp;

  useEffect(() => {
    if (stage !== "playing" || seconds === 0) return undefined;

    const timer = window.setInterval(() => {
      setSeconds((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [stage, seconds]);

  useEffect(() => {
    if (!instructionsOpen) return undefined;

    const onKey = (event) => {
      if (event.key === "Escape") setInstructionsOpen(false);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [instructionsOpen]);

  const resetAttempt = () => {
    draggingRef.current = false;
    setPath([]);
  };

  const retry = () => {
    setMazeSeed((seed) => seed + 1);
    setSeconds(GAME_SECONDS);
    setPath([]);
    setStage("playing");
  };

  const extendPath = (node) => {
    setPath((current) => {
      if (!current.length) return current;

      const last = current[current.length - 1];
      if (node === last) return current;

      if (current.length > 1 && node === current[current.length - 2]) {
        return current.slice(0, -1);
      }

      if (!graph.get(last)?.has(node)) return current;

      if (node === "CENTER") {
        setStage("won");
        onComplete?.({ solved: true });
      }

      return [...current, node];
    });
  };

  const onPointerDown = (event) => {
    if (stage !== "playing" || lost || !svgRef.current) return;

    const node = nodeAtPoint(svgRef.current, event.clientX, event.clientY);
    if (node !== "ENTRANCE") return;

    event.currentTarget.setPointerCapture(event.pointerId);
    draggingRef.current = true;
    setPath(["ENTRANCE"]);
  };

  const onPointerMove = (event) => {
    if (!draggingRef.current || lost || !svgRef.current) return;

    const node = nodeAtPoint(svgRef.current, event.clientX, event.clientY);
    if (!node) return;

    extendPath(node);
  };

  const onPointerUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (stage === "playing") resetAttempt();
  };

  const trail = path.map(nodeCenter);
  const trailPoints = trail.map((point) => `${point.x},${point.y}`).join(" ");

  if (stage === "waterfall") {
    return <WaterfallIntro onContinue={() => setStage("briefing")} />;
  }

  return (
    <main
      className="relative min-h-screen w-full bg-[#efe6cf] font-serif text-[#2c2318]"
      aria-label="Circular stepwell maze"
    >
      {stage === "briefing" && (
        <Briefing onStart={() => setStage("playing")} />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c9bd97] bg-[#e4d8b6] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap gap-2">
          {globalTimer && (
            <span className="rounded border border-[#8a7a4f]/60 bg-[#2c2318] px-3 py-2 text-sm font-bold text-[#ead9a7] shadow">
              {globalTimer}
            </span>
          )}

          <span className="rounded border border-[#8a7a4f]/60 bg-[#2c2318] px-3 py-2 text-sm font-bold tabular-nums text-[#ead9a7] shadow">
            Time: {formatTime(seconds)}
          </span>
        </div>

        <button
          className="rounded border border-[#8a7a4f]/60 bg-[#2c2318] px-3 py-2 text-sm font-bold text-[#ead9a7] shadow transition hover:brightness-110"
          type="button"
          onClick={() => setInstructionsOpen(true)}
        >
          Instructions
        </button>
      </div>

      <div className="flex items-center justify-center p-6">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
          className="w-full max-w-[560px] touch-none select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <circle
            cx={CENTER}
            cy={CENTER}
            r={OUTER_RADIUS + 6}
            className="fill-[#f6efdc]"
          />

          <circle
            cx={CENTER}
            cy={CENTER}
            r={INNER_RADIUS - 4}
            className="fill-[#bcd7dd]"
          />

          {trail.length > 1 && (
            <polyline
              points={trailPoints}
              className="fill-none stroke-[#2f7fa0]"
              strokeWidth={9}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.85}
            />
          )}

          <path
            d={wallPath}
            className="fill-none stroke-[#141210]"
            strokeWidth={3}
            strokeLinecap="round"
          />

          <Arrow radius={OUTER_RADIUS + ARROW_ZONE} theta={0} label="Water enters here" />
          <Arrow radius={INNER_RADIUS - ARROW_ZONE * 0.55} theta={Math.PI} label="Stepwell, water exits here" />
        </svg>
      </div>

      {stage === "won" && (
        <p className="mx-auto mb-8 w-fit rounded border border-[#8a7a4f] bg-[#2c2318] px-6 py-3 text-center font-bold text-[#ead9a7] shadow-2xl">
          The stepwell drinks the rain. The city holds.
        </p>
      )}

      {lost && (
        <div className="mx-auto mb-8 flex w-fit flex-col items-center gap-3 rounded border border-red-900/70 bg-black/80 px-6 py-4 text-center font-bold text-red-200 shadow-2xl">
          <p role="alert">The waters rise. Vijayanagara floods.</p>
          <button
            type="button"
            onClick={retry}
            className="border border-[#8a7a4f] bg-[#2c2318] px-5 py-2 text-sm font-bold uppercase tracking-[0.1em] text-[#ead9a7] transition hover:brightness-110"
          >
            Try Again
          </button>
        </div>
      )}

      {instructionsOpen && (
        <Instructions onClose={() => setInstructionsOpen(false)} />
      )}
    </main>
  );
}

export default M12;
