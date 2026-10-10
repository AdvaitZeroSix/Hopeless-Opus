import { useEffect, useRef, useState } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { M6_ASSETS } from "./minigameAssets.js";

const backgroundImage = M6_ASSETS.backgroundImage;
const getFragment = (n) => M6_ASSETS.fragments[n];
const MAIN_SRC = M6_ASSETS.mainImage;

/*
  Where each fragment sits on MG_6_main.png, measured offline (SIFT feature
  match + edge-correlation refinement against the main image). Maps a point
  (x, y) in the ORIGINAL fragment file to the ORIGINAL main file:
    X = s·cos(rot)·x − s·sin(rot)·y + tx
    Y = s·sin(rot)·x + s·cos(rot)·y + ty
  Re-measure these if any M6 artwork is replaced.
*/
const FRAGMENT_FIT = {
  1: { s: 0.7588, rot: -0.51, tx: 135.5, ty: 256.8 },
  2: { s: 0.5522, rot: 0.99, tx: 557.3, ty: 155.4 },
  3: { s: 0.759, rot: -0.38, tx: 331.9, ty: 282.5 },
  4: { s: 0.548, rot: -2.5, tx: 14.7, ty: 251.9 },
  5: { s: 0.6029, rot: -0.28, tx: 325.7, ty: 27.1 },
};

/* Bottom-to-top: fragment 4's art is slightly undersized, so its neighbours
   overlap it and hide the difference. */
const Z_ORDER = [4, 1, 3, 2, 5];

const processImage = (src, MAX = 1400) =>
  new Promise((resolve) => {
    const img = new Image();
    // Assets come from Cloudinary; without CORS the canvas is tainted and
    // getImageData() throws.
    img.crossOrigin = "anonymous";

    // Strip the background and crop to the visible piece.
    const crop = () => {
      const scale = Math.min(
        1,
        MAX / Math.max(img.naturalWidth, img.naturalHeight),
      );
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
            if (touches && px[i] + px[i + 1] + px[i + 2] > 510)
              kill.push(i + 3);
          }
        }
        kill.forEach((i) => (px[i] = 0));
      }

      let minX = w,
        minY = h,
        maxX = -1,
        maxY = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (px[(y * w + x) * 4 + 3] > 10) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX < 0) {
        resolve(null);
        return;
      }

      ctx.putImageData(data, 0, 0);

      const cw = maxX - minX + 1;
      const ch = maxY - minY + 1;
      const out = document.createElement("canvas");
      out.width = cw;
      out.height = ch;
      out.getContext("2d").drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);

      resolve({
        src: out.toDataURL("image/png"),
        nw: cw,
        nh: ch,
        /* crop offset + downscale, to map back to original file pixels */
        ox: minX,
        oy: minY,
        sc: scale,
      });
    };

    img.onload = () => {
      try {
        crop();
      } catch (err) {
        // A tainted canvas (no CORS) or similar: use the file as-is instead of
        // hanging on "Preparing". Placement still works, since FRAGMENT_FIT is
        // in original-file pixels and this keeps the file uncropped at scale 1.
        console.warn(
          "M6: could not process image, using it uncropped:",
          src,
          err,
        );
        resolve({
          src,
          nw: img.naturalWidth,
          nh: img.naturalHeight,
          ox: 0,
          oy: 0,
          sc: 1,
        });
      }
    };

    img.onerror = (err) => {
      console.warn("M6: failed to load image:", src, err);
      resolve(null);
    };
    img.src = src;
  });

const IMAGE_WIDTH = 1358;
const IMAGE_HEIGHT = 1159;

const params =
  typeof window !== "undefined"
    ? new URLSearchParams(window.location.search)
    : new URLSearchParams();

const CALIBRATE = params.get("calibrate") === "1";

const LOTUS_KEY = "M6_lotus_pos_v3";

/* where the finished lotus sits on the background (image px) — fitted to
   the lotus-shaped recess carved into MG_6_bg.png */
const DEFAULT_LOTUS = { cx: 676, cy: 513, w: 492 };

const FRAGMENT_IDS = [1, 2, 3, 4, 5];
const SNAP_TOLERANCE = 0.32;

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
      <div className={`pointer-events-none absolute inset-0 ${overlayClass}`} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(220,180,110,0.08),transparent_55%)]" />
    </>
  );
};

