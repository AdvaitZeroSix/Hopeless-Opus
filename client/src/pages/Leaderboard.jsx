// Leaderboard.jsx

import Navbar from "../components/Navbar"
import assetMap from "../story/cloudinaryAssetMap.json"

const bgVideo = assetMap['assets/home-page-bg.mp4']

const STATS = [
  { label: "Total Players", value: "1,248" },
  { label: "Active Players", value: "317" },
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
    ? "h-[105px] w-[105px] md:h-[135px] md:w-[135px]"
    : "h-[84px] w-[84px] md:h-[105px] md:w-[105px]"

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
    <div className="flex flex-col items-center">

      {/* MEDALLION */}
      <div
        className={`relative ${size} shrink-0 rounded-full bg-gradient-to-br ${tone.outer} p-[3px] shadow-[0_6px_12px_rgba(0,0,0,0.65)]`}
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
    <div className="relative h-screen w-full overflow-hidden font-sans">

      {/* =====================================================
          BACKGROUND VIDEO
      ====================================================== */}
      <video
        className="fixed inset-0 -z-20 h-full w-full object-cover"
        src={bgVideo}
        autoPlay
        loop
        muted
        playsInline
      />

      {/* DARK OVERLAY */}
      <div className="fixed inset-0 -z-10 bg-[#291704]/75" />


      {/* =====================================================
          NAVBAR
      ====================================================== */}
      <div className="relative z-20">
        <Navbar />
      </div>


      {/* =====================================================
          MAIN CONTENT
      ====================================================== */}
      <main className="relative z-10 h-[calc(100vh-63px)] w-full overflow-hidden px-4 py-5 md:px-6 md:py-7">

        <div className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col">


          {/* =================================================
              STATS
          ================================================= */}
          <div className="shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,0.55)]">

            {/* OUTER BORDER */}
            <div
              className="bg-[#8c704b] p-[1.5px] md:p-[2px]"
              style={{
                clipPath:
                  "polygon(16px 0, calc(100% - 16px) 0, 100% 16px, 100% calc(100% - 16px), calc(100% - 16px) 100%, 16px 100%, 0 calc(100% - 16px), 0 16px)",
              }}
            >

              {/* INNER PANEL */}
              <div
                className="flex w-full bg-[#b29a76] py-4 md:py-5"
                style={{
                  clipPath:
                    "polygon(15px 0, calc(100% - 15px) 0, 100% 15px, 100% calc(100% - 15px), calc(100% - 15px) 100%, 15px 100%, 0 calc(100% - 15px), 0 15px)",
                }}
              >

                {/* TOTAL PLAYERS */}
                <div className="flex flex-1 flex-col items-center justify-center">

                  <div className="mb-1 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-[#4b3825] md:mb-2 md:gap-2 md:text-xs">

                    <span className="text-sm leading-none text-[#d99a3d] md:text-base">
                      ⚜
                    </span>

                    <span>{STATS[0].label}</span>

                  </div>

                  <p className="font-serif text-xl text-[#2d1c0f] md:text-3xl">
                    {STATS[0].value}
                  </p>

                </div>


                {/* DIVIDER */}
                <div className="relative w-[1px] bg-[#8c704b]">

                  <div className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#8c704b]" />

                  <div className="absolute bottom-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 translate-y-1/2 rotate-45 bg-[#8c704b]" />

                </div>


                {/* ACTIVE PLAYERS */}
                <div className="flex flex-1 flex-col items-center justify-center">

                  <div className="mb-1 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-[#4b3825] md:mb-2 md:gap-2 md:text-xs">

                    <span className="text-sm leading-none text-[#d99a3d] md:text-base">
                      ⚜
                    </span>

                    <span>{STATS[1].label}</span>

                  </div>

                  <p className="font-serif text-xl text-[#2d1c0f] md:text-3xl">
                    {STATS[1].value}
                  </p>

                </div>

              </div>
            </div>
          </div>


          {/* =================================================
              TOP 3 MEDALLIONS
          ================================================== */}
          <div className="flex shrink-0 items-start justify-center gap-8 py-6 md:gap-20 md:py-8">

            {displayTop3.map((team) => (
              <div
                key={team.id}
                className="flex flex-col items-center"
              >

                <Medallion
                  rank={team.rank}
                  avatar={team.avatar}
                />

                {/* TEAM NAME */}
                <div
                  className={`mt-2 text-center font-serif font-semibold uppercase tracking-wide text-[#e5d3ad] ${
                    team.rank === 1
                      ? "text-sm md:text-base"
                      : "text-xs md:text-sm"
                  }`}
                >
                  {team.name}
                </div>

              </div>
            ))}

          </div>


          {/* =================================================
              LEADERBOARD TABLE
          ================================================== */}
          <div className="relative min-h-0 flex-1 drop-shadow-[0_12px_24px_rgba(0,0,0,0.7)]">

            {/* OUTER BORDER */}
            <div
              className="h-full w-full bg-[#8c704b] p-[1.5px] md:p-[2px]"
              style={{
                clipPath:
                  "polygon(20px 0, calc(100% - 20px) 0, 100% 20px, 100% calc(100% - 20px), calc(100% - 20px) 100%, 20px 100%, 0 calc(100% - 20px), 0 20px)",
              }}
            >

              {/* INNER PANEL */}
              <div
                className="flex h-full min-h-0 w-full flex-col bg-[#b29a76] px-6 pb-5 pt-7 md:px-16 md:pb-7 md:pt-9"
                style={{
                  clipPath:
                    "polygon(19px 0, calc(100% - 19px) 0, 100% 19px, 100% calc(100% - 19px), calc(100% - 19px) 100%, 19px 100%, 0 calc(100% - 19px), 0 19px)",
                }}
              >

                {/* TABLE HEADER */}
                <div className="mb-1.5 flex shrink-0 items-center border-b-2 border-[#8c704b] pb-2.5 font-serif text-[12px] tracking-widest text-[#3f2b1b] md:mb-2 md:pb-3 md:text-sm">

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


                {/* =================================================
                    ONLY THIS SECTION SCROLLS
                ================================================== */}
                <div className="min-h-0 flex-1 overflow-y-auto pr-2 [scrollbar-color:#8c704b_transparent] [scrollbar-width:thin] hover:[scrollbar-color:#60482e_transparent] md:pr-5">

                  {restOfTeams.map((team, index) => {

                    const rank = index + 4

                    return (
                      <div
                        key={team.id}
                        className="flex h-14 shrink-0 items-center border-b border-[#9d835f] text-[#2d1c0f] md:h-16"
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


            {/* =================================================
                TOP ORNAMENT
            ================================================== */}
            <div className="absolute -top-[14px] left-1/2 flex -translate-x-1/2 items-center justify-center bg-[#291704] px-3 md:-top-[16px] md:px-4">

              <span className="text-xl text-[#d99a3d] md:text-2xl">
                ⚜
              </span>

            </div>


            {/* =================================================
                BOTTOM ORNAMENT
            ================================================== */}
            <div className="absolute -bottom-[14px] left-1/2 flex -translate-x-1/2 items-center justify-center bg-[#291704] px-3 md:-bottom-[16px] md:px-4">

              <span className="text-xl text-[#d99a3d] md:text-2xl">
                ⚜
              </span>

            </div>

          </div>

        </div>

      </main>

    </div>
  )
}