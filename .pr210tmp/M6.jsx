import { useEffect, useRef, useState } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";
import { beginMinigame } from "../lib/beginMinigame.js";
import { M6_ASSETS } from "./minigameAssets.js";

const backgroundImage = M6_ASSETS.backgroundImage;
const getFragment = (n) => M6_ASSETS.fragments[n];
const MAIN_SRC = M6_ASSETS.mainImage;

const loadImg = (src) =>
  new Promise((resolve) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => resolve(i);
    i.onerror = () => resolve(null);
    i.src = src;
  });

const processImage = (src, MAX = 1400) =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const scale = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * scale);
        const h = Math.round(img.naturalHeight * scale);

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);

        const data = ctx.getImageData(0, 0, w, h);
        const px = data.data;

        const isBg = (p) => {
          const i = p * 4;
          if (px[i + 3] < 10) return true;
          return px[i] > 228 && px[i + 1] > 228 && px[i + 2] > 228;
        };

        const visited = new Uint8Array(w * h);
        const stack = [];
        const push = (x, y) => {
          const p = y * w + x;
          if (!visited[p] && isBg(p)) {
            visited[p] = 1;
            stack.push(p);
          }
        };
        for (let x = 0; x < w; x++) {
          push(x, 0);
          push(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          push(0, y);
          push(w - 1, y);
        }
        while (stack.length) {
          const p = stack.pop();
          px[p * 4 + 3] = 0;
          const x = p % w;
          const y = (p / w) | 0;
          if (x > 0) push(x - 1, y);
          if (x < w - 1) push(x + 1, y);
          if (y > 0) push(x, y - 1);
          if (y < h - 1) push(x, y + 1);
        }

        for (let pass = 0; pass < 2; pass++) {
          const kill = [];
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const p = y * w + x;
              const i = p * 4;
              if (px[i + 3] === 0) continue;
              const touches =
                px[(p - 1) * 4 + 3] === 0 ||
                px[(p + 1) * 4 + 3] === 0 ||
                px[(p - w) * 4 + 3] === 0 ||
                px[(p + w) * 4 + 3] === 0;
              if (touches && px[i] + px[i + 1] + px[i + 2] > 510) kill.push(i + 3);
            }
          }
          kill.forEach((i) => (px[i] = 0));
        }

        let minX = w, minY = h, maxX = -1, maxY = -1, area = 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (px[(y * w + x) * 4 + 3] > 10) {
              area++;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX < 0) {
          console.warn("processImage: no content found, fallback for:", src);
          resolve({
            src,
            nw: img.naturalWidth || 500,
            nh: img.naturalHeight || 500,
            area: (img.naturalWidth || 500) * (img.naturalHeight || 500),
          });
          return;
        }

        ctx.putImageData(data, 0, 0);

        const cw = maxX - minX + 1;
        const ch = maxY - minY + 1;
        const out = document.createElement("canvas");
        out.width = cw;
        out.height = ch;
        out.getContext("2d").drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);

        resolve({ src: out.toDataURL("image/png"), nw: cw, nh: ch, area });
      } catch (err) {
        console.warn("processImage canvas error for:", src, err);
        resolve({
          src,
          nw: img.naturalWidth || 500,
          nh: img.naturalHeight || 500,
          area: (img.naturalWidth || 500) * (img.naturalHeight || 500),
        });
      }
    };

    img.onerror = (e) => {
      console.warn("processImage failed to load image:", src, e);
      resolve(null);
    };
    img.src = src;
  });

const tick = () => new Promise((r) => setTimeout(r, 0));

const getMainData = (img, w, h) => {
  const n = w * h;
  const r = new Uint8Array(n), g = new Uint8Array(n), b = new Uint8Array(n), a = new Uint8Array(n);
  try {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    for (let i = 0; i < n; i++) {
      r[i] = d[i * 4];
      g[i] = d[i * 4 + 1];
      b[i] = d[i * 4 + 2];
      a[i] = d[i * 4 + 3];
    }
  } catch (err) {
    console.warn("getMainData canvas error:", err);
  }
  return { w, h, r, g, b, a };
};

const makeSamples = (img, nw, nh, k, angle, maxS) => {
  const fw = Math.max(2, Math.round(nw * k));
  const fh = Math.max(2, Math.round(nh * k));
  const rad = (angle * Math.PI) / 180;
  const cs = Math.abs(Math.cos(rad));
  const sn = Math.abs(Math.sin(rad));
  const Wr = Math.ceil(fw * cs + fh * sn) + 4;
  const Hr = Math.ceil(fw * sn + fh * cs) + 4;

  const c = document.createElement("canvas");
  c.width = Wr;
  c.height = Hr;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.translate(Wr / 2, Hr / 2);
  ctx.rotate(rad);
  ctx.drawImage(img, -fw / 2, -fh / 2, fw, fh);
  let d;
  try {
    d = ctx.getImageData(0, 0, Wr, Hr).data;
  } catch (err) {
    console.warn("makeSamples canvas error:", err);
    return { n: 0, sx: new Int32Array(0), sy: new Int32Array(0), sr: new Uint8Array(0), sg: new Uint8Array(0), sb: new Uint8Array(0), Wr, Hr };
  }

  const E = 2;
  const idx = [];
  for (let y = E; y < Hr - E; y++) {
    for (let x = E; x < Wr - E; x++) {
      const p = y * Wr + x;
      if (
        d[p * 4 + 3] >= 250 &&
        d[(p - E) * 4 + 3] >= 250 &&
        d[(p + E) * 4 + 3] >= 250 &&
        d[(p - E * Wr) * 4 + 3] >= 250 &&
        d[(p + E * Wr) * 4 + 3] >= 250
      )
        idx.push(p);
    }
  }

  const stride = Math.max(1, Math.floor(idx.length / maxS));
  const n = Math.floor(idx.length / stride);
  const sx = new Int32Array(n), sy = new Int32Array(n);
  const sr = new Uint8Array(n), sg = new Uint8Array(n), sb = new Uint8Array(n);
  for (let j = 0; j < n; j++) {
    const p = idx[j * stride];
    sx[j] = p % Wr;
    sy[j] = (p / Wr) | 0;
    sr[j] = d[p * 4];
    sg[j] = d[p * 4 + 1];
    sb[j] = d[p * 4 + 2];
  }
  return { n, sx, sy, sr, sg, sb, Wr, Hr };
};

const PEN = 3 * 255 * 255 * 0.5;

