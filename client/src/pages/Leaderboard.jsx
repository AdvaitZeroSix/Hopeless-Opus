// Leaderboard.jsx

import { useState, useEffect } from "react"
import Navbar from "../components/Navbar"
import useAuth from "../context/useAuth.jsx"
import { getLeaderboard } from "../lib/api"
import assetMap from "../story/cloudinaryAssetMap.json"

const bgVideo = assetMap['assets/home-page-bg.mp4']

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
          text: "text-[#f3cd78]",
          glow: "drop-shadow-[0_0_8px_rgba(243,205,120,0.4)]",
        }
      : rank === 2
        ? {
            outer: "from-[#e2e8f0] via-[#94a3b8] to-[#475569]",
            inner: "border-[#a0b0c4]",
            text: "text-[#e2e8f0]",
            glow: "drop-shadow-[0_0_8px_rgba(226,232,240,0.3)]",
          }
        : {
            outer: "from-[#e0a677] via-[#ab6832] to-[#5c3312]",
            inner: "border-[#bd753c]",
            text: "text-[#e0a677]",
            glow: "drop-shadow-[0_0_8px_rgba(224,166,119,0.3)]",
          }

  return (
    <div className="flex flex-col items-center">

      {/* MEDALLION */}
      <div
        className={`relative ${size} shrink-0 rounded-full bg-gradient-to-br ${tone.outer} p-[3px] shadow-[0_6px_12px_rgba(0,0,0,0.65)]`}
      >
        <div className="h-full w-full rounded-full bg-[#1c100b] p-[3px] md:p-[4px]">

          <div
            className={`flex h-full w-full items-center justify-center rounded-full border-[2px] border-dashed ${tone.inner} bg-[#140b07] p-[3px] md:p-[4px]`}
          >

            {avatar ? (
              <img
                src={avatar}
                alt={`Rank ${rank} player`}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full select-none flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.04)_0%,transparent_70%)]">
                <span
                  className={`font-serif font-bold leading-none tracking-wider ${
                    isGold ? "text-2xl md:text-3xl" : "text-xl md:text-2xl"
                  } ${tone.text} ${tone.glow}`}
                >
                  {rank === 1 ? "1st" : rank === 2 ? "2nd" : "3rd"}
                </span>
              </div>
            )}

          </div>
        </div>
      </div>

    </div>
  )
}

