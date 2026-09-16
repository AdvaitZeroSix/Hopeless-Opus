// Leaderboard.jsx

import Navbar from "../components/Navbar"

const STATS = [
  { label: "Total Players", value: "1,248" },
  { label: "Active Players", value: "317" },
  { label: "Rank", value: "—" },
]

const MOCK_TEAMS = [
  { id: "t1", name: "Phantom Troupe", score: 15420, avatar: null },
  { id: "t2", name: "Crimson Vow", score: 14200, avatar: null },
  { id: "t3", name: "Azure Dragons", score: 13850, avatar: null },
]

for (let i = 4; i <= 50; i++) {
  MOCK_TEAMS.push({
    id: `t${i}`,
    name: `Team ${String.fromCharCode(
      64 + (i % 26 === 0 ? 26 : i % 26)
    )}-${i}`,
    score: 13000 - i * 150,
    avatar: null,
  })
}

function Medallion({ rank, avatar }) {
  const isGold = rank === 1

  const size = isGold
    ? "h-[110px] w-[110px] md:h-[140px] md:w-[140px]"
    : "h-[88px] w-[88px] md:h-[110px] md:w-[110px]"

  const tone =
    rank === 1
      ? {
          outer: "from-[#f3cd78] via-[#c2933d] to-[#73501a]",
          inner: "border-[#d1a34d]",
        }
      : rank === 2
        ? {
            outer: "from-[#e2e8f0] via-[#94a3b8] to-[#475569]",
            inner: "border-[#a0b0c4]",
          }
        : {
            outer: "from-[#e0a677] via-[#ab6832] to-[#5c3312]",
            inner: "border-[#bd753c]",
          }

  return (
    <div
      className={`relative ${size} shrink-0 rounded-full bg-gradient-to-br ${tone.outer} p-[3px] shadow-[0_6px_12px_rgba(0,0,0,0.6)]`}
    >
      <div className="h-full w-full rounded-full bg-[#1c100b] p-[3px] md:p-[4px]">
        <div
          className={`h-full w-full rounded-full border-[2px] border-dashed ${tone.inner} bg-[#140b07] p-[3px] md:p-[4px]`}
        >
          {avatar ? (
            <img
              src={avatar}
              alt={`Rank ${rank} player`}
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <div className="h-full w-full rounded-full bg-[repeating-linear-gradient(-45deg,rgba(255,255,255,0.025)_0,rgba(255,255,255,0.025)_1px,transparent_1px,transparent_6px)] md:bg-[repeating-linear-gradient(-45deg,rgba(255,255,255,0.025)_0,rgba(255,255,255,0.025)_2px,transparent_2px,transparent_8px)]" />
          )}
        </div>
      </div>
    </div>
  )
}

