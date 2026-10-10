import { useEffect, useMemo, useRef, useState } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";
import { M9E_ASSETS } from "./minigameAssets.js";
import somaImg from "../assets/M9E/MG_9f_soma.png";
import vardaImg from "../assets/M9E/MG_9f_varda.png";
import devanImg from "../assets/M9E/MG_9f_devan.png";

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

const emptyPlacements = () => ({
  timeline: [null, null, null, null],
  locations: { Soma: null, Varda: null, Devan: null },
  contradiction: [null, null],
  method: [null, null],
});

// MG9E rules: timerSeconds 0 (no limit), maxLives null, maxHints 0,
// allowSkip true, trackResets true — retries sync via /retry-reset,
// elapsed time derives from backend startedAt so reloads stay consistent.
const STORAGE_KEY = "m9e_relic_session";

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
  // Intro shows only on first visit: backend session (startedAt) or a saved
  // local board means the player already began — skip the briefing on reload.
  const [showIntro, setShowIntro] = useState(() => !loadLocalSession());
  // Elapsed count-up (no countdown: MG9E timerSeconds is 0). Anchored to the
  // backend startedAt so reloads resume the same value with zero extra hits.
  const [elapsed, setElapsed] = useState(0);
  const sessionInitRef = useRef(false);
  const completeSentRef = useRef(false);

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
    }
    if (session?.startedAt) {
      setElapsed(
        Math.max(0, Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000)),
      );
    }
    const saved = loadLocalSession();
    if (saved && session?.startedAt) setShowIntro(false);
  }, [session]);

  // Local count-up timer; resumes from startedAt after reload.
  useEffect(() => {
    if (solved || skipped) return undefined;
    const interval = window.setInterval(() => setElapsed((n) => n + 1), 1000);
    return () => window.clearInterval(interval);
  }, [solved, skipped]);

  // Persist frontend board state so reloads restore placements/retries.
  useEffect(() => {
    if (solved || skipped) return;
    saveLocalSession({ placements, trayOrder, wrongAttempts, culprit, culpritLocked });
  }, [placements, trayOrder, wrongAttempts, culprit, culpritLocked, solved, skipped]);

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

  const outcome = skipped
    ? { skipped: true, retries: wrongAttempts, hintsUsed: 0, timeTakenSeconds: elapsed }
    : solved
    ? {
        won: true,
        retries: wrongAttempts,
        hintsUsed: 0,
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
    : null;

  useMinigameOutcome(outcome, onComplete);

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
    if (solved || !culpritLocked) return;
    if (id === "HIDDEN_PASSAGE") {
      setEntryMethod(id);
      clearLocalSession();
      try {
        await api.post("/minigames/complete", {
          minigameId,
          won: true,
          retries: wrongAttempts,
          hintsUsed: 0,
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
    if (solved || skipped) return;
    clearLocalSession();
    try {
      await api.post("/minigames/skip", { minigameId });
    } catch {
      // Ignore storage errors
    }
    setSkipped(true);
  };

  const dismissIntro = () => {
    setShowIntro(false);
    saveLocalSession({ placements, trayOrder, wrongAttempts, culprit, culpritLocked });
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
    <main className={`relative flex h-screen overflow-auto bg-[#1d130b] font-cinzel text-[#f0e2c4] ${SCROLL}`}>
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

      {/* Board: the frame PNG sits on top; panel offsets are measured from its 721x346 interior. */}
      <div className="relative m-auto aspect-[721/346] w-[min(96vw,calc(90vh*2.0838))] min-w-[1080px] shrink-0">
        {/* Controls: top right */}
        <div className="absolute right-[0.5%] top-[4%] z-20 flex flex-col items-end gap-1.5">
          <div
            aria-live="polite"
            aria-label={`Elapsed time: ${elapsed} seconds`}
            className="flex items-center gap-2.5 border-2 border-[#8a6a3d] bg-[#171411] px-4 py-2 shadow-[0_6px_16px_rgba(0,0,0,0.6),inset_0_0_0_1px_rgba(240,212,154,0.15)]"
          >
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e3c684]">Time</span>
            <span className="font-serif text-3xl font-bold leading-none text-[#f0d49a]">{`${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`}</span>
          </div>
          <div
            aria-live="polite"
            aria-label={`Wrong attempts: ${wrongAttempts}`}
            className="flex items-center gap-2.5 border-2 border-[#8a6a3d] bg-[#171411] px-4 py-2 shadow-[0_6px_16px_rgba(0,0,0,0.6),inset_0_0_0_1px_rgba(240,212,154,0.15)]"
          >
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e3c684]">Wrong</span>
            <span className="font-serif text-3xl font-bold leading-none text-[#f0d49a]">{wrongAttempts}</span>
          </div>
          <button
            onClick={handleSkip}
            className="border-2 border-[#8a6a3d] bg-[#2a1c12] px-3 py-1 font-serif text-xs font-bold uppercase tracking-wider text-[#e3c684] shadow-[0_4px_10px_rgba(0,0,0,0.6)] transition hover:bg-[#3d2a1b] active:scale-95"
          >
            ⏭ Skip
          </button>
        </div>
        {/* ------------------------- Suspects (top left) ------------------------- */}
        <section aria-label="Suspects" className={`absolute left-[2.64%] top-[4%] flex h-[38.73%] w-[32.6%] flex-col px-[4%] pb-2 pt-[2%] ${DARK_PANEL}`}>
          <HeadingBar className="mx-auto w-[72%]">Suspects</HeadingBar>
          <div className="mt-3 flex min-h-0 flex-1 items-center gap-2">
            <PagerButton direction="prev" label="Previous suspect" onClick={() => setSuspectIdx((i) => (i + SUSPECTS.length - 1) % SUSPECTS.length)} />
            <article key={suspect.id} className={`h-full min-h-0 flex-1 overflow-y-auto pr-1 text-center ${SCROLL}`}>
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
        <section aria-label="Evidence tray" className={`absolute left-[2.64%] top-[45.66%] flex h-[48.84%] w-[34.1%] flex-col px-[4%] pb-3 pt-[3%] ${DARK_PANEL}`}>
          <div className="flex items-center gap-2">
            <PagerButton direction="prev" label="Previous evidence section" onClick={() => setActiveCat((i) => (i + EVIDENCE_CATS.length - 1) % EVIDENCE_CATS.length)} />
            <HeadingBar className="flex-1">{EVIDENCE_CATS[activeCat].title}</HeadingBar>
            <PagerButton direction="next" label="Next evidence section" onClick={() => setActiveCat((i) => (i + 1) % EVIDENCE_CATS.length)} />
          </div>
          <div key={EVIDENCE_CATS[activeCat].key} className={`mt-2 grid min-h-0 flex-1 grid-cols-2 content-start gap-2 overflow-y-auto pb-1 pr-1 ${SCROLL}`}>
            {activeCards.map((card) => (
              <TrayCard key={card.id} card={card} selected={selectedId === card.id} onSelect={handleSelect} />
            ))}
            {activeCards.length === 0 && (
              <p className="col-span-2 rounded border border-dashed border-[#6b4c2a] p-2.5 text-center text-sm text-[#a9854f]">All placed.</p>
            )}
          </div>
        </section>

        {/* ---------------------- Investigation board (right) ---------------------- */}
        <section aria-label="Investigation board" className="absolute left-[37.73%] top-[5.49%] flex h-[89%] w-[60.19%] flex-col overflow-hidden bg-[#3d3027] px-[3%] pb-[2.5%] pt-[2%] text-[#241708] shadow-[inset_0_0_60px_rgba(0,0,0,0.55)]">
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
              <section aria-label="Final accusation" className="relative min-h-0 border-[5px] border-[#e6d3a6] bg-[radial-gradient(ellipse_at_center,#5a4330,#2a1c12)] p-2 text-[#f0e2c4] shadow-[0_6px_14px_rgba(0,0,0,0.6)]">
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
                          <DeductionButton key={name} active={culprit === name} onClick={() => handleAccuse(name)}>
                            {name}
                          </DeductionButton>
                        ))}
                      </div>
                      {culpritLocked && (
                        <>
                          <p className="m-0 mt-2 text-[11px] font-bold">HOW DID HE ENTER?</p>
                          <div className="mt-1 flex flex-wrap justify-center gap-1">
                            {METHOD_OPTIONS.map((option) => (
                              <DeductionButton key={option.id} onClick={() => handleMethod(option.id)}>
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
        <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-[#b98d4e] bg-[radial-gradient(circle_at_35%_35%,#5a4330,#2a1c12)] text-lg font-bold text-[#f0d49a] shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
          G
        </span>
        <div className="min-w-0">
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
              <li>Examine the suspects, timeline, locations, evidence, and method clues provided.</li>
              <li>
                Arrange the relevant cards in the four investigation sections:
                <ul className="m-0 mt-1.5 list-disc space-y-1.5 pl-5 marker:text-[#8a6a3d]">
                  <li><strong>Timeline</strong> — place the events in the correct order.</li>
                  <li><strong>Who Was Where?</strong> — match each suspect to their location.</li>
                  <li><strong>Find the Contradiction</strong> — identify the suspect whose statement conflicts with the evidence.</li>
                  <li><strong>How Was It Done?</strong> — determine how the relic could have been stolen.</li>
                </ul>
              </li>
              <li>Not every card is required. Some cards are distractions or red herrings.</li>
              <li>Use the evidence carefully to uncover the truth behind the missing relic.</li>
              <li>Once all four sections are correctly completed, identify the culprit and how they entered the sanctum.</li>
              <li>Every wrong attempt is counted — there is no timer, so reason carefully to keep the count low.</li>
              <li>Drag a card onto a slot, or tap a card and then tap a slot. Tap a placed card to send it back to the tray.</li>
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
        <button
          type="button"
          onClick={() => setShowIntro(true)}
          aria-label="Show instructions"
          className="fixed right-4 top-4 z-40 cursor-pointer border-2 border-[#8a6a3d] bg-[#171411] px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#e3c684] shadow-[0_12px_32px_rgba(0,0,0,0.7)] transition hover:brightness-125"
        >
          Instructions
        </button>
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
      {solved && (
        <span className="absolute -bottom-2 right-[6%] rotate-[-4deg] rounded-sm bg-[#4b7a3d] px-1.5 text-[9px] font-bold uppercase text-white shadow">Solved</span>
      )}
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
  if (!text) return null;
  return (
    <p className={`m-0 rounded-[2px] bg-[#241708] px-3 py-1 text-center text-[11px] font-bold tracking-[0.06em] text-[#f5dfae] shadow-[0_3px_8px_rgba(0,0,0,0.5)] ${className ?? ""}`}>
      {text}
    </p>
  );
}

function DeductionButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`cursor-pointer rounded-sm border px-2 py-1 text-[11px] font-bold uppercase tracking-[0.06em] transition hover:brightness-110 ${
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
      className={`block w-full cursor-grab rounded-[2px] border p-2 text-left shadow-[0_3px_7px_rgba(0,0,0,0.5),inset_0_0_14px_rgba(120,72,15,0.4)] transition hover:brightness-110 active:cursor-grabbing ${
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
      <div className={`h-full overflow-y-auto pr-0.5 ${SCROLL}`}>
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