const scan = (M, S, x0, x1, y0, y1, step) => {
  const best = { cost: Infinity, ox: x0, oy: y0 };
  const { n, sx, sy, sr, sg, sb } = S;
  if (n === 0) return best;

  for (let oy = y0; oy <= y1; oy += step) {
    for (let ox = x0; ox <= x1; ox += step) {
      let cost = 0;
      const lim = best.cost * n;
      let ok = true;
      for (let i = 0; i < n; i++) {
        const x = ox + sx[i];
        const y = oy + sy[i];
        if (x < 0 || y < 0 || x >= M.w || y >= M.h) {
          cost += PEN;
        } else {
          const p = y * M.w + x;
          if (M.a[p] < 200) cost += PEN;
          else {
            const dr = sr[i] - M.r[p];
            const dg = sg[i] - M.g[p];
            const db = sb[i] - M.b[p];
            cost += dr * dr + dg * dg + db * db;
          }
        }
        if (cost > lim) {
          ok = false;
          break;
        }
      }
      if (ok && cost / n < best.cost) {
        best.cost = cost / n;
        best.ox = ox;
        best.oy = oy;
      }
    }
  }
  return best;
};

const angDiff = (a, b) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

async function solveLayoutGlobal(ref, fragList, onProgress) {
  const refImg = await loadImg(ref.src);
  const imgs = {};
  for (const f of fragList) imgs[f.id] = await loadImg(f.p.src);

  const sumA = fragList.reduce((a, f) => a + f.p.area, 0);
  const kf0 = Math.sqrt(ref.area / sumA);

  const sA = 150 / ref.nw;
  const MA = getMainData(refImg, Math.round(ref.nw * sA), Math.round(ref.nh * sA));
  const sB = 420 / ref.nw;
  const MB = getMainData(refImg, Math.round(ref.nw * sB), Math.round(ref.nh * sB));

  const MULTS = [0.9, 0.95, 1, 1.05];
  const result = {};

  for (let fi = 0; fi < fragList.length; fi++) {
    const { id, p } = fragList[fi];
    const img = imgs[id];
    const cands = [];

    for (let angle = 0; angle < 360; angle += 6) {
      for (const mult of MULTS) {
        const S = makeSamples(img, p.nw, p.nh, kf0 * mult * sA, angle, 260);
        if (S.n < 30) continue;
        const b = scan(
          MA,
          S,
          Math.round(-S.Wr / 2),
          Math.round(MA.w - S.Wr / 2),
          Math.round(-S.Hr / 2),
          Math.round(MA.h - S.Hr / 2),
          2
        );
        cands.push({
          cost: b.cost,
          angle,
          mult,
          cx: (b.ox + S.Wr / 2) / sA,
          cy: (b.oy + S.Hr / 2) / sA,
        });
      }
      onProgress((fi + (angle / 360) * 0.7) / fragList.length);
      await tick();
    }

    cands.sort((a, b) => a.cost - b.cost);
    const picked = [];
    for (const c of cands) {
      const near = picked.some(
        (q) =>
          Math.abs(q.cx - c.cx) + Math.abs(q.cy - c.cy) < 60 &&
          angDiff(q.angle, c.angle) <= 20
      );
      if (!near) picked.push(c);
      if (picked.length >= 4) break;
    }

    let bestR = { cost: Infinity };
    for (let ci = 0; ci < picked.length; ci++) {
      const cand = picked[ci];
      for (let ang = cand.angle - 6; ang <= cand.angle + 6.01; ang += 1.5) {
        for (const mm of [0.97, 0.985, 1, 1.015, 1.03]) {
          const m = cand.mult * mm;
          const S = makeSamples(img, p.nw, p.nh, kf0 * m * sB, ang, 450);
          if (S.n < 30) continue;
          const ox0 = Math.round(cand.cx * sB - S.Wr / 2);
          const oy0 = Math.round(cand.cy * sB - S.Hr / 2);
          const b = scan(MB, S, ox0 - 8, ox0 + 8, oy0 - 8, oy0 + 8, 1);
          if (b.cost < bestR.cost) {
            bestR = {
              cost: b.cost,
              rot: ang,
              kf: kf0 * m,
              mx: (b.ox + S.Wr / 2) / sB,
              my: (b.oy + S.Hr / 2) / sB,
            };
          }
        }
      }
      onProgress((fi + 0.7 + (0.3 * (ci + 1)) / picked.length) / fragList.length);
      await tick();
    }

    result[id] = bestR;
  }

  return result;
}

