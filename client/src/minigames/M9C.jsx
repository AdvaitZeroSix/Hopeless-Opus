
import { useState } from 'react'
import useMinigameOutcome from '../useMinigameOutcome.js'

const STARTING_COINS = 2
const MAX_EXCHANGES = 10
const TARGET_COINS = 7

const ITEMS = [
  { id: 'bowl', icon: '🥣', name: 'Bowl', buy: 7, trade: 'basket', sell: 4 },
  { id: 'thread', icon: '🧵', name: 'Thread', buy: 6, trade: 'mug', sell: 1 },
  { id: 'rice', icon: '🍚', name: 'Rice', buy: 2, trade: 'spoon', sell: 1 },
  { id: 'wood', icon: '🪵', name: 'Wood', buy: 3, trade: 'salt', sell: 1 },
  { id: 'mirror', icon: '🪞', name: 'Mirror', buy: 4, trade: 'thread', sell: 2 },
  { id: 'spoon', icon: '🥄', name: 'Spoon', buy: 5, trade: 'rice', sell: 4 },
  { id: 'salt', icon: '🧂', name: 'Salt', buy: 7, trade: 'wood', sell: 6 },
  { id: 'mug', icon: '☕', name: 'Mug', buy: 7, trade: 'bowl', sell: 6 },
  { id: 'basket', icon: '🧺', name: 'Basket', buy: 6, trade: 'mirror', sell: 4 },
]

const AWNINGS = [
  ['#3986d5', '#f4f0dc'],
  ['#dc514f', '#fff0df'],
  ['#68b94d', '#f2efd9'],
  ['#eab52e', '#fff0d2'],
  ['#8260d6', '#f2e8ff'],
  ['#ef8435', '#fff0dc'],
  ['#df5059', '#ffeddf'],
  ['#36b6ca', '#e4f6ec'],
  ['#67b943', '#f0f4d8'],
]

const MERCHANTS = ['🧑🏻‍🍳', '🧙🏻', '👨🏽‍🌾', '👩🏻‍🌾', '🧝🏻', '👨🏻‍🍳', '👩🏽‍🍳', '🧑🏽‍🌾', '🧔🏻']

const byId = Object.fromEntries(ITEMS.map(item => [item.id, item]))
const itemName = id => byId[id].name

function CoinCount({ coins }) {
  return (
    <span className="inline-flex items-center gap-1 font-mono font-bold">
      <span aria-hidden="true">🪙</span>{coins}
    </span>
  )
}
function PixelPanel({ title, children, className = '' }) {
  return (
    <section className={`pixel-panel flex min-h-0 flex-col ${className}`}>
      <h2 className="mb-2 shrink-0 border-b border-[#78603c] pb-1.5 font-mono text-[10px] font-bold tracking-[.13em] text-[#f5d99e] sm:text-xs">
        {title}
      </h2>
      {children}
    </section>
  )
}

