// Leaderboard.jsx
// Single-file leaderboard UI, matched to the reference design. Tailwind utility
// classes only — no external CSS, no inline styles.

const STATS = [
  { label: 'Total Players', value: '1,248' },
  { label: 'Active Players', value: '317' },
  { label: 'Rank', value: '—' },
]

// --- MOCK DATA ---
// In a real app, this would be passed in as a prop (e.g., <Leaderboard data={myBackendData} />)
const MOCK_TEAMS = [
  { id: 't1', name: 'Phantom Troupe', score: 15420, avatar: null },
  { id: 't2', name: 'Crimson Vow', score: 14200, avatar: null },
  { id: 't3', name: 'Azure Dragons', score: 13850, avatar: null },
]

// Generate ranks 4 through 50 dynamically to simulate a large fetched dataset
for (let i = 4; i <= 50; i++) {
  MOCK_TEAMS.push({
    id: `t${i}`,
    name: `Team ${String.fromCharCode(64 + (i % 26 === 0 ? 26 : i % 26))}-${i}`, // e.g., Team D-4
    score: 13000 - i * 150,
  })
}
// -----------------

function Medallion({ rank, avatar }) {
  const isGold = rank === 1
  const size = isGold ? 'h-[110px] w-[110px]' : 'h-[88px] w-[88px]'
  
  // Metallic palettes replicating the intricate rings
  const tone =
    rank === 1
      ? { outer: 'from-[#f3cd78] via-[#c2933d] to-[#73501a]', inner: 'border-[#d1a34d]' }
      : rank === 2
        ? { outer: 'from-[#e2e8f0] via-[#94a3b8] to-[#475569]', inner: 'border-[#a0b0c4]' }
        : { outer: 'from-[#e0a677] via-[#ab6832] to-[#5c3312]', inner: 'border-[#bd753c]' }

  return (
    <div className={`relative ${size} rounded-full bg-gradient-to-br ${tone.outer} p-[3px] shadow-[0_6px_12px_rgba(0,0,0,0.6)]`}>
      <div className="h-full w-full rounded-full bg-[#1c100b] p-[3px]">
        <div className={`h-full w-full rounded-full border-[2px] border-dashed ${tone.inner} bg-[#140b07] p-[3px]`}>
          {avatar ? (
            <img
              src={avatar}
              alt={`Rank ${rank} player`}
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <div className="h-full w-full rounded-full bg-[repeating-linear-gradient(-45deg,rgba(255,255,255,0.025)_0,rgba(255,255,255,0.025)_1px,transparent_1px,transparent_6px)]" />
          )}
        </div>
      </div>
    </div>
  )
}

