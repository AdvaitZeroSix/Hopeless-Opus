import { useEffect, useRef, useState } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";

import { M9C_ASSETS } from "./minigameAssets.js";

const {
  bowlsImage,
  threadsImage,
  riceImage,
  woodImage,
  mirrorsImage,
  spoonsImage,
  saltImage,
  mugsImage,
  basketsImage,
} = M9C_ASSETS;


const STARTING_COINS = 2;
const MAX_EXCHANGES = 10;
const TARGET_COINS = 7;
const DEFAULT_DURATION = 900;
const STORAGE_KEY = "m9c_merchant_session";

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

const ITEMS = [
  {
    id: "bowl",
    shopName: "BOWLS",
    name: "Bowl",
    icon: "🥣",
    image: bowlsImage,
    buy: 7,
    trade: "basket",
    sell: 4,
  },
  {
    id: "thread",
    shopName: "THREADS",
    name: "Thread",
    icon: "🧵",
    image: threadsImage,
    buy: 6,
    trade: "mug",
    sell: 1,
  },
  {
    id: "rice",
    shopName: "RICE",
    name: "Rice",
    icon: "🍚",
    image: riceImage,
    buy: 2,
    trade: "spoon",
    sell: 1,
  },
  {
    id: "wood",
    shopName: "WOOD",
    name: "Wood",
    icon: "🪵",
    image: woodImage,
    buy: 3,
    trade: "salt",
    sell: 1,
  },
  {
    id: "mirror",
    shopName: "MIRRORS",
    name: "Mirror",
    icon: "🪞",
    image: mirrorsImage,
    buy: 4,
    trade: "thread",
    sell: 2,
  },
  {
    id: "spoon",
    shopName: "SPOONS",
    name: "Spoon",
    icon: "🥄",
    image: spoonsImage,
    buy: 5,
    trade: "rice",
    sell: 4,
  },
  {
    id: "salt",
    shopName: "SALT",
    name: "Salt",
    icon: "🧂",
    image: saltImage,
    buy: 7,
    trade: "wood",
    sell: 6,
  },
  {
    id: "mug",
    shopName: "MUGS",
    name: "Mug",
    icon: "☕",
    image: mugsImage,
    buy: 7,
    trade: "bowl",
    sell: 6,
  },
  {
    id: "basket",
    shopName: "BASKETS",
    name: "Basket",
    icon: "🧺",
    image: basketsImage,
    buy: 6,
    trade: "mirror",
    sell: 4,
  },
];

const itemMap = Object.fromEntries(
  ITEMS.map((item) => [item.id, item])
);

function getItemName(id) {
  return itemMap[id]?.name || id;
}

function Coin({ amount }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="text-[13px]">🪙</span>
      <span>{amount}</span>
    </span>
  );
}

