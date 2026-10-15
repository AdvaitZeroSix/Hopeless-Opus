import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";
import { beginMinigame } from "../lib/beginMinigame.js";
import { M9E_ASSETS } from "./minigameAssets.js";
import assetMap from "../story/cloudinaryAssetMap.json";

const somaImg = assetMap["assets/M9E/MG_9f_soma.png"] || assetMap["M9E/MG_9f_soma.png"];
const vardaImg = assetMap["assets/M9E/MG_9f_varda.png"] || assetMap["M9E/MG_9f_varda.png"];
const devanImg = assetMap["assets/M9E/MG_9f_devan.png"] || assetMap["M9E/MG_9f_devan.png"];

const {
  background: backgroundImage,
  boardOutline,
  headingBar: headingBarImage,
  paperBG: paperImage,
  topLamp: lampImage,
} = M9E_ASSETS;

// ---------------------------------------------------------------------------
// M9E - The Missing Relic (case-investigation prototype)
// Single-file prototype built from client/docs/minigames/M9E-the-missing-relic.md.
// Local React state only; reports the solution payload via onComplete so the
// server can stay authoritative later. No backend, no CSS files, Tailwind only.
// ---------------------------------------------------------------------------

const SUSPECTS = [
  {
    id: "S1",
    name: "Soma",
    role: "Temple Keeper",
    statement:
      "I sealed the sanctum after the evening rites and went to tend the lamps in the courtyard.",
    claimedLocation: "Temple Courtyard",
    notes: ["Possesses the sanctum key."],
  },
  {
    id: "S2",
    name: "Varda",
    role: "Travelling Merchant",
    statement:
      "I departed before the seventh bell and went directly to the market.",
    claimedLocation: "City Market",
    notes: [
      "Had visited the temple earlier that afternoon.",
      "The relic is extremely valuable to him.",
    ],
  },
  {
    id: "S3",
    name: "Devan",
    role: "Temple Sculptor",
    statement:
      "I remained at the eastern shrine until the seventh bell, finishing my work.",
    claimedLocation: "Eastern Shrine",
    notes: [],
  },
];

const CARDS = {
  T1: { id: "T1", category: "timeline", title: "The Evening Rites", body: "The final temple rites concluded shortly before the sixth hour." },
  T2: { id: "T2", category: "timeline", title: "The Sanctum Sealed", body: "At the sixth hour, the Temple Keeper sealed the sanctum. The relic was still within." },
  T3: { id: "T3", category: "timeline", title: "The Seventh Bell", body: "At the seventh hour, the great temple bell sounded across the city." },
  T4: { id: "T4", category: "timeline", title: "The Merchant Arrives", body: "The marketkeeper recalls Varda arriving at his stall only after the seventh bell." },
  T5: { id: "T5", category: "timeline", title: "The Evening Procession", body: "A ceremonial procession passed through the eastern quarter that evening." },
  T6: { id: "T6", category: "timeline", title: "The Courtyard Lamps", body: "The temple courtyard was illuminated with lamps after the evening rites." },
  L1: { id: "L1", category: "location", title: "Soma in the Courtyard", body: "Soma was seen tending the courtyard lamps after sealing the sanctum." },
  L2: { id: "L2", category: "location", title: "Devan at the Shrine", body: "Devan's unfinished tools remained beside his work at the eastern shrine." },
  L3: { id: "L3", category: "location", title: "Varda at the Market", body: "The merchant was seen at the market after the seventh bell." },
  L4: { id: "L4", category: "contradiction", title: "Shrine Attendant", body: "\u201CDevan remained at the eastern shrine when the seventh bell rang.\u201D" },
  L5: { id: "L5", category: "contradiction", title: "Potter's Testimony", body: "\u201CI noticed Varda near the temple earlier that afternoon.\u201D" },
  E1: { id: "E1", category: "contradiction", title: "Varda's Claim", body: "\u201CI left before the seventh bell and went directly to the market.\u201D" },
  E2: { id: "E2", category: "contradiction", title: "The Marketkeeper", body: "\u201CThe merchant reached my stall only after the seventh bell.\u201D" },
  E3: { id: "E3", category: "contradiction", title: "Red Stone Dust", body: "Fine red stone dust was found around the relic pedestal and the eastern shrine." },
  E4: { id: "E4", category: "contradiction", title: "Torn Cloth", body: "A fragment of dark fabric matching Varda's cloak was found near the sanctum." },
  M1: { id: "M1", category: "method", title: "The Locked Sanctum", body: "The sanctum door showed no signs of forced entry." },
  M2: { id: "M2", category: "method", title: "The Hidden Passage", body: "Behind the eastern shrine lies an old passage leading toward the rear of the sanctum. It allows entry without the sanctum key." },
};