function M6({ onComplete }) {
  const [screen, setScreen] = useState(CALIBRATE ? "game" : "landing");
  const [placed, setPlaced] = useState([]);
  const [dragging, setDragging] = useState(null);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [complete, setComplete] = useState(false);
  const [message, setMessage] = useState("");

  const [pieces, setPieces] = useState({}); /* ref, 1..5 */
  const [lotus, setLotus] = useState(loadLotusPos);
  const [showRefGuide, setShowRefGuide] = useState(true);

  const svgRef = useRef(null);
  const previewRefs = useRef({});
  const calibDrag = useRef(null);

  useMinigameOutcome(screen === "win" ? true : null, onComplete);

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

  /* Fragment centre → original fragment px → original main px → board. */
  const place = (id) => {
    const fit = FRAGMENT_FIT[id];
    const p = pieces[id];
    if (!fit || !p || !ref) return null;

    const fx = (p.ox + p.nw / 2) / p.sc;
    const fy = (p.oy + p.nh / 2) / p.sc;
    const rad = (fit.rot * Math.PI) / 180;
    const c = fit.s * Math.cos(rad);
    const sn = fit.s * Math.sin(rad);
    const mx = c * fx - sn * fy + fit.tx;
    const my = sn * fx + c * fy + fit.ty;

    const k = (fit.s / p.sc) * ref.sc * refScale;

    return {
      cx: lotus.cx - refW / 2 + (mx * ref.sc - ref.ox) * refScale,
      cy: lotus.cy - refH / 2 + (my * ref.sc - ref.oy) * refScale,
      w: k * p.nw,
      h: k * p.nh,
      rot: fit.rot,
    };
  };

  useEffect(() => {
    if (screen !== "game" || complete || CALIBRATE) return;
    const timer = setInterval(() => setSeconds((p) => p + 1), 1000);
    return () => clearInterval(timer);
  }, [screen, complete]);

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
    setSeconds(0);
    setComplete(false);
    setMessage("");
  };

  const startGame = () => {
    resetGame();
    setScreen("game");
  };

  const playAgain = () => {
    resetGame();
    setScreen("game");
  };

  const backToLanding = () => {
    resetGame();
    setScreen("landing");
  };

  const flash = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(""), 1400);
  };

  const tryPlace = (id, point) => {
    if (!id || placed.includes(id) || !point) return;
    const pl = place(id);
    if (!pl) return;

    const size = Math.max(pl.w, pl.h);
    const distance = Math.hypot(point.x - pl.cx, point.y - pl.cy);

    setMoves((m) => m + 1);
    setDragging(null);

    if (distance > size * SNAP_TOLERANCE) {
      flash("Not quite — that fragment belongs elsewhere.");
      return;
    }

    const next = [...placed, id];
    setPlaced(next);

    if (next.length === FRAGMENT_IDS.length) {
      setComplete(true);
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
        preview.clientHeight / 2,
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
      else if (e.key === "ArrowRight")
        setLotus((l) => ({ ...l, cx: l.cx + step }));
      else if (e.key === "ArrowUp")
        setLotus((l) => ({ ...l, cy: l.cy - step }));
      else if (e.key === "ArrowDown")
        setLotus((l) => ({ ...l, cy: l.cy + step }));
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

  const resetLotusPos = () => {
    try {
      localStorage.removeItem(LOTUS_KEY);
    } catch {
      /* ignore */
    }
    setLotus(DEFAULT_LOTUS);
  };

  const remaining = FRAGMENT_IDS.filter((id) => !placed.includes(id));

  const pieceTransform = (pl) =>
    `translate(${pl.cx} ${pl.cy}) rotate(${pl.rot})`;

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
              </div>
            </div>

            <button
              type="button"
              onClick={startGame}
              className="group flex min-w-67.5 items-center justify-between gap-8 border border-[#d8bd85] bg-[#d8bd85] px-6 py-4 text-[11px] font-semibold uppercase tracking-[2px] text-[#21150d] transition-all duration-300 hover:bg-[#ead7ad]"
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
                onClick={playAgain}
                className="group flex min-w-57.5 items-center justify-between gap-7 border border-[#d8bd85] bg-[#d8bd85] px-6 py-4 text-[10px] font-semibold uppercase tracking-[2px] text-[#21150d] transition-all duration-300 hover:bg-[#ead7ad]"
              >
                <span>Reconstruct Again</span>
                <span className="text-lg transition-transform duration-300 group-hover:-rotate-45">
                  ↻
                </span>
              </button>

              <button
                type="button"
                onClick={backToLanding}
                className="min-w-57.5 border border-[#c4a66f]/40 px-6 py-4 text-[10px] uppercase tracking-[2px] text-[#d0c0a5] transition-all duration-300 hover:border-[#c4a66f] hover:text-[#f4ead8]"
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

      <style>{`
        @keyframes fragmentIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes finishedIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>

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
              <feMorphology in="SourceGraphic" operator="dilate" radius="1.5" />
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
          {ready &&
            Z_ORDER.map((id) => {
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

        {!ready && (
          <div className="absolute left-1/2 top-[52%] z-40 -translate-x-1/2 -translate-y-1/2 border border-[#c4a66f]/50 bg-[#120b07]/90 px-8 py-6 text-center">
            {MAIN_SRC ? (
              <>
                <div className="text-[10px] uppercase tracking-[4px] text-[#e8d4ae]">
                  Preparing the fragments…
                </div>
                <div className="mt-4 h-px w-64 bg-[#c4a66f]/25">
                  <div
                    className="h-px bg-[#e8d4ae] transition-all"
                    style={{
                      width: `${Math.round(
                        (Object.keys(pieces).length /
                          (FRAGMENT_IDS.length + 1)) *
                          100,
                      )}%`,
                    }}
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
          <section className="absolute right-6 top-[18%] z-30 max-h-[76%] w-72.5 overflow-y-auto border border-[#c4a66f]/40 bg-[#120b07]/85 p-4 backdrop-blur-sm [scrollbar-color:#8d7048_transparent] scrollbar-thin sm:right-8 lg:right-12 lg:w-[320px]">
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
              onClick={resetGame}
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
          <div className="absolute bottom-4 left-4 z-50 w-130 max-w-[95vw] border border-red-500/60 bg-black/85 p-4 font-mono text-[11px] text-red-300">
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

export default M6;