function Instructions({ onStart }) {
  return (
    <div className="flex h-svh w-full items-center justify-center overflow-hidden bg-[#cfd0b9] p-4">
      <div className="w-full max-w-2xl border-[4px] border-[#594025] bg-[#ead09b] p-2 shadow-[7px_7px_0_#3a2a1b]">
        <div className="border-[3px] border-[#7a552d] bg-[#2d2119] p-7 text-[#f6e4bd]">

          <div className="text-center">
            <div className="font-mono text-[10px] font-bold tracking-[0.3em] text-[#d7ad5d]">
              PIXEL TOWN MARKET
            </div>

            <h1 className="mt-2 font-serif text-4xl font-black text-[#f9dda0]">
              THE MERCHANT'S WEB
            </h1>

            <div className="mx-auto mt-4 h-[2px] w-3/4 bg-[#785832]" />
          </div>

          <div className="mt-7">
            <h2 className="font-serif text-2xl font-bold text-[#f3ca79]">
              How to play
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#ddd0b9]">
              Start with <b>2 coins</b>. Make exactly{" "}
              <b>10 exchanges</b> and finish with exactly{" "}
              <b>7 coins</b>. The timer starts when you press <b>Enter the Market</b>.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">

            <div className="border-2 border-[#74522d] bg-[#211914] p-4">
              <div className="text-2xl">🪙</div>
              <div className="mt-2 font-mono text-sm font-bold text-[#f2cb7b]">
                BUY
              </div>
              <p className="mt-1 text-xs leading-5 text-[#c8baa2]">
                Spend coins to obtain an item.
              </p>
            </div>

            <div className="border-2 border-[#74522d] bg-[#211914] p-4">
              <div className="text-2xl">🔄</div>
              <div className="mt-2 font-mono text-sm font-bold text-[#f2cb7b]">
                TRADE
              </div>
              <p className="mt-1 text-xs leading-5 text-[#c8baa2]">
                Exchange one item for another.
              </p>
            </div>

            <div className="border-2 border-[#74522d] bg-[#211914] p-4">
              <div className="text-2xl">💰</div>
              <div className="mt-2 font-mono text-sm font-bold text-[#f2cb7b]">
                SELL
              </div>
              <p className="mt-1 text-xs leading-5 text-[#c8baa2]">
                Sell an item to gain coins.
              </p>
            </div>

          </div>

          <div className="mt-5 border-2 border-[#76542d] bg-[#211914] p-4">
            <p className="font-mono text-xs leading-6 text-[#d5c6aa]">
              <span className="font-bold text-[#f4cc78]">
                IMPORTANT:
              </span>{" "}
              Each Buy or Trade bargain can only be claimed once.
              Selling an item does not consume the merchant's bargain.
              Reaching 10 exchanges with anything other than exactly 7 coins
              loses the game.
            </p>
          </div>

          <div className="mt-4 border-2 border-[#76542d] bg-[#211914] p-4 text-center">
            <div className="font-mono text-[9px] tracking-[0.2em] text-[#a99a82]">
              FINAL TARGET
            </div>

            <div className="mt-1 font-mono text-xl font-black text-[#f5dda4]">
              10 EXCHANGES
              <span className="mx-3 text-[#735637]">•</span>
              7 COINS
            </div>
          </div>

          <button
            onClick={onStart}
            className="mt-6 w-full border-[3px] border-[#543719] bg-[#d49a36] py-3 font-mono text-sm font-black tracking-wider text-[#2c1d10] shadow-[4px_4px_0_#513719] hover:bg-[#e2ad4c]"
          >
            ENTER THE MARKET
          </button>

        </div>
      </div>
    </div>
  );
}

