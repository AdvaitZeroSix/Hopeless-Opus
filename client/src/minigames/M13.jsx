import React, {
  useMemo,
  useRef,
  useState,
  useEffect,
} from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";

import { M13_ASSETS } from "./minigameAssets.js";

const TIMER_SECONDS = 15 * 60;

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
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
} = M13_ASSETS;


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

/*
  Magnet colour is determined ONLY by intensity.
  2 → Blue
  3 → Green
  5 → Red
  7 → Yellow

  The supplied magnetslol.png contains the four colours
  in this order: Blue, Green, Red, Yellow.
*/
const MAGNET_COLOR_INDEX = {
  2: 0,
  3: 1,
  5: 2,
  7: 3,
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


/* =========================================================
   STAGE 3 — GEAR DATA
=========================================================

   colourFamily determines which yellow node the gear
   belongs to.

   orange
   orangeGold
   split
   red
   pink
========================================================= */

const GEAR_PIECES = [
  {
    id: "gear-orange-1",
    family: "orange",
    size: 52,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },

  {
    id: "gear-gold-1",
    family: "orangeGold",
    size: 55,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },

  {
    id: "gear-split-1",
    family: "split",
    size: 58,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },

  {
    id: "gear-split-2",
    family: "split",
    size: 54,
    teeth: 10,
    offsetX: 0,
    offsetY: 25,
  },

  {
    id: "gear-split-3",
    family: "split",
    size: 56,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },

  {
    id: "gear-split-4",
    family: "split",
    size: 56,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },

  {
    id: "gear-split-5",
    family: "split",
    size: 53,
    teeth: 10,
    offsetX: 0,
    offsetY: 25,
  },

  {
    id: "gear-orange-2",
    family: "orange",
    size: 56,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },

  {
    id: "gear-orange-3",
    family: "orange",
    size: 52,
    teeth: 10,
    offsetX: 0,
    offsetY: 25,
  },

  {
    id: "gear-red-1",
    family: "red",
    size: 58,
    teeth: 12,
    offsetX: 0,
    offsetY: 25,
  },
];

/* =========================================================
   STAGE 3 — TARGET NODE SOLUTION
=========================================================

   Positions correspond to the second reference image.

   1  → orange
   2  → orange-gold
   3  → split
   4  → split
   5  → split
   6  → split
   7  → split
   8  → orange
   9  → split
   10 → red
   11 → pink
========================================================= */

const GEAR_NODE_SOLUTION = {
  1: "orange",
  2: "orangeGold",
  3: "split",
  4: "split",
  5: "split",
  6: "split",
  7: "split",
  8: "orange",
  9: "split",
  10: "red",
  11: "pink",
};


/* =========================================================
   GEAR NODE POSITIONS
========================================================= */

const GEAR_NODES = [
  // Exact centers of the 11 circular gear nodes in gearsystem.png (1448 × 1086).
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


export default function M13({ onComplete }) {

  const [stage, setStage] =
    useState(1);

  const [secondsLeft, setSecondsLeft] = useState(TIMER_SECONDS);
  const [lost, setLost] = useState(false);
  const [won, setWon] = useState(false);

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

  const outcome = useMemo(() => {
    if (won) return { won: true };
    if (lost) return { won: false };
    return null;
  }, [won, lost]);

  useMinigameOutcome(outcome, onComplete);


  /* =======================================================
     STAGE 1 — BLUE LIGHT VISUAL
  ======================================================= */

  const [blueLightOn, setBlueLightOn] =
    useState(false);

  const [stage1ReadyToContinue, setStage1ReadyToContinue] =
    useState(false);


  /* =======================================================
     STAGE 2
  ======================================================= */

  const [selectedMagnet, setSelectedMagnet] =
    useState(null);

  const [placedMagnets, setPlacedMagnets] =
    useState({});

  const [magnetComplete, setMagnetComplete] =
    useState(false);


  /* =======================================================
     STAGE 3
  ======================================================= */

  const [selectedGear, setSelectedGear] =
    useState(null);

  const [placedGears, setPlacedGears] =
    useState({});

  const [gearMessage, setGearMessage] =
    useState("");

  const [gearComplete, setGearComplete] =
    useState(false);

  const [wrongNode, setWrongNode] =
    useState(null);


  /* =======================================================
     STAGE 1 — BLUE LIGHT ACTIVATION
  ======================================================= */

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


  /* =======================================================
     STAGE 2 — MAGNET PLACEMENT
  ======================================================= */

  const placeMagnet = (
    petalId
  ) => {

    if (!selectedMagnet)
      return;

    const magnet =
      MAGNETS.find(
        (item) =>
          item.id ===
          selectedMagnet
      );

    if (!magnet)
      return;

    setPlacedMagnets(
      (previous) => ({
        ...previous,

        [petalId]: {
          ...magnet,
        },
      })
    );

    setSelectedMagnet(null);
  };


  useEffect(() => {

    const count =
      Object.keys(
        placedMagnets
      ).length;

    if (count !== 5) {

      setMagnetComplete(
        false
      );

      return;
    }

    const correct =
      Object.entries(
        PETAL_SOLUTION
      ).every(
        ([petal, intensity]) =>
          placedMagnets[
            petal
          ]?.intensity ===
          intensity
      );

    setMagnetComplete(
      correct
    );

  }, [
    placedMagnets,
  ]);


  const getFieldRadius = (
    intensity
  ) => {

    const radii = {
      2: 30,
      3: 48,
      5: 70,
      7: 94,
    };

    return (
      radii[intensity] ||
      30
    );
  };


  const getFieldLineCount = (
    intensity
  ) => {

    const counts = {
      2: 2,
      3: 4,
      5: 5,
      7: 7,
    };

    return (
      counts[intensity] ||
      2
    );
  };


  const getFieldOpacity = (
    intensity
  ) => {

    const opacity = {
      2: 0.42,
      3: 0.58,
      5: 0.72,
      7: 0.88,
    };

    return (
      opacity[intensity] ||
      0.42
    );
  };


  const getFieldLineWidth = (
    intensity
  ) => {

    const widths = {
      2: 1,
      3: 1.4,
      5: 1.7,
      7: 2,
    };

    return (
      widths[intensity] ||
      1
    );
  };


  /* =======================================================
     STAGE 3 — GEAR FUNCTIONS
  ======================================================= */

  const selectGear = (
    gearId
  ) => {

    setSelectedGear(
      gearId
    );

    setGearMessage(
      "Select the matching yellow node."
    );
  };


  const placeGearOnNode = (
    nodeId,
    gearId = selectedGear
  ) => {

    if (!gearId)
      return;

    const gear =
      GEAR_PIECES.find(
        (item) =>
          item.id ===
          gearId
      );

    if (!gear)
      return;

    const expectedFamily =
      GEAR_NODE_SOLUTION[
        nodeId
      ];

    if (
      gear.family !==
      expectedFamily
    ) {

      setWrongNode(
        nodeId
      );

      setGearMessage(
        "Wrong colour — this gear does not belong here."
      );

      setTimeout(() => {
        setWrongNode(null);
      }, 550);

      return;
    }

    const alreadyPlaced =
      Object.values(
        placedGears
      ).some(
        (id) =>
          id === gearId
      );

    if (alreadyPlaced)
      return;

    setPlacedGears(
      (previous) => ({
        ...previous,
        [nodeId]: gearId,
      })
    );

    setSelectedGear(
      null
    );

    setGearMessage(
      "Gear locked into position."
    );
  };


  const handleGearDragStart = (
    event,
    gearId
  ) => {

    event.dataTransfer.setData(
      "gearId",
      gearId
    );

    event.dataTransfer.effectAllowed =
      "move";

    setSelectedGear(
      gearId
    );
  };


  const handleNodeDrop = (
    event,
    nodeId
  ) => {

    event.preventDefault();

    const gearId =
      event.dataTransfer.getData(
        "gearId"
      );

    if (!gearId)
      return;

    placeGearOnNode(
      nodeId,
      gearId
    );
  };


  const handleNodeDragOver = (
    event
  ) => {

    event.preventDefault();

    event.dataTransfer.dropEffect =
      "move";
  };


  useEffect(() => {

    const nodeIds =
      Object.keys(
        GEAR_NODE_SOLUTION
      );

    if (
      Object.keys(
        placedGears
      ).length !==
      nodeIds.length
    ) {

      setGearComplete(
        false
      );

      return;
    }

    const correct =
      nodeIds.every(
        (nodeId) => {

          const gearId =
            placedGears[
              nodeId
            ];

          const gear =
            GEAR_PIECES.find(
              (item) =>
                item.id ===
                gearId
            );

          return (
            gear &&
            gear.family ===
              GEAR_NODE_SOLUTION[
                nodeId
              ]
          );
        }
      );

    setGearComplete(
      correct
    );

    if (correct) {

      setGearMessage(
        "GEARBOX RESTORED SUCCESSFULLY"
      );
    }

  }, [
    placedGears,
  ]);


  /* =======================================================
     RESET
  ======================================================= */

  const resetGame = () => {

    setStage(1);
    setSecondsLeft(TIMER_SECONDS);
    setLost(false);
    setWon(false);

    setBlueLightOn(false);
    setStage1ReadyToContinue(false);

    setSelectedMagnet(null);

    setPlacedMagnets({});

    setMagnetComplete(false);

    setSelectedGear(null);

    setPlacedGears({});

    setGearMessage("");

    setGearComplete(false);

    setWrongNode(null);
  };


  /* =========================================================
     STAGE 1 — VISUAL BLUEPRINT CHAMBER
  ========================================================= */

  if (stage === 1) {

    return (

      <div
        className="relative min-h-screen overflow-hidden bg-black text-[#f3e4bf]"
      >

        {/* =================================================
            INITIAL PARCHMENT BACKGROUND
        ================================================= */}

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


        {/* =================================================
            REVEALED BLUEPRINT BACKGROUND
        ================================================= */}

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


        {/* =================================================
            CINEMATIC OVERLAYS
        ================================================= */}

        <div
          className={`pointer-events-none absolute inset-0 transition-all duration-[950ms] ${
            blueLightOn
              ? "bg-blue-950/5"
              : "bg-black/10"
          }`}
        />

        <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-black/55 via-black/15 to-transparent" />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />


        {/* =================================================
            BLUE LIGHT ATMOSPHERE
        ================================================= */}

        <div
          className={`pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/10 blur-[90px] transition-all duration-[1200ms] ${
            blueLightOn
              ? "scale-125 opacity-100"
              : "scale-75 opacity-0"
          }`}
        />


        {/* =================================================
            TOP TITLE
        ================================================= */}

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


        {/* =================================================
            BLUE LIGHT CONTROL
        ================================================= */}

        <div className="absolute bottom-8 left-1/2 z-30 -translate-x-1/2">

          {!blueLightOn ? (

            <button
              type="button"
              onClick={activateBlueLight}
              className="group relative flex min-w-[250px] items-center gap-4 rounded-2xl border border-blue-200/35 bg-[#101522]/85 px-5 py-4 shadow-[0_15px_45px_rgba(0,0,0,0.55),0_0_35px_rgba(40,100,255,0.12)] backdrop-blur-md transition-all duration-300 hover:border-blue-200/70 hover:bg-[#111d35]/95 hover:shadow-[0_15px_50px_rgba(0,0,0,0.6),0_0_40px_rgba(45,125,255,0.25)]"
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

              <div className="rounded-full border border-blue-200/30 bg-[#101522]/70 px-5 py-2 text-[9px] uppercase tracking-[0.24em] text-blue-100/70 backdrop-blur-md shadow-[0_10px_35px_rgba(0,0,0,0.4)]">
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


        {/* =================================================
            SMALL STATUS LABEL
        ================================================= */}

        <div className="absolute bottom-8 left-7 z-20 hidden md:block">

          <div className="rounded-lg border border-white/10 bg-black/25 px-4 py-3 backdrop-blur-sm">

            <div className="font-mono text-[7px] uppercase tracking-[0.3em] text-[#c7b38d]/55">
              M-11 · STAGE 01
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

  /* =========================================================
     STAGE 2 — MAGNETIC LOTUS / ANCIENT MECHANISM
  ========================================================= */

  if (stage === 2) {

    /*
     * Stage 2 uses ONLY the supplied cinematic mechanism artwork.
     * The previous flat pink lotus illustration is deliberately NOT rendered.
     * The five placement targets sit directly over the five metallic petals
     * in the supplied background image.
     */

    const PETALS = [
      {
        id: 1,
        x: 50,
        y: 28,
      },
      {
        id: 2,
        x: 39.5,
        y: 43,
      },
      {
        id: 3,
        x: 60.5,
        y: 43,
      },
      {
        id: 4,
        x: 41,
        y: 65,
      },
      {
        id: 5,
        x: 59,
        y: 65,
      },
    ];

    const getPlacedMagnet = (petalId) =>
      placedMagnets[petalId];

    return (
      <div
        className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#090604] bg-center bg-no-repeat text-[#eee3cc]"
        style={{
          backgroundImage: `url("${stage2Background}")`,
          backgroundSize: "100% 100%",
        }}
      >

        {/* =====================================================
            MATERIALS BAG — FIXED LEFT SIDE
            ===================================================== */}

        <aside className="fixed left-0 top-0 z-50 h-screen w-[255px] overflow-hidden border-r border-[#4a3828] bg-[#17120e]/96 shadow-[12px_0_45px_rgba(0,0,0,0.55)] backdrop-blur-sm">

          <div className="border-b border-[#453326] px-5 py-6">

            <div className="text-[9px] uppercase tracking-[0.35em] text-[#927b61]">
              M-11 · STAGE 02
            </div>

            <h1 className="mt-1 font-serif text-[24px] text-[#eadbc0]">
              Materials Bag
            </h1>

            <p className="mt-2 text-[10px] leading-relaxed text-[#93816d]">
              Select a magnetic ring and place it
              on the five-point mechanism.
            </p>

          </div>


          <div className="p-4">

            <div className="mb-3 text-[8px] uppercase tracking-[0.3em] text-[#88735d]">
              Magnetic Components
            </div>

            <div className="grid grid-cols-2 gap-2">

              {MAGNETS.map((magnet) => {

                const used =
                  Object.values(placedMagnets).some(
                    (item) => item?.id === magnet.id
                  );

                return (
                  <button
                    key={magnet.id}
                    type="button"
                    disabled={used}
                    onClick={() => setSelectedMagnet(magnet.id)}
                    className={`flex w-full min-w-0 items-center gap-2 rounded-xl border p-2 text-left transition-all duration-200 ${
                      selectedMagnet === magnet.id
                        ? "border-[#79a9dc] bg-[#243142] shadow-[0_0_20px_rgba(87,146,210,0.18)]"
                        : used
                        ? "border-[#302922] bg-[#211d19] opacity-30"
                        : "border-[#473a2f] bg-[#211c17] hover:border-[#7d674e] hover:bg-[#292119]"
                    }`}
                  >

                    <div
                      className="h-9 w-9 shrink-0 rounded-full border border-[#b68a5a] bg-center bg-no-repeat shadow-[0_5px_14px_rgba(0,0,0,0.55)]"
                      style={{
                        backgroundImage: `url("${magnetsImage}")`,
                        backgroundSize: "400% auto",
                        backgroundPosition: `${getMagnetSpriteIndex(magnet.intensity) * 33.333333}% 50%`,
                        mixBlendMode: "screen",
                      }}
                    />

                    <div className="min-w-0">

                      <div className="text-[10px] text-[#e0d6c5]">
                        Magnetic Ring
                      </div>

                      <div className="mt-0.5 text-[6px] uppercase tracking-[0.15em] text-[#81705e]">
                        {used
                          ? "Placed"
                          : selectedMagnet === magnet.id
                          ? "Selected"
                          : "Unidentified"}
                      </div>

                    </div>

                  </button>
                );
              })}

            </div>


            <div className="mt-3 rounded-xl border border-[#493a2d] bg-[#211b16]/95 p-3 shadow-inner">

              <div className="text-[13px] uppercase tracking-[0.25em] text-[#88725b]">
                Current Selection
              </div>

              <div className="mt-1 text-xs leading-relaxed text-[#c7bba8]">
                {selectedMagnet
                  ? "Selected — click the matching petal placeholder"
                  : "Select a magnetic ring"}
              </div>

            </div>


            <div className="mt-3 rounded-xl border border-[#493a2d] bg-[#1c1713]/90 p-3">

              <div className="text-[13px] uppercase tracking-[0.25em] text-[#88725b]">
                Procedure
              </div>

              <div className="mt-2 space-y-1 text-[13px] leading-relaxed text-[#8d7c68]">

                <div>
                  01 · Select one unidentified magnetic ring.
                </div>

                <div>
                  02 · Click the centre of a lotus petal.
                </div>

                <div>
                  03 · Observe the field response.
                </div>

                <div>
                  04 · Complete all five positions.
                </div>

              </div>

            </div>

          </div>

        </aside>


        {/* =====================================================
            MAIN STAGE
            ===================================================== */}

        <main className="relative z-10 ml-[255px] h-screen overflow-hidden">

          <div className="flex h-screen flex-col items-center overflow-hidden px-7 pb-4 pt-4">

            <div className="mb-2 text-center">

              <div className="text-[13px] uppercase tracking-[0.5em] text-[#c1a47d]/70">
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

              <p className="mt-0.5 text-xs text-[#b4a28b]">
                Place the correct magnetic components on the five petals.
              </p>

            </div>


            <div className="grid h-[calc(100vh-92px)] w-full max-w-[1250px] grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_235px]">

              {/* =================================================
                  ANCIENT MECHANISM IMAGE
                  ================================================= */}

              <section className="relative h-full min-h-0 pointer-events-none">

                <div className="fixed inset-0 z-10 pointer-events-none">

                  <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/10 via-transparent to-black/20" />


                    {/* =================================================
                        FIVE PETAL MAGNETIC TARGETS
                        ================================================= */}

                    {PETALS.map((petal) => {

                      const placed = getPlacedMagnet(petal.id);

                      const radius = placed
                        ? getFieldRadius(placed.intensity)
                        : 0;

                      const lineCount = placed
                        ? getFieldLineCount(placed.intensity)
                        : 0;

                      const opacity = placed
                        ? getFieldOpacity(placed.intensity)
                        : 0;

                      const width = placed
                        ? getFieldLineWidth(placed.intensity)
                        : 1;

                      return (
                        <button
                          key={petal.id}
                          type="button"
                          aria-label={`Petal ${petal.id}${placed ? `, intensity ${placed.intensity}` : ", empty"}`}
                          onClick={() => placeMagnet(petal.id)}
                          className="fixed z-30 -translate-x-1/2 -translate-y-1/2 pointer-events-auto outline-none"
                          style={{
                            left: `${petal.x}%`,
                            top: `${petal.y}%`,
                            width: 120,
                            height: 120,
                          }}
                        >

                          {/* FIELD RINGS */}

                          {placed && (
                            <div
                              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                              style={{
                                width: radius * 2,
                                height: radius * 2,
                              }}
                            >

                              {Array.from(
                                { length: lineCount },
                                (_, ring) => {

                                  const progress =
                                    (ring + 1) / lineCount;

                                  const size = Math.max(
                                    24,
                                    radius * 2 * progress
                                  );

                                  return (
                                    <div
                                      key={ring}
                                      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                                      style={{
                                        width: size,
                                        height: size,
                                        border: `${width}px solid rgba(93,167,235,${opacity})`,
                                        boxShadow: `0 0 9px rgba(75,147,226,${opacity * 0.7})`,
                                      }}
                                    />
                                  );
                                }
                              )}

                            </div>
                          )}


                          {/* EMPTY PLACEHOLDER */}

                          {!placed && (
                            <div className="relative z-40 flex h-[66px] w-[66px] items-center justify-center rounded-full border border-[#f0c879]/80 bg-[#2a170c]/60 shadow-[0_0_0_4px_rgba(25,12,5,0.18),0_0_26px_rgba(238,186,91,0.25)] backdrop-blur-[1px] transition-all duration-200 hover:scale-105 hover:border-[#ffe0a0] hover:bg-[#422513]/75 hover:shadow-[0_0_0_5px_rgba(25,12,5,0.2),0_0_34px_rgba(238,186,91,0.42)]">

                              <span className="text-[25px] font-light leading-none text-[#f1ce82]">
                                +
                              </span>

                            </div>
                          )}


                          {/* PLACED MAGNET */}

                          {placed && (
                            <div
                              className="relative z-50 h-[68px] w-[68px] rounded-full border-2 border-[#c79a68] bg-center bg-no-repeat shadow-[0_7px_24px_rgba(0,0,0,0.7)]"
                              style={{
                                backgroundImage: `url("${magnetsImage}")`,
                                backgroundSize: "400% auto",
                                backgroundPosition: `${getMagnetSpriteIndex(placed.intensity) * 33.333333}% 50%`,
                                mixBlendMode: "screen",
                              }}
                            />
                          )}

                        </button>
                      );
                    })}

                </div>

              </section>


              {/* =================================================
                  MAGNETIC FIELD SENSOR
                  ================================================= */}

              <aside className="rounded-2xl border border-[#4b3d31] bg-[#1b1713]/96 p-5 shadow-[0_25px_60px_rgba(0,0,0,0.55)] backdrop-blur-sm">

                <div className="text-[13px] uppercase tracking-[0.3em] text-[#8c7760]">
                  Testing Unit
                </div>

                <h3 className="mt-2 font-serif text-xl text-[#eadbc2]">
                  Magnetic Field
                </h3>

                <div className="mt-5 flex h-[270px] items-center justify-center rounded-xl border border-[#493f35] bg-[#100f0d]/95">

                  <div className="relative h-48 w-48">

                    {[1, 2, 3, 4, 5].map((ring) => (
                      <div
                        key={ring}
                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#4a83be]/55"
                        style={{
                          width: 42 + ring * 27,
                          height: 42 + ring * 27,
                        }}
                      />
                    ))}

                    <div className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#9ac7ff] shadow-[0_0_28px_rgba(90,160,255,0.9)]" />

                  </div>

                </div>


                <div className="mt-4 text-center text-[13px] uppercase tracking-[0.25em] text-[#82715e]">
                  Field Sensor
                </div>


                <div className="mt-4 space-y-1">

                  {[1, 2, 3, 4, 5].map((petal) => {

                    const magnet = placedMagnets[petal];

                    return (
                      <div
                        key={petal}
                        className="flex items-center justify-between border-b border-[#3b332c] py-2"
                      >

                        <span className="text-xs text-[#9a8874]">
                          Petal {petal}
                        </span>

                        <span
                          className={`font-mono text-xs ${
                            magnet
                              ? "text-[#8fc6ff]"
                              : "text-[#595047]"
                          }`}
                        >
                          {magnet
                            ? `I-${magnet.intensity}`
                            : "—"}
                        </span>

                      </div>
                    );
                  })}

                </div>


                {magnetComplete && (
                  <div className="mt-5 rounded-lg border border-[#527d5d] bg-[#203126] p-3 text-center shadow-[0_0_24px_rgba(74,142,89,0.16)]">

                    <div className="text-[13px] uppercase tracking-[0.2em] text-[#8fc39a]">
                      Configuration Matched
                    </div>

                    <div className="mt-1 text-[13px] text-[#769a7d]">
                      Five-point field synchronized.
                    </div>

                  </div>
                )}

              </aside>

            </div>


            {/* =====================================================
                PROGRESSION
                ===================================================== */}

            {magnetComplete && (
              <button
                type="button"
                onClick={() => setStage(3)}
                className="fixed bottom-5 left-1/2 z-[100] -translate-x-1/2 rounded-md border border-[#c0a365] bg-[#17100b]/95 px-8 py-3 text-xs uppercase tracking-[0.25em] text-[#ddc78d] shadow-[0_0_28px_rgba(192,163,101,0.3)] backdrop-blur-md transition-all duration-200 hover:bg-[#b79551]/25 hover:shadow-[0_0_36px_rgba(192,163,101,0.35)]"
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


  /* =========================================================
     STAGE 3 — GEAR BOX
  ========================================================= */

  return (

    <div
      className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#120b08] text-[#f1dfb7]"
      style={{
        backgroundImage: `url("${gearSystemBackground}")`,
        backgroundSize: "100% 100%",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >

      {/* =====================================================
          STAGE 3 — FULL-SCREEN GEAR SYSTEM
          The supplied gearsystem.png is the complete visual
          board. Interactive elements are layered directly over
          the printed nodes and gear-tray slots.
      ===================================================== */}

      <div className="absolute inset-0 h-full w-full overflow-hidden">

        {/* ===================================================
            HEADER — title + restart
        =================================================== */}

        <div className="absolute left-0 right-0 top-0 z-50 flex items-start justify-between bg-black/45 px-5 py-3 backdrop-blur-[2px]">

          <div>
            <p className="text-[11px] uppercase tracking-[0.35em] text-[#c1a47d]/80">
              M-13 · Stage 03
            </p>
            <h2 className="mt-0.5 font-serif text-2xl text-[#f0e2c8] drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
              Gear Box
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded border border-[#b98a3c]/60 bg-[#17100b]/90 px-3 py-1.5 font-mono text-xs font-bold text-[#e2c27e]">
              Time: {formatTime(secondsLeft)}
            </span>
            <button
              type="button"
              onClick={resetGame}
              className="rounded-md border border-[#b98a3c] bg-[#17100b]/90 px-6 py-2.5 text-xs font-bold uppercase tracking-[0.25em] text-[#e2c27e] shadow-[0_0_24px_rgba(185,138,60,0.25)] transition hover:bg-[#8d5e20]/40"
            >
              Reset game
            </button>
          </div>

        </div>

        {/* ===================================================
            TARGET NODES
            Exact positions taken from gearsystem.png.
        =================================================== */}

        {GEAR_NODES.map((node) => {

          const placedId =
            placedGears[node.id];

          const placedGear =
            placedId
              ? GEAR_PIECES.find(
                  (gear) => gear.id === placedId
                )
              : null;

          const isWrong =
            wrongNode === node.id;

          return (

            <div
              key={node.id}
              className={`absolute z-30 -translate-x-1/2 -translate-y-1/2 transition-transform ${
                isWrong
                  ? "animate-[shake_0.35s_ease-in-out]"
                  : ""
              }`}
              style={{
                left: `${node.x}%`,
                top: `${node.y}%`,
              }}
              onDragOver={handleNodeDragOver}
              onDrop={(event) =>
                handleNodeDrop(event, node.id)
              }
              onClick={() =>
                !placedGear &&
                placeGearOnNode(node.id)
              }
            >

              {!placedGear && (

                <div
                  className={`flex h-[52px] w-[52px] cursor-pointer items-center justify-center rounded-full border-2 transition ${
                    isWrong
                      ? "border-red-400 bg-red-500/20"
                      : selectedGear
                      ? "border-[#ffd15a] bg-[#e8a928]/20 shadow-[0_0_24px_rgba(244,181,58,0.45)]"
                      : "border-[#d6a73d]/70 bg-[#8d5a1b]/15"
                  }`}
                >

                  <div className="h-3 w-3 rounded-full bg-[#f5c45a] shadow-[0_0_12px_rgba(255,194,66,0.9)]" />

                </div>

              )}

              {placedGear && (

                <div className="pointer-events-none">

                  <GearVisual
                    image={placedGear.image}
                    size={placedGear.size}
                    placed
                  />

                </div>

              )}

            </div>
          );
        })}


        {/* ===================================================
            GEAR TRAY
            Ten gears sit directly over the ten printed slots.
            The eleventh supplied gear is shown in the spare
            position between the printed rows.
        =================================================== */}

        {GEAR_PIECES.map((gear, index) => {

          const isPlaced =
            Object.values(placedGears).includes(gear.id);

          const isSelected =
            selectedGear === gear.id;

          /*
           * The supplied background has 10 printed tray panels (5 × 2),
           * while the supplied asset set contains 11 gears.
           * The first ten gears occupy the ten printed panels exactly.
           * Gear 11 is rendered in a small spare slot centered in the gap
           * between the two printed rows so none of the artwork is hidden.
           */
          const trayPositions = [
            [18.44, 70.30],
            [34.22, 70.30],
            [50.07, 70.30],
            [66.02, 70.30],
            [81.84, 70.30],
            [18.44, 82.35],
            [34.22, 82.35],
            [50.07, 82.35],
            [66.02, 82.35],
            [81.84, 82.35],
            [50.07, 76.32],
          ];

          const [left, top] =
            trayPositions[index];

          return (

            <button
              key={gear.id}
              type="button"
              draggable={!isPlaced}
              onDragStart={(event) =>
                handleGearDragStart(event, gear.id)
              }
              onClick={() =>
                !isPlaced &&
                selectGear(gear.id)
              }
              disabled={isPlaced}
              className={`absolute ${index === 10 ? "z-25 h-[7.5%] w-[10%]" : "z-20 h-[9.6%] w-[13.2%]"} -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-lg transition ${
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

        {gearComplete && (
          <div className="absolute bottom-[3%] left-1/2 z-50 -translate-x-1/2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setWon(true)}
              className="rounded-md border border-[#c0a365] bg-[#17100b]/95 px-8 py-3 text-[10px] uppercase tracking-[0.25em] text-[#ddc78d] shadow-[0_0_28px_rgba(192,163,101,0.3)] backdrop-blur-md transition-all duration-200 hover:bg-[#b79551]/25 hover:shadow-[0_0_36px_rgba(192,163,101,0.35)]"
            >
              Continue →
            </button>
            <button
              type="button"
              onClick={resetGame}
              className="rounded-md border border-[#b98a3c] bg-[#17100b]/90 px-8 py-3 text-[9px] uppercase tracking-[0.3em] text-[#e2c27e] shadow-[0_0_24px_rgba(185,138,60,0.25)] backdrop-blur-sm transition hover:bg-[#8d5e20]/40"
            >
              Restart M-13
            </button>
          </div>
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


      {/* SHAKE ANIMATION */}

      <style>
        {`
          @keyframes shake {
            0%, 100% {
              transform: translate(-50%, -50%);
            }

            25% {
              transform: translate(calc(-50% - 5px), -50%);
            }

            50% {
              transform: translate(calc(-50% + 5px), -50%);
            }

            75% {
              transform: translate(calc(-50% - 3px), -50%);
            }
          }
        `}
      </style>

    </div>
  );
}


/* =========================================================
   GEAR VISUAL
   ---------------------------------------------------------
   SVG-based gear so the teeth remain sharp at any size.
========================================================= */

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