async function refineOuterPiece(ref, fragment, baseline, side, onProgress) {
  const refImg = await loadImg(ref.src);
  const img = await loadImg(fragment.src);

  if (!refImg || !img || !baseline) {
    return baseline;
  }

  const sA = 180 / ref.nw;
  const sB = 520 / ref.nw;

  const MA = getMainData(
    refImg,
    Math.round(ref.nw * sA),
    Math.round(ref.nh * sA)
  );

  const MB = getMainData(
    refImg,
    Math.round(ref.nw * sB),
    Math.round(ref.nh * sB)
  );

  const WINDOWS = [
    {
      x0: 350,
      x1: 700,
      y0: 500,
      y1: 870,
    },
    {
      x0: 650,
      x1: 1010,
      y0: 500,
      y1: 870,
    },
  ];

  const baseCx = baseline.mx;
  const baseCy = baseline.my;

  const angles = [
    0,
    -3,
    3,
    -6,
    6,
  ];

  const scales = [
    0.985,
    0.9925,
    1,
    1.0075,
    1.015,
  ];

  let best = {
    ...baseline,
    cost: Infinity,
  };

  const candidates = [];

  for (let wi = 0; wi < WINDOWS.length; wi++) {
    const win = WINDOWS[wi];

    for (const angle of angles) {
      for (const mult of scales) {
        const k =
          baseline.kf * mult;

        const S = makeSamples(
          img,
          fragment.nw,
          fragment.nh,
          k * sA,
          angle,
          420
        );

        if (S.n < 30) continue;

        /*
          Convert image-space window into the downscaled
          reference coordinates.
        */
        const x0 = Math.round(
          win.x0 * sA - S.Wr / 2
        );

        const x1 = Math.round(
          win.x1 * sA - S.Wr / 2
        );

        const y0 = Math.round(
          win.y0 * sA - S.Hr / 2
        );

        const y1 = Math.round(
          win.y1 * sA - S.Hr / 2
        );

        const coarse = scan(
          MA,
          S,
          x0,
          x1,
          y0,
          y1,
          2
        );

        if (!Number.isFinite(coarse.cost)) {
          continue;
        }

        candidates.push({
          cost: coarse.cost,
          angle,
          k,
          cx:
            (coarse.ox + S.Wr / 2) /
            sA,
          cy:
            (coarse.oy + S.Hr / 2) /
            sA,
        });
      }
    }

    onProgress?.(
      0.35 +
        (wi + 1) * 0.2
    );

    await tick();
  }

  candidates.sort(
    (a, b) => a.cost - b.cost
  );

  const picked = [];
  for (const candidate of candidates) {
    const near = picked.some(
      (p) =>
        Math.abs(p.cx - candidate.cx) < 45 &&
        Math.abs(p.cy - candidate.cy) < 45 &&
        angDiff(p.angle, candidate.angle) < 8
    );

    if (!near) {
      picked.push(candidate);
    }

    if (picked.length >= 8) {
      break;
    }
  }

  for (const candidate of picked) {
    const angleSet = [
      candidate.angle - 2,
      candidate.angle - 1,
      candidate.angle,
      candidate.angle + 1,
      candidate.angle + 2,
    ];

    const scaleSet = [
      0.995,
      1,
      1.005,
    ];

    for (const angle of angleSet) {
      for (const scaleMult of scaleSet) {
        const k =
          candidate.k * scaleMult;

        const S = makeSamples(
          img,
          fragment.nw,
          fragment.nh,
          k * sB,
          angle,
          850
        );

        if (S.n < 30) continue;

        const centerX =
          candidate.cx * sB;

        const centerY =
          candidate.cy * sB;

        const ox0 = Math.round(
          centerX - S.Wr / 2
        );

        const oy0 = Math.round(
          centerY - S.Hr / 2
        );

        const fine = scan(
          MB,
          S,
          ox0 - 14,
          ox0 + 14,
          oy0 - 14,
          oy0 + 14,
          1
        );

        if (fine.cost < best.cost) {
          best = {
            cost: fine.cost,
            rot: angle,
            kf: k,
            mx:
              (fine.ox + S.Wr / 2) /
              sB,
            my:
              (fine.oy + S.Hr / 2) /
              sB,
          };
        }
      }
    }
  }


  if (
    !Number.isFinite(best.cost) ||
    best.my < 500
  ) {
    return baseline;
  }

  onProgress?.(1);

  return best;
}

const IMAGE_WIDTH = 1358;
const IMAGE_HEIGHT = 1159;

const params =
  typeof window !== "undefined"
    ? new URLSearchParams(window.location.search)
    : new URLSearchParams();

const CALIBRATE = params.get("calibrate") === "1";

const SOLVE_KEY = "M6_solved_v4_seam_locked";
const OLD_SOLVE_KEYS = ["M6_solved_v3_focus_1_3", "M6_solved_v1"];
const LOTUS_KEY = "M6_lotus_pos_v1";

/* where the finished lotus sits on the background (image px) */
const DEFAULT_LOTUS = { cx: 681, cy: 565, w: 520 };

const FRAGMENT_IDS = [1, 2, 3, 4, 5];
const SNAP_TOLERANCE = 0.32;

const SEAM_DILATE_RADIUS = 1.5;

const STORAGE_KEY = "m6_lotus_session";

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

const loadLotusPos = () => {
  try {
    const s = JSON.parse(localStorage.getItem(LOTUS_KEY));
    if (s && s.cx && s.cy && s.w) return s;
  } catch {
    /* ignore */
  }
  return DEFAULT_LOTUS;
};


const Background = ({ overlay = "rgba(20,12,7,0.35)" }) => {
  const overlayClass =
    overlay === "rgba(20,12,7,0.48)"
      ? "bg-[linear-gradient(rgba(20,12,7,0.48),rgba(20,12,7,0.48))]"
      : overlay === "rgba(20,12,7,0.52)"
        ? "bg-[linear-gradient(rgba(20,12,7,0.52),rgba(20,12,7,0.52))]"
        : "bg-[linear-gradient(rgba(20,12,7,0.30),rgba(20,12,7,0.30))]";

  return (
    <>
      <img
        src={backgroundImage}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
      />
      <div
        className={`pointer-events-none absolute inset-0 ${overlayClass}`}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(220,180,110,0.08),transparent_55%)]" />
    </>
  );
};