function StallCard({
  item,
  owned,
  used,
  canBuy,
  canTrade,
  canSell,
  onBuy,
  onTrade,
  onSell,
}) {
  return (
    <div
      className={[
        "flex min-h-0 flex-col overflow-hidden",
        "border-[3px] border-[#62411f]",
        "bg-[#f1d9a7]",
        "shadow-[3px_3px_0_#3c2919]",
      ].join(" ")}
    >

      <div className="relative h-[43%] min-h-0 overflow-hidden border-b-[3px] border-[#5a3a1c]">

        <img
          src={item.image}
          alt={`${item.shopName} merchant stall`}
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-x-0 top-0 h-[45%] bg-gradient-to-b from-black/65 to-transparent" />

        <div className="absolute left-0 right-0 top-0 flex justify-center px-2 pt-2">

          <div className="border-[2px] border-[#b88b4a] bg-[#f6dfae]/95 px-5 py-1 shadow-[2px_2px_0_#3c2817]">

            <span className="font-serif text-[15px] font-black tracking-[0.14em] text-[#482c17]">
              {item.shopName}
            </span>

          </div>

        </div>

        {used && !owned && (
          <div className="absolute bottom-2 right-2 border-[3px] border-[#493c2d] bg-[#b7aa93] px-4 py-2 font-mono text-[12px] font-black tracking-wide text-[#30281e] shadow-[2px_2px_0_#3c2919]">
            USED
          </div>
        )}

      </div>

      <div className="flex min-h-0 flex-1 flex-col p-2">

        <div className="flex-1 font-serif text-[13px] font-bold leading-[1.75] text-[#302217]">

          <div className="flex items-center justify-between">
            <span>Buy:</span>

            <span className="font-bold">
              <Coin amount={item.buy} />
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span>Trade:</span>

            <span className="font-bold">
              {getItemName(item.trade)}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span>Sell:</span>

            <span className="font-bold">
              <Coin amount={item.sell} />
            </span>
          </div>

        </div>

        <div className="grid grid-cols-3 gap-[3px]">

          <button
            onClick={onBuy}
            disabled={!canBuy}
            className={[
              "border-2 py-2 font-serif text-[12px] font-black transition",
              canBuy
                ? "border-[#543719] bg-[#65401f] text-[#f8e7c2] shadow-[2px_2px_0_#3b2818] hover:bg-[#795027] active:translate-x-[1px] active:translate-y-[1px]"
                : "border-[#b7ad92] bg-[#c9c3ad] text-[#f4eedf] opacity-70",
            ].join(" ")}
          >
            Buy
          </button>

          <button
            onClick={onTrade}
            disabled={!canTrade}
            className={[
              "border-2 py-2 font-serif text-[12px] font-black transition",
              canTrade
                ? "border-[#543719] bg-[#65401f] text-[#f8e7c2] shadow-[2px_2px_0_#3b2818] hover:bg-[#795027] active:translate-x-[1px] active:translate-y-[1px]"
                : "border-[#b7ad92] bg-[#c9c3ad] text-[#f4eedf] opacity-70",
            ].join(" ")}
          >
            Trade
          </button>

          <button
            onClick={onSell}
            disabled={!canSell}
            className={[
              "border-2 py-2 font-serif text-[12px] font-black transition",
              canSell
                ? "border-[#526126] bg-[#667331] text-[#f8e7c2] shadow-[2px_2px_0_#3b3d1b] hover:bg-[#78843d] active:translate-x-[1px] active:translate-y-[1px]"
                : "border-[#b7ad92] bg-[#d1d0a6] text-[#f4eedf] opacity-70",
            ].join(" ")}
          >
            Sell
          </button>

        </div>

      </div>
    </div>
  );
}