export default function Leaderboard({ teams = MOCK_TEAMS }) {
  // Separate top 3 from the rest
  const top3 = teams.slice(0, 3)
  const restOfTeams = teams.slice(3)

  // Reorder top 3 visually: 2nd Place, 1st Place, 3rd Place
  const displayTop3 = [
    { ...top3[1], rank: 2 },
    { ...top3[0], rank: 1 },
    { ...top3[2], rank: 3 },
  ]

  return (
    <div className="min-h-screen w-full bg-[#1c100b] px-4 py-12 font-sans selection:bg-amber-900/30">
      <div className="mx-auto w-full max-w-[420px]">
        
        {/* Top Stat Bar */}
        <div className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]">
          {/* Outer Border with Clipped Corners */}
          <div className="bg-[#a38768] p-[1.5px] [clip-path:polygon(12px_0,calc(100%-12px)_0,100%_12px,100%_calc(100%-12px),calc(100%-12px)_100%,12px_100%,0_calc(100%-12px),0_12px)]">
            {/* Inner Parchment Background */}
            <div className="flex w-full bg-[#f0e9d9] py-4 [clip-path:polygon(11px_0,calc(100%-11px)_0,100%_11px,100%_calc(100%-11px),calc(100%-11px)_100%,11px_100%,0_calc(100%-11px),0_11px)]">
              
              <div className="flex flex-1 flex-col items-center justify-center">
                <div className="mb-1.5 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-[#7a5e42]">
                  <span className="text-sm leading-none text-[#a38768]">⚜</span>
                  <span>{STATS[0].label}</span>
                </div>
                <p className="font-serif text-xl text-[#4a3525]">{STATS[0].value}</p>
              </div>

              {/* Vertical Divider with Diamond ends */}
              <div className="relative w-[1px] bg-[#a38768]">
                <div className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#a38768]" />
                <div className="absolute bottom-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 translate-y-1/2 rotate-45 bg-[#a38768]" />
              </div>

              <div className="flex flex-1 flex-col items-center justify-center">
                <div className="mb-1.5 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-[#7a5e42]">
                  <span className="text-sm leading-none text-[#a38768]">⚜</span>
                  <span>{STATS[1].label}</span>
                </div>
                <p className="font-serif text-xl text-[#4a3525]">{STATS[1].value}</p>
              </div>

              {/* Vertical Divider with Diamond ends */}
              <div className="relative w-[1px] bg-[#a38768]">
                <div className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#a38768]" />
                <div className="absolute bottom-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 translate-y-1/2 rotate-45 bg-[#a38768]" />
              </div>

              <div className="flex flex-1 flex-col items-center justify-center">
                <div className="mb-1.5 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-[#7a5e42]">
                  <span className="text-sm leading-none text-[#a38768]">⚜</span>
                  <span>{STATS[2].label}</span>
                </div>
                <p className="font-serif text-xl text-[#4a3525]">{STATS[2].value}</p>
              </div>

            </div>
          </div>
        </div>

        {/* Top 3 Medallions */}
        <div className="my-10 flex items-center justify-center gap-5">
          {displayTop3.map((team) => (
            <Medallion key={team.id} rank={team.rank} avatar={team.avatar} />
          ))}
        </div>

        {/* Ranking Board */}
        <div className="relative w-full drop-shadow-[0_12px_24px_rgba(0,0,0,0.7)]">
          <div className="bg-[#a38768] p-[1.5px] [clip-path:polygon(14px_0,calc(100%-14px)_0,100%_14px,100%_calc(100%-14px),calc(100%-14px)_100%,14px_100%,0_calc(100%-14px),0_14px)]">
            <div className="bg-[#f0e9d9] px-8 pb-10 pt-10 [clip-path:polygon(13px_0,calc(100%-13px)_0,100%_13px,100%_calc(100%-13px),calc(100%-13px)_100%,13px_100%,0_calc(100%-13px),0_13px)]">
              
              {/* Header - Stays pinned at the top */}
              <div className="mb-2 flex items-center border-b border-[#a38768] pb-3 font-serif text-[13px] tracking-widest text-[#5c4632]">
                <span className="w-12 text-left">RANK</span>
                <span className="flex-1 text-center">PLAYER</span>
                <span className="w-16 text-right">SCORE</span>
              </div>

              {/* Scrollable List Container */}
              <div className="flex max-h-[350px] flex-col overflow-y-auto pr-2 [scrollbar-width:thin] [scrollbar-color:#a38768_transparent] hover:[scrollbar-color:#7a5e42_transparent]">
                {restOfTeams.map((team, index) => {
                  const rank = index + 4 // Since the top 3 are separated out
                  
                  return (
                    <div key={team.id} className="flex h-14 shrink-0 items-center border-b border-[#bfae9c] text-[#4a3525]">
                      <span className="w-12 text-left font-serif text-[17px]">{rank}.</span>
                      <span className="flex-1 text-center font-sans text-sm font-medium uppercase tracking-wide">{team.name}</span>
                      <span className="w-16 text-right font-serif text-[17px]">{team.score.toLocaleString()}</span>
                    </div>
                  )
                })}
              </div>

            </div>
          </div>

          {/* Overlapping Top Ornament */}
          <div className="absolute -top-[14px] left-1/2 flex -translate-x-1/2 items-center justify-center bg-[#1c100b] px-3">
            <span className="text-xl text-[#a38768]">⚜</span>
          </div>
          
          {/* Overlapping Bottom Ornament */}
          <div className="absolute -bottom-[14px] left-1/2 flex -translate-x-1/2 items-center justify-center bg-[#1c100b] px-3">
            <span className="text-xl text-[#a38768]">⚜</span>
          </div>
        </div>

      </div>
    </div>
  )
}