// Leaderboard.jsx
// Full-screen responsive leaderboard UI (4-row scroll)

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
      className={`relative ${size} rounded-full bg-gradient-to-br ${tone.outer} p-[3px] shadow-[0_6px_12px_rgba(0,0,0,0.6)]`}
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
  const restOfTeams = teams.slice(3)

  const displayTop3 = [
    { ...top3[1], rank: 2 },
    { ...top3[0], rank: 1 },
    { ...top3[2], rank: 3 },
  ]

  return (
    <div className="min-h-screen w-full bg-[#1c100b] font-sans selection:bg-amber-900/30">

      {/* NAVBAR */}
      <Navbar />

      {/* LEADERBOARD CONTENT */}
      <div className="flex min-h-screen w-full flex-col items-center px-4 py-8 md:py-12">

        <div className="w-full max-w-5xl flex flex-col h-full flex-1 mb-12">

          {/* STATS */}
          <div className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]">
            <div className="bg-[#a38768] p-[1.5px] md:p-[2px] [clip-path:polygon(12px_0,calc(100%-12px)_0,100%_12px,100%_calc(100%-12px),calc(100%-12px)_100%,12px_100%,0_calc(100%-12px),0_12px)] md:[clip-path:polygon(16px_0,calc(100%-16px)_0,100%_16px,100%_calc(100%-16px),calc(100%-16px)_100%,16px_100%,0_calc(100%-16px),0_16px)]">
              <div className="flex w-full bg-[#f0e9d9] py-4 md:py-6 [clip-path:polygon(11px_0,calc(100%-11px)_0,100%_11px,100%_calc(100%-11px),calc(100%-11px)_100%,11px_100%,0_calc(100%-11px),0_11px)] md:[clip-path:polygon(15px_0,calc(100%-15px)_0,100%_15px,100%_calc(100%-15px),calc(100%-15px)_100%,15px_100%,0_calc(100%-15px),0_15px)]">

                <div className="flex flex-1 flex-col items-center justify-center">
                  <div className="mb-1.5 md:mb-2 flex items-center gap-1.5 md:gap-2 text-[9px] md:text-xs font-bold uppercase tracking-widest text-[#7a5e42]">
                    <span className="text-sm md:text-base leading-none text-[#a38768]">
                      ⚜
                    </span>
                    <span>{STATS[0].label}</span>
                  </div>

                  <p className="font-serif text-xl md:text-3xl text-[#4a3525]">
                    {STATS[0].value}
                  </p>
                </div>

                <div className="relative w-[1px] bg-[#a38768]">
                  <div className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#a38768]" />
                  <div className="absolute bottom-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 translate-y-1/2 rotate-45 bg-[#a38768]" />
                </div>

                <div className="flex flex-1 flex-col items-center justify-center">
                  <div className="mb-1.5 md:mb-2 flex items-center gap-1.5 md:gap-2 text-[9px] md:text-xs font-bold uppercase tracking-widest text-[#7a5e42]">
                    <span className="text-sm md:text-base leading-none text-[#a38768]">
                      ⚜
                    </span>
                    <span>{STATS[1].label}</span>
                  </div>

                  <p className="font-serif text-xl md:text-3xl text-[#4a3525]">
                    {STATS[1].value}
                  </p>
                </div>

                <div className="relative w-[1px] bg-[#a38768]">
                  <div className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#a38768]" />
                  <div className="absolute bottom-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 translate-y-1/2 rotate-45 bg-[#a38768]" />
                </div>

                <div className="flex flex-1 flex-col items-center justify-center">
                  <div className="mb-1.5 md:mb-2 flex items-center gap-1.5 md:gap-2 text-[9px] md:text-xs font-bold uppercase tracking-widest text-[#7a5e42]">
                    <span className="text-sm md:text-base leading-none text-[#a38768]">
                      ⚜
                    </span>
                    <span>{STATS[2].label}</span>
                  </div>

                  <p className="font-serif text-xl md:text-3xl text-[#4a3525]">
                    {STATS[2].value}
                  </p>
                </div>

              </div>
            </div>
          </div>

          {/* TOP 3 */}
          <div className="my-10 md:my-12 flex items-center justify-center gap-6 md:gap-16">
            {displayTop3.map((team) => (
              <Medallion
                key={team.id}
                rank={team.rank}
                avatar={team.avatar}
              />
            ))}
          </div>

          {/* LEADERBOARD TABLE */}
          <div className="relative w-full flex-1 flex flex-col drop-shadow-[0_12px_24px_rgba(0,0,0,0.7)]">

            <div className="flex-1 bg-[#a38768] p-[1.5px] md:p-[2px] [clip-path:polygon(14px_0,calc(100%-14px)_0,100%_14px,100%_calc(100%-14px),calc(100%-14px)_100%,14px_100%,0_calc(100%-14px),0_14px)] md:[clip-path:polygon(20px_0,calc(100%-20px)_0,100%_20px,100%_calc(100%-20px),calc(100%-20px)_100%,20px_100%,0_calc(100%-20px),0_20px)]">

              <div className="h-full bg-[#f0e9d9] px-8 md:px-16 pb-8 md:pb-10 pt-10 md:pt-12 [clip-path:polygon(13px_0,calc(100%-13px)_0,100%_13px,100%_calc(100%-13px),calc(100%-13px)_100%,13px_100%,0_calc(100%-13px),0_13px)] md:[clip-path:polygon(19px_0,calc(100%-19px)_0,100%_19px,100%_calc(100%-19px),calc(100%-19px)_100%,19px_100%,0_calc(100%-19px),0_19px)]">

                {/* TABLE HEADER */}
                <div className="mb-2 md:mb-3 flex items-center border-b-2 border-[#a38768] pb-3 md:pb-4 font-serif text-[13px] md:text-sm tracking-widest text-[#5c4632]">
                  <span className="w-16 md:w-32 text-left">
                    RANK
                  </span>

                  <span className="flex-1 text-center">
                    TEAM
                  </span>

                  <span className="w-20 md:w-32 text-right">
                    SCORE
                  </span>
                </div>

                {/* TEAM ROWS */}
                <div className="flex h-[224px] md:h-[256px] flex-col overflow-y-auto pr-4 md:pr-5 [scrollbar-width:thin] [scrollbar-color:#a38768_transparent] hover:[scrollbar-color:#7a5e42_transparent]">

                  {restOfTeams.map((team, index) => {
                    const rank = index + 4

                    return (
                      <div
                        key={team.id}
                        className="flex h-14 md:h-16 shrink-0 items-center border-b border-[#bfae9c] text-[#4a3525]"
                      >
                        <span className="w-16 md:w-32 text-left font-serif text-[17px] md:text-xl">
                          {rank}.
                        </span>

                        <span className="flex-1 text-center font-sans text-sm md:text-lg font-semibold uppercase tracking-wide">
                          {team.name}
                        </span>

                        <span className="w-20 md:w-32 text-right font-serif text-[17px] md:text-xl">
                          {team.score.toLocaleString()}
                        </span>
                      </div>
                    )
                  })}

                </div>
              </div>
            </div>

            {/* TOP ORNAMENT */}
            <div className="absolute -top-[14px] md:-top-[16px] left-1/2 flex -translate-x-1/2 items-center justify-center bg-[#1c100b] px-3 md:px-4">
              <span className="text-xl md:text-2xl text-[#a38768]">
                ⚜
              </span>
            </div>

            {/* BOTTOM ORNAMENT */}
            <div className="absolute -bottom-[14px] md:-bottom-[16px] left-1/2 flex -translate-x-1/2 items-center justify-center bg-[#1c100b] px-3 md:px-4">
              <span className="text-xl md:text-2xl text-[#a38768]">
                
              </span>
            </div>

          </div>

        </div>
      </div>
    </div>
  )
}