function shuffleIds(ids) {
  const next = [...ids];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

const TRAY_IDS = Object.keys(CARDS);

const TIMELINE_EXPECTED = ["T1", "T2", "T3", "T4"];
const LOCATION_ROWS = [
  { suspect: "Soma", expected: "L1", hint: "Temple Courtyard" },
  { suspect: "Varda", expected: "L3", hint: "City Market" },
  { suspect: "Devan", expected: "L2", hint: "Eastern Shrine" },
];
const CONTRA_EXPECTED = ["E1", "E2"];
const METHOD_EXPECTED = ["M1", "M2"];

const CULPRIT_OPTIONS = ["Soma", "Varda", "Devan"];

const SUSPECT_ART = {
  S1: somaImg,
  S2: vardaImg,
  S3: devanImg,
};const EVIDENCE_CATS = [
  { key: "timeline", title: "Timeline" },
  { key: "location", title: "Locations" },
  { key: "contradiction", title: "Contradictions" },
  { key: "method", title: "Methods" },
];
const METHOD_OPTIONS = [
  { id: "KEY", label: "Key" },
  { id: "FORCED_ENTRY", label: "Forced Entry" },
  { id: "HIDDEN_PASSAGE", label: "Hidden Passage" },
];

// Three hints per case. Each investigation stage has one hint that points at the
// reasoning, never at a specific card or answer. A hint, once taken, can be
// reread for free from the hint scroll.
const MAX_HINTS = 3;
const HINTS = {
  timeline: {
    title: "Timeline",
    text: "The temple keeps its own clock. Read each card for the hour it names, not only for what it describes.",
  },
  locations: {
    title: "Locations",
    text: "A claim is only a claim. Look for what someone was seen doing, and where it was done.",
  },
  contradiction: {
    title: "Contradiction",
    text: "Words can be tested. Set what was said beside what was seen.",
  },
  method: {
    title: "Method",
    text: "Even a sealed door has something to tell you.",
  },
  deduction: {
    title: "Final Deduction",
    text: "Your board already holds the answer. Read back over what you pinned.",
  },
};

const motionOK = () =>
  typeof window === "undefined" ||
  !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const emptyPlacements = () => ({
  timeline: [null, null, null, null],
  locations: { Soma: null, Varda: null, Devan: null },
  contradiction: [null, null],
  method: [null, null],
});

// MG9E rules: timerSeconds 900 (15-minute countdown), maxLives null, maxHints 3,
// allowSkip true, trackResets true — retries sync via /retry-reset,
// elapsed time derives from backend startedAt so reloads stay consistent.
const DEFAULT_TIMER_SECONDS = 900;
const STORAGE_KEY = "m9e_relic_session";
// How long the solved screen stays up before the story moves on by itself;
// Continue moves on immediately.
const END_SCREEN_MS = 8000;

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

function placedIdSet(placements) {
  const ids = new Set();
  placements.timeline.forEach((id) => id && ids.add(id));
  Object.values(placements.locations).forEach((id) => id && ids.add(id));
  placements.contradiction.forEach((id) => id && ids.add(id));
  placements.method.forEach((id) => id && ids.add(id));
  return ids;
}

function checkSections(placements) {
  const timelineComplete = TIMELINE_EXPECTED.every(
    (id, index) => placements.timeline[index] === id,
  );
  const locationsComplete = LOCATION_ROWS.every(
    (row) => placements.locations[row.suspect] === row.expected,
  );
  const contradictionComplete = CONTRA_EXPECTED.every(
    (id, index) => placements.contradiction[index] === id,
  );
  const methodIds = new Set(placements.method.filter(Boolean));
  const methodComplete =
    methodIds.size === 2 && METHOD_EXPECTED.every((id) => methodIds.has(id));
  return { timelineComplete, locationsComplete, contradictionComplete, methodComplete };
}

function isCorrectPlacement(cardId, section, slot) {
  if (section === "timeline") return TIMELINE_EXPECTED[slot] === cardId;
  if (section === "contradiction") return CONTRA_EXPECTED[slot] === cardId;
  if (section === "locations") {
    const row = LOCATION_ROWS.find((r) => r.suspect === slot);
    return !!row && row.expected === cardId;
  }
  if (section === "method") return METHOD_EXPECTED.includes(cardId);
  return false;
}

export default function M9E({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG9E";
  const [placements, setPlacements] = useState(() => loadLocalSession()?.placements || emptyPlacements());
  // Shuffled on mount so cards never appear in solution order (T1→T2…, L1→L2…).
  // Fixed for the session; trayByCat filters out placed cards. Persisted so a
  // reload keeps the same tray order.
  const [trayOrder] = useState(() => loadLocalSession()?.trayOrder || shuffleIds(TRAY_IDS));
  const [selectedId, setSelectedId] = useState(null);
  const [suspectIdx, setSuspectIdx] = useState(0);
  const [activeCat, setActiveCat] = useState(0);
  const [guard, setGuard] = useState(
    "Start with the timeline. Drag each card onto its slot, or tap a card then tap a slot.",
  );
  const [culprit, setCulprit] = useState(() => loadLocalSession()?.culprit ?? null);
  const [culpritLocked, setCulpritLocked] = useState(() => loadLocalSession()?.culpritLocked ?? false);
  const [entryMethod, setEntryMethod] = useState(null);
  const [solved, setSolved] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState(
    () => session?.retries ?? loadLocalSession()?.wrongAttempts ?? 0,
  );
  // The loader's startedAt only allocates a session. The briefing shows (and the
  // clock stays stopped) until Start is pressed: begunAt on the backend session
  // or a saved local board means the player already began — skip it on reload.
  const [started, setStarted] = useState(() => Boolean(session?.begunAt || loadLocalSession()));
  const [showIntro, setShowIntro] = useState(() => !(session?.begunAt || loadLocalSession()));
  const [timedOutOnServer, setTimedOutOnServer] = useState(false);
  const timerDuration = session?.timerSeconds || DEFAULT_TIMER_SECONDS;
  // Seconds spent since Start, anchored to the backend startedAt so reloads
  // resume the same value with zero extra hits. The countdown is derived from it.
  const [elapsed, setElapsed] = useState(0);
  const timeLeft = Math.max(0, timerDuration - elapsed);
  // Set the moment a win or skip is sent, so a countdown reaching zero while that
  // request is in flight can't also record a loss (one result per session).
  const [finishing, setFinishing] = useState(false);
  const timeUp = !solved && !skipped && !finishing && (timedOutOnServer || (started && timeLeft === 0));
  const loseRef = useRef(false);
  const sessionInitRef = useRef(false);
  // Hint state. `hintModal` is null, { mode: "offer" }, { mode: "view", stage }
  // or { mode: "scroll" }. Hints are recorded on the server (POST /hint) so they
  // count toward the score; the server's count also survives a lost local save.
  const [hintsTaken, setHintsTaken] = useState(() => loadLocalSession()?.hintsTaken ?? []);
  const [serverHints, setServerHints] = useState(session?.hintsUsed ?? 0);
  const [hintModal, setHintModal] = useState(null);
  const hintRequestRef = useRef(false);
  const [confirmSkip, setConfirmSkip] = useState(false);

  // One-time sync from the backend session owned by MinigameLoader (it already
  // POSTed /start on mount, so no extra status/start call here).
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;
    if (session?.retries !== undefined) {
      setWrongAttempts((prev) => Math.max(prev, session.retries));
    }
    if (session?.completed) {
      clearLocalSession();
      if (session.won) setSolved(true);
      else if (session.skipped) setSkipped(true);
      else setTimedOutOnServer(true);
    }
    const saved = loadLocalSession();
    if (session?.startedAt && (session.begunAt || saved)) {
      setElapsed(
        Math.max(0, Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000)),
      );
      setStarted(true);
      setShowIntro(false);
    }
  }, [session]);

  // Local countdown (as elapsed seconds); runs only after Start, resumes from
  // startedAt after reload, and stops once the case ends or time is up.
  useEffect(() => {
    if (!started || solved || skipped || finishing || timeUp) return undefined;
    const interval = window.setInterval(() => setElapsed((n) => n + 1), 1000);
    return () => window.clearInterval(interval);
  }, [started, solved, skipped, finishing, timeUp]);

  // Persist frontend board state so reloads restore placements/retries.
  useEffect(() => {
    if (!started || solved || skipped || timeUp) return;
    saveLocalSession({ placements, trayOrder, wrongAttempts, culprit, culpritLocked, hintsTaken });
  }, [started, placements, trayOrder, wrongAttempts, culprit, culpritLocked, hintsTaken, solved, skipped, timeUp]);

  const recordRetry = async (nextRetries) => {
    try {
      const { data } = await api.post("/minigames/retry-reset", {
        minigameId,
        deductLife: false,
      });
      if (data?.retries !== undefined) {
        setWrongAttempts(Math.max(nextRetries, data.retries));
        onSessionUpdate?.({ retries: Math.max(nextRetries, data.retries) });
        return;
      }
    } catch {
      // Ignore storage errors
    }
    onSessionUpdate?.({ retries: nextRetries });
  };

  const hintsUsed = Math.max(hintsTaken.length, serverHints);

  const outcome = skipped
    ? { won: false, skipped: true, retries: wrongAttempts, hintsUsed, timeTakenSeconds: elapsed }
    : solved
    ? {
        won: true,
        retries: wrongAttempts,
        hintsUsed,
        hintStages: [...hintsTaken],
        timeTakenSeconds: elapsed,
        culprit,
        entryMethod,
        placements: {
          timeline: [...placements.timeline],
          locations: { ...placements.locations },
          contradiction: [...placements.contradiction],
          method: [...placements.method],
        },
      }
    : timeUp
    ? { won: false, retries: wrongAttempts, hintsUsed, timeTakenSeconds: timerDuration }
    : null;

  // Time ran out: record the loss once on the server and drop the saved board.
  useEffect(() => {
    if (!timeUp || loseRef.current) return;
    loseRef.current = true;
    clearLocalSession();
    if (timedOutOnServer) return;
    api
      .post("/minigames/complete", {
        minigameId,
        won: false,
        retries: wrongAttempts,
        hintsUsed,
        timeTakenSeconds: timerDuration,
      })
      .then(({ data }) => {
        if (data?.game) onSessionUpdate?.(data.game);
      })
      .catch(() => {
        // The story still advances; the server clock already ended the run.
      });
  }, [timeUp, timedOutOnServer, minigameId, wrongAttempts, hintsUsed, timerDuration, onSessionUpdate]);

  useMinigameOutcome(outcome, onComplete, END_SCREEN_MS);

  const rootRef = useRef(null);
  const glowRef = useRef(null);
  const counterRef = useRef(null);
  const counterNumberRef = useRef(null);
  const guardAvatarRef = useRef(null);
  const guardTextRef = useRef(null);
  const trayGridRef = useRef(null);
  const suspectRef = useRef(null);
  const finalRef = useRef(null);
  const hintButtonRef = useRef(null);

  const status = useMemo(() => checkSections(placements), [placements]);
  const placed = useMemo(() => placedIdSet(placements), [placements]);
  const trayByCat = useMemo(() => {
    const groups = { timeline: [], location: [], contradiction: [], method: [] };
    trayOrder.forEach((id) => {
      if (!placed.has(id)) groups[CARDS[id].category].push(CARDS[id]);
    });
    return groups;
  }, [trayOrder, placed]);

  const handleSelect = (id) => setSelectedId((prev) => (prev === id ? null : id));

  const unlocked = {
    timeline: true,
    locations: status.timelineComplete,
    contradiction: status.timelineComplete && status.locationsComplete,
    method: status.timelineComplete && status.locationsComplete && status.contradictionComplete,
  };
  const accusationUnlocked =
    status.timelineComplete &&
    status.locationsComplete &&
    status.contradictionComplete &&
    status.methodComplete;

  // The stage the player is working on decides which hint they get.
  const currentStage = solved
    ? null
    : !status.timelineComplete
      ? "timeline"
      : !status.locationsComplete
        ? "locations"
        : !status.contradictionComplete
          ? "contradiction"
          : !status.methodComplete
            ? "method"
            : "deduction";
  const hintsLeft = Math.max(0, MAX_HINTS - hintsUsed);
  const stageHintTaken = currentStage !== null && hintsTaken.includes(currentStage);
  const canTakeHint = currentStage !== null && !stageHintTaken && hintsLeft > 0;

  const openHint = () => {
    if (stageHintTaken) setHintModal({ mode: "view", stage: currentStage });
    else if (canTakeHint) setHintModal({ mode: "offer" });
    else setHintModal({ mode: "scroll" });
  };

  const takeHint = async () => {
    if (!canTakeHint || hintRequestRef.current) return;
    hintRequestRef.current = true;
    const stage = currentStage;
    try {
      const { data } = await api.post("/minigames/hint", { minigameId });
      if (data?.hintsUsed !== undefined) {
        setServerHints(data.hintsUsed);
        onSessionUpdate?.({ hintsUsed: data.hintsUsed });
      }
    } catch {
      // Not recorded, so not shown: an unrecorded hint would be a free one.
      setHintModal(null);
      setGuard("The Guard is called away. Ask for your hint again in a moment.");
      return;
    } finally {
      hintRequestRef.current = false;
    }
    setHintsTaken((prev) => [...prev, stage]);
    setHintModal({ mode: "view", stage });
    setGuard("The Guard leans in and lowers his voice. Read his counsel carefully.");
  };

  /* ------------------------------ GSAP motion ------------------------------ */

  // Entrance: the board panels rise in one after another; the lamp glow flickers.
  useLayoutEffect(() => {
    if (!motionOK()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from("[data-m9e-panel]", {
        opacity: 0,
        y: 28,
        scale: 0.97,
        duration: 0.7,
        stagger: 0.12,
        ease: "power3.out",
        delay: 0.1,
      });
      gsap.to(glowRef.current, {
        opacity: () => gsap.utils.random(0.55, 1),
        scale: () => gsap.utils.random(0.94, 1.06),
        duration: () => gsap.utils.random(0.08, 0.4),
        ease: "sine.inOut",
        repeat: -1,
        repeatRefresh: true,
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  // Wrong attempt: the counter shakes and its number flashes red.
  const lastWrong = useRef(wrongAttempts);
  useEffect(() => {
    if (wrongAttempts === lastWrong.current) return undefined;
    lastWrong.current = wrongAttempts;
    if (!motionOK()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(counterRef.current, { x: 0 }, { x: -6, duration: 0.05, repeat: 5, yoyo: true, ease: "none" });
      gsap.fromTo(
        counterNumberRef.current,
        { scale: 1.7, color: "#ff8f7a" },
        { scale: 1, color: "#f0d49a", duration: 0.6, ease: "back.out(3)" },
      );
    });
    return () => ctx.revert();
  }, [wrongAttempts]);

  // Guard speaks: the line slides in and the medallion nods.
  const firstGuard = useRef(true);
  useEffect(() => {
    if (firstGuard.current) {
      firstGuard.current = false;
      return undefined;
    }
    if (!motionOK()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(guardTextRef.current, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" });
      gsap.fromTo(guardAvatarRef.current, { rotation: -14, scale: 0.85 }, { rotation: 0, scale: 1, duration: 0.55, ease: "back.out(3)" });
    });
    return () => ctx.revert();
  }, [guard]);

  // Evidence tab switch: the cards deal in.
  useLayoutEffect(() => {
    if (!motionOK() || !trayGridRef.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(trayGridRef.current.children, { opacity: 0, y: 14, duration: 0.35, stagger: 0.05, ease: "power2.out" });
    });
    return () => ctx.revert();
  }, [activeCat]);

  // Suspect switch: the dossier fades across.
  useLayoutEffect(() => {
    if (!motionOK() || !suspectRef.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(suspectRef.current, { opacity: 0, y: 10, duration: 0.35, ease: "power2.out" });
    });
    return () => ctx.revert();
  }, [suspectIdx]);

  // Case solved: the final deduction card glows a few times.
  useEffect(() => {
    if (!solved || !motionOK()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        finalRef.current,
        { boxShadow: "0 0 0px rgba(168,208,141,0)" },
        {
          boxShadow: "0 0 42px rgba(168,208,141,0.8)",
          duration: 0.5,
          repeat: 5,
          yoyo: true,
          ease: "sine.inOut",
          clearProps: "boxShadow",
        },
      );
    });
    return () => ctx.revert();
  }, [solved]);

  // Accusation choices deal in: suspects first, then entry methods.
  useLayoutEffect(() => {
    if (!accusationUnlocked || solved || !motionOK() || !finalRef.current) return undefined;
    const group = culpritLocked ? "method" : "culprit";
    const ctx = gsap.context(() => {
      gsap.from(`[data-m9e-choice="${group}"]`, { opacity: 0, y: 8, scale: 0.9, duration: 0.35, stagger: 0.07, ease: "back.out(2)" });
    }, finalRef);
    return () => ctx.revert();
  }, [accusationUnlocked, culpritLocked, solved]);

  // A hint is waiting for this stage: the hint button breathes.
  useEffect(() => {
    if (!canTakeHint || !motionOK() || !hintButtonRef.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.to(hintButtonRef.current, {
        boxShadow: "0 0 26px rgba(240,212,154,0.6)",
        duration: 1.1,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    });
    return () => ctx.revert();
  }, [canTakeHint, showIntro]);

  const removeFromSlots = (prev, cardId) => {
    const next = {
      timeline: prev.timeline.map((id) => (id === cardId ? null : id)),
      locations: Object.fromEntries(
        Object.entries(prev.locations).map(([key, id]) => [key, id === cardId ? null : id]),
      ),
      contradiction: prev.contradiction.map((id) => (id === cardId ? null : id)),
      method: prev.method.map((id) => (id === cardId ? null : id)),
    };
    return next;
  };

  const sectionCompleteAfter = (next, section) => checkSections(next)[`${section}Complete`];

  const placeCard = (cardId, section, slot) => {
    if (solved) return;
    if (!unlocked[section]) {
      setGuard("Not yet. Finish the earlier sections first.");
      return;
    }
    if (!isCorrectPlacement(cardId, section, slot)) {
      const next = wrongAttempts + 1;
      setWrongAttempts(next);
      recordRetry(next);
    }
    setPlacements((prev) => {
      const cleared = removeFromSlots(prev, cardId);
      const next = {
        timeline: [...cleared.timeline],
        locations: { ...cleared.locations },
        contradiction: [...cleared.contradiction],
        method: [...cleared.method],
      };
      if (section === "timeline") next.timeline[slot] = cardId;
      else if (section === "locations") next.locations[slot] = cardId;
      else if (section === "contradiction") next.contradiction[slot] = cardId;
      else next.method[slot] = cardId;

      const nowComplete = sectionCompleteAfter(next, section);
      const wasComplete = checkSections(prev)[`${section}Complete`];
      if (nowComplete && !wasComplete) {
        const messages = {
          timeline: "That fits. The sequence holds. Now, who was where?",
          locations: "That fits. Every soul accounted for. Now find the lie.",
          contradiction: "ALIBI CONTRADICTION: VARDA. His words condemn him. Now: how was it done?",
          method: "THE THIEF DID NOT NEED THE KEY. The board is complete. Make your accusation.",
        };
        setGuard(messages[section]);
      } else if (!nowComplete) {
        const filled =
          section === "locations"
            ? Object.values(next.locations).every(Boolean)
            : next[section].every(Boolean);
        setGuard(
          filled
            ? "Something doesn't add up here. Check the statements again."
            : `Placed ${CARDS[cardId].title}. Keep going.`,
        );
      }
      return next;
    });
    setSelectedId(null);
  };

  const returnToTray = (cardId) => {
    if (solved || !cardId) return;
    setPlacements((prev) => removeFromSlots(prev, cardId));
    setSelectedId(null);
    setGuard(`${CARDS[cardId].title} returns to the evidence tray. Reconsider when ready.`);
  };

  const handleSlotClick = (section, slot) => {
    if (selectedId) placeCard(selectedId, section, slot);
  };

  const handleAccuse = (name) => {
    if (solved) return;
    if (!accusationUnlocked) {
      setGuard("The board is incomplete. Finish all four sections before naming the thief.");
      return;
    }
    if (name === "Varda") {
      setCulprit(name);
      setCulpritLocked(true);
      setGuard("Varda. The Guard nods grimly. Now, how did he enter?");
    } else {
      const next = wrongAttempts + 1;
      setWrongAttempts(next);
      recordRetry(next);
      setGuard(`${name}? The evidence refuses to fit. Reconsider: whose alibi broke?`);
    }
  };

  const handleMethod = async (id) => {
    if (solved || finishing || timeUp || !culpritLocked) return;
    if (id === "HIDDEN_PASSAGE") {
      setFinishing(true);
      setEntryMethod(id);
      clearLocalSession();
      try {
        await api.post("/minigames/complete", {
          minigameId,
          won: true,
          retries: wrongAttempts,
          hintsUsed,
          timeTakenSeconds: elapsed,
        });
      } catch {
        // Ignore storage errors
      }
      setSolved(true);
      setGuard("Case solved. The Guard clasps your shoulder. The Acharya lead is revealed.");
    } else {
      const next = wrongAttempts + 1;
      setWrongAttempts(next);
      recordRetry(next);
      setGuard("No. The sanctum was sealed and unforced. Think: what path needs no key?");
    }
  };

  const handleSkip = async () => {
    if (solved || skipped || finishing || timeUp) return;
    setFinishing(true);
    setConfirmSkip(false);
    clearLocalSession();
    try {
      await api.post("/minigames/skip", { minigameId });
    } catch {
      // Ignore storage errors
    }
    setSkipped(true);
  };

  const dismissIntro = async () => {
    if (!started) {
      // Starts the server clock now (once per session), so the countdown and
      // the elapsed-time score exclude the time spent on the briefing.
      const game = await beginMinigame(minigameId);
      if (game) {
        if (game.startedAt) {
          setElapsed(
            Math.max(0, Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000)),
          );
        }
        onSessionUpdate?.(game);
      }
      setStarted(true);
    }
    setShowIntro(false);
    saveLocalSession({ placements, trayOrder, wrongAttempts, culprit, culpritLocked, hintsTaken });
  };

  const activeCards = trayByCat[EVIDENCE_CATS[activeCat].key];
  const suspect = SUSPECTS[suspectIdx];
  const rowFor = (name) => LOCATION_ROWS.find((row) => row.suspect === name);
  const locationSlot = (name) => ({
    row: rowFor(name),
    cardId: placements.locations[name],
    locked: !unlocked.locations,
    frozen: status.locationsComplete,
    onDropCard: (cardId) => placeCard(cardId, "locations", name),
    onClick: () => handleSlotClick("locations", name),
    onReturn: returnToTray,
  });

  return (
    <main ref={rootRef} className={`relative flex h-screen overflow-auto bg-[#1d130b] font-cinzel text-[#f0e2c4] ${SCROLL}`}>
      <img
        src={backgroundImage}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none fixed inset-0 h-full w-full object-cover"
      />
      <img
        src={lampImage}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none fixed left-0 top-0 z-30 w-[10vw] min-w-[110px] drop-shadow-[0_10px_40px_rgba(255,190,90,0.55)]"
      />
      {/* Flickering lamplight over the top-left corner */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none fixed -left-[6vw] -top-[6vw] z-20 h-[30vw] min-h-[320px] w-[30vw] min-w-[320px] rounded-full bg-[radial-gradient(circle,rgba(255,190,90,0.32)_0%,rgba(255,170,70,0.12)_40%,transparent_70%)] mix-blend-screen"
      />

      {/* Board: the frame PNG sits on top; panel offsets are measured from its 721x346 interior. */}
      <div className="relative m-auto aspect-[721/346] w-[min(96vw,calc(90vh*2.0838))] min-w-[1080px] shrink-0">
        {/* Controls: top right */}
        <div className="absolute right-[0.5%] top-[4%] z-20 flex flex-col items-end gap-1.5">
          <div
            aria-live="polite"
            aria-label={`Time remaining: ${Math.floor(timeLeft / 60)} minutes ${timeLeft % 60} seconds`}
            className="flex items-center gap-2.5 border-2 border-[#8a6a3d] bg-[#171411] px-4 py-2 shadow-[0_6px_16px_rgba(0,0,0,0.6),inset_0_0_0_1px_rgba(240,212,154,0.15)]"
          >
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e3c684]">Time</span>
            <span className={`font-serif text-3xl font-bold leading-none ${started && timeLeft <= 60 ? "text-[#ff8a7a]" : "text-[#f0d49a]"}`}>{`${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, "0")}`}</span>
          </div>
          <div
            aria-live="polite"
            ref={counterRef}
            aria-label={`Wrong attempts: ${wrongAttempts}`}
            className="flex items-center gap-2.5 border-2 border-[#8a6a3d] bg-[#171411] px-4 py-2 shadow-[0_6px_16px_rgba(0,0,0,0.6),inset_0_0_0_1px_rgba(240,212,154,0.15)]"
          >
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e3c684]">Wrong</span>
            <span ref={counterNumberRef} className="inline-block font-serif text-3xl font-bold leading-none text-[#f0d49a]">{wrongAttempts}</span>
          </div>
          <button
            type="button"
            onClick={() => !solved && setConfirmSkip(true)}
            className="border-2 border-[#8a6a3d] bg-[#2a1c12] px-3 py-1 font-serif text-xs font-bold uppercase tracking-wider text-[#e3c684] shadow-[0_4px_10px_rgba(0,0,0,0.6)] transition hover:bg-[#3d2a1b] active:scale-95"
          >
            ⏭ Skip
          </button>
        </div>
        {/* ------------------------- Suspects (top left) ------------------------- */}
        <section data-m9e-panel aria-label="Suspects" className={`absolute left-[2.64%] top-[4%] flex h-[38.73%] w-[32.6%] flex-col px-[4%] pb-2 pt-[2%] ${DARK_PANEL}`}>
          <HeadingBar className="mx-auto w-[72%]">Suspects</HeadingBar>
          <div className="mt-3 flex min-h-0 flex-1 items-center gap-2">
            <PagerButton direction="prev" label="Previous suspect" onClick={() => setSuspectIdx((i) => (i + SUSPECTS.length - 1) % SUSPECTS.length)} />
            <article ref={suspectRef} key={suspect.id} className={`h-full min-h-0 flex-1 overflow-y-auto pr-1 text-center ${SCROLL}`}>
              <img
                src={SUSPECT_ART[suspect.id]}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="mx-auto h-20 w-20 rounded-full border-2 border-[#8a6a3d] object-cover shadow-[0_4px_10px_rgba(0,0,0,0.6)]"
              />
              <p className="m-0 mt-1 text-xl font-bold text-[#f0d49a]">{suspect.name}</p>
              <p className="m-0 text-xs uppercase tracking-[0.2em] text-[#b98d4e]">{suspect.role}</p>
              <blockquote className="mx-0 my-1.5 text-[13px] italic leading-snug text-[#eed9ab]">
                &ldquo;{suspect.statement}&rdquo;
              </blockquote>
              <p className="m-0 text-sm font-semibold text-[#e3c684]">Claims: {suspect.claimedLocation} · {suspectIdx + 1}/{SUSPECTS.length}</p>
            </article>
            <PagerButton direction="next" label="Next suspect" onClick={() => setSuspectIdx((i) => (i + 1) % SUSPECTS.length)} />
          </div>
        </section>

        {/* ----------------------- Evidence tray (bottom left) ---------------------- */}
        <section data-m9e-panel aria-label="Evidence tray" className={`absolute left-[2.64%] top-[45.66%] flex h-[48.84%] w-[34.1%] flex-col px-[4%] pb-3 pt-[3%] ${DARK_PANEL}`}>
          <div className="flex items-center gap-2">
            <PagerButton direction="prev" label="Previous evidence section" onClick={() => setActiveCat((i) => (i + EVIDENCE_CATS.length - 1) % EVIDENCE_CATS.length)} />
            <HeadingBar className="flex-1">{EVIDENCE_CATS[activeCat].title}</HeadingBar>
            <PagerButton direction="next" label="Next evidence section" onClick={() => setActiveCat((i) => (i + 1) % EVIDENCE_CATS.length)} />
          </div>
          <div ref={trayGridRef} key={EVIDENCE_CATS[activeCat].key} className={`mt-2 grid min-h-0 flex-1 grid-cols-2 content-start gap-2 overflow-y-auto pb-1 pr-1 ${SCROLL}`}>
            {activeCards.map((card) => (
              <TrayCard key={card.id} card={card} selected={selectedId === card.id} onSelect={handleSelect} />
            ))}
            {activeCards.length === 0 && (
              <p className="col-span-2 rounded border border-dashed border-[#6b4c2a] p-2.5 text-center text-sm text-[#a9854f]">All placed.</p>
            )}
          </div>
        </section>

        {/* ---------------------- Investigation board (right) ---------------------- */}
        <section data-m9e-panel aria-label="Investigation board" className="absolute left-[37.73%] top-[5.49%] flex h-[89%] w-[60.19%] flex-col overflow-hidden bg-[#3d3027] px-[3%] pb-[2.5%] pt-[2%] text-[#241708] shadow-[inset_0_0_60px_rgba(0,0,0,0.55)]">
          <Grain />
          <RedStrings />

          <HeadingBar className="relative z-10 mx-auto w-[34%]" solved={status.timelineComplete}>Timeline</HeadingBar>
          <div className="relative z-10 mt-2 grid grid-cols-4 gap-[4%]">
            {TIMELINE_EXPECTED.map((expected, slot) => (
              <Slot
                key={slot}
                label={`Timeline slot ${slot + 1}`}
                cardId={placements.timeline[slot]}
                locked={!unlocked.timeline}
                frozen={status.timelineComplete}
                className="aspect-[599/416]"
                onDropCard={(cardId) => placeCard(cardId, "timeline", slot)}
                onClick={() => handleSlotClick("timeline", slot)}
                onReturn={returnToTray}
              />
            ))}
          </div>
          <Reveal className="relative z-10 mx-auto mt-1" text={status.timelineComplete ? "Evening Rites → Sanctum Sealed → Seventh Bell → Varda reaches Market" : null} />

          <div className="relative z-10 mt-3 grid min-h-0 flex-1 grid-cols-[22%_24%_1fr] gap-x-[3%]">
            {/* Locations: Soma + Devan on the left, Varda under the centre card */}
            <div className="grid min-h-0 grid-rows-2 gap-4">
              <LocationNote tilt="-rotate-[3deg]" showPhoto={status.timelineComplete} {...locationSlot("Soma")} />
              <LocationNote tilt="rotate-[1.5deg]" showPhoto={status.timelineComplete} {...locationSlot("Devan")} />
            </div>

            <div className="grid min-h-0 grid-rows-[1.3fr_1fr] gap-4">
              {/* Final accusation sits where the temple picture is pinned */}
              <section ref={finalRef} aria-label="Final accusation" className="relative min-h-0 border-[5px] border-[#e6d3a6] bg-[radial-gradient(ellipse_at_center,#5a4330,#2a1c12)] p-2 text-[#f0e2c4] shadow-[0_6px_14px_rgba(0,0,0,0.6)]">
                <Pin className="-left-1.5 -top-1.5" />
                <Pin className="-right-1.5 -top-1.5" />
                <Pin className="-bottom-1.5 -left-1.5" />
                <Pin className="-bottom-1.5 -right-1.5" />
                <div className={`h-full overflow-y-auto text-center ${SCROLL}`}>
                  <h3 className="m-0 text-sm font-bold tracking-[0.15em] text-[#f0d49a]">FINAL DEDUCTION</h3>
                  {!accusationUnlocked && (
                    <p className="m-0 mt-2 text-xs leading-snug text-[#cbb58a]">Complete all four sections to unlock the accusation.</p>
                  )}
                  {accusationUnlocked && !solved && (
                    <>
                      <p className="m-0 mt-1.5 text-[11px] font-bold">WHO STOLE THE RELIC?</p>
                      <div className="mt-1 flex flex-wrap justify-center gap-1">
                        {CULPRIT_OPTIONS.map((name) => (
                          <DeductionButton key={name} group="culprit" active={culprit === name} onClick={() => handleAccuse(name)}>
                            {name}
                          </DeductionButton>
                        ))}
                      </div>
                      {culpritLocked && (
                        <>
                          <p className="m-0 mt-2 text-[11px] font-bold">HOW DID HE ENTER?</p>
                          <div className="mt-1 flex flex-wrap justify-center gap-1">
                            {METHOD_OPTIONS.map((option) => (
                              <DeductionButton key={option.id} group="method" onClick={() => handleMethod(option.id)}>
                                {option.label}
                              </DeductionButton>
                            ))}
                          </div>
                        </>
                      )}
                    </>
                  )}
                  {solved && (
                    <div className="mt-1.5">
                      <p className="m-0 text-base font-bold tracking-[0.1em] text-[#a8d08d]">CASE SOLVED</p>
                      <p className="m-0 mt-1 text-[11px]">CULPRIT → VARDA · ENTRY → HIDDEN PASSAGE</p>
                      <p className="m-0 mt-1 text-[11px] italic text-[#cbb58a]">
                        Case solved → Guard trusts Player → Acharya lead is revealed.
                      </p>
                    </div>
                  )}
                </div>
              </section>
              <LocationNote tilt="-rotate-[2deg]" className="ml-[14%]" showPhoto={status.timelineComplete} {...locationSlot("Varda")} />
            </div>

            <div className="grid min-h-0 grid-rows-[1fr_1.15fr] gap-4">
              <div className="relative grid min-h-0 grid-cols-2 gap-3">
                {CONTRA_EXPECTED.map((expected, slot) => (
                  <ClueBox key={slot} title={slot === 0 ? "Suspect's Claim" : "Contradicting Evidence"} compact solved={status.contradictionComplete}>
                    <Slot
                      bare
                      label={slot === 0 ? "Suspect's claim" : "Contradicting evidence"}
                      cardId={placements.contradiction[slot]}
                      locked={!unlocked.contradiction}
                      frozen={status.contradictionComplete}
                      className="h-full"
                      onDropCard={(cardId) => placeCard(cardId, "contradiction", slot)}
                      onClick={() => handleSlotClick("contradiction", slot)}
                      onReturn={returnToTray}
                    />
                  </ClueBox>
                ))}
                <Reveal className="absolute -bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap" text={status.contradictionComplete ? "ALIBI CONTRADICTION: VARDA" : null} />
              </div>

              <ClueBox title="Methods" solved={status.methodComplete}>
                <div className="grid h-full grid-cols-2 gap-3">
                  {METHOD_EXPECTED.map((expected, slot) => (
                    <Slot
                      key={slot}
                      bare
                      label={`Method clue ${slot + 1}`}
                      cardId={placements.method[slot]}
                      locked={!unlocked.method}
                      frozen={status.methodComplete}
                      className="h-full"
                      onDropCard={(cardId) => placeCard(cardId, "method", slot)}
                      onClick={() => handleSlotClick("method", slot)}
                      onReturn={returnToTray}
                    />
                  ))}
                </div>
                <Reveal className="absolute -bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap" text={status.methodComplete ? "THE THIEF DID NOT NEED THE KEY" : null} />
              </ClueBox>
            </div>

          </div>
        </section>

        <img
          src={boardOutline}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full drop-shadow-[0_12px_24px_rgba(0,0,0,0.6)]"
        />
      </div>

      {/* Guard feedback: dialogue popup, bottom right */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-4 right-4 z-40 flex w-[min(50vw,calc(100vw-2rem))] items-start gap-3 rounded-md border-2 border-[#8a6a3d] p-4 shadow-[0_12px_32px_rgba(0,0,0,.7),inset_0_0_0_1px_rgba(240,212,154,0.15)] ${DARK_PANEL}`}
      >
        <span ref={guardAvatarRef} aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-[#b98d4e] bg-[radial-gradient(circle_at_35%_35%,#5a4330,#2a1c12)] text-lg font-bold text-[#f0d49a] shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
          G
        </span>
        <div ref={guardTextRef} className="min-w-0">
          <p className="m-0 text-xs font-bold uppercase tracking-[0.2em] text-[#e3c684]">Guard</p>
          <p className="m-0 mt-1 font-serif text-base leading-snug text-[#eed9ab]">{guard}</p>
        </div>
      </div>

      {showIntro && (
        <div role="dialog" aria-modal="true" aria-labelledby="m9e-how-title" className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4">
          <div className={`w-[min(36rem,calc(100vw-2rem))] border-2 border-[#8a6a3d] p-6 shadow-[0_16px_48px_rgba(0,0,0,0.8),inset_0_0_0_1px_rgba(240,212,154,0.15)] ${DARK_PANEL}`}>
            <p className="m-0 text-xs font-bold uppercase tracking-[0.2em] text-[#e3c684]">Temple Guard briefing</p>
            <h2 id="m9e-how-title" className="m-0 mt-1 font-serif text-2xl font-bold text-[#f0d49a]">How to play</h2>
            <ul className="m-0 mt-3 list-disc space-y-2 pl-5 font-serif text-[15px] leading-snug text-[#eed9ab] marker:text-[#8a6a3d]">
              <li>The relic is gone. The answer is somewhere in the cards; build the case in the four sections of the board.</li>
              <li>Prove the case, then name the thief and how they entered the sanctum.</li>
              <li>Every wrong attempt is remembered.</li>
              <li><strong>Hint</strong> lends a clue, at a cost to your score. <strong>Skip</strong> abandons the case and costs 5 points.</li>
              <li>Drag a card onto a slot, or tap a card and then a slot. Tap a placed card to return it.</li>
            </ul>
            <button
              type="button"
              onClick={dismissIntro}
              className="mt-5 w-full cursor-pointer border-2 border-[#8a6a3d] bg-[#33220f] px-4 py-2.5 text-sm font-bold uppercase tracking-[0.15em] text-[#f0d49a] transition hover:brightness-125"
            >
              Start investigating
            </button>
          </div>
        </div>
      )}

      {!showIntro && (
        <div className="fixed left-4 top-4 z-40 flex items-center gap-2">
          {!solved && (
            <button
              ref={hintButtonRef}
              type="button"
              onClick={openHint}
              aria-label={
                stageHintTaken
                  ? `Reread the ${HINTS[currentStage].title} hint`
                  : `Ask the Guard for a hint. ${hintsLeft} of ${MAX_HINTS} left`
              }
              className={`flex cursor-pointer items-center gap-2 border-2 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] shadow-[0_12px_32px_rgba(0,0,0,0.7)] transition-[filter] hover:brightness-125 ${
                canTakeHint || stageHintTaken
                  ? "border-[#d9b96a] bg-[#33220f] text-[#f0d49a]"
                  : "border-[#5a4630] bg-[#171411] text-[#8f7752]"
              }`}
            >
              <LampIcon />
              Hint
              <span className="flex gap-1" aria-hidden="true">
                {Array.from({ length: MAX_HINTS }, (_, i) => (
                  <span
                    key={i}
                    className={`h-2 w-2 rotate-45 border border-[#d9b96a] ${i < hintsLeft ? "bg-[#f0d49a]" : "bg-transparent opacity-50"}`}
                  />
                ))}
              </span>
            </button>
          )}
          {hintsTaken.length > 0 && (
            <button
              type="button"
              onClick={() => setHintModal({ mode: "scroll" })}
              aria-label={`Open the hint scroll (${hintsTaken.length} saved)`}
              className="cursor-pointer border-2 border-[#8a6a3d] bg-[#171411] px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#e3c684] shadow-[0_12px_32px_rgba(0,0,0,0.7)] transition-[filter] hover:brightness-125"
            >
              Hint scroll · {hintsTaken.length}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowIntro(true)}
            aria-label="Show instructions"
            className="cursor-pointer border-2 border-[#8a6a3d] bg-[#171411] px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#e3c684] shadow-[0_12px_32px_rgba(0,0,0,0.7)] transition-[filter] hover:brightness-125"
          >
            Instructions
          </button>
        </div>
      )}

      {hintModal && (
        <HintModal
          modal={hintModal}
          currentStage={currentStage}
          hintsLeft={hintsLeft}
          hintsTaken={hintsTaken}
          onTake={takeHint}
          onView={(stage) => setHintModal({ mode: "view", stage })}
          onScroll={() => setHintModal({ mode: "scroll" })}
          onClose={() => setHintModal(null)}
        />
      )}

      {confirmSkip && !solved && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="m9e-skip-title"
          onClick={() => setConfirmSkip(false)}
          onKeyDown={(event) => event.key === "Escape" && setConfirmSkip(false)}
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className={`w-[min(30rem,calc(100vw-2rem))] border-2 border-[#8a6a3d] p-6 shadow-[0_16px_48px_rgba(0,0,0,0.8),inset_0_0_0_1px_rgba(240,212,154,0.15)] ${DARK_PANEL}`}
          >
            <p className="m-0 text-xs font-bold uppercase tracking-[0.2em] text-[#e3c684]">Abandon the case?</p>
            <h2 id="m9e-skip-title" className="m-0 mt-1 font-serif text-2xl font-bold text-[#f0d49a]">Skip the investigation</h2>
            <p className="m-0 mt-3 font-serif text-[15px] leading-snug text-[#eed9ab]">
              Skipping ends the case right now and <strong className="text-[#f0d49a]">costs 5 points</strong>. You cannot come back to it.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmSkip(false)}
                className="cursor-pointer border-2 border-[#d9b96a] bg-[#33220f] px-4 py-2 text-xs font-bold uppercase tracking-[0.15em] text-[#f0d49a] transition-[filter] hover:brightness-125"
              >
                Keep investigating
              </button>
              <button
                type="button"
                onClick={handleSkip}
                className="cursor-pointer border-2 border-[#8e1f2a] bg-[#2a1210] px-4 py-2 text-xs font-bold uppercase tracking-[0.15em] text-[#e8b4a6] transition-[filter] hover:brightness-125"
              >
                Skip the case
              </button>
            </div>
          </div>
        </div>
      )}

      {timeUp && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="m9e-timeup-title"
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4"
        >
          <div className={`w-[min(34rem,calc(100vw-2rem))] border-2 border-[#d98a7a]/70 p-6 text-center shadow-[0_16px_48px_rgba(0,0,0,0.8),inset_0_0_0_1px_rgba(240,212,154,0.15)] ${DARK_PANEL}`}>
            <p className="m-0 text-xs font-bold uppercase tracking-[0.25em] text-[#d98a7a]">Time has run out</p>
            <h2 id="m9e-timeup-title" className="m-0 mt-1 font-serif text-3xl font-bold text-[#f0d49a]">The trail goes cold</h2>
            <p className="m-0 mt-3 font-serif text-[15px] leading-snug text-[#eed9ab]">
              The hour is spent and the thief has slipped away. The case remains unsolved.
            </p>
            <button
              type="button"
              autoFocus
              onClick={() => onComplete?.(outcome)}
              className="mt-5 cursor-pointer border-2 border-[#d9b96a] bg-[#33220f] px-6 py-2.5 text-sm font-bold uppercase tracking-[0.15em] text-[#f0d49a] transition-[filter] hover:brightness-125"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {solved && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="m9e-solved-title"
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4"
        >
          <div className={`w-[min(34rem,calc(100vw-2rem))] border-2 border-[#a8d08d]/70 p-6 text-center shadow-[0_16px_48px_rgba(0,0,0,0.8),inset_0_0_0_1px_rgba(240,212,154,0.15)] ${DARK_PANEL}`}>
            <p className="m-0 text-xs font-bold uppercase tracking-[0.25em] text-[#a8d08d]">Case closed</p>
            <h2 id="m9e-solved-title" className="m-0 mt-1 font-serif text-3xl font-bold text-[#f0d49a]">Case solved</h2>
            <p className="m-0 mt-3 font-serif text-[15px] leading-snug text-[#eed9ab]">
              Varda slipped into the sealed sanctum through the hidden passage behind the eastern shrine. The Guard trusts
              you now, and the Acharya lead is revealed.
            </p>
            <p className="m-0 mt-3 text-xs font-bold uppercase tracking-[0.18em] text-[#e3c684]">
              Wrong attempts {wrongAttempts} · Hints {hintsUsed} · Time {`${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`}
            </p>
            <button
              type="button"
              autoFocus
              onClick={() => onComplete?.(outcome)}
              className="mt-5 cursor-pointer border-2 border-[#d9b96a] bg-[#33220f] px-6 py-2.5 text-sm font-bold uppercase tracking-[0.15em] text-[#f0d49a] transition-[filter] hover:brightness-125"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

// Brass-on-wood scrollbar. Chromium/Safari use the ::-webkit-scrollbar parts; Firefox only supports scrollbar-color.
const SCROLL =
  "[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-[#1c120a]/60 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border [&::-webkit-scrollbar-thumb]:border-[#4a2f18] [&::-webkit-scrollbar-thumb]:bg-[linear-gradient(90deg,#b98d4e,#8a6a3d)] [&::-webkit-scrollbar-thumb:hover]:bg-[#d9b96a] supports-[-moz-appearance:none]:[scrollbar-color:#8a6a3d_#1c120a] supports-[-moz-appearance:none]:[scrollbar-width:thin]";

const DARK_PANEL =
  "bg-[radial-gradient(ellipse_at_50%_20%,#3a332c_0%,#24201c_55%,#171411_100%)] shadow-[inset_0_0_40px_rgba(0,0,0,0.7)]";

function Grain() {
  return (
    <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute inset-0 h-full w-full opacity-50">
      <filter id="m9eCork">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="7" stitchTiles="stitch" />
        <feColorMatrix type="matrix" values="0 0 0 0 0.1 0 0 0 0 0.07 0 0 0 0 0.05 0 0 0 0.9 -0.3" />
      </filter>
      <rect width="100%" height="100%" filter="url(#m9eCork)" />
    </svg>
  );
}

// ponytail: decorative strings use fixed % coordinates matching the grid above; retune if the layout changes.
function RedStrings() {
  const lines = [
    [12, 18, 88, 18], // timeline chain
    [16, 30, 33, 47], // timeline → centre card
    [22, 50, 32, 52], // Soma → centre card
    [22, 76, 32, 66], // Devan → centre card
    [40, 70, 41, 76], // centre card → Varda
    [54, 58, 60, 66], // centre card → methods
  ];
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
      {lines.map(([x1, y1, x2, y2]) => (
        <line key={`${x1}-${y1}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#8e1f2a" strokeWidth="2" vectorEffect="non-scaling-stroke" opacity="0.9" />
      ))}
    </svg>
  );
}

// `compact` = narrow boxes (claim/contradiction): smaller text, wider side padding so it clears the lotus icons.
function HeadingBar({ children, className, solved, compact }) {
  return (
    <div
      className={`relative flex items-center justify-center bg-[length:100%_100%] bg-no-repeat text-center ${compact ? "min-h-[2.6rem] px-6 py-1.5" : "min-h-[2.4rem] px-14 py-1"} ${className ?? ""}`}
      style={{ backgroundImage: `url(${headingBarImage})` }}
    >
      <h2 className={`m-0 min-w-0 text-center font-semibold leading-tight text-[#f0d9a6] [text-shadow:0_1px_2px_rgba(0,0,0,0.8)] ${compact ? "text-[clamp(0.5rem,0.68vw,0.8rem)] tracking-normal" : "text-[clamp(0.75rem,1.3vw,1.4rem)] tracking-wide"}`}>
        {children}
      </h2>
      {solved && <SolvedStamp />}
    </div>
  );
}

function ClueBox({ title, solved, compact, children }) {
  return (
    <div className="relative flex min-h-0 flex-col border border-[#8a6a3d] bg-[#e7d4a8] p-1.5 shadow-[0_5px_12px_rgba(0,0,0,0.5),inset_0_0_22px_rgba(120,72,15,0.4)]">
      <Pin className="-left-1.5 -top-1.5" />
      <Pin className="-right-1.5 -top-1.5" />
      <Pin className="-bottom-1.5 -left-1.5" />
      <Pin className="-bottom-1.5 -right-1.5" />
      <HeadingBar className="w-full" solved={solved} compact={compact}>{title}</HeadingBar>
      <div className="mt-1.5 min-h-0 flex-1">{children}</div>
    </div>
  );
}

function LocationNote({ row, tilt, className, showPhoto, ...slotProps }) {
  const suspectId = (SUSPECTS.find((s) => s.name === row.suspect) || {}).id;
  return (
    <div className={`relative flex min-h-0 flex-col ${tilt} ${className ?? ""}`}>
      <span className="relative z-10 mx-auto -mb-2 w-fit whitespace-nowrap border border-[#b8996a] bg-[#efe0bf] px-3 py-0.5 text-center text-[clamp(0.65rem,0.95vw,0.95rem)] font-semibold text-[#3a2512] shadow-[0_2px_4px_rgba(0,0,0,0.4)]">
        {row.suspect}&rsquo;s Location
      </span>
      <Slot label={`${row.suspect}'s location`} className="min-h-0 flex-1" {...slotProps} />
      {showPhoto && suspectId && SUSPECT_ART[suspectId] && (
        <img
          src={SUSPECT_ART[suspectId]}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="absolute -bottom-3 -right-3 z-20 h-16 w-16 rounded-md border-2 border-[#8a6a3d] object-cover shadow-[0_4px_10px_rgba(0,0,0,0.6)]"
        />
      )}
    </div>
  );
}

function Reveal({ text, className }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!text || !motionOK()) return undefined;
    const tween = gsap.fromTo(ref.current, { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(2.4)" });
    return () => tween.revert();
  }, [text]);
  if (!text) return null;
  return (
    <p ref={ref} className={`m-0 rounded-[2px] bg-[#241708] px-3 py-1 text-center text-[11px] font-bold tracking-[0.06em] text-[#f5dfae] shadow-[0_3px_8px_rgba(0,0,0,0.5)] ${className ?? ""}`}>
      {text}
    </p>
  );
}

function DeductionButton({ active, group, onClick, children }) {
  return (
    <button
      type="button"
      data-m9e-choice={group}
      onClick={onClick}
      className={`cursor-pointer rounded-sm border px-2 py-1 text-[11px] font-bold uppercase tracking-[0.06em] transition-[filter] hover:brightness-110 ${
        active ? "border-[#f0d49a] bg-[#f0d49a] text-[#241708]" : "border-[#8a6a3d] bg-[#e5d3a9] text-[#241708]"
      }`}
    >
      {children}
    </button>
  );
}

function PagerButton({ direction, label, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full border border-[#8a6a3d] bg-[#33220f] text-lg leading-none text-[#e3c684] transition hover:brightness-125 disabled:cursor-default disabled:opacity-30"
    >
      {direction === "prev" ? "‹" : "›"}
    </button>
  );
}

function TrayCard({ card, selected, onSelect }) {
  return (
    <button
      type="button"
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", card.id);
        event.dataTransfer.effectAllowed = "move";
      }}
      onClick={() => onSelect(card.id)}
      aria-pressed={selected}
      className={`block w-full cursor-grab rounded-[2px] border p-2 text-left shadow-[0_3px_7px_rgba(0,0,0,0.5),inset_0_0_14px_rgba(120,72,15,0.4)] transition-[filter] hover:brightness-110 active:cursor-grabbing ${
        selected
          ? "border-[#f5dfae] bg-[#efdcaa] text-[#241708] ring-2 ring-[#f0d49a]"
          : "border-[#8a6a3d] bg-[#e5d3a9] text-[#241708]"
      }`}
    >
      <span className="block text-sm font-bold leading-snug">{card.title}</span>
      <span className="mt-0.5 block font-serif text-[14px] leading-snug text-[#2e1f0e]">{card.body}</span>
    </button>
  );
}

function Pin({ className }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute z-10 ${className ?? ""}`}>
      <span className="block h-3 w-3 rounded-full bg-[radial-gradient(circle_at_35%_35%,#e8c27a,#7a5418)] shadow-[0_2px_3px_rgba(0,0,0,0.6)]" />
    </span>
  );
}

// `frozen` = section already solved: card stays visible but can't be dropped on or returned.
function Slot({ label, cardId, locked, frozen, bare, className, onDropCard, onClick, onReturn }) {
  const card = cardId ? CARDS[cardId] : null;
  const inert = locked || frozen;
  const contentRef = useRef(null);
  const mounted = useRef(false);
  useLayoutEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return undefined;
    }
    if (!cardId || !motionOK()) return undefined;
    const tween = gsap.fromTo(contentRef.current, { opacity: 0, scale: 0.82 }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2)" });
    return () => tween.revert();
  }, [cardId]);
  return (
    <div
      role="button"
      tabIndex={inert ? -1 : 0}
      aria-disabled={inert || undefined}
      aria-label={card ? `${label}: ${card.title}.${inert ? "" : " Activate to return to tray."}` : `${label}: ${locked ? "locked" : "empty"}`}
      onDragOver={(event) => {
        if (!inert) {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
        }
      }}
      onDrop={(event) => {
        if (inert) return;
        event.preventDefault();
        const id = event.dataTransfer.getData("text/plain");
        if (id && CARDS[id]) onDropCard(id);
      }}
      onClick={() => {
        if (inert) return;
        if (card) onReturn(card.id);
        else onClick();
      }}
      onKeyDown={(event) => {
        if (inert) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (card) onReturn(card.id);
          else onClick();
        }
      }}
      className={`relative overflow-hidden transition ${
        bare
          ? `rounded-[2px] border p-1.5 ${card ? "border-[#8a6a3d] bg-[#f1e3bd]" : "border-dashed border-[#8a6a3d] bg-[#eadbb2]/60 hover:bg-[#f1e3bd]"}`
          : // PaperBG.png: paper spans ~14-92% of height, pins sit at top-centre and left edge.
            "bg-[length:100%_100%] bg-no-repeat pb-[9%] pl-[10%] pr-[8%] pt-[15%] drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)] hover:brightness-105"
      } ${locked ? "cursor-not-allowed opacity-55" : frozen ? "cursor-default" : "cursor-pointer"} ${className ?? ""}`}
      style={bare ? undefined : { backgroundImage: `url(${paperImage})` }}
    >
      <div ref={contentRef} className={`h-full overflow-y-auto pr-0.5 ${SCROLL}`}>
        {card ? (
          <>
            <span className="block text-[13px] font-bold leading-tight text-[#1f1206]">{card.title}</span>
            <span className="mt-0.5 block font-serif text-[13px] leading-[1.3] text-[#2e1f0e]">{card.body}</span>
          </>
        ) : (
          <span className="block text-[11px] italic text-[#8a6a3d]">{locked ? "Locked" : "Drop a card here"}</span>
        )}
      </div>
    </div>
  );
}

function SolvedStamp() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!motionOK()) return undefined;
    const tween = gsap.fromTo(ref.current, { opacity: 0, scale: 2.6 }, { opacity: 1, scale: 1, duration: 0.35, ease: "power4.in" });
    return () => tween.revert();
  }, []);
  return (
    <span ref={ref} className="absolute -bottom-2 right-[6%] rotate-[-4deg] rounded-sm bg-[#4b7a3d] px-1.5 text-[9px] font-bold uppercase text-white shadow">
      Solved
    </span>
  );
}

function LampIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="currentColor">
      <path d="M12 2c1.6 2.2 2.4 3.8 2.4 5a2.4 2.4 0 0 1-4.8 0c0-1.2.8-2.8 2.4-5z" />
      <path d="M3 12h18c0 3.9-4 7-9 7s-9-3.1-9-7z" />
      <rect x="9" y="19.5" width="6" height="2" rx="1" />
    </svg>
  );
}

// Hint popup in three modes: "offer" (spend one of the three hints on the current
// stage), "view" (read one hint) and "scroll" (every hint taken so far).
function HintModal({ modal, currentStage, hintsLeft, hintsTaken, onTake, onView, onScroll, onClose }) {
  const panelRef = useRef(null);
  const animKey = modal.mode === "view" ? `view-${modal.stage}` : modal.mode;

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useLayoutEffect(() => {
    if (!motionOK()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(panelRef.current, { opacity: 0, y: 16, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "back.out(1.8)" });
      gsap.from("[data-hint-word]", { opacity: 0, y: 6, filter: "blur(3px)", duration: 0.4, stagger: 0.025, ease: "power2.out", delay: 0.15 });
      gsap.from("[data-hint-entry]", { opacity: 0, x: -12, duration: 0.35, stagger: 0.08, ease: "power2.out", delay: 0.1 });
    }, panelRef);
    return () => ctx.revert();
  }, [animKey]);

  const stageTitle = currentStage ? HINTS[currentStage].title : null;
  const button =
    "cursor-pointer border-2 px-4 py-2 text-xs font-bold uppercase tracking-[0.15em] transition-[filter] hover:brightness-125";
  const primary = `${button} border-[#d9b96a] bg-[#33220f] text-[#f0d49a]`;
  const secondary = `${button} border-[#8a6a3d] bg-[#171411] text-[#e3c684]`;

  let eyebrow;
  let title;
  let body;
  let actions;

  if (modal.mode === "offer") {
    eyebrow = "Temple Guard's counsel";
    title = "Ask for a hint?";
    body = (
      <p className="m-0 font-serif text-[15px] leading-snug text-[#eed9ab]">
        The Guard can point your reasoning for the <strong className="text-[#f0d49a]">{stageTitle}</strong> section. He will
        not hand you the answer, and each hint lowers your score. You have{" "}
        <strong className="text-[#f0d49a]">{hintsLeft}</strong> of {MAX_HINTS} hints left, and each one stays in your
        hint scroll to reread later.
      </p>
    );
    actions = (
      <>
        <button type="button" onClick={onTake} className={primary}>Take the hint</button>
        <button type="button" onClick={onClose} className={secondary}>Not yet</button>
      </>
    );
  } else if (modal.mode === "view") {
    const hint = HINTS[modal.stage];
    eyebrow = `Hint · ${hint.title}`;
    title = "The Guard whispers";
    body = (
      <p className="m-0 font-serif text-[16px] italic leading-relaxed text-[#eed9ab]">
        {hint.text.split(" ").map((word, index) => (
          <span key={index}>
            <span data-hint-word className="inline-block">{word}</span>{" "}
          </span>
        ))}
      </p>
    );
    actions = (
      <>
        <button type="button" onClick={onClose} className={primary}>Back to the board</button>
        {hintsTaken.length > 1 && (
          <button type="button" onClick={onScroll} className={secondary}>Hint scroll</button>
        )}
      </>
    );
  } else {
    const outOfHints = currentStage && !hintsTaken.includes(currentStage) && hintsLeft === 0;
    eyebrow = `${hintsLeft} of ${MAX_HINTS} hints left`;
    title = "Hint scroll";
    body = (
      <>
        {outOfHints && (
          <p className="m-0 mb-3 border border-[#8e1f2a]/60 bg-[#2a1210]/60 px-3 py-2 font-serif text-sm text-[#e8b4a6]">
            No hints remain for the {stageTitle} section. Trust the evidence.
          </p>
        )}
        {hintsTaken.length === 0 ? (
          <p className="m-0 font-serif text-[15px] text-[#cbb58a]">No hints taken yet.</p>
        ) : (
          <ol className="m-0 list-none space-y-2 p-0">
            {hintsTaken.map((stage, index) => (
              <li key={stage} data-hint-entry>
                <button
                  type="button"
                  onClick={() => onView(stage)}
                  className="w-full cursor-pointer border border-[#8a6a3d] bg-[#e5d3a9] p-3 text-left text-[#241708] shadow-[0_3px_7px_rgba(0,0,0,0.5),inset_0_0_14px_rgba(120,72,15,0.4)] transition-[filter] hover:brightness-110"
                >
                  <span className="block text-xs font-bold uppercase tracking-[0.15em] text-[#6b4c2a]">
                    Hint {index + 1} · {HINTS[stage].title}
                  </span>
                  <span className="mt-1 block font-serif text-sm leading-snug">{HINTS[stage].text}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </>
    );
    actions = (
      <button type="button" onClick={onClose} className={primary}>Back to the board</button>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="m9e-hint-title"
      onClick={onClose}
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4"
    >
      <div
        ref={panelRef}
        onClick={(event) => event.stopPropagation()}
        className={`relative w-[min(34rem,calc(100vw-2rem))] border-2 border-[#8a6a3d] p-6 shadow-[0_16px_48px_rgba(0,0,0,0.8),inset_0_0_0_1px_rgba(240,212,154,0.15)] ${DARK_PANEL}`}
      >
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-[#b98d4e] bg-[radial-gradient(circle_at_35%_35%,#5a4330,#2a1c12)] text-[#f0d49a] shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
            <LampIcon />
          </span>
          <div>
            <p className="m-0 text-xs font-bold uppercase tracking-[0.2em] text-[#e3c684]">{eyebrow}</p>
            <h2 id="m9e-hint-title" className="m-0 font-serif text-2xl font-bold text-[#f0d49a]">{title}</h2>
          </div>
        </div>
        <div className={`mt-4 max-h-[55vh] overflow-y-auto pr-1 ${SCROLL}`}>{body}</div>
        <div className="mt-5 flex flex-wrap gap-2">{actions}</div>
      </div>
    </div>
  );
}