export default function Leaderboard({ teams: propTeams }) {
  const { token, user } = useAuth()
  const [teams, setTeams] = useState(propTeams || [])
  const [loading, setLoading] = useState(!propTeams)

  useEffect(() => {
    if (propTeams) {
      setTeams(propTeams)
      return
    }

    let isMounted = true
    getLeaderboard()
      .then((data) => {
        if (isMounted && data?.leaderboard) {
          setTeams(data.leaderboard)
        }
      })
      .catch((err) => {
        console.error("Failed to load leaderboard:", err)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [propTeams])

  const top3 = teams.slice(0, 3)
  const restOfTeams = teams.slice(3)

  const myEntry = token && user
    ? teams.find((t) => t.teamId === user.teamId)
    : null
  const ownRow = myEntry
    || (token && user
      ? {
          rank: "—",
          name: user.teamLeader?.name || user.teamId,
          points: user.points ?? 0,
        }
      : null)

  const podiumSlots = [
    top3[1] ? { ...top3[1], rank: 2 } : null,
    top3[0] ? { ...top3[0], rank: 1 } : null,
    top3[2] ? { ...top3[2], rank: 3 } : null,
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

          <h1 className="m-0 shrink-0 text-center font-cinzel text-[clamp(26px,3vw,40px)] font-bold leading-none tracking-[.04em] text-[#e8c877] [text-shadow:0_2px_0_rgb(0_0_0/0.55),0_0_36px_rgb(255_154_61/0.22)]">
            Leaderboard
          </h1>

          {/* =================================================
              TOP 3 MEDALLIONS (PODIUM)
          ================================================== */}
          <div className="mx-auto grid w-full max-w-md shrink-0 grid-cols-3 items-end py-4 md:max-w-xl md:py-5">

            {podiumSlots.map((team, idx) => {
              if (!team) return <div key={`empty-podium-${idx}`} />

              return (
                <div
                  key={team.teamId || team.id || team.rank}
                  className="flex min-w-0 flex-col items-center"
                >

                  {/* MEDALLION WRAPPER: aligns baselines so 1st rises higher while bottoms align */}
                  <div className="flex h-[105px] items-end justify-center md:h-[135px]">
                    <Medallion
                      rank={team.rank}
                      avatar={team.avatar}
                    />
                  </div>

                  {/* TEAM NAME */}
                  <div
                    className={`mt-2 w-full truncate px-1 text-center font-serif font-semibold uppercase tracking-wide text-[#e5d3ad] ${
                      team.rank === 1
                        ? "text-sm md:text-base"
                        : "text-xs md:text-sm"
                    }`}
                    title={team.name}
                  >
                    {team.name}
                  </div>

                  {/* POINTS */}
                  <div
                    className={`mt-0.5 w-full truncate px-1 text-center font-serif tracking-wider ${
                      team.rank === 1
                        ? "text-xs font-bold text-[#f3cd78] md:text-sm"
                        : "text-[11px] font-semibold text-[#d1a34d] md:text-xs"
                    }`}
                  >
                    {(team.points ?? team.score ?? 0).toLocaleString()} PTS
                  </div>

                </div>
              )
            })}

          </div>


          {/* =================================================
              LEADERBOARD TABLE
          ================================================== */}
          <div className="relative min-h-0 flex-1 drop-shadow-[0_12px_24px_rgba(0,0,0,0.7)]">

            {/* OUTER BORDER */}
            <div
              className="h-full w-full bg-[#d6ae67]/70 p-[1.5px] md:p-[2px]"
              style={{
                clipPath:
                  "polygon(20px 0, calc(100% - 20px) 0, 100% 20px, 100% calc(100% - 20px), calc(100% - 20px) 100%, 20px 100%, 0 calc(100% - 20px), 0 20px)",
              }}
            >

              {/* INNER PANEL */}
              <div
                className="flex h-full min-h-0 w-full flex-col bg-[#120a05]/90 px-6 pb-5 pt-7 md:px-16 md:pb-7 md:pt-9"
                style={{
                  clipPath:
                    "polygon(19px 0, calc(100% - 19px) 0, 100% 19px, 100% calc(100% - 19px), calc(100% - 19px) 100%, 19px 100%, 0 calc(100% - 19px), 0 19px)",
                }}
              >

                {/* TABLE HEADER */}
                <div className="mb-1.5 flex shrink-0 items-center border-b-2 border-[#d6ae67]/40 pb-2.5 font-cinzel text-[12px] font-bold tracking-widest text-[#d6ae67] md:mb-2 md:pb-3 md:text-sm">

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

                  {loading && (
                    <div className="py-8 text-center font-serif text-sm tracking-widest text-[#d6ae67]">
                      LOADING RANKINGS...
                    </div>
                  )}

                  {!loading && teams.length === 0 && (
                    <div className="py-8 text-center font-serif text-sm tracking-widest text-[#d6ae67]">
                      NO TEAMS REGISTERED YET
                    </div>
                  )}

                  {restOfTeams.map((team, index) => {

                    const rank = team.rank || index + 4
                    const isMine = Boolean(token && user && team.teamId === user.teamId)

                    return (
                      <div
                        key={team.teamId || team.id || rank}
                        className={`flex h-14 shrink-0 items-center border-b border-[#d6ae67]/15 text-[#ece2d1] transition-colors hover:bg-[#d6ae67]/10 md:h-16 ${isMine ? "bg-[#d6ae67]/15" : ""}`}
                      >

                        {/* RANK */}
                        <span className="w-16 text-left font-cinzel text-[16px] font-bold text-[#d6ae67] md:w-32 md:text-xl">
                          {rank}.
                        </span>


                        {/* TEAM */}
                        <span className="flex-1 truncate px-2 text-center font-cinzel text-[13px] font-semibold uppercase tracking-wide md:px-4 md:text-lg">
                          {team.name}
                        </span>


                        {/* SCORE */}
                        <span className="w-20 text-right font-cinzel text-[16px] font-bold text-[#ecd08a] md:w-32 md:text-xl">
                          {(team.points ?? team.score ?? 0).toLocaleString()}
                        </span>

                      </div>
                    )
                  })}

                </div>

                {/* OWN SCORE — fixed footer, only when logged in */}
                {ownRow && !loading && (
                  <div className="mx-1 mt-2 flex h-11 shrink-0 items-center rounded-lg border border-[#e8c877]/70 bg-[#d6ae67]/15 px-3 text-[#f4ead8] md:mx-2 md:h-12 md:px-4">
                    <span className="w-16 text-left font-serif text-[16px] md:w-32 md:text-xl">
                      {ownRow.rank}.
                    </span>
                    <span className="flex-1 truncate px-2 text-center font-sans text-[13px] font-bold uppercase tracking-wide md:px-4 md:text-lg" title={ownRow.name}>
                      {ownRow.name} ★
                    </span>
                    <span className="w-20 text-right font-serif text-[16px] md:w-32 md:text-xl">
                      {(ownRow.points ?? ownRow.score ?? 0).toLocaleString()}
                    </span>
                  </div>
                )}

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