export default function M9C({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG9C";

  // begunAt (set when Start is pressed) or a saved board means "already playing";
  // a session that was only created on mount must still show the instructions.
  const [alreadyBegun] = useState(() => Boolean(session?.begunAt || loadLocalSession()));
  const [showInstructions, setShowInstructions] = useState(!alreadyBegun);
  const [started, setStarted] = useState(alreadyBegun);

  const [coins, setCoins] = useState(STARTING_COINS);

  const [inventory, setInventory] = useState([]);

  const [usedBargains, setUsedBargains] = useState([]);

  const [history, setHistory] = useState([]);

  const [result, setResult] = useState(null);
  const [resets, setResets] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const [timerDuration, setTimerDuration] = useState(DEFAULT_DURATION);
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_DURATION);
  const [timeUp, setTimeUp] = useState(false);

  const sessionInitRef = useRef(false);
  const finishRef = useRef(false);
  // Wall-clock anchor for the countdown so throttled tabs never drift.
  const startedAtMsRef = useRef(
    alreadyBegun && session?.startedAt ? new Date(session.startedAt).getTime() : null,
  );

  const exchangesUsed = history.length;

  const isGameOver = result !== null;

  const finishGame = async (won, taken) => {
    if (finishRef.current) return;
    finishRef.current = true;
    clearLocalSession();
    try {
      const { data } = await api.post("/minigames/complete", {
        minigameId,
        won,
        retries: resets,
        timeTakenSeconds: taken,
      });
      onSessionUpdate?.(data?.game);
    } catch (err) {
      console.warn("Could not record result on server:", err);
    }
    setResult(won ? "won" : "lost");
  };

  // Mount sync: timer from server startedAt, restore board from sessionStorage.
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        if (data?.game) {
          const game = data.game;
          const duration = game.timerSeconds || data.rules?.timerSeconds || DEFAULT_DURATION;
          setTimerDuration(duration);
          if (game.retries !== undefined) setResets(game.retries);

          if (game.completed) {
            clearLocalSession();
            finishRef.current = true;
            setStarted(true);
            setShowInstructions(false);
            if (game.skipped) setSkipped(true);
            else setResult(game.won ? "won" : "lost");
            return;
          }

          if (game.startedAt && (game.begunAt || loadLocalSession())) {
            startedAtMsRef.current = new Date(game.startedAt).getTime();
            const elapsed = Math.max(
              0,
              Math.floor((Date.now() - startedAtMsRef.current) / 1000),
            );
            const remaining = Math.max(0, duration - elapsed);
            setSecondsLeft(remaining);
            if (remaining <= 0) {
              setStarted(true);
              setShowInstructions(false);
              setTimeUp(true);
              finishGame(false, 0);
            } else {
              const saved = loadLocalSession();
              if (saved) {
                if (typeof saved.coins === "number") setCoins(saved.coins);
                if (Array.isArray(saved.inventory)) setInventory(saved.inventory);
                if (Array.isArray(saved.usedBargains)) setUsedBargains(saved.usedBargains);
                if (Array.isArray(saved.history)) setHistory(saved.history);
                setStarted(true);
                setShowInstructions(false);
              } else {
                // Started on backend but no local board: skip instructions on reload.
                setStarted(true);
                setShowInstructions(true);
              }
            }
          }
        }
      } catch (err) {
        console.warn("Could not sync minigame status from server:", err);
      }
    }

    syncSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minigameId]);

  useEffect(() => {
    if (!started || showInstructions || isGameOver || timeUp || skipped) return;
    if (startedAtMsRef.current === null) startedAtMsRef.current = Date.now();
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAtMsRef.current) / 1000);
      const remaining = Math.max(0, timerDuration - elapsed);
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        setTimeUp(true);
        finishGame(false, 0);
      }
    }, 500);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, showInstructions, isGameOver, timeUp, skipped, timerDuration]);

  const timeTakenSeconds = Math.max(0, timerDuration - secondsLeft);

  const outcome = skipped
    ? { won: false, skipped: true, retries: resets, timeTakenSeconds }
    : result === "won"
    ? { won: true, retries: resets, timeTakenSeconds }
    : result === "lost" || timeUp
    ? { won: false, retries: resets, timeTakenSeconds }
    : null;

  useMinigameOutcome(outcome, onComplete);

  const handleStart = async () => {
    let duration = timerDuration;
    try {
      const { data } = await api.post("/minigames/start", { minigameId });
      if (data?.game) {
        if (data.game.retries !== undefined) setResets(data.game.retries);
        if (data.game.timerSeconds) {
          duration = data.game.timerSeconds;
          setTimerDuration(duration);
        }
        onSessionUpdate?.(data.game);
        if (data.game.startedAt) {
          startedAtMsRef.current = new Date(data.game.startedAt).getTime();
        }
        // Returning player with live session: resume remaining time + board.
        if (data.game.startedAt && !data.game.completed) {
          const elapsed = Math.max(
            0,
            Math.floor((Date.now() - new Date(data.game.startedAt).getTime()) / 1000),
          );
          const remaining = Math.max(0, duration - elapsed);
          const saved = loadLocalSession();
          if (saved && (saved.history?.length || saved.coins !== STARTING_COINS)) {
            if (typeof saved.coins === "number") setCoins(saved.coins);
            if (Array.isArray(saved.inventory)) setInventory(saved.inventory);
            if (Array.isArray(saved.usedBargains)) setUsedBargains(saved.usedBargains);
            if (Array.isArray(saved.history)) setHistory(saved.history);
            setSecondsLeft(remaining);
            setStarted(true);
            setShowInstructions(false);
            return;
          }
        }
      }
    } catch (err) {
      console.warn("Could not start minigame on server:", err);
    }

    if (startedAtMsRef.current === null) startedAtMsRef.current = Date.now();
    setSecondsLeft(duration);
    setStarted(true);
    setShowInstructions(false);
    saveLocalSession({ coins: STARTING_COINS, inventory: [], usedBargains: [], history: [] });
  };

  const performExchange = ({
    nextCoins,
    nextInventory,
    bargainId,
    description,
  }) => {

    if (history.length >= MAX_EXCHANGES) {
      return;
    }

    const nextHistory = [
      ...history,
      description,
    ];

    setCoins(nextCoins);
    setInventory(nextInventory);
    setHistory(nextHistory);

    const nextUsed = bargainId ? [...usedBargains, bargainId] : usedBargains;
    if (bargainId) {
      setUsedBargains(nextUsed);
    }
    saveLocalSession({ coins: nextCoins, inventory: nextInventory, usedBargains: nextUsed, history: nextHistory });

    if (nextHistory.length === MAX_EXCHANGES) {
      const won = nextCoins === TARGET_COINS;
      finishGame(won, Math.max(0, timerDuration - secondsLeft));
    }
  };

  const buyItem = (item) => {

    if (
      isGameOver ||
      coins < item.buy ||
      inventory.includes(item.id) ||
      usedBargains.includes(item.id)
    ) {
      return;
    }

    performExchange({
      nextCoins: coins - item.buy,

      nextInventory: [
        ...inventory,
        item.id,
      ],

      bargainId: item.id,

      description:
        `Bought ${item.name} for ${item.buy} coins.`,
    });
  };

  const tradeItem = (item) => {

    if (
      isGameOver ||
      !inventory.includes(item.trade) ||
      inventory.includes(item.id) ||
      usedBargains.includes(item.id)
    ) {
      return;
    }

    performExchange({
      nextCoins: coins,

      nextInventory: [
        ...inventory.filter(
          (id) => id !== item.trade
        ),
        item.id,
      ],

      bargainId: item.id,

      description:
        `Traded ${getItemName(item.trade)} for ${item.name}.`,
    });
  };

  const sellItem = (item) => {

    if (
      isGameOver ||
      !inventory.includes(item.id)
    ) {
      return;
    }

    performExchange({
      nextCoins: coins + item.sell,

      nextInventory: inventory.filter(
        (id) => id !== item.id
      ),

      description:
        `Sold ${item.name} for ${item.sell} coins.`,
    });
  };

  const restartGame = async () => {
    const wasFinished = result !== null || finishRef.current;
    const nextResets = resets + 1;
    setResets(nextResets);
    setCoins(STARTING_COINS);
    setInventory([]);
    setUsedBargains([]);
    setHistory([]);
    setResult(null);
    setTimeUp(false);
    finishRef.current = false;
    saveLocalSession({ coins: STARTING_COINS, inventory: [], usedBargains: [], history: [] });

    if (wasFinished) return;
    try {
      const { data } = await api.post("/minigames/retry-reset", {
        minigameId,
        deductLife: false,
      });
      if (data?.retries !== undefined) setResets(data.retries);
      onSessionUpdate?.({ retries: data?.retries });
    } catch (err) {
      console.warn("Could not record reset on server:", err);
    }
  };

  const handleSkip = async () => {
    clearLocalSession();
    try {
      const { data } = await api.post("/minigames/skip", { minigameId });
      onSessionUpdate?.(data?.game);
    } catch (err) {
      console.warn("Could not skip minigame on server:", err);
    }
    setSkipped(true);
  };

  if (showInstructions) {
    return (
      <Instructions
        onStart={handleStart}
      />
    );
  }

  return (
    <div className="h-svh w-full overflow-hidden bg-[#c7c5aa] p-1">

      <div className="flex h-full min-h-0 gap-2">

        <section className="min-w-0 flex-1">

          <div className="grid h-full min-h-0 grid-cols-3 grid-rows-3 gap-1.5">

            {ITEMS.map((item) => {

              const owned =
                inventory.includes(item.id);

              const used =
                usedBargains.includes(item.id);

              const canBuy =
                !isGameOver &&
                !owned &&
                !used &&
                coins >= item.buy;

              const canTrade =
                !isGameOver &&
                !owned &&
                !used &&
                inventory.includes(item.trade);

              const canSell =
                !isGameOver &&
                owned;

              return (
                <StallCard
                  key={item.id}
                  item={item}
                  owned={owned}
                  used={used}
                  canBuy={canBuy}
                  canTrade={canTrade}
                  canSell={canSell}
                  onBuy={() => buyItem(item)}
                  onTrade={() => tradeItem(item)}
                  onSell={() => sellItem(item)}
                />
              );
            })}

          </div>

        </section>

        <aside className="flex w-[285px] shrink-0 flex-col gap-2 lg:w-[305px] xl:w-[320px]">

          <div className="shrink-0 border-[3px] border-[#60411f] bg-[#2c2119] p-2 shadow-[3px_3px_0_#4a321b]">

            <div className="grid grid-cols-2 gap-1.5">

              <div className="border-2 border-[#806039] bg-[#211914] p-1.5 text-center">

                <div className="font-mono text-[7px] font-bold tracking-wider text-[#c5a96f]">
                  PURSE
                </div>

                <div className="mt-1 font-mono text-lg font-black text-white">
                  🪙 {coins}
                </div>

              </div>

              <div className="border-2 border-[#806039] bg-[#211914] p-1.5 text-center">

                <div className="font-mono text-[7px] font-bold tracking-wider text-[#c5a96f]">
                  DEALS
                </div>

                <div className="mt-1 font-mono text-lg font-black text-white">
                  {exchangesUsed}/{MAX_EXCHANGES}
                </div>

              </div>

            </div>

          </div>

          <div className="shrink-0 border-[3px] border-[#60411f] bg-[#2c2119] px-3 py-1.5 shadow-[3px_3px_0_#4a321b]">

            <div className="flex items-center justify-between border-2 border-[#806039] bg-[#211914] px-3 py-1">

              <div className="font-mono text-[7px] font-bold tracking-wider text-[#c5a96f]">
                TIME LEFT
              </div>

              <div className="font-mono text-lg font-black text-white">
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
              </div>

            </div>

          </div>

          <div className="flex min-h-0 flex-[0.8] flex-col border-[3px] border-[#60411f] bg-[#2c2119] p-2 shadow-[3px_3px_0_#4a321b]">

            <h2 className="shrink-0 border-b-2 border-[#735632] pb-2 font-mono text-[13px] font-black tracking-[0.12em] text-[#f1cf85]">
              YOUR INVENTORY
            </h2>

            <div className="mt-2 flex min-h-0 flex-1 items-center justify-center border-2 border-[#61462c] bg-[#191716] p-2">

              {inventory.length === 0 ? (

                <span className="font-mono text-xs text-[#aaa29a]">
                  Empty hands
                </span>

              ) : (

                <div className="grid w-full grid-cols-2 gap-2 overflow-hidden">

                  {inventory.map((id) => {

                    const item = itemMap[id];

                    return (
                      <div
                        key={id}
                        className="border-2 border-[#80613a] bg-[#30251c] p-2 text-center"
                      >

                        <div className="text-2xl">
                          {item.icon}
                        </div>

                        <div className="mt-1 font-mono text-[9px] font-bold text-[#f2ddb0]">
                          {item.name}
                        </div>

                      </div>
                    );
                  })}

                </div>

              )}

            </div>

          </div>

          <div className="flex min-h-0 flex-[1.7] flex-col border-[3px] border-[#60411f] bg-[#2c2119] p-2 shadow-[3px_3px_0_#4a321b]">

            <h2 className="shrink-0 border-b-2 border-[#735632] pb-2 font-mono text-[13px] font-black tracking-[0.12em] text-[#f1cf85]">
              EXCHANGE LEDGER
            </h2>

            <div className="mt-2 min-h-0 flex-1 overflow-hidden border-2 border-[#61462c] bg-[#191716]">

              {history.length === 0 ? (

                <div className="flex h-full items-center justify-center px-5 text-center">

                  <span className="font-mono text-xs text-[#aaa29a]">
                    No bargains struck yet.
                  </span>

                </div>

              ) : (

                <div className="h-full overflow-y-auto p-2">

                  {history.map((entry, index) => (

                    <div
                      key={index}
                      className="border-b border-[#49392a] py-2 last:border-b-0"
                    >

                      <div className="flex gap-2">

                        <span className="shrink-0 font-mono text-[9px] font-bold text-[#bd9652]">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        <span className="font-mono text-[9px] leading-4 text-[#d0c4ae]">
                          {entry}
                        </span>

                      </div>

                    </div>

                  ))}

                </div>

              )}

            </div>

          </div>

          <div className="shrink-0 border-[3px] border-[#60411f] bg-[#2c2119] p-2 shadow-[3px_3px_0_#4a321b]">

            <h2 className="border-b-2 border-[#735632] pb-2 font-mono text-[12px] font-black tracking-wider text-[#f1cf85]">

              GOAL AFTER EXCHANGE

              <span className="float-right">
                10
              </span>

            </h2>

            <div className="mt-2 border-2 border-[#61462c] bg-[#33251c] p-2 text-center">

              <div className="font-mono text-[11px] text-[#e5d8bf]">

                Finish with{" "}

                <span className="font-black text-white">
                  🪙 7
                </span>{" "}

                exactly.

              </div>

              <div className="mt-2 h-2 border border-[#71593d] bg-[#191716]">

                <div
                  className="h-full bg-[#c99a43]"
                  style={{
                    width: `${Math.min(
                      (exchangesUsed / MAX_EXCHANGES) * 100,
                      100
                    )}%`,
                  }}
                />

              </div>

              <div className="mt-2 font-mono text-[8px] text-[#a99b87]">
                {exchangesUsed} OF {MAX_EXCHANGES} EXCHANGES USED
              </div>

            </div>

          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={restartGame}
              className="shrink-0 border-[3px] border-[#5e2020] bg-[#bc3939] py-2 font-mono text-xs font-black tracking-wider text-white shadow-[3px_3px_0_#4d2020] transition hover:bg-[#d34a4a] active:translate-x-[1px] active:translate-y-[1px]"
            >
              ↻ START OVER
            </button>
            <button
              onClick={handleSkip}
              className="shrink-0 border-[3px] border-[#594025] bg-[#755938] py-2 font-mono text-xs font-black tracking-wider text-[#f1cf85] shadow-[3px_3px_0_#4a321b] transition hover:bg-[#856540] active:translate-x-[1px] active:translate-y-[1px]"
            >
              ⏭ SKIP
            </button>
          </div>

          <button
            onClick={() => setShowInstructions(true)}
            className="shrink-0 border-[3px] border-[#594025] bg-[#d6b875] py-2 font-mono text-sm font-black tracking-wider text-[#3b2818] shadow-[3px_3px_0_#4a321b] transition hover:bg-[#e3c98e] active:translate-x-[1px] active:translate-y-[1px]"
          >
            ? &nbsp; INSTRUCTIONS
          </button>

        </aside>

      </div>

      {result && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-5">

          <div className="w-full max-w-md border-[4px] border-[#61401f] bg-[#ecd39e] p-2 shadow-[8px_8px_0_#21160e]">

            <div
              className={[
                "border-[3px] p-7 text-center",
                result === "won"
                  ? "border-[#285a38] bg-[#254b34]"
                  : "border-[#692b2b] bg-[#4b2828]",
              ].join(" ")}
            >

              <div className="text-5xl">
                {result === "won" ? "🏆" : "💀"}
              </div>

              <h2 className="mt-3 font-serif text-3xl font-black text-[#ffe4ab]">

                {result === "won"
                  ? "Fair Bargain!"
                  : "The Merchant Wins"}

              </h2>

              <p className="mt-3 text-sm leading-6 text-[#e4d8c4]">

                {result === "won"
                  ? "You completed all ten exchanges and finished with exactly seven coins."
                  : `You completed all ten exchanges but finished with ${coins} coins instead of seven.`}

              </p>

              <button
                onClick={restartGame}
                className="mt-6 border-[3px] border-[#513618] bg-[#d49a36] px-6 py-2 font-mono text-xs font-black text-[#2b1c0e] shadow-[3px_3px_0_#513719] hover:bg-[#e2ad4c]"
              >
                PLAY AGAIN
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}