function InstructionsPage({ onStart }) {
  return (
    <main className="market-bg flex min-h-dvh items-center justify-center overflow-y-auto px-4 py-4 text-[#f8e9c7]">
      <div className="w-full max-w-3xl border-[5px] border-[#a77d42] bg-[#17191c] p-4 shadow-[inset_0_0_0_3px_#34291d,5px_5px_0_#101619] sm:p-7">
        <div className="mb-3 flex justify-center gap-3 text-3xl">
          <span>🏮</span><span>🏪</span><span>🪙</span>
        </div>

        <p className="text-center font-mono text-[10px] tracking-[.25em] text-[#e7bd70] sm:text-xs">
          PIXEL TOWN · MARKET DISTRICT
        </p>

        <h1 className="mt-2 text-center font-mono text-2xl font-black text-[#ffe9b9] sm:text-4xl">
          THE MERCHANT'S WEB
        </h1>

        <p className="mx-auto mt-3 max-w-xl text-center text-xs leading-relaxed text-[#d3c9b9] sm:text-sm">
          Nine merchants. Ten exchanges. Start with two coins and finish
          with exactly seven. Plan every bargain carefully!
        </p>

        <div className="mx-auto mt-5 max-w-2xl border-2 border-[#a77d42] bg-[#242322] p-3 sm:p-5">
          <h2 className="mb-4 text-center font-mono text-base font-black text-[#ffe1a0] sm:text-lg">
            HOW TO PLAY
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ['🪙', 'Manage your purse', 'You begin with 2 coins. Buy an item when you can afford it.'],
              ['🤝', 'Trade your items', 'Each item has a specific trade. A buy or trade bargain can only be claimed once per item.'],
              ['💰', 'Sell for coins', 'Sell an item you own for its listed price. Selling does not reset its used bargain.'],
              ['📜', 'Complete ten exchanges', 'Each purchase, trade or sale counts as one exchange. Finish with exactly 7 coins.'],
            ].map(([icon, title, description]) => (
              <div key={title} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#8d7046] bg-[#342b22] text-lg">
                  {icon}
                </span>
                <div>
                  <h3 className="font-mono text-xs font-bold text-[#ffe1b1]">{title}</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#d3c9b9]">{description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 border-2 border-[#a77d42] bg-[#342a23] p-3 text-center">
            <p className="font-mono text-[10px] tracking-wider text-[#d8bd8a]">YOUR MISSION</p>
            <p className="mt-1 font-mono text-xl font-black text-[#ffdc8b] sm:text-2xl">
              2 COINS → 7 COINS
            </p>
            <p className="mt-1 text-[11px] text-[#d3c9b9]">Exactly 10 exchanges.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="mt-5 w-full border-4 border-[#80d99c] bg-[#258348] px-4 py-3 font-mono text-sm font-black text-white shadow-[inset_0_0_0_2px_#176536,3px_3px_0_#08090c] transition hover:bg-[#32a45b]"
        >
          ▶ ENTER THE MARKET
        </button>
      </div>
    </main>
  )
}

function Stall({
  item,
  index,
  inventory,
  usedBargains,
  coins,
  isOver,
  buy,
  barter,
  sell,
}) {
  const [awningA, awningB] = AWNINGS[index]
  const owned = inventory.includes(item.id)
  const used = usedBargains.includes(item.id)

  const canBuy = !isOver && !owned && !used && coins >= item.buy
  const canTrade = !isOver && !owned && !used && inventory.includes(item.trade)
  const canSell = !isOver && owned

  const props = [
    ['📦', '🏺'],
    ['🪴', '📦'],
    ['🪵', '🧺'],
  ][index % 3]

  return (
    <article className="stall flex min-h-0 min-w-0 flex-col">
      {/* Striped Pokémon-style market canopy */}
      <div
        className="stall-awning relative z-10 mx-0.5 flex shrink-0 justify-around overflow-hidden border-2 border-b-4 border-[#573820] shadow-[0_2px_0_#21170f]"
        style={{
          background: `repeating-linear-gradient(90deg, ${awningA} 0px, ${awningA} 20px, ${awningB} 20px, ${awningB} 40px)`,
        }}
      >
        {Array.from({ length: 7 }, (_, i) => (
          <span
            key={i}
            className="h-full w-2 border-x border-black/5"
            style={{ background: i % 2 === 0 ? awningA : awningB }}
          />
        ))}
      </div>

      {/* Wooden counter and merchant */}
      <div className="stall-vendor relative -mt-0.5 flex shrink-0 items-end justify-between border-x-[3px] border-[#65432a] bg-[#6e4a2d] px-1 sm:px-2">
        <span className="stall-prop">{props[0]}</span>

        <div className="flex flex-1 flex-col items-center justify-end">
          <span className="mb-0.5 hidden font-mono text-[8px] text-[#f3d4a2] lg:block">
            MERCHANT
          </span>
          <span className="stall-merchant drop-shadow-[2px_2px_0_#26180e]">
            {MERCHANTS[index]}
          </span>
          <div className="mt-0.5 h-1 w-8 bg-[#d4a264]" />
        </div>

        <span className="stall-prop">{props[1]}</span>
      </div>

      <div className="h-1 shrink-0 border-x-[3px] border-[#54351e] bg-[#d3a164]" />

      {/* Compact item card */}
      <div className="stall-card flex min-h-0 flex-1 flex-col border-2 border-t-0 border-[#9b713d] bg-[#f5dfb8] p-1 text-[#282019] shadow-[2px_3px_0_#17100b] sm:p-1.5">
        <div className="flex min-h-0 items-center gap-1">
          <div className="stall-item-icon flex shrink-0 items-center justify-center border border-[#c8a574] bg-[#e8cfa4]">
            {item.icon}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate font-mono text-[10px] font-black sm:text-xs">
              {item.name}
            </h3>
            <p className="truncate text-[8px] text-[#77634b]">
              {owned ? 'HELD' : used ? 'USED' : 'Merchant goods'}
            </p>
          </div>
        </div>

        <div className="stall-details mt-1 space-y-0.5 font-mono text-[9px] sm:text-[10px]">
          <div className="flex items-center justify-between gap-1">
            <span>Buy:</span>
            <span className="font-bold"><CoinCount coins={item.buy} /></span>
          </div>

          <div className="flex items-center justify-between gap-1">
            <span>Trade:</span>
            <span className="truncate text-right font-bold">{itemName(item.trade)}</span>
          </div>

          <div className="flex items-center justify-between gap-1">
            <span>Sell:</span>
            <span className="font-bold"><CoinCount coins={item.sell} /></span>
          </div>
        </div>

        <div className="mt-auto grid grid-cols-3 gap-0.5 pt-1">
          <button
            type="button"
            onClick={() => buy(item)}
            disabled={!canBuy}
            aria-label={`Buy ${item.name} for ${item.buy} coins`}
            className="stall-button border-b-2 border-[#16427b] bg-[#2879c9] font-mono font-bold text-white hover:bg-[#529cf1] disabled:cursor-not-allowed disabled:opacity-35"
          >
            Buy
          </button>

          <button
            type="button"
            onClick={() => barter(item)}
            disabled={!canTrade}
            aria-label={`Trade for ${item.name} by giving ${itemName(item.trade)}`}
            className="stall-button border-b-2 border-[#555c65] bg-[#77818d] font-mono font-bold text-white hover:bg-[#929eaa] disabled:cursor-not-allowed disabled:opacity-35"
          >
            Trade
          </button>

          <button
            type="button"
            onClick={() => sell(item)}
            disabled={!canSell}
            aria-label={`Sell ${item.name} for ${item.sell} coins`}
            className="stall-button border-b-2 border-[#21663b] bg-[#309b57] font-mono font-bold text-white hover:bg-[#46bd70] disabled:cursor-not-allowed disabled:opacity-35"
          >
            Sell
          </button>
        </div>
      </div>
    </article>
  )
}

export default function M9C({ onComplete }) {
  const [started, setStarted] = useState(false)
  const [coins, setCoins] = useState(STARTING_COINS)
  const [inventory, setInventory] = useState([])
  const [usedBargains, setUsedBargains] = useState([])
  const [history, setHistory] = useState([])
  const [result, setResult] = useState(null)

  const exchangesLeft = MAX_EXCHANGES - history.length
  const isOver = result !== null

  useMinigameOutcome(
    result === 'won' ? true : result === 'lost' ? false : null,
    onComplete
  )

  const completeExchange = ({ nextCoins, nextInventory, bargainId, action }) => {
    if (isOver || history.length >= MAX_EXCHANGES) return

    const nextHistory = [...history, action]

    setCoins(nextCoins)
    setInventory(nextInventory)

    if (bargainId) {
      setUsedBargains(previous => [...previous, bargainId])
    }

    setHistory(nextHistory)

    if (nextHistory.length === MAX_EXCHANGES) {
      setResult(nextCoins === TARGET_COINS ? 'won' : 'lost')
    }
  }

  const buy = item => {
    if (
      isOver ||
      coins < item.buy ||
      inventory.includes(item.id) ||
      usedBargains.includes(item.id)
    ) return

    completeExchange({
      nextCoins: coins - item.buy,
      nextInventory: [...inventory, item.id],
      bargainId: item.id,
      action: `Bought ${item.name} for ${item.buy} coins`,
    })
  }

  const barter = item => {
    if (
      isOver ||
      !inventory.includes(item.trade) ||
      inventory.includes(item.id) ||
      usedBargains.includes(item.id)
    ) return

    completeExchange({
      nextCoins: coins,
      nextInventory: inventory.filter(id => id !== item.trade).concat(item.id),
      bargainId: item.id,
      action: `Traded ${itemName(item.trade)} for ${item.name}`,
    })
  }

  const sell = item => {
    if (isOver || !inventory.includes(item.id)) return

    completeExchange({
      nextCoins: coins + item.sell,
      nextInventory: inventory.filter(id => id !== item.id),
      action: `Sold ${item.name} for ${item.sell} coins`,
    })
  }

  const restart = () => {
    setCoins(STARTING_COINS)
    setInventory([])
    setUsedBargains([])
    setHistory([])
    setResult(null)
    setStarted(false)
  }

  if (!started) {
    return <InstructionsPage onStart={() => setStarted(true)} />
  }

  return (
    <main className="market-bg h-dvh w-full overflow-hidden text-[#f8e9c7]">
      <style>{`
        * {
          box-sizing: border-box;
        }

        .market-bg {
          background-color: #34464b;
          background-image:
            radial-gradient(ellipse at 50% 10%, #566b65 0%, transparent 48%),
            repeating-linear-gradient(0deg, transparent 0px, transparent 39px, #ffffff09 40px, #ffffff09 42px),
            repeating-linear-gradient(90deg, #ffffff06 0px, #ffffff06 2px, transparent 2px, transparent 80px);
          image-rendering: pixelated;
        }

        .market-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 300px;
          gap: 12px;
          height: 100%;
          min-height: 0;
        }

        .market-plaza {
          height: 100%;
          min-height: 0;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          grid-template-rows: repeat(3, minmax(0, 1fr));
          gap: clamp(5px, 1vh, 10px) clamp(5px, 1vw, 14px);
          padding: clamp(6px, 1vw, 14px);
          border: 4px solid #475a56;
          background-color: #b8b7a3;
          background-image:
            repeating-linear-gradient(0deg, transparent 0px, transparent 35px, #737d6d44 36px, #737d6d44 38px),
            repeating-linear-gradient(90deg, transparent 0px, transparent 55px, #737d6d33 56px, #737d6d33 58px);
          box-shadow: inset 0 0 0 3px #747e70, 4px 4px 0 #172126;
        }

        .stall {
          height: 100%;
          min-height: 0;
        }

        .stall-awning {
          height: clamp(20px, 4.2vh, 39px);
        }

        .stall-vendor {
          height: clamp(25px, 5.8vh, 53px);
        }

        .stall-merchant {
          font-size: clamp(19px, 2.5vw, 34px);
          line-height: 1;
        }

        .stall-prop {
          font-size: clamp(11px, 1.5vw, 23px);
          line-height: 1;
        }

        .stall-item-icon {
          width: clamp(23px, 3vw, 43px);
          height: clamp(23px, 3vw, 43px);
          font-size: clamp(15px, 2vw, 27px);
        }

        .stall-button {
          min-width: 0;
          padding: clamp(3px, .65vh, 7px) 1px;
          font-size: clamp(9px, .9vw, 12px);
        }

        .pixel-panel {
          border: 2px solid #aa8146;
          background: #201e1d;
          padding: clamp(7px, 1vh, 12px);
          box-shadow: inset 0 0 0 2px #33291f, 2px 2px 0 #08090c;
        }

        .pixel-frame {
          border: 3px solid #a77d42;
          outline: 1px solid #161414;
          box-shadow: inset 0 0 0 2px #34291d, 3px 3px 0 #101619;
        }

        .market-sidebar {
          display: grid;
          grid-template-rows: auto auto minmax(90px, 1fr) auto auto auto;
          gap: clamp(6px, 1vh, 10px);
          min-height: 0;
          height: 100%;
        }

        .ledger-list {
          min-height: 0;
          overflow-y: auto;
          scrollbar-width: thin;
          scrollbar-color: #8a7047 #171819;
        }

        @media (min-width: 1600px) {
          .market-layout {
            grid-template-columns: minmax(0, 1fr) 350px;
            gap: 16px;
          }
        }

        @media (max-width: 900px) {
          .market-layout {
            grid-template-columns: minmax(0, 1fr) 230px;
            gap: 7px;
          }

          .market-plaza {
            gap: 5px;
            padding: 5px;
            border-width: 2px;
          }

          .stall-card {
            padding: 3px;
          }

          .stall-details {
            font-size: 8px;
          }

          .market-sidebar {
            gap: 5px;
          }
        }

        @media (max-width: 600px) {
          .market-layout {
            grid-template-columns: minmax(0, 1fr);
            grid-template-rows: minmax(0, 1fr) auto;
            gap: 5px;
          }

          .market-sidebar {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            grid-template-rows: auto auto;
            overflow-y: auto;
          }

          .market-sidebar > .ledger-panel {
            display: none;
          }

          .market-sidebar > .goal-panel {
            display: none;
          }

          .market-sidebar > .pixel-frame {
            padding: 5px;
          }

          .market-sidebar > .inventory-panel {
            display: none;
          }

          .market-sidebar > .mobile-status {
            display: flex;
          }

          .market-sidebar > .mobile-actions {
            display: flex;
          }

          .market-plaza {
            gap: 4px;
            padding: 4px;
          }

          .stall-awning {
            height: clamp(15px, 3vh, 24px);
          }

          .stall-vendor {
            height: clamp(18px, 3.5vh, 30px);
          }

          .stall-prop {
            display: none;
          }

          .stall-merchant {
            font-size: clamp(14px, 4vw, 23px);
          }

          .stall-item-icon {
            width: 18px;
            height: 18px;
            font-size: 13px;
          }

          .stall-card {
            padding: 2px;
          }

          .stall-card h3 {
            font-size: 9px;
          }

          .stall-details {
            margin-top: 2px;
            font-size: 7px;
          }

          .stall-button {
            padding: 3px 0;
            font-size: 8px;
          }
        }

        @media (max-height: 650px) {
          .market-sidebar {
            gap: 4px;
            grid-template-rows: auto auto minmax(55px, 1fr) auto auto auto;
          }

          .pixel-panel {
            padding: 5px 7px;
          }

          .stall-awning {
            height: 20px;
          }

          .stall-vendor {
            height: 25px;
          }

          .stall-card {
            padding: 3px;
          }

          .stall-details {
            margin-top: 1px;
            line-height: 1.1;
          }

          .stall-button {
            padding: 2px 0;
          }
        }
      `}</style>

      <div className="h-full p-1.5 sm:p-2">
        <div className="market-layout">

          {/* NINE STALLS — ALL VISIBLE TOGETHER */}
          <section className="min-h-0 min-w-0">
            <div className="market-plaza relative">
              {ITEMS.map((item, index) => (
                <Stall
                  key={item.id}
                  item={item}
                  index={index}
                  inventory={inventory}
                  usedBargains={usedBargains}
                  coins={coins}
                  isOver={isOver}
                  buy={buy}
                  barter={barter}
                  sell={sell}
                />
              ))}
            </div>
          </section>

          {/* RIGHT HUD — NO WANDERING TRADER PANEL */}
          <aside className="market-sidebar min-w-0">

            {/* Purse and remaining exchanges */}
            <div className="pixel-frame grid grid-cols-2 gap-1.5 bg-[#17191c] p-2">
              <div className="border-2 border-[#67543a] bg-[#242322] p-2">
                <p className="font-mono text-[9px] tracking-wider text-[#e8d5aa] sm:text-[10px]">
                  PURSE
                </p>
                <p className="mt-1 text-lg font-bold text-white sm:text-2xl">
                  <CoinCount coins={coins} />
                </p>
              </div>

              <div className="border-2 border-[#67543a] bg-[#242322] p-2">
                <p className="font-mono text-[8px] tracking-wider text-[#e8d5aa] sm:text-[10px]">
                  EXCHANGES LEFT
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-white sm:text-2xl">
                  {exchangesLeft}<span className="text-[#8e877a]"> / </span>{MAX_EXCHANGES}
                </p>
              </div>
            </div>

            {/* Inventory */}
            <PixelPanel title="YOUR INVENTORY" className="inventory-panel">
              <div className="flex min-h-0 flex-1 flex-wrap content-start gap-1.5 overflow-y-auto border-2 border-[#54483a] bg-[#171819] p-2">
                {inventory.length ? inventory.map(id => (
                  <div
                    key={id}
                    className="flex items-center gap-1 border border-[#9a7d50] bg-[#332b22] px-1.5 py-1 text-[10px] text-[#ffe8bc]"
                  >
                    <span>{byId[id].icon}</span>
                    <span className="font-mono">{byId[id].name}</span>
                  </div>
                )) : (
                  <div className="flex w-full items-center justify-center text-xs text-[#a6a39c]">
                    Empty hands
                  </div>
                )}
              </div>
            </PixelPanel>

            {/* Ledger gets the remaining vertical space */}
            <PixelPanel title="EXCHANGE LEDGER" className="ledger-panel">
              <ol className="ledger-list flex-1 border-2 border-[#54483a] bg-[#171819] p-2">
                {history.length ? history.map((action, index) => (
                  <li
                    key={`${index}-${action}`}
                    className="flex gap-2 border-b border-[#38322a] py-1.5 text-[10px] leading-relaxed text-[#ded6c6]"
                  >
                    <span className="shrink-0 font-mono font-bold text-[#e9bd6c]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span>{action}</span>
                  </li>
                )) : (
                  <li className="flex h-full min-h-[55px] items-center justify-center text-center text-xs text-[#92918c]">
                    No bargains struck yet.
                  </li>
                )}
              </ol>
            </PixelPanel>

            {/* Goal and progress */}
            <PixelPanel title="GOAL AFTER EXCHANGE 10" className="goal-panel">
              <div className="border-2 border-[#65513a] bg-[#342a23] p-2">
                <p className="text-center font-mono text-[10px] text-[#f8e9ce] sm:text-xs">
                  Finish with <span className="font-bold text-[#ffd778]"><CoinCount coins={TARGET_COINS} /></span> exactly.
                </p>

                <div className="mt-2 h-2.5 border border-[#6c5c44] bg-[#171819] p-0.5">
                  <div
                    className="h-full bg-[#d4a34e] transition-all duration-300"
                    style={{ width: `${history.length / MAX_EXCHANGES * 100}%` }}
                  />
                </div>

                <p className="mt-1.5 text-center font-mono text-[9px] text-[#c5b79e]">
                  {history.length} OF {MAX_EXCHANGES} EXCHANGES USED
                </p>
              </div>
            </PixelPanel>

            {result && (
              <div
                role="status"
                className={`border-2 p-2 font-mono text-[10px] leading-relaxed ${
                  result === 'won'
                    ? 'border-emerald-400 bg-[#183d2c] text-emerald-100'
                    : 'border-rose-400 bg-[#471e22] text-rose-100'
                }`}
              >
                <p className="mb-1 font-black">
                  {result === 'won' ? '🏆 MARKET MASTER!' : '📕 MARKET CLOSED'}
                </p>
                {result === 'won'
                  ? 'Perfect deal! You finish with exactly seven coins.'
                  : `You finished with ${coins} coins instead of seven.`}
              </div>
            )}

            {/* Compact status and actions for smaller screens */}
            <div className="mobile-status hidden items-center justify-between border-2 border-[#a77d42] bg-[#201e1d] p-2 font-mono text-[10px]">
              <span>ITEMS: {inventory.length}</span>
              <span>USED: {usedBargains.length}/9</span>
            </div>

            <div className="mobile-actions hidden gap-1">
              <button
                type="button"
                onClick={restart}
                className="pixel-frame flex-1 bg-[#b7353b] px-2 py-2 font-mono text-[10px] font-black text-white hover:bg-[#d4484d]"
              >
                ↻ RESET
              </button>
              <button
                type="button"
                onClick={() => setStarted(false)}
                className="flex-1 border-2 border-[#a77d42] bg-[#242322] px-2 py-2 font-mono text-[10px] font-bold text-[#f5d99e]"
              >
                ? RULES
              </button>
            </div>

            <button
              type="button"
              onClick={restart}
              className="pixel-frame w-full bg-[#b7353b] px-3 py-2 font-mono text-xs font-black text-white transition hover:bg-[#d4484d]"
            >
              ↻ Start Over
            </button>

            <p className="px-1 text-center font-mono text-[9px] leading-relaxed text-[#f1e2c4]">
              EACH ITEM BARGAIN CAN BE CLAIMED ONLY ONCE.
              <br />
              PLAN YOUR PURCHASES, TRADES AND SALES CAREFULLY.
            </p>

            <button
              type="button"
              onClick={() => setStarted(false)}
              className="w-full border-2 border-[#a77d42] bg-[#242322] px-3 py-1.5 font-mono text-[10px] font-bold text-[#f5d99e] transition hover:bg-[#393027]"
            >
              ? VIEW INSTRUCTIONS
            </button>

          </aside>
        </div>
      </div>
    </main>
  )
}