function App({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG6";
  const [screen, setScreen] = useState(CALIBRATE ? "game" : "landing");
  const [timerSeconds, setTimerSeconds] = useState(240);
  const [seconds, setSeconds] = useState(240);
  const [retries, setRetries] = useState(0);
  const [timeUp, setTimeUp] = useState(false);

  const [placed, setPlaced] = useState([]);
  const [dragging, setDragging] = useState(null);
  const [moves, setMoves] = useState(0);
  const [complete, setComplete] = useState(false);
  const [message, setMessage] = useState("");

  const sessionInitRef = useRef(false);
  const handleLoseRef = useRef(false);

  const isLoss = screen === "game" && !complete && timeUp;

  useMinigameOutcome(complete ? true : isLoss ? false : null, onComplete);

  useEffect(() => {
    if (CALIBRATE || sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function sync() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        if (data?.game) {
          const game = data.game;
          const duration = game.timerSeconds || data.rules?.timerSeconds || 240;
          setTimerSeconds(duration);
          if (game.retries !== undefined) setRetries(game.retries);

          if (game.completed) {
            clearLocalSession();
            setScreen(game.won ? "win" : "game");
            if (game.won) {
              setComplete(true);
            } else {
              handleLoseRef.current = true;
              setTimeUp(true);
            }
            return;
          }

          // The loader's session only allocates; begunAt (Start pressed) or a
          // saved board marks a returning player. Otherwise stay on the landing screen.
          if (game.startedAt && (game.begunAt || loadLocalSession())) {
            const elapsed = Math.max(
              0,
              Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000)
            );
            const rem = Math.max(0, duration - elapsed);
            setSeconds(rem);

            if (rem <= 0) {
              clearLocalSession();
              setScreen("game");
              setTimeUp(true);
            } else {
              const saved = loadLocalSession();
              if (saved) {
                if (saved.placed) setPlaced(saved.placed);
                if (saved.moves) setMoves(saved.moves);
              }
              setScreen("game");
            }
          }
        }
      } catch (err) {
        console.warn("Status sync failed:", err);
      }
    }
    sync();
  }, [minigameId]);

  useEffect(() => {
    if (!isLoss || handleLoseRef.current) return;
    handleLoseRef.current = true;
    clearLocalSession();
    api.post("/minigames/complete", { minigameId, won: false, retries, timeTakenSeconds: timerSeconds }).catch((err) => {
      console.warn("Loss record failed:", err);
    });
  }, [isLoss, minigameId, retries, timerSeconds]);

  const handleContinue = () => {
    if (onComplete) {
      onComplete(true);
    } else {
      window.location.href = "/m7";
    }
  };

  const [pieces, setPieces] = useState({}); /* ref, 1..5 */
  const [solved, setSolved] = useState(null);
  const [progress, setProgress] = useState(0);
  const [lotus, setLotus] = useState(loadLotusPos);
  const [showRefGuide, setShowRefGuide] = useState(true);

  const svgRef = useRef(null);
  const previewRefs = useRef({});
  const solvingRef = useRef(false);
  const calibDrag = useRef(null);

  useEffect(() => {
    let alive = true;

    if (MAIN_SRC) {
      processImage(MAIN_SRC).then((r) => {
        if (alive && r) setPieces((prev) => ({ ...prev, ref: r }));
      });
    }

    FRAGMENT_IDS.forEach(async (id) => {
      const src = getFragment(id);
      if (!src) return;
      const r = await processImage(src);
      if (alive && r) setPieces((prev) => ({ ...prev, [id]: r }));
    });

    return () => {
      alive = false;
    };
  }, []);

  const ref = pieces.ref;
  const ready = !!ref && FRAGMENT_IDS.every((id) => pieces[id]);

  const keepOuterPieceInLowerBand = (solution, side) => {
    if (!solution) return solution;

    const minY = 500;

    if (
      Number.isFinite(solution.my) &&
      solution.my >= minY
    ) {
      return solution;
    }

    return {
      ...solution,
      my: minY + 20,
      mx:
        side === "left"
          ? Math.min(solution.mx, 660)
          : Math.max(solution.mx, 700),
    };
  };


  useEffect(() => {
    if (!ready || solved || solvingRef.current) return;

    const sig = [
      "v4-seam-lock",
      ref.nw,
      ref.nh,
      ...FRAGMENT_IDS.map(
        (id) =>
          `${id}:${pieces[id].nw}x${pieces[id].nh}`
      ),
    ].join("|");

    try {
      const cached = JSON.parse(
        localStorage.getItem(SOLVE_KEY)
      );

      if (
        cached &&
        cached.sig === sig &&
        cached.solved
      ) {
        setSolved(cached.solved);
        return;
      }
    } catch {
      /* ignore */
    }
    let previous = null;

    try {
      for (const key of OLD_SOLVE_KEYS) {
        const cached = JSON.parse(
          localStorage.getItem(key)
        );

        if (
          cached &&
          cached.solved
        ) {
          previous = cached.solved;
          break;
        }
      }
    } catch {
      /* ignore */
    }

    solvingRef.current = true;

    const runBaseSolver =
      previous
        ? Promise.resolve(previous)
        : solveLayoutGlobal(
            ref,
            FRAGMENT_IDS.map(
              (id) => ({
                id,
                p: pieces[id],
              })
            ),
            (value) => {
              setProgress(
                value * 0.55
              );
            }
          );

    runBaseSolver
      .then(async (base) => {

        let result = {
          ...base,
        };

        if (base[1] && pieces[1]) {
          result[1] =
            await refineOuterPiece(
              ref,
              pieces[1],
              base[1],
              "left",
              (value) => {
                setProgress(
                  0.55 +
                    value * 0.20
                );
              }
            );
        }

        if (base[3] && pieces[3]) {
          result[3] =
            await refineOuterPiece(
              ref,
              pieces[3],
              base[3],
              "right",
              (value) => {
                setProgress(
                  0.75 +
                    value * 0.20
                );
              }
            );
        }

        result[1] =
          keepOuterPieceInLowerBand(
            result[1],
            "left"
          );

        result[3] =
          keepOuterPieceInLowerBand(
            result[3],
            "right"
          );

        setProgress(1);
        setSolved(result);

        try {
          localStorage.setItem(
            SOLVE_KEY,
            JSON.stringify({
              sig,
              solved: result,
            })
          );
        } catch {
          /* ignore */
        }
      })
      .catch((error) => {
        console.error(
          "M6 fragment solve failed:",
          error
        );
        if (previous) {
          setSolved(previous);
        }
      })
      .finally(() => {
        solvingRef.current = false;
      });

  }, [ready, solved, ref, pieces]);

  useEffect(() => {
    if (!CALIBRATE) return;
    try {
      localStorage.setItem(LOTUS_KEY, JSON.stringify(lotus));
    } catch {
      /* ignore */
    }
  }, [lotus]);


  const refW = lotus.w;
  const refH = ref ? (lotus.w * ref.nh) / ref.nw : 0;
  const refScale = ref ? lotus.w / ref.nw : 0;

  const place = (id) => {
    const s = solved && solved[id];
    const p = pieces[id];
    if (!s || !p || !ref) return null;
    const k = s.kf * refScale;
    return {
      cx: lotus.cx - refW / 2 + s.mx * refScale,
      cy: lotus.cy - refH / 2 + s.my * refScale,
      w: k * p.nw,
      h: k * p.nh,
      rot: s.rot,
    };
  };


  useEffect(() => {
    if (screen !== "game" || complete || CALIBRATE || timeUp) return;
    const interval = window.setInterval(() => {
      setSeconds((rem) => {
        if (rem <= 1) {
          window.clearInterval(interval);
          setTimeUp(true);
          return 0;
        }
        return rem - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [screen, complete, timeUp]);

  const formatTime = (value = seconds) => {
    const minutes = Math.floor(value / 60);
    const secs = value % 60;
    return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };


  const toImageSpace = (clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return { x: pt.x, y: pt.y };
  };


  const resetGame = () => {
    setPlaced([]);
    setDragging(null);
    setMoves(0);
    setComplete(false);
    setMessage("");
    saveLocalSession({ placed: [], moves: 0 });
  };

  const startGame = async () => {
    resetGame();
    let duration = timerSeconds;
    // Starts the server clock now (once per session), so the countdown and the
    // elapsed-time score exclude the time spent on the landing screen.
    const game = await beginMinigame(minigameId);
    if (game) {
      if (game.timerSeconds) duration = game.timerSeconds;
      if (game.retries !== undefined) setRetries(game.retries);
      onSessionUpdate?.(game);
    }
    setTimerSeconds(duration);
    setSeconds(duration);
    setTimeUp(false);
    setScreen("game");
  };

  const playAgain = async () => {
    resetGame();
    setSeconds(timerSeconds);
    setTimeUp(false);
    setScreen("game");
  };

  const backToLanding = () => {
    resetGame();
    setSeconds(timerSeconds);
    setTimeUp(false);
    setScreen("landing");
  };

  const flash = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(""), 1400);
  };

  const tryPlace = async (id, point) => {
    if (timeUp || !id || placed.includes(id) || !point) return;
    const pl = place(id);
    if (!pl) return;

    const size = Math.max(pl.w, pl.h);
    const distance = Math.hypot(point.x - pl.cx, point.y - pl.cy);

    const newMoves = moves + 1;
    setMoves(newMoves);
    setDragging(null);

    if (distance > size * SNAP_TOLERANCE) {
      flash("Not quite — that fragment belongs elsewhere.");
      const nextRetries = retries + 1;
      setRetries(nextRetries);
      saveLocalSession({ placed, moves: newMoves });
      try {
        const { data } = await api.post("/minigames/retry-reset", { minigameId });
        if (data?.retries !== undefined) {
          setRetries(data.retries);
          onSessionUpdate?.({ retries: data.retries });
        }
      } catch (err) {
        console.warn("Retry record failed:", err);
      }
      return;
    }

    const next = [...placed, id];
    setPlaced(next);
    saveLocalSession({ placed: next, moves: newMoves });

    if (next.length === FRAGMENT_IDS.length) {
      setComplete(true);
      clearLocalSession();
      try {
        await api.post("/minigames/complete", { minigameId, won: true, retries, timeTakenSeconds: timerSeconds - seconds });
      } catch (err) {
        console.warn("Win record failed:", err);
      }
      setTimeout(() => setScreen("win"), 2600);
    }
  };


  const handleDragStart = (event, id) => {
    if (placed.includes(id)) return;
    setDragging(id);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(id));

    const preview = previewRefs.current[id];
    if (preview) {
      event.dataTransfer.setDragImage(
        preview,
        preview.clientWidth / 2,
        preview.clientHeight / 2
      );
    }
  };

  const handleDragEnd = () => setDragging(null);

  const handleDragOver = (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    const id = Number(event.dataTransfer.getData("text/plain"));
    tryPlace(id, toImageSpace(event.clientX, event.clientY));
  };

  const handleFragmentClick = (id) => {
    if (placed.includes(id)) return;
    setDragging(id);
  };

  const handleBoardClick = (event) => {
    if (!dragging) return;
    tryPlace(dragging, toImageSpace(event.clientX, event.clientY));
  };


  const onCalibPointerDown = (event) => {
    if (!CALIBRATE) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const p = toImageSpace(event.clientX, event.clientY);
    calibDrag.current = { x: p.x, y: p.y, cx: lotus.cx, cy: lotus.cy };
  };

  const onCalibPointerMove = (event) => {
    const d = calibDrag.current;
    if (!d) return;
    const p = toImageSpace(event.clientX, event.clientY);
    setLotus((prev) => ({
      ...prev,
      cx: Math.round(d.cx + (p.x - d.x)),
      cy: Math.round(d.cy + (p.y - d.y)),
    }));
  };

  const onCalibPointerUp = () => {
    calibDrag.current = null;
  };

  useEffect(() => {
    if (!CALIBRATE) return;

    const onKey = (e) => {
      const step = e.shiftKey ? 10 : 1;
      if (e.key === "ArrowLeft") setLotus((l) => ({ ...l, cx: l.cx - step }));
      else if (e.key === "ArrowRight") setLotus((l) => ({ ...l, cx: l.cx + step }));
      else if (e.key === "ArrowUp") setLotus((l) => ({ ...l, cy: l.cy - step }));
      else if (e.key === "ArrowDown") setLotus((l) => ({ ...l, cy: l.cy + step }));
      else if (e.key === "+" || e.key === "=")
        setLotus((l) => ({ ...l, w: l.w + step * 2 }));
      else if (e.key === "-" || e.key === "_")
        setLotus((l) => ({ ...l, w: Math.max(100, l.w - step * 2) }));
      else if (e.key === "g" || e.key === "G") setShowRefGuide((v) => !v);
      else return;
      e.preventDefault();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const resolveAgain = () => {
    try {
      localStorage.removeItem(SOLVE_KEY);
    } catch {
      /* ignore */
    }
    window.location.reload();
  };

  const resetLotusPos = () => {
    try {
      localStorage.removeItem(LOTUS_KEY);
    } catch {
      /* ignore */
    }
    setLotus(DEFAULT_LOTUS);
  };

  const remaining = FRAGMENT_IDS.filter((id) => !placed.includes(id));

  const pieceTransform = (pl) => `translate(${pl.cx} ${pl.cy}) rotate(${pl.rot})`;

  if (screen === "landing") {
    return (
      <main className="fixed inset-0 overflow-hidden bg-[#17100b] text-[#f0e3ca]">
        <Background overlay="rgba(20,12,7,0.48)" />

        <div className="relative z-10 flex h-full items-center justify-center px-6 py-16">
          <div className="flex w-full max-w-3xl flex-col items-center text-center">
            <div className="mb-5 text-[9px] uppercase tracking-[6px] text-[#c4a66f]">
              THE FIVE FRAGMENTS
            </div>

            <div className="mb-5 text-4xl text-[#e8d4ae]">✦</div>

            <h1 className="m-0 font-serif text-6xl font-normal leading-[0.9] tracking-[-2px] text-[#f4ead8] sm:text-7xl">
              Reconstruct
              <br />
              <em>the Lotus</em>
            </h1>

            <div className="my-9 flex w-64 items-center gap-4">
              <span className="h-px flex-1 bg-[#c4a66f]/50" />
              <span className="text-xs text-[#c4a66f]">✦</span>
              <span className="h-px flex-1 bg-[#c4a66f]/50" />
            </div>

            <p className="mb-10 text-sm leading-7 tracking-wide text-[#d0c0a5]">
              Five fragments. One forgotten form.
              <br />
              Can you return each piece to where it belongs?
            </p>

            <div className="mb-10 w-full max-w-xl border border-[#c4a66f]/35 bg-[#17100b]/75 px-8 py-8 backdrop-blur-sm">
              <div className="mb-6 text-[9px] uppercase tracking-[4px] text-[#c4a66f]">
                THE INSTRUCTIONS
              </div>

              <div className="font-serif text-base italic leading-8 text-[#e0d2b8]">
                <p>Five fragments, born from places far apart,</p>
                <p>Now return each piece into the heart,</p>
                <p>Let every piece find its rightful place,</p>
                <p>And restore the forgotten form with grace.</p>
                <p className="mt-3 not-italic opacity-80">Choose a fragment, then touch the place it remembers.</p>
              </div>
            </div>

            <p className="mb-8 max-w-xl text-sm leading-7 text-[#d0c0a5]">
              <strong className="text-[#e8d4ae]">How to play:</strong> drag each of the five fragments
              onto the lotus outline, or pick a fragment and then touch the place where it belongs. The
              riddle above hints at where each piece goes. Restore the whole lotus before time runs out.
            </p>

            <button
              type="button"
              onClick={startGame}
              className="group flex min-w-[270px] items-center justify-between gap-8 border border-[#d8bd85] bg-[#d8bd85] px-6 py-4 text-[11px] font-semibold uppercase tracking-[2px] text-[#21150d] transition-all duration-300 hover:bg-[#ead7ad]"
            >
              <span>Begin the Reconstruction</span>
              <span className="text-lg transition-transform duration-300 group-hover:translate-x-1">
                →
              </span>
            </button>

            <div className="mt-12 text-[8px] uppercase tracking-[4px] text-[#b49a70]">
              FIVE FRAGMENTS&nbsp;&nbsp;•&nbsp;&nbsp;ONE LOTUS
            </div>
          </div>
        </div>
      </main>
    );
  }


  if (screen === "win") {
    return (
      <main className="fixed inset-0 overflow-hidden bg-[#17100b] text-[#f0e3ca]">
        <Background overlay="rgba(20,12,7,0.52)" />

        <div className="relative z-10 flex h-full items-center justify-center px-6 py-16">
          <div className="flex w-full max-w-2xl flex-col items-center text-center">
            <div className="mb-7 text-[9px] uppercase tracking-[5px] text-[#c4a66f]">
              FIVE FRAGMENTS • ONE LOTUS
            </div>

            <div className="mb-5 text-4xl text-[#e8d4ae]">✦</div>

            <h1 className="m-0 font-serif text-6xl font-normal leading-[0.9] tracking-[-2px] text-[#f4ead8] sm:text-7xl">
              The Lotus
              <br />
              <em>is Whole.</em>
            </h1>

            <p className="mt-7 text-sm tracking-wide text-[#d0c0a5]">
              What was scattered has found its place.
            </p>

            <div className="my-9 h-px w-24 bg-[#c4a66f]/60" />

            <div className="mb-5 text-[9px] uppercase tracking-[4px] text-[#c4a66f]">
              YOUR RECONSTRUCTION
            </div>

            <div className="grid w-full max-w-xl grid-cols-2 border border-[#c4a66f]/35 bg-[#17100b]/70">
              <div className="border-b border-r border-[#c4a66f]/25 px-6 py-6">
                <span className="block text-[8px] uppercase tracking-[3px] text-[#c4a66f]">
                  TIME
                </span>
                <strong className="mt-2 block font-serif text-2xl font-normal text-[#ead7ad]">
                  {formatTime()}
                </strong>
              </div>

              <div className="border-b border-[#c4a66f]/25 px-6 py-6">
                <span className="block text-[8px] uppercase tracking-[3px] text-[#c4a66f]">
                  MOVES
                </span>
                <strong className="mt-2 block font-serif text-2xl font-normal text-[#ead7ad]">
                  {moves}
                </strong>
              </div>

              <div className="border-r border-[#c4a66f]/25 px-6 py-6">
                <span className="block text-[8px] uppercase tracking-[3px] text-[#c4a66f]">
                  FRAGMENTS
                </span>
                <strong className="mt-2 block font-serif text-2xl font-normal text-[#ead7ad]">
                  5 / 5
                </strong>
              </div>

              <div className="px-6 py-6">
                <span className="block text-[8px] uppercase tracking-[3px] text-[#c4a66f]">
                  COMPLETION
                </span>
                <strong className="mt-2 block font-serif text-2xl font-normal text-[#ead7ad]">
                  100%
                </strong>
              </div>
            </div>

            <div className="mt-9 font-serif text-sm italic text-[#c4a66f]">
              “Every fragment knew where it belonged.”
            </div>

            <div className="mt-10 flex w-full flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={handleContinue}
                className="group flex min-w-[200px] cursor-pointer items-center justify-center gap-3 border border-[#d8bd85] bg-[#d8bd85] px-6 py-4 text-[10px] font-bold uppercase tracking-[2px] text-[#21150d] shadow-[0_10px_30px_rgba(216,189,133,0.3)] transition-all duration-300 hover:bg-[#ead7ad]"
              >
                <span>Continue</span>
                <span className="text-sm">→</span>
              </button>

              <button
                type="button"
                onClick={playAgain}
                className="group flex min-w-[200px] cursor-pointer items-center justify-between gap-7 border border-[#c4a66f]/40 px-6 py-4 text-[10px] font-semibold uppercase tracking-[2px] text-[#d0c0a5] transition-all duration-300 hover:border-[#c4a66f] hover:text-[#f4ead8]"
              >
                <span>Reconstruct Again</span>
                <span className="text-lg transition-transform duration-300 group-hover:rotate-[-45deg]">
                  ↻
                </span>
              </button>

              <button
                type="button"
                onClick={backToLanding}
                className="min-w-[200px] cursor-pointer border border-[#c4a66f]/40 px-6 py-4 text-[10px] uppercase tracking-[2px] text-[#d0c0a5] transition-all duration-300 hover:border-[#c4a66f] hover:text-[#f4ead8]"
              >
                Return to beginning
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#17100b] text-[#f0e3ca]">
      <Background overlay="rgba(20,12,7,0.30)" />

      <div className="relative z-20 h-full w-full">
        {/* ================= HEADER ================= */}

        <header className="pointer-events-none absolute left-6 right-6 top-6 sm:left-8 sm:right-8 lg:left-12 lg:right-12 lg:top-8">
          <div className="mb-4 flex items-center gap-4">
            <span className="h-px w-10 bg-[#c4a66f]" />
            <div className="text-[9px] uppercase tracking-[5px] text-[#d0b477]">
              THE FIVE FRAGMENTS
            </div>
          </div>

          <div className="flex items-start justify-between gap-6">
            <div>
              <h1 className="m-0 font-serif text-5xl font-normal leading-[0.95] tracking-[-2px] text-[#f4ead8] sm:text-6xl lg:text-7xl">
                Reconstruct the Lotus
              </h1>

              <p className="mt-4 text-xs tracking-wide text-[#d0c0a5]">
                Return each fragment to its rightful place.
              </p>
            </div>

            <div className="flex shrink-0 gap-7 pt-1">
              <div className="text-right">
                <span className="block text-[8px] uppercase tracking-[3px] text-[#c4a66f]">
                  TIME
                </span>
                <strong className="mt-1 block font-serif text-2xl font-normal text-[#f4ead8]">
                  {formatTime()}
                </strong>
              </div>

              <div className="h-12 w-px bg-[#c4a66f]/40" />

              <div className="text-right">
                <span className="block text-[8px] uppercase tracking-[3px] text-[#c4a66f]">
                  MOVES
                </span>
                <strong className="mt-1 block font-serif text-2xl font-normal text-[#f4ead8]">
                  {moves}
                </strong>
              </div>
            </div>
          </div>
        </header>

        {/* ================= LOTUS SVG OVERLAY ================= */}

        <svg
          ref={svgRef}
          className={`absolute inset-0 h-full w-full ${
            CALIBRATE ? "z-30" : "pointer-events-none"
          }`}
          viewBox={`0 0 ${IMAGE_WIDTH} ${IMAGE_HEIGHT}`}
          preserveAspectRatio="xMidYMid slice"
          onPointerMove={onCalibPointerMove}
          onPointerUp={onCalibPointerUp}
          aria-hidden={!CALIBRATE}
        >
          <defs>
            {/* outline of the outer silhouette only */}
            <filter
              id="ghost"
              x="-5%"
              y="-5%"
              width="110%"
              height="110%"
              colorInterpolationFilters="sRGB"
            >
              <feMorphology
                in="SourceAlpha"
                operator="dilate"
                radius="1.5"
                result="dilated"
              />
              <feComposite
                in="dilated"
                in2="SourceAlpha"
                operator="out"
                result="edgeMask"
              />
              <feFlood floodColor="#e8d8b9" floodOpacity="0.95" />
              <feComposite in2="edgeMask" operator="in" result="edge" />
              <feFlood floodColor="#0f0a07" floodOpacity="0.45" />
              <feComposite in2="SourceAlpha" operator="in" result="fill" />
              <feMerge>
                <feMergeNode in="fill" />
                <feMergeNode in="edge" />
              </feMerge>
            </filter>

            <filter
              id="placed"
              x="-12%"
              y="-12%"
              width="124%"
              height="124%"
              colorInterpolationFilters="sRGB"
            >
              <feDropShadow
                dx="0"
                dy="2"
                stdDeviation="3"
                floodColor="#000"
                floodOpacity="0.35"
              />
            </filter>

            {/* Tiny alpha dilation closes 1–2px antialiasing seams
                between adjacent puzzle pieces. */}
            <filter
              id="pieceSeam"
              x="-12%"
              y="-12%"
              width="124%"
              height="124%"
              colorInterpolationFilters="sRGB"
            >
              <feMorphology
                in="SourceGraphic"
                operator="dilate"
                radius="1.5"
              />
            </filter>

            <radialGradient id="plate">
              <stop offset="0%" stopColor="#0d0805" stopOpacity="0.75" />
              <stop offset="70%" stopColor="#0d0805" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#0d0805" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* dark plate behind the lotus so the outline reads clearly */}
          <ellipse
            cx={lotus.cx}
            cy={lotus.cy}
            rx={lotus.w * 0.66}
            ry={lotus.w * 0.5}
            fill="url(#plate)"
            pointerEvents="none"
          />

          {/* ---- CALIBRATE: drag handle + faint guide ---- */}
          {CALIBRATE && ref && showRefGuide && (
            <image
              href={ref.src}
              x={lotus.cx - refW / 2}
              y={lotus.cy - refH / 2}
              width={refW}
              height={refH}
              opacity="0.4"
              className="cursor-move"
              onPointerDown={onCalibPointerDown}
            />
          )}

          {/* ---- PLAY: ONLY the outer silhouette of the lotus.
                 No interior lines, no per-piece slot outlines. ---- */}
          {!CALIBRATE && !complete && ref && (
            <image
              href={ref.src}
              x={lotus.cx - refW / 2}
              y={lotus.cy - refH / 2}
              width={refW}
              height={refH}
              filter="url(#ghost)"
              opacity="0.9"
            />
          )}

          {/* ---- PLACED PIECES (all of them in calibrate mode) ---- */}
          {solved &&
            FRAGMENT_IDS.map((id) => {
              if (!CALIBRATE && !placed.includes(id)) return null;
              const pl = place(id);
              if (!pl) return null;
              return (
                <g
                  key={`piece-${id}`}
                  transform={pieceTransform(pl)}
                  onPointerDown={CALIBRATE ? onCalibPointerDown : undefined}
                  className={CALIBRATE ? "cursor-move" : "cursor-default"}
                >
                  {!CALIBRATE && (
                    <image
                      href={pieces[id].src}
                      x={-pl.w / 2}
                      y={-pl.h / 2}
                      width={pl.w}
                      height={pl.h}
                      filter="url(#pieceSeam)"
                      opacity="0.96"
                    />
                  )}

                  <image
                    href={pieces[id].src}
                    x={-pl.w / 2}
                    y={-pl.h / 2}
                    width={pl.w}
                    height={pl.h}
                    filter={CALIBRATE ? undefined : "url(#placed)"}
                    className={
                      !CALIBRATE
                        ? "animate-[fragmentIn_600ms_ease-out]"
                        : undefined
                    }
                  />
                </g>
              );
            })}

          {/* ---- COMPLETE: seamless photo fades in ---- */}
          {complete && ref && (
            <image
              href={ref.src}
              x={lotus.cx - refW / 2}
              y={lotus.cy - refH / 2}
              width={refW}
              height={refH}
              className="animate-[finishedIn_1400ms_ease-out_forwards]"
            />
          )}
        </svg>

        {/* ================= PREPARING OVERLAY ================= */}

        {!solved && (
          <div className="absolute left-1/2 top-[52%] z-40 -translate-x-1/2 -translate-y-1/2 border border-[#c4a66f]/50 bg-[#120b07]/90 px-8 py-6 text-center">
            {MAIN_SRC ? (
              <>
                <div className="text-[10px] uppercase tracking-[4px] text-[#e8d4ae]">
                  Preparing the fragments…
                </div>
                <div className="mt-4 h-px w-64 bg-[#c4a66f]/25">
                  <div
                    className="h-px bg-[#e8d4ae] transition-all"
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </div>
              </>
            ) : (
              <div className="text-[10px] uppercase tracking-[3px] text-red-300">
                MG_6_main image not found in src/assets/M6
              </div>
            )}
          </div>
        )}

        {/* ================= DROP AREA ================= */}

        {!CALIBRATE && (
          <section
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={handleBoardClick}
            className={[
              "absolute left-[4%] right-[27%] top-[22%] bottom-[7%]",
              "z-10 cursor-default",
              dragging
                ? "bg-[radial-gradient(circle_at_center,rgba(220,180,110,0.08),transparent_45%)]"
                : "",
            ].join(" ")}
            aria-label="Lotus drop zone"
          />
        )}

        {/* ================= FRAGMENTS PANEL ================= */}

        {!CALIBRATE && (
          <section
            className="absolute right-6 top-[18%] z-30 max-h-[76%] w-[290px] overflow-y-auto border border-[#c4a66f]/40 bg-[#120b07]/85 p-4 backdrop-blur-sm [scrollbar-color:#8d7048_transparent] [scrollbar-width:thin] sm:right-8 lg:right-12 lg:w-[320px]"
          >
            <div className="mb-3">
              <div className="text-[10px] uppercase tracking-[4px] text-[#d8bd85]">
                FRAGMENTS
              </div>
              <small className="mt-2 block text-[10px] text-[#bca98d]">
                Drag a fragment into the lotus.
              </small>
            </div>

            <div className="space-y-2">
              {remaining.map((id) => (
                <div
                  key={id}
                  draggable
                  onDragStart={(event) => handleDragStart(event, id)}
                  onDragEnd={handleDragEnd}
                  onClick={() => handleFragmentClick(id)}
                  className={[
                    "group flex cursor-grab items-center gap-4",
                    "border bg-[#160e09]/80 p-2",
                    "transition-all duration-300",
                    "active:cursor-grabbing",
                    dragging === id
                      ? "border-[#e1c583] bg-[#25170d] shadow-[0_0_30px_rgba(210,170,100,0.12)]"
                      : "border-[#8d7048]/35 hover:border-[#c4a66f]/70 hover:bg-[#20140c]",
                  ].join(" ")}
                >
                  <div className="w-7 shrink-0 text-[9px] tracking-[2px] text-[#c4a66f]">
                    {String(id).padStart(2, "0")}
                  </div>

                  <div className="flex h-14 w-24 shrink-0 items-center justify-center">
                    {pieces[id] && (
                      <img
                        ref={(el) => (previewRefs.current[id] = el)}
                        src={pieces[id].src}
                        alt={`Fragment ${id}`}
                        draggable={false}
                        className="max-h-full max-w-full select-none object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                  </div>

                  <div className="ml-auto text-[#b99658]">✦</div>
                </div>
              ))}
            </div>

            <div className="mt-3 border-t border-[#c4a66f]/20 pt-4 text-right text-[8px] uppercase tracking-[3px] text-[#a98d61]">
              {remaining.length} REMAINING
            </div>

            <button
              type="button"
              onClick={async () => {
                const nextRetries = retries + 1;
                setRetries(nextRetries);
                resetGame();
                try {
                  const { data } = await api.post("/minigames/retry-reset", { minigameId });
                  if (data?.retries !== undefined) setRetries(data.retries);
                  onSessionUpdate?.({ retries: data?.retries });
                } catch (err) {
                  console.warn("Retry record failed:", err);
                }
              }}
              className="mt-3 flex items-center gap-3 text-[9px] uppercase tracking-[3px] text-[#c4a66f] transition-colors hover:text-[#f4ead8]"
            >
              <span className="text-lg">↻</span>
              Reset
            </button>
          </section>
        )}

        {/* ================= FEEDBACK MESSAGE ================= */}

        {message && (
          <div className="pointer-events-none absolute bottom-20 left-1/2 z-40 -translate-x-1/2 border border-[#c4a66f]/50 bg-[#120b07]/90 px-5 py-3 text-[10px] uppercase tracking-[3px] text-[#e8d4ae]">
            {message}
          </div>
        )}

        {/* ================= COMPLETION MESSAGE ================= */}

        {complete && (
          <div className="absolute bottom-8 left-1/2 z-40 -translate-x-1/2 text-center">
            <div className="text-[8px] uppercase tracking-[4px] text-[#c4a66f]">
              FIVE FRAGMENTS • ONE LOTUS
            </div>
            <h2 className="mt-2 font-serif text-3xl font-normal italic text-[#f4ead8]">
              Reconstructed.
            </h2>
          </div>
        )}

        {/* ================= FOOTER ================= */}

        {!CALIBRATE && (
          <div className="pointer-events-none absolute bottom-4 left-6 right-6 z-30 flex items-center justify-between border-t border-[#c4a66f]/25 pt-3 sm:left-8 sm:right-8 lg:left-12 lg:right-12">
            <span className="text-[8px] uppercase tracking-[3px] text-[#8f7652]">
              FIVE FRAGMENTS • ONE LOTUS
            </span>
            <span className="text-[8px] uppercase tracking-[3px] text-[#8f7652]">
              {placed.length} / 5 RESTORED
            </span>
          </div>
        )}

        {/* ================= CALIBRATION PANEL ================= */}

        {CALIBRATE && (
          <div className="absolute bottom-4 left-4 z-50 w-[520px] max-w-[95vw] border border-red-500/60 bg-black/85 p-4 font-mono text-[11px] text-red-300">
            <div className="mb-2 flex items-center justify-between gap-2 text-red-400">
              <span>
                LOTUS: x {lotus.cx} · y {lotus.cy} · width {lotus.w}
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  onClick={resetLotusPos}
                  className="border border-red-500/50 px-2 py-1 text-[10px] hover:bg-red-500/20"
                >
                  RESET POSITION
                </button>
                <button
                  type="button"
                  onClick={resolveAgain}
                  className="border border-red-500/50 px-2 py-1 text-[10px] hover:bg-red-500/20"
                >
                  RE-SOLVE PIECES
                </button>
              </span>
            </div>
            <div className="leading-5 text-red-200/80">
              The pieces assemble themselves here so you can verify the fit.
              Choose where the whole lotus sits.
              <br />
              Drag it or use arrows (Shift ×10) · + / − = size · G = hide guide.
              <br />
              Saved automatically. Then open /M6 to play.
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default App;