import { useEffect, useMemo, useRef, useState } from "react";
import backgroundImage from "../assets/M9e/Background.png";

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
  L4: { id: "L4", category: "location", title: "Shrine Attendant", body: "\u201CDevan remained at the eastern shrine when the seventh bell rang.\u201D" },
  L5: { id: "L5", category: "location", title: "Potter's Testimony", body: "\u201CI noticed Varda near the temple earlier that afternoon.\u201D" },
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
const EVIDENCE_CATS = [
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

export default function M9E({ onComplete }) {
  const [placements, setPlacements] = useState(emptyPlacements);
  // Shuffled on mount so cards never appear in solution order (T1→T2…, L1→L2…).
  // Reshuffling only reorders unplaced cards via trayByCat.
  const [trayOrder, setTrayOrder] = useState(() => shuffleIds(TRAY_IDS));
  const [selectedId, setSelectedId] = useState(null);
  const [suspectIdx, setSuspectIdx] = useState(0);
  const [activeCat, setActiveCat] = useState(0);
  const [guard, setGuard] = useState(
    "Start with the timeline. Drag each card onto its slot, or tap a card then tap a slot.",
  );
  const [culprit, setCulprit] = useState(null);
  const [culpritLocked, setCulpritLocked] = useState(false);
  const [entryMethod, setEntryMethod] = useState(null);
  const [solved, setSolved] = useState(false);
  const reportedRef = useRef(false);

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
  // Compact one-line summaries of solved sections (placed card titles).
  const titleOf = (id) => (id && CARDS[id] ? CARDS[id].title : "—");
  const summaries = {
    timeline: placements.timeline.map(titleOf).join(" → "),
    locations: LOCATION_ROWS.map((row) => `${row.suspect} → ${titleOf(placements.locations[row.suspect])}`),
    contradiction: placements.contradiction.map(titleOf).join(" → "),
    method: placements.method.map(titleOf).join(" + "),
  };

  useEffect(() => {
    if (solved && !reportedRef.current) {
      reportedRef.current = true;
      onComplete?.({
        game: "M9E",
        culprit,
        entryMethod,
        placements: {
          timeline: [...placements.timeline],
          locations: { ...placements.locations },
          contradiction: [...placements.contradiction],
          method: [...placements.method],
        },
      });
    }
  }, [solved, culprit, entryMethod, placements, onComplete]);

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

  const shuffleTray = () => {
    if (solved) return;
    setTrayOrder((prev) => shuffleIds(prev));
    setSelectedId(null);
    setGuard("The evidence is shuffled. Look closer — order will not help you now.");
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
      setGuard(`${name}? The evidence refuses to fit. Reconsider: whose alibi broke?`);
    }
  };

  const handleMethod = (id) => {
    if (solved || !culpritLocked) return;
    if (id === "HIDDEN_PASSAGE") {
      setEntryMethod(id);
      setSolved(true);
      setGuard("Case solved. The Guard clasps your shoulder. The Acharya lead is revealed.");
    } else {
      setGuard("No. The sanctum was sealed and unforced. Think: what path needs no key?");
    }
  };

  const activeCards = trayByCat[EVIDENCE_CATS[activeCat].key];

  return (
    <main className="relative flex h-screen flex-col overflow-hidden bg-[#1d130b] px-4 py-3 font-cinzel text-[#f0e2c4] md:px-6">
      <img
        src={backgroundImage}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div className="relative mx-auto min-h-0 w-full max-w-[90rem] flex-1">
        {/* Wooden frame rails: flat dark base + real turbulence grain, so the
            texture never stretches. Top/bottom rails run full width, stiles sit between. */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-3 overflow-hidden rounded-t-md bg-[#2b1a0e] shadow-[inset_0_-3px_5px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,220,150,0.12)]">
          <WoodGrain />
        </div>
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3 overflow-hidden rounded-b-md bg-[#2b1a0e] shadow-[inset_0_3px_5px_rgba(0,0,0,0.65),inset_0_-1px_1px_rgba(255,220,150,0.12)]">
          <WoodGrain />
        </div>
        <div aria-hidden="true" className="absolute bottom-3 left-0 top-3 w-3 overflow-hidden bg-[#2b1a0e] shadow-[inset_-3px_0_5px_rgba(0,0,0,0.65),inset_1px_0_1px_rgba(255,220,150,0.12)]">
          <WoodGrain vertical />
        </div>
        <div aria-hidden="true" className="absolute bottom-3 right-0 top-3 w-3 overflow-hidden bg-[#2b1a0e] shadow-[inset_3px_0_5px_rgba(0,0,0,0.65),inset_-1px_0_1px_rgba(255,220,150,0.12)]">
          <WoodGrain vertical />
        </div>
        <div className="absolute inset-3 grid min-h-0 grid-cols-1 gap-0 rounded-[2px] ring-1 ring-[#8a6a3d]/60 lg:grid-cols-[420px_22px_1fr]">
          {/* ------------------------- Evidence tray ------------------------- */}
          <section aria-label="Evidence tray" className="flex min-h-0 flex-col rounded-md border border-[#6b4c2a] bg-[#241708] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="m-0 text-xl text-[#f0d49a]">Evidence Tray</h2>
              <button
                type="button"
                onClick={shuffleTray}
                title="Shuffle the remaining evidence cards"
                className="cursor-pointer rounded-full border border-[#8a6a3d] bg-[#33220f] px-3 py-1 text-xs font-bold uppercase tracking-[0.15em] text-[#e3c684] transition hover:brightness-125"
              >
                Shuffle
              </button>
            </div>

            <p className="mb-1 mt-2 text-sm leading-relaxed text-[#a9854f]">
              Drag a card onto a board slot, or tap a card then tap a slot.
              Tap a placed card to return it.
            </p>

            <div className="mb-1 mt-3 flex items-center justify-between">
              <h3 className="m-0 text-xs uppercase tracking-[0.2em] text-[#b98d4e]">Suspects</h3>
              <div className="flex items-center gap-1.5">
                <PagerButton direction="prev" label="Previous suspect" onClick={() => setSuspectIdx((i) => (i + SUSPECTS.length - 1) % SUSPECTS.length)} />
                <span className="min-w-[3ch] text-center text-xs text-[#a9854f]">{suspectIdx + 1}/{SUSPECTS.length}</span>
                <PagerButton direction="next" label="Next suspect" onClick={() => setSuspectIdx((i) => (i + 1) % SUSPECTS.length)} />
              </div>
            </div>
            {(() => {
              const suspect = SUSPECTS[suspectIdx];
              return (
                <article key={suspect.id} className="rounded border border-[#8a6a3d] bg-[#e5d3a9] p-4 text-[#241708]">
                  <p className="m-0 text-base font-bold">
                    {suspect.name} <span className="font-normal text-[#6b4c2a]">· {suspect.role}</span>
                  </p>
                  <blockquote className="m-1.5 border-l-2 border-[#8a6a3d] pl-2 text-sm italic leading-relaxed">
                    {suspect.statement}
                  </blockquote>
                  <p className="m-0 text-sm">Claims: {suspect.claimedLocation}</p>
                </article>
              );
            })()}

            <div className="min-h-0 flex-1 overflow-y-auto pb-1">
              <div className="sticky top-0 z-10 mt-3 flex items-center justify-between gap-2 rounded border border-[#6b4c2a] bg-[#1c1107] px-1 py-1">
                <PagerButton direction="prev" label="Previous evidence section" onClick={() => setActiveCat((i) => (i + EVIDENCE_CATS.length - 1) % EVIDENCE_CATS.length)} />
                <div className="text-center">
                  <h4 className="m-0 text-sm font-bold uppercase tracking-[0.2em] text-[#f0d49a]">
                    {EVIDENCE_CATS[activeCat].title}
                  </h4>
                  <p className="m-0 text-[11px] text-[#a9854f]">
                    Section {activeCat + 1} of {EVIDENCE_CATS.length} : {trayByCat[EVIDENCE_CATS[activeCat].key].length} left
                  </p>
                </div>
                <PagerButton direction="next" label="Next evidence section" onClick={() => setActiveCat((i) => (i + 1) % EVIDENCE_CATS.length)} />
              </div>
              {(() => {
                const { key } = EVIDENCE_CATS[activeCat];
                return (
                  <div key={key} className="mt-2 space-y-1.5">
                    {activeCards.map((card) => (
                      <TrayCard
                        key={card.id}
                        card={card}
                        selected={selectedId === card.id}
                        onSelect={handleSelect}
                      />
                    ))}
                    {activeCards.length === 0 && (
                      <p className="rounded border border-dashed border-[#6b4c2a] p-2.5 text-center text-xs text-[#a9854f]">
                        All placed.
                      </p>
                    )}
                  </div>
                );
              })()}
            </div>
          </section>

          {/* -------------- Wooden divider between tray and board -------------- */}
          <div aria-hidden="true" className="relative hidden min-h-0 overflow-hidden border-x border-[#8a6a3d]/60 bg-[#241708] shadow-[0_0_12px_rgba(0,0,0,0.6)] lg:block">
            <WoodGrain vertical />
          </div>

          {/* ---------------------- Investigation board ---------------------- */}
            <section aria-label="Investigation board" className="relative min-h-0 overflow-y-auto rounded-sm border-[10px] border-[#4a2f18] bg-[#6d4a2c] bg-[repeating-linear-gradient(45deg,rgba(0,0,0,0.10)_0_2px,transparent_2px_7px)] p-4 text-[#241708] shadow-[0_10px_30px_rgba(0,0,0,0.6),inset_0_0_40px_rgba(0,0,0,0.35)] md:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <span className="absolute left-[8%] top-[16%] h-[220px] w-[220px] rounded-full border-[10px] border-[#3d2410]/25" />
              <span className="absolute bottom-[6%] right-[5%] h-[150px] w-[150px] rounded-full border-[7px] border-[#3d2410]/20" />
              <span className="absolute left-[12%] top-[6%] h-0.5 w-[70%] rotate-[7deg] bg-[#8e1f1f]/50" />
              <span className="absolute left-[6%] top-[38%] h-0.5 w-[80%] rotate-[-5deg] bg-[#8e1f1f]/40" />
              <span className="absolute bottom-[24%] left-[20%] h-0.5 w-[60%] rotate-[3deg] bg-[#8e1f1f]/40" />
            </div>
            <div className="relative mx-auto w-fit rotate-[-1.2deg] bg-[#e2c184] px-8 py-1.5 shadow-[0_4px_10px_rgba(0,0,0,0.5),inset_0_0_14px_rgba(120,72,15,0.5)]">
              <Pin className="-left-2 -top-1.5" />
              <Pin className="-right-2 -top-1.5" />
              <h2 className="m-0 text-center text-xl font-bold tracking-[0.18em]">INVESTIGATION BOARD</h2>
            </div>

            <BoardSection
              index="1"
              title="Timeline"
              complete={status.timelineComplete}
              locked={!unlocked.timeline}
              summary={summaries.timeline}
              reveal={status.timelineComplete ? "Evening Rites → Sanctum Sealed → Seventh Bell → Varda reaches Market" : null}
            >
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                {TIMELINE_EXPECTED.map((expected, slot) => (
                  <Slot
                    key={slot}
                    label={`Slot ${slot + 1}`}
                    cardId={placements.timeline[slot]}
                    locked={!unlocked.timeline}
                    tilt={NOTE_TILTS[slot % NOTE_TILTS.length]}
                    onDropCard={(cardId) => placeCard(cardId, "timeline", slot)}
                    onClick={() => handleSlotClick("timeline", slot)}
                    onReturn={returnToTray}
                  />
                ))}
              </div>
            </BoardSection>

            <div className="grid grid-cols-1 gap-x-4 md:grid-cols-2">
            <BoardSection
              index="2"
              title="Who Was Where?"
              complete={status.locationsComplete}
              locked={!unlocked.locations}
              summary={summaries.locations}
            >
              <div className="space-y-2">
                {LOCATION_ROWS.map((row, rowIdx) => (
                  <div key={row.suspect} className="grid grid-cols-[90px_1fr] items-center gap-2">
                    <span className="rotate-[-2deg] bg-[#e2c184] px-1 py-0.5 text-center text-sm font-bold uppercase tracking-wide shadow-[0_2px_5px_rgba(0,0,0,0.4),inset_0_0_10px_rgba(120,72,15,0.45)]">{row.suspect} →</span>
                    <Slot
                      label={`${row.suspect}'s location`}
                      cardId={placements.locations[row.suspect]}
                      locked={!unlocked.locations}
                      tilt={NOTE_TILTS[rowIdx % NOTE_TILTS.length]}
                      onDropCard={(cardId) => placeCard(cardId, "locations", row.suspect)}
                      onClick={() => handleSlotClick("locations", row.suspect)}
                      onReturn={returnToTray}
                    />
                  </div>
                ))}
              </div>
            </BoardSection>

            <div className="min-w-0">
            <BoardSection
              index="3"
              title="Find the Contradiction"
              complete={status.contradictionComplete}
              locked={!unlocked.contradiction}
              summary={summaries.contradiction}
              reveal={status.contradictionComplete ? "ALIBI CONTRADICTION: VARDA" : null}
            >
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {CONTRA_EXPECTED.map((expected, slot) => (
                  <Slot
                    key={slot}
                    label={slot === 0 ? "Suspect's claim" : "Contradicting evidence"}
                    cardId={placements.contradiction[slot]}
                    locked={!unlocked.contradiction}
                    tilt={NOTE_TILTS[slot % NOTE_TILTS.length]}
                    onDropCard={(cardId) => placeCard(cardId, "contradiction", slot)}
                    onClick={() => handleSlotClick("contradiction", slot)}
                    onReturn={returnToTray}
                  />
                ))}
              </div>
            </BoardSection>

            <BoardSection
              index="4"
              title="How Was It Done?"
              complete={status.methodComplete}
              locked={!unlocked.method}
              summary={summaries.method}
              reveal={status.methodComplete ? "THE THIEF DID NOT NEED THE KEY" : null}
            >
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {METHOD_EXPECTED.map((expected, slot) => (
                  <Slot
                    key={slot}
                    label={`Method clue ${slot + 1}`}
                    cardId={placements.method[slot]}
                    locked={!unlocked.method}
                    tilt={NOTE_TILTS[(slot + 2) % NOTE_TILTS.length]}
                    onDropCard={(cardId) => placeCard(cardId, "method", slot)}
                    onClick={() => handleSlotClick("method", slot)}
                    onReturn={returnToTray}
                  />
                ))}
              </div>
            </BoardSection>
            </div>
            </div>

            {/* ---------------------- Final accusation ---------------------- */}
            <section aria-label="Final accusation" className="relative mt-6 rotate-[0.4deg] rounded-[2px] border-2 border-[#4b3b27] bg-[#e3c88f] p-4 pt-5 shadow-[0_5px_12px_rgba(0,0,0,0.45),inset_0_0_22px_rgba(120,72,15,0.4)]">
              <Pin className="-top-1.5 left-10" />
              <Pin className="-top-1.5 right-10" />
              <h3 className="m-0 text-center font-cinzel text-lg font-bold tracking-[0.15em]">FINAL DEDUCTION</h3>
              {!accusationUnlocked && (
                <p className="m-2 text-center text-sm text-[#6b4c2a]">
                  Complete all four sections to unlock the accusation.
                </p>
              )}
              {accusationUnlocked && !solved && (
                <>
                  <p className="mb-2 mt-3 text-center text-sm font-bold">WHO STOLE THE RELIC?</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {CULPRIT_OPTIONS.map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => handleAccuse(name)}
                        className={`cursor-pointer rounded border-2 px-5 py-2 text-sm font-bold uppercase tracking-[0.1em] transition hover:brightness-110 ${
                          culprit === name
                            ? "border-[#241708] bg-[#241708] text-[#f5dfae]"
                            : "border-[#4b3b27] bg-[#e5d3a9] text-[#241708]"
                        }`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                  {culpritLocked && (
                    <>
                      <p className="mb-2 mt-4 text-center text-sm font-bold">HOW DID HE ENTER?</p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {METHOD_OPTIONS.map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => handleMethod(option.id)}
                            className="cursor-pointer rounded border-2 border-[#4b3b27] bg-[#e5d3a9] px-5 py-2 text-sm font-bold uppercase tracking-[0.1em] text-[#241708] transition hover:brightness-110"
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
              {solved && (
                <div className="mt-2 rounded border border-[#4b7a3d] bg-[#dfe0b6] p-4 text-center shadow-[inset_0_0_18px_rgba(120,72,15,0.35)]">
                  <p className="m-0 text-lg font-bold tracking-[0.1em]">CASE SOLVED</p>
                  <p className="m-1 text-sm">CULPRIT → VARDA · ENTRY → HIDDEN PASSAGE</p>
                  <p className="m-1 text-sm italic">
                    Case solved → Guard trusts Player → Acharya lead is revealed.
                  </p>
                </div>
              )}
            </section>
          </section>
        </div>
      </div>
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-4 right-4 z-40 flex w-[min(22rem,calc(100vw-2rem))] items-start gap-3 rounded-xl border border-[#6b4c2a] bg-[#2b1c10]/95 p-4 shadow-[0_12px_32px_rgba(0,0,0,.65)] backdrop-blur-sm"
      >
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#8a6a3d] bg-[#33220f] text-base font-bold text-[#e3c684]">
          G
        </span>
        <div className="min-w-0">
          <p className="m-0 text-[11px] font-bold uppercase tracking-[0.2em] text-[#e3c684]">Guard</p>
          <p className="m-0 mt-1 text-base leading-snug text-[#eed9ab]">{guard}</p>
        </div>
      </div>
    </main>
  );
}

function WoodGrain({ vertical, className }) {
  const id = vertical ? "m9eWoodV" : "m9eWoodH";
  return (
    <svg aria-hidden="true" focusable="false" className={`pointer-events-none absolute inset-0 h-full w-full opacity-60 ${className ?? ""}`}>
      <filter id={id} x="0%" y="0%" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency={vertical ? "0.16 0.012" : "0.012 0.16"} numOctaves="4" seed="11" stitchTiles="stitch" result="noise" />
        <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.12 0 0 0 0 0.06 0 0 0 0 0.02 0.9 0.9 0.9 0 -0.5" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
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
      className={`block w-full cursor-grab rounded border p-2 pt-2 text-left transition hover:brightness-110 active:cursor-grabbing ${
        selected
          ? "border-[#f5dfae] bg-[#e8cf96] text-[#241708] shadow-[0_0_0_2px_#f5dfae]"
          : "border-[#8a6a3d] bg-[#d9c48f] text-[#241708]"
      }`}
    >
      <span className="block text-sm font-bold leading-snug">{card.title}</span>
      <span className="block text-xs leading-snug">{card.body}</span>
    </button>
  );
}

function Pin({ className }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute ${className ?? ""}`}>
      <span className="block h-3.5 w-3.5 rounded-full bg-[#8f6b1d] shadow-[0_2px_3px_rgba(0,0,0,0.6)]">
        <span className="ml-[3px] mt-[3px] block h-1 w-1 rounded-full bg-[#d9b96a]" />
      </span>
    </span>
  );
}

const SECTION_TILTS = {
  1: "-rotate-[0.6deg]",
  2: "rotate-[0.5deg]",
  3: "-rotate-[0.4deg]",
  4: "rotate-[0.6deg]",
};

const NOTE_TILTS = ["-rotate-[1.1deg]", "rotate-[0.9deg]", "-rotate-[0.7deg]", "rotate-[1.2deg]"];

function BoardSection({ index, title, complete, locked, summary, reveal, children }) {
  return (
    <section
      aria-label={`Section ${index}: ${title}`}
      className={`relative mt-5 rounded-[2px] border p-4 pt-5 shadow-[0_5px_12px_rgba(0,0,0,0.45),inset_0_0_22px_rgba(120,72,15,0.4)] ${SECTION_TILTS[index] ?? ""} ${complete ? "border-[#4b7a3d] bg-[#d8d9ac]" : "border-[#4b3b27] bg-[#e3c88f]"}`}
    >
      <Pin className="-top-1.5 left-8" />
      <Pin className="-top-1.5 right-8" />
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="m-0 font-cinzel text-lg font-bold tracking-[0.1em]">
          {index}. {title.toUpperCase()}
        </h3>
        {complete ? (
          <span className="rotate-[3deg] rounded-sm bg-[#4b7a3d] px-3 py-0.5 text-xs font-bold uppercase text-white">Complete</span>
        ) : locked ? (
          <span className="rounded-sm bg-[#8a6a3d] px-3 py-0.5 text-xs font-bold uppercase text-white">Locked</span>
        ) : (
          <span className="rotate-[-2deg] rounded-sm border border-[#4b3b27] px-3 py-0.5 text-xs font-bold uppercase text-[#4b3b27]">Open</span>
        )}
      </div>
      {complete ? (
        <>
          {Array.isArray(summary) ? (
            <ul className="m-0 mt-1.5 list-disc space-y-0.5 border-l-2 border-[#4b7a3d] pl-7 text-sm leading-snug text-[#241708] marker:text-[#4b7a3d]">
              {summary.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : (
            <p className="m-0 border-l-2 border-[#4b7a3d] pl-2 text-sm leading-snug text-[#241708]">
              {summary}
            </p>
          )}
          {reveal && (
            <p className="m-2 rotate-[-0.5deg] rounded-[2px] bg-[#241708] p-2 text-center font-cinzel text-sm font-bold tracking-[0.06em] text-[#f5dfae] shadow-[0_3px_8px_rgba(0,0,0,0.5)]">
              {reveal}
            </p>
          )}
        </>
      ) : (
        <>
          {locked ? (
            <p className="m-0 text-sm italic text-[#6b4c2a]">Finish the previous section to unlock this one.</p>
          ) : (
            children
          )}
          {reveal && (
            <p className="m-2 rotate-[-0.5deg] rounded-[2px] bg-[#241708] p-2 text-center font-cinzel text-sm font-bold tracking-[0.06em] text-[#f5dfae] shadow-[0_3px_8px_rgba(0,0,0,0.5)]">
              {reveal}
            </p>
          )}
        </>
      )}
    </section>
  );
}

function Slot({ label, cardId, locked, tilt, onDropCard, onClick, onReturn }) {
  const card = cardId ? CARDS[cardId] : null;
  return (
    <div
      role="button"
      tabIndex={locked ? -1 : 0}
      aria-label={card ? `${label}: ${card.title}. Activate to return to tray.` : `${label}: empty`}
      onDragOver={(event) => {
        if (!locked) {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
        }
      }}
      onDrop={(event) => {
        if (locked) return;
        event.preventDefault();
        const id = event.dataTransfer.getData("text/plain");
        if (id && CARDS[id]) onDropCard(id);
      }}
      onClick={() => {
        if (locked) return;
        if (card) onReturn(card.id);
        else onClick();
      }}
      onKeyDown={(event) => {
        if (locked) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (card) onReturn(card.id);
          else onClick();
        }
      }}
      className={`relative min-h-[112px] rounded-[2px] border p-3 pt-4 shadow-[0_3px_7px_rgba(0,0,0,0.4),inset_0_0_18px_rgba(120,72,15,0.42)] transition ${tilt ?? ""} ${
        locked
          ? "cursor-not-allowed border-[#a08c64] bg-[#dccfae] opacity-60"
          : card
            ? "cursor-pointer border-[#4b3b27] bg-[#ecdcab]"
            : "cursor-pointer border-dashed border-[#4b3b27] bg-[#e2cc96]/90 hover:bg-[#ecdcab]"
      }`}
    >
      {!locked && <Pin className="-top-1.5 left-1/2 -translate-x-1/2" />}
      <span className="block text-xs font-bold uppercase tracking-[0.16em] text-[#8a6a3d]">{label}</span>
      {card ? (
        <>
          <span className="mt-0.5 block text-base font-bold text-[#241708]">{card.title}</span>
          <span className="block text-sm leading-snug text-[#5a4426]">{card.body}</span>
        </>
      ) : (
        <span className="block text-sm italic text-[#8a6a3d]">{locked ? "Locked" : "Drop a card here"}</span>
      )}
    </div>
  );
}
