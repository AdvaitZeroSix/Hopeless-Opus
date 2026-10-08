import {
  useState,
  useEffect,
} from "react";

import stage1Background from "./assets/stage1-background.png";
import stage1Revealed from "./assets/stage1-revealed.png";
import stage2Background from "./assets/stage2-background.png";
import gearSystemBackground from "./assets/gearsystem.png";
import magnetsImage from "./assets/magnetslol.png";

import gearImage1 from "./assets/M13/assets/gear1.png";
import gearImage2 from "./assets/gear2.png";
import gearImage3 from "./assets/gear3.png";
import gearImage4 from "./assets/gear4.png";
import gearImage5 from "./assets/gear5.png";
import gearImage6 from "./assets/gear6.png";
import gearImage7 from "./assets/gear7.png";
import gearImage8 from "./assets/gear8.png";
import gearImage9 from ".M13/assets/gear9.png";
import gearImage10 from "./assets/gear10.png";
import gearImage11 from "./assets/gear11.png";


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
========================================================= */

const GEAR_PIECES = [
  {
    id: "gear-orange-1",
    family: "orange",
    image: gearImage3,
    size: 52,
    teeth: 12,
    image: gearImage1,
  },

  {
    id: "gear-gold-1",
    family: "orangeGold",
    image: gearImage10,
    size: 55,
    teeth: 12,
    image: gearImage2,
  },

  {
    id: "gear-split-1",
    family: "split",
    image: gearImage1,
    size: 58,
    teeth: 12,
    image: gearImage3,
  },

  {
    id: "gear-split-2",
    family: "split",
    image: gearImage2,
    size: 54,
    teeth: 10,
    image: gearImage4,
  },

  {
    id: "gear-split-3",
    family: "split",
    image: gearImage6,
    size: 56,
    teeth: 12,
    image: gearImage5,
  },

  {
    id: "gear-split-4",
    family: "split",
    image: gearImage7,
    size: 56,
    teeth: 12,
    image: gearImage6,
  },

  {
    id: "gear-split-5",
    family: "split",
    image: gearImage9,
    size: 53,
    teeth: 10,
    image: gearImage7,
  },

  {
    id: "gear-split-6",
    family: "split",
    image: gearImage8,
    size: 54,
    teeth: 12,
    image: gearImage8,
  },

  {
    id: "gear-split-6",
    family: "split",
    size: 56,
    teeth: 12,
    image: gearImage9,
  },

  {
    id: "gear-orange-2",
    family: "orange",
    size: 52,
    teeth: 10,
    offsetX: 0,
    offsetY: 25,
  },

  {
    id: "gear-red-1",
    family: "red",
    image: gearImage11,
    size: 58,
    teeth: 12,
    image: gearImage11,
  },

  {
    id: "gear-pink-1",
    family: "pink",
    image: gearImage4,
    size: 55,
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
};


/* =========================================================
   GEAR NODE POSITIONS
========================================================= */

const GEAR_NODES = [
  // Coordinates are relative to the full-screen gearsystem.png background.
  // These are the centres of the printed circular placeholders.
  { id: 1, x: 24.02, y: 11.15 },
  { id: 2, x: 31.40, y: 11.15 },
  { id: 3, x: 43.26, y: 11.15 },
  { id: 4, x: 37.11, y: 21.83 },
  { id: 5, x: 43.26, y: 21.83 },
  { id: 6, x: 49.46, y: 21.83 },
  { id: 7, x: 54.39, y: 21.83 },
  { id: 8, x: 24.02, y: 31.80 },
  { id: 9, x: 31.40, y: 31.70 },
  { id: 10, x: 49.46, y: 31.70 },
];


/* =========================================================
   STAGE 1 VISUAL DESIGN NOTES
   ---------------------------------------------------------
   The following comments deliberately document the approved
   visual sequence so that the visual layer remains separate
   from the Stage 2 and Stage 3 game mechanics.

   01. The first image is the untouched parchment chamber.
   02. It fills the viewport without being cropped into a card.
   03. The second image contains the illuminated blueprint.
   04. Both images occupy the exact same visual layer.
   05. Opacity is used for the transition between them.
   06. The first image remains visible before activation.
   07. The second image remains hidden before activation.
   08. Clicking the blue-light control activates the reveal.
   09. A blue atmospheric glow accompanies the reveal.
   10. The glow is decorative and does not alter game logic.
   11. The title remains above the photographic background.
   12. The title changes its subtitle after illumination.
   13. The control is centered at the bottom of the scene.
   14. The control is intentionally separate from the image.
   15. The control uses a blue optical-device appearance.
   16. The control is the only Stage 1 interaction.
   17. No restoration brush is present in this version.
   18. No brush progress state is required.
   19. No brush hover mask is required.
   20. No brush equipment state is required.
   21. No torch-unlock state is required.
   22. The blue light is immediately available.
   23. Clicking it changes blueLightOn to true.
   24. The revealed image fades in smoothly.
   25. The parchment image fades out smoothly.
   26. The transition duration is approximately one second.
   27. The transition is implemented with CSS opacity.
   28. This avoids a white flash between Stage 1 images.
   29. The page remains mounted during the transition.
   30. Stage 2 is not mounted until Continue is pressed.
   31. This keeps the stage transition deterministic.
   32. The Continue button appears after the reveal settles.
   33. The short delay is visual only.
   34. It does not modify the Stage 2 puzzle state.
   35. The Stage 2 state is initialized before rendering.
   36. Stage 2 therefore starts from a clean configuration.
   37. The magnetic puzzle retains its approved solution.
   38. The solution remains 7, 3, 5, 2, 3.
   39. Stage 3 remains independent of Stage 1 presentation.
   40. Reset returns the complete game to Stage 1.
   41. Reset also restores the parchment image.
   42. Reset hides the illuminated blueprint.
   43. Reset hides the Stage 1 Continue button.
   44. Reset clears every Stage 2 placement.
   45. Reset clears every Stage 3 placement.
   46. The photographic assets are imported directly.
   47. stage1Background is the first approved image.
   48. stage1Revealed is the second approved image.
   49. blueprintImage remains available for compatibility.
   50. The Stage 2 background asset is used directly; no lotus overlay is rendered.
   51. The title uses the existing serif visual language.
   52. Supporting labels use the existing mono language.
   53. The scene uses the existing warm antique palette.
   54. Blue is reserved for the optical reveal.
   55. Gold remains reserved for mechanism controls.
   56. The top gradient protects title readability.
   57. The bottom gradient protects control readability.
   58. Neither gradient replaces the photographic image.
   59. The background images remain the primary visual.
   60. The blue glow is pointer-events-none.
   61. The cinematic overlays are pointer-events-none.
   62. The control remains fully interactive.
   63. The Continue button is disabled while reading.
   64. Disabled state communicates the transition visually.
   65. Once ready, Continue becomes gold and interactive.
   66. The stage number remains visible in the lower corner.
   67. The lower status label is informational only.
   68. It never participates in puzzle validation.
   69. The Stage 1 visual is intentionally self-contained.
   70. Stage 2 starts only through setStage(2).
   71. Stage 3 starts only through setStage(3).
   72. There is no route change involved.
   73. There is no browser navigation involved.
   74. There is no page reload involved.
   75. All three stages live inside one React component.
   76. This preserves the approved game-state architecture.
   77. The stage state is the single stage selector.
   78. Stage 1 uses blueLightOn as its local reveal state.
   79. Stage 2 uses selectedMagnet and placedMagnets.
   80. Stage 2 uses magnetComplete for progression.
   81. Stage 3 uses selectedGear and placedGears.
   82. Stage 3 uses gearComplete for completion.
   83. Wrong gear placement remains visibly rejected.
   84. Correct gear placement remains locked.
   85. Gear drag-and-drop remains supported.
   86. Gear click-selection remains supported.
   87. Stage 2 magnet selection remains click based.
   88. Stage 2 petal placement remains click based.
   89. Existing field radii remain unchanged.
   90. Existing field line counts remain unchanged.
   91. Existing gear families remain unchanged.
   92. Existing gear node positions remain unchanged.
   93. Existing gear node colour solution remains unchanged.
   94. The approved Stage 2 rendering follows this block.
   95. The approved Stage 3 rendering follows Stage 2.
   96. No Stage 2 logic is embedded in Stage 1 rendering.
   97. No Stage 3 logic is embedded in Stage 1 rendering.
   98. This separation prevents the blank-screen bug.
   99. The component always returns a valid stage view.
   100. The final fallback is retained for safety.
   101. The visual layer does not depend on asset dimensions.
   102. Both images use cover positioning consistently.
   103. Center positioning keeps the parchment composition stable.
   104. The revealed blueprint uses the same positioning.
   105. The fade therefore reads as one physical transformation.
   106. The optical glow scales slightly during activation.
   107. The glow uses a slow transition for cinematic timing.
   108. The button changes into the revealed-state controls.
   109. The old brush UI is intentionally absent.
   110. The old brush progress footer is intentionally absent.
   111. The old locked torch card is intentionally absent.
   112. The blue light is not gated by restoration progress.
   113. This matches the approved Stage 1 interaction.
   114. The Stage 1 scene remains usable on smaller screens.
   115. The title width is constrained to prevent overflow.
   116. The lower status card hides on narrow layouts.
   117. The central control remains visible on narrow layouts.
   118. The background remains full bleed on narrow layouts.
   119. The game does not depend on mouse movement in Stage 1.
   120. The game does not depend on a canvas in Stage 1.
   121. The game does not require another asset for Stage 1.
   122. The two approved images are sufficient.
   123. The rest of the game remains exactly data driven.
   124. The final code below therefore contains all three stages.
   125. Stage 1 is the visual entry point.
   126. Stage 2 is the magnetic testing chamber.
   127. Stage 3 is the mechanical reconstruction chamber.
   128. Together they form the complete M11 flow.
========================================================= */

/* =========================================================
   MAIN COMPONENT
========================================================= */



/* =========================================================
   MAIN COMPONENT
========================================================= */

export default /* =========================================================
   FINAL STAGE 2 VISUAL CONTRACT
   ---------------------------------------------------------
   01. The supplied stage2-background image is the only lotus
       artwork rendered in the Stage 2 play area.
   02. No separate flat lotus illustration is rendered.
   03. No pink lotus overlay is rendered.
   04. No replacement lotus SVG is rendered.
   05. The five targets are transparent interaction layers.
   06. Target 1 sits on the upper metallic petal.
   07. Target 2 sits on the left metallic petal.
   08. Target 3 sits on the right metallic petal.
   09. Target 4 sits on the lower-left metallic petal.
   10. Target 5 sits on the lower-right metallic petal.
   11. A target is visible as a gold plus marker before placement.
   12. A placed target displays the selected magnetic component.
   13. Magnetic field rings are drawn above the supplied artwork.
   14. The artwork itself is never replaced by a generated lotus.
   15. The Materials Bag remains on the left side.
   16. The Testing Unit remains on the right side.
   17. Stage 2 retains the approved magnetic solution.
   18. Stage 3 is independent of the Stage 2 artwork.
   19. Stage 1 is independent of the Stage 2 artwork.
   20. The Stage 2 background remains an image asset.
   21. The image preserves its original visual identity.
   22. The interaction layer does not contain another image.
   23. The interaction layer is positioned with percentages.
   24. This keeps the targets aligned when the panel scales.
   25. The target percentages are tuned to the supplied artwork.
   26. No grid texture is intentionally added over the artwork.
   27. No pink petals are intentionally added over the artwork.
   28. The supplied bronze mechanism remains the visual focus.
   29. The magnetic rings remain the gameplay elements.
   30. The field sensor remains a functional readout.
========================================================= */


function M11() {

  const [stage, setStage] =
    useState(1);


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

          <p className="font-mono text-xs uppercase tracking-[0.5em] text-[#d0b789]/75">
            Restoration Chamber
          </p>

          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-[0.12em] text-[#f4e6c4] drop-shadow-[0_3px_10px_rgba(0,0,0,0.8)] md:text-4xl">
            The Astral Mechanism
          </h1>

          <p className="mt-2 text-[13px] text-[#d4c09a]/70">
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

                <div className="text-xs uppercase tracking-[0.28em] text-blue-100/75">
                  Blue Light
                </div>

                <div className="mt-1 text-sm text-[#d9e9f8]">
                  Reveal Blueprint
                </div>

                <div className="mt-1 text-[13px] uppercase tracking-[0.16em] text-blue-200/45">
                  Click to activate
                </div>

              </div>

              <div className="ml-auto text-blue-200/70 transition-transform duration-300 group-hover:translate-x-1">
                →
              </div>

            </button>

          ) : (

            <div className="flex flex-col items-center gap-3">

              <div className="rounded-full border border-blue-200/30 bg-[#101522]/70 px-5 py-2 text-xs uppercase tracking-[0.24em] text-blue-100/70 backdrop-blur-md shadow-[0_10px_35px_rgba(0,0,0,0.4)]">
                Blueprint revealed
              </div>

              <button
                type="button"
                onClick={continueFromStage1}
                disabled={!stage1ReadyToContinue}
                className={`rounded-md border px-7 py-3 text-xs uppercase tracking-[0.25em] transition-all duration-500 ${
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

            <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#c7b38d]/55">
              M-11 · STAGE 01
            </div>

            <div className="mt-1 text-xs text-[#dfd0b0]/65">
              {blueLightOn
                ? "Optical reconstruction active"
                : "Blueprint awaiting illumination"}
            </div>

          </div>

        </div>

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

            <div className="text-xs uppercase tracking-[0.35em] text-[#927b61]">
              M-11 · STAGE 02
            </div>

            <h1 className="mt-1 font-serif text-3xl text-[#eadbc0]">
              Materials Bag
            </h1>

            <p className="mt-2 text-xs leading-relaxed text-[#93816d]">
              Select a magnetic ring and place it
              on the five-point mechanism.
            </p>

          </div>


          <div className="p-4">

            <div className="mb-3 text-[13px] uppercase tracking-[0.3em] text-[#88735d]">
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

                      <div className="text-xs text-[#e0d6c5]">
                        Magnetic Ring
                      </div>

                      <div className="mt-0.5 text-[9px] uppercase tracking-[0.15em] text-[#81705e]">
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

          <button
            type="button"
            onClick={resetGame}
            className="rounded-md border border-[#b98a3c] bg-[#17100b]/90 px-6 py-2.5 text-xs font-bold uppercase tracking-[0.25em] text-[#e2c27e] shadow-[0_0_24px_rgba(185,138,60,0.25)] transition hover:bg-[#8d5e20]/40"
          >
            Reset game
          </button>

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
                    size={Math.min(placedGear.size, 48)}
                    placed
                  />

                </div>

              )}

            </div>
          );
        })}


        {/* ===================================================
            GEAR TRAY
          These eleven buttons sit directly over the eleven
          slots printed in the supplied background image.
        =================================================== */}

        {GEAR_PIECES.map((gear, index) => {

          const isPlaced =
            Object.values(placedGears).includes(gear.id);

          const isSelected =
            selectedGear === gear.id;

          const trayPositions = [
            [18.85, 69.43],
            [33.36, 69.43],
            [47.79, 69.43],
            [62.29, 69.43],
            [76.80, 69.43],
            [18.85, 81.49],
            [33.36, 81.49],
            [47.79, 81.49],
            [62.29, 81.49],
            [76.80, 81.49],
            [55.40, 74.00],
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
              className={`absolute z-20 flex h-[9.6%] w-[13.2%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg transition ${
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

          <div className="absolute bottom-[3%] left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2">

            {gearMessage && (
              <p className="text-[13px] font-bold uppercase tracking-[0.3em] text-[#ffd15a] drop-shadow-[0_0_12px_rgba(255,194,66,0.8)]">
                {gearMessage}
              </p>
            )}

            <button
              type="button"
              onClick={resetGame}
              className="rounded-md border border-[#b98a3c] bg-[#17100b]/90 px-8 py-3 text-xs uppercase tracking-[0.3em] text-[#e2c27e] shadow-[0_0_24px_rgba(185,138,60,0.25)] backdrop-blur-sm transition hover:bg-[#8d5e20]/40"
            >
              Restart M-13
            </button>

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

export default M13;