export default function Leaderboard({ teams = MOCK_TEAMS }) {
  const top3 = teams.slice(0, 3)

  const displayTop3 = [
    { ...top3[1], rank: 2 },
    { ...top3[0], rank: 1 },
    { ...top3[2], rank: 3 },
  ]

  return (
    <div className="h-screen w-full overflow-hidden bg-[#291704] font-sans selection:bg-amber-900/30">

      {/* ================= NAVBAR ================= */}
      <Navbar />

      {/* ================= PAGE CONTENT ================= */}
      <main className="h-[calc(100vh-63px)] w-full overflow-hidden px-4 py-6 md:px-6 md:py-8">

        <div className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col">

          {/* ================= STATS ================= */}
          <div className="shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]">

            <div
              className="bg-[#a38768] p-[1.5px] md:p-[2px]"
              style={{
                clipPath:
                  "polygon(16px 0, calc(100% - 16px) 0, 100% 16px, 100% calc(100% - 16px), calc(100% - 16px) 100%, 16px 100%, 0 calc(100% - 16px), 0 16px)",
              }}
            >
              <div
                className="flex w-full bg-[#f0e9d9] py-4 md:py-5"
                style={{
                  clipPath:
                    "polygon(15px 0, calc(100% - 15px) 0, 100% 15px, 100% calc(100% - 15px), calc(100% - 15px) 100%, 15px 100%, 0 calc(100% - 15px), 0 15px)",
                }}
              >

                {/* TOTAL PLAYERS */}
                <div className="flex flex-1 flex-col items-center justify-center">
                  <div className="mb-1 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-[#7a5e42] md:mb-2 md:gap-2 md:text-xs">
                    <span className="text-sm leading-none text-[#a38768] md:text-base">
                      ⚜
                    </span>

                    <span>{STATS[0].label}</span>
                  </div>

                  <p className="font-serif text-xl text-[#4a3525] md:text-3xl">
                    {STATS[0].value}
                  </p>
                </div>

                {/* DIVIDER */}
                <div className="relative w-[1px] bg-[#a38768]">
                  <div className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#a38768]" />
                  <div className="absolute bottom-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 translate-y-1/2 rotate-45 bg-[#a38768]" />
                </div>

                {/* ACTIVE PLAYERS */}
                <div className="flex flex-1 flex-col items-center justify-center">
                  <div className="mb-1 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-[#7a5e42] md:mb-2 md:gap-2 md:text-xs">
                    <span className="text-sm leading-none text-[#a38768] md:text-base">
                      ⚜
                    </span>

                    <span>{STATS[1].label}</span>
                  </div>

                  <p className="font-serif text-xl text-[#4a3525] md:text-3xl">
                    {STATS[1].value}
                  </p>
                </div>

                {/* DIVIDER */}
                <div className="relative w-[1px] bg-[#a38768]">
                  <div className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#a38768]" />
                  <div className="absolute bottom-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 translate-y-1/2 rotate-45 bg-[#a38768]" />
                </div>

                {/* RANK */}
                <div className="flex flex-1 flex-col items-center justify-center">
                  <div className="mb-1 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-[#7a5e42] md:mb-2 md:gap-2 md:text-xs">
                    <span className="text-sm leading-none text-[#a38768] md:text-base">
                      ⚜
                    </span>

                    <span>{STATS[2].label}</span>
                  </div>

                  <p className="font-serif text-xl text-[#4a3525] md:text-3xl">
                    {STATS[2].value}
                  </p>
                </div>

              </div>
            </div>
          </div>


          {/* ================= TOP 3 MEDALLIONS ================= */}
          <div className="flex shrink-0 items-center justify-center gap-6 py-8 md:gap-16 md:py-10">

            {displayTop3.map((team) => (
              <Medallion
                key={team.id}
                rank={team.rank}
                avatar={team.avatar}
              />
            ))}

          </div>


          {/* ================= LEADERBOARD ================= */}
          <div className="relative min-h-0 flex-1 drop-shadow-[0_12px_24px_rgba(0,0,0,0.7)]">

            {/* OUTER BORDER */}
            <div
              className="h-full w-full bg-[#a38768] p-[1.5px] md:p-[2px]"
              style={{
                clipPath:
                  "polygon(20px 0, calc(100% - 20px) 0, 100% 20px, 100% calc(100% - 20px), calc(100% - 20px) 100%, 20px 100%, 0 calc(100% - 20px), 0 20px)",
              }}
            >

              {/* INNER CREAM PANEL */}
              <div
                className="flex h-full min-h-0 w-full flex-col bg-[#f0e9d9] px-6 pb-6 pt-8 md:px-16 md:pb-8 md:pt-10"
                style={{
                  clipPath:
                    "polygon(19px 0, calc(100% - 19px) 0, 100% 19px, 100% calc(100% - 19px), calc(100% - 19px) 100%, 19px 100%, 0 calc(100% - 19px), 0 19px)",
                }}
              >

                {/* TABLE HEADER */}
                <div className="mb-2 flex shrink-0 items-center border-b-2 border-[#a38768] pb-3 font-serif text-[12px] tracking-widest text-[#5c4632] md:mb-3 md:pb-4 md:text-sm">

                  <span className="w-16 text-left md:w-32">
                    RANK
                  </span>

                  <span className="flex-1 text-center">
                    TEAM
                  </span>

                  <span className="w-20 text-right md:w-32">
                    SCORE
                  </span>

                </div>


                {/* ================= SCROLLABLE ROWS ================= */}
                <div className="min-h-0 flex-1 overflow-y-auto pr-2 [scrollbar-color:#a38768_transparent] [scrollbar-width:thin] hover:[scrollbar-color:#7a5e42_transparent] md:pr-5">

                  {teams.map((team, index) => {
                    const rank = index + 1

                    return (
                      <div
                        key={team.id}
                        className="flex h-14 shrink-0 items-center border-b border-[#bfae9c] text-[#4a3525] md:h-16"
                      >

                        {/* RANK */}
                        <span className="w-16 text-left font-serif text-[16px] md:w-32 md:text-xl">
                          {rank}.
                        </span>

                        {/* TEAM */}
                        <span className="flex-1 truncate px-2 text-center font-sans text-[13px] font-semibold uppercase tracking-wide md:px-4 md:text-lg">
                          {team.name}
                        </span>

                        {/* SCORE */}
                        <span className="w-20 text-right font-serif text-[16px] md:w-32 md:text-xl">
                          {team.score.toLocaleString()}
                        </span>

                      </div>
                    )
                  })}

                </div>

              </div>
            </div>


            {/* ================= TOP ORNAMENT ================= */}
            <div className="absolute -top-[14px] left-1/2 flex -translate-x-1/2 items-center justify-center bg-[#291704] px-3 md:-top-[16px] md:px-4">
              <span className="text-xl text-[#a38768] md:text-2xl">
                ⚜
              </span>
            </div>


            {/* ================= BOTTOM ORNAMENT ================= */}
            <div className="absolute -bottom-[14px] left-1/2 flex -translate-x-1/2 items-center justify-center bg-[#291704] px-3 md:-bottom-[16px] md:px-4">
              <span className="text-xl text-[#a38768] md:text-2xl">
                ⚜
              </span>
            </div>

          </div>

        </div>
      </main>
    </div>
  )
}