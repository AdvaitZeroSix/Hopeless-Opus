import { useEffect, useState } from 'react'

const EMPTY = 'EMPTY'
const SHAPES = ['CIRCLE', 'TRIANGLE', 'SQUARE', 'STAR', 'DIAMOND', 'HEXAGON']
const CYCLE = [EMPTY, ...SHAPES]

const SOLUTION = [
  ['CIRCLE', 'TRIANGLE', 'SQUARE', 'STAR', 'DIAMOND', 'HEXAGON'],
  ['STAR', 'DIAMOND', 'HEXAGON', 'CIRCLE', 'TRIANGLE', 'SQUARE'],
  ['TRIANGLE', 'SQUARE', 'STAR', 'DIAMOND', 'HEXAGON', 'CIRCLE'],
  ['DIAMOND', 'HEXAGON', 'CIRCLE', 'TRIANGLE', 'SQUARE', 'STAR'],
  ['SQUARE', 'STAR', 'DIAMOND', 'HEXAGON', 'CIRCLE', 'TRIANGLE'],
  ['HEXAGON', 'CIRCLE', 'TRIANGLE', 'SQUARE', 'STAR', 'DIAMOND'],
]

const FIXED = new Set([
  '0-0',
  '0-5',
  '1-1',
  '1-3',
  '2-2',
  '2-4',
  '3-0',
  '3-5',
  '4-1',
  '4-4',
  '5-2',
  '5-3',
])

const keyFor = (row, column) => `${row}-${column}`

const formatTime = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(
    seconds % 60,
  ).padStart(2, '0')}`

const initialBoard = () =>
  SOLUTION.map((row, r) =>
    row.map((value, c) =>
      FIXED.has(keyFor(r, c)) ? value : EMPTY,
    ),
  )

const regionKeyFor = (row, column) =>
  `${Math.floor(row / 3)}-${Math.floor(column / 3)}`

const regionValueCounts = SOLUTION.reduce((counts, row, rowIndex) => {
  row.forEach((value, columnIndex) => {
    const region = regionKeyFor(rowIndex, columnIndex)
    const values = counts.get(region) ?? new Map()

    values.set(value, (values.get(value) ?? 0) + 1)
    counts.set(region, values)
  })

  return counts
}, new Map())

function collectConflicts(board) {
  const invalid = new Set()
  const groups = []

  for (let row = 0; row < 6; row += 1) {
    groups.push(
      Array.from({ length: 6 }, (_, col) => [row, col]),
    )
  }

  for (let col = 0; col < 6; col += 1) {
    groups.push(
      Array.from({ length: 6 }, (_, row) => [row, col]),
    )
  }

  for (let startRow = 0; startRow < 6; startRow += 3) {
    for (let startCol = 0; startCol < 6; startCol += 3) {
      const region = []

      for (
        let row = startRow;
        row < startRow + 3;
        row += 1
      ) {
        for (
          let col = startCol;
          col < startCol + 3;
          col += 1
        ) {
          region.push([row, col])
        }
      }

      groups.push({
        cells: region,
        limits: regionValueCounts.get(
          regionKeyFor(startRow, startCol),
        ),
      })
    }
  }

  groups.forEach((group) => {
    const cells = Array.isArray(group) ? group : group.cells
    const placements = new Map()

    cells.forEach(([row, col]) => {
      const value = board[row][col]

      if (value !== EMPTY) {
        placements.set(value, [
          ...(placements.get(value) ?? []),
          [row, col],
        ])
      }
    })

    placements.forEach((valueCells, value) => {
      const limit = group.limits?.get(value) ?? 1

      if (valueCells.length > limit) {
        valueCells.forEach(([row, col]) =>
          invalid.add(keyFor(row, col)),
        )
      }
    })
  })

  return invalid
}


const REVEAL_PATH = [
  '0-0',
  '0-1',
  '0-2',
  '1-2',
  '2-2',
  '2-3',
  '3-3',
  '4-3',
  '4-4',
  '5-4',
  '5-5',
]

function Shape({
  value,
  small = false,
  glowing = false,
}) {
  if (value === EMPTY) return null

  const paths = {
    CIRCLE: <circle cx="50" cy="50" r="29" />,
    TRIANGLE: (
      <polygon points="50,18 82,78 18,78" />
    ),
    SQUARE: (
      <rect x="23" y="23" width="54" height="54" />
    ),
    STAR: (
      <polygon points="50,14 58,38 84,38 63,53 71,80 50,64 29,80 37,53 16,38 42,38" />
    ),
    DIAMOND: (
      <polygon points="50,16 84,50 50,84 16,50" />
    ),
    HEXAGON: (
      <polygon points="50,15 80,32 80,68 50,85 20,68 20,32" />
    ),
  }

  return (
    <svg
      className={[
        small
          ? 'h-6 w-6'
          : 'h-[57%] max-h-[47px] w-[57%] max-w-[47px]',
        'fill-none stroke-current',
        'stroke-[5.4]',
        'stroke-linecap-round',
        'stroke-linejoin-round',
        glowing
          ? 'drop-shadow-[0_0_8px_rgba(255,226,132,1)]'
          : 'drop-shadow-[0_1px_#f6dcaa99]',
      ].join(' ')}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      {paths[value]}
    </svg>
  )
}



function Hallway({
  visible,
  exiting,
  onContinue,
}) {
  const floorTiles = Array.from(
    { length: 36 },
    (_, i) => i,
  )

  return (
    <div
      className={[
        'fixed inset-0 z-50 overflow-hidden',
        'bg-[#020202]',
        'transition-opacity duration-700 ease-in-out',
        exiting
          ? 'pointer-events-none opacity-0'
          : visible
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0',
      ].join(' ')}
    >

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(109,73,30,0.25)_0%,rgba(30,18,9,0.45)_34%,#010101_78%)]" />

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_75%,rgba(205,146,48,0.12),transparent_48%)]" />

      

      <div className={[
        'absolute inset-x-0 top-0 h-[47%] bg-[linear-gradient(180deg,#020202_0%,#090705_55%,#1b1008_100%)] [clip-path:polygon(0_0,100%_0,78%_100%,22%_100%)] transition duration-[1100ms] ease-in-out',
        exiting ? 'scale-110 -translate-y-8 opacity-0' : 'scale-100 opacity-100',
      ].join(' ')} />

      
      <div className="absolute left-1/2 top-[18%] h-px w-[38%] -translate-x-1/2 bg-[#9b6829]/45 shadow-[0_0_14px_rgba(206,153,66,0.35)]" />

      

      <div className="absolute left-0 top-0 h-full w-[30%] bg-[linear-gradient(112deg,#020202_0%,#0b0704_52%,#211207_100%)] [clip-path:polygon(0_0,100%_0,69%_100%,0_100%)]" />

      <div className="absolute right-0 top-0 h-full w-[30%] bg-[linear-gradient(248deg,#020202_0%,#0b0704_52%,#211207_100%)] [clip-path:polygon(100%_0,0_0,31%_100%,100%_100%)]" />

      

      <div className="absolute left-[7%] top-[14%] h-[70%] w-[7.5%] border-x border-[#7b5529]/50 bg-[linear-gradient(90deg,#030302,#2c190b_45%,#0a0603)] shadow-[inset_0_0_32px_rgba(190,128,43,0.13),0_0_25px_rgba(155,98,30,0.08)]" />

      <div className="absolute left-[15.5%] top-[24%] h-[58%] w-[4.2%] border-x border-[#69471f]/45 bg-[linear-gradient(90deg,#020202,#211207,#050302)] shadow-[inset_0_0_22px_rgba(181,121,39,0.1)]" />

      

      <div className="absolute right-[7%] top-[14%] h-[70%] w-[7.5%] border-x border-[#7b5529]/50 bg-[linear-gradient(90deg,#0a0603,#2c190b_55%,#030302)] shadow-[inset_0_0_32px_rgba(190,128,43,0.13),0_0_25px_rgba(155,98,30,0.08)]" />

      <div className="absolute right-[15.5%] top-[24%] h-[58%] w-[4.2%] border-x border-[#69471f]/45 bg-[linear-gradient(90deg,#050302,#211207,#020202)] shadow-[inset_0_0_22px_rgba(181,121,39,0.1)]" />

      

      <div className="absolute left-1/2 top-[18%] h-[46%] w-[29%] -translate-x-1/2 rounded-t-[48%] border-2 border-[#956629]/55 bg-[radial-gradient(ellipse_at_50%_65%,rgba(93,55,19,0.16),#010101_62%)] shadow-[0_0_55px_rgba(174,111,34,0.12),inset_0_0_35px_rgba(207,145,51,0.08)]" />

      <div className="absolute left-1/2 top-[25%] h-[38%] w-[23%] -translate-x-1/2 rounded-t-[46%] border border-[#6c491f]/50 bg-[#010101] shadow-[inset_0_0_35px_rgba(184,119,35,0.08)]" />

      

      <div className="absolute left-1/2 top-[27%] h-[25%] w-[18%] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(184,129,48,0.18)_0%,rgba(111,72,24,0.08)_40%,transparent_72%)] blur-xl" />

      
      <div className="absolute left-1/2 top-[29%] h-12 w-12 -translate-x-1/2 rounded-full border-[5px] border-[#c59443]/35 shadow-[0_0_25px_rgba(202,145,51,0.2)]" />

      <div className="absolute left-[calc(50%+7px)] top-[28.4%] h-12 w-12 -translate-x-1/2 rounded-full bg-[#080503]" />

      

      <div className="absolute left-1/2 top-[27%] h-[36%] w-[34%] -translate-x-1/2 rounded-full bg-[#d3a55b]/[0.045] blur-3xl" />

      <div className="absolute left-1/2 top-[39%] h-[30%] w-[44%] -translate-x-1/2 rounded-full bg-[#c58c3c]/[0.055] blur-[60px]" />

      <div className="absolute left-1/2 top-[29%] h-[35%] w-[24%] -translate-x-1/2">
        <div className="absolute left-1/2 top-[-3%] h-[18%] w-[18%] -translate-x-1/2 rounded-full border-2 border-[#a87938]/70 bg-[radial-gradient(circle_at_42%_35%,#856333,#4a3018_72%,#241508)] shadow-[0_0_18px_rgba(205,151,63,0.16)]" />
        <div className="absolute left-1/2 top-[11%] h-[8%] w-[32%] -translate-x-1/2 rounded-t-[50%] border-t-2 border-[#9c7034]/65" />
        <div className="absolute left-1/2 top-[19%] h-[35%] w-[34%] -translate-x-1/2 rounded-[45%_45%_30%_30%] bg-[linear-gradient(145deg,#76542b,#4a3019_65%,#29170b)] shadow-[inset_5px_2px_10px_rgba(221,174,94,0.12),inset_-6px_-8px_12px_rgba(0,0,0,0.35)]" />
        <div className="absolute left-1/2 top-[23%] h-[12%] w-[20%] -translate-x-1/2 rounded-full bg-[#8a6331]/25" />
        <div className="absolute left-[1%] top-[24%] h-[7%] w-[47%] origin-right -rotate-[17deg] rounded-full bg-[linear-gradient(180deg,#76542b,#3d2714)] shadow-[0_2px_5px_rgba(0,0,0,0.25)]" />
        <div className="absolute right-[1%] top-[24%] h-[7%] w-[47%] origin-left rotate-[17deg] rounded-full bg-[linear-gradient(180deg,#76542b,#3d2714)] shadow-[0_2px_5px_rgba(0,0,0,0.25)]" />
        <div className="absolute left-[7%] top-[40%] h-[7%] w-[41%] origin-right rotate-[12deg] rounded-full bg-[linear-gradient(180deg,#684821,#34200f)]" />
        <div className="absolute right-[7%] top-[40%] h-[7%] w-[41%] origin-left -rotate-[12deg] rounded-full bg-[linear-gradient(180deg,#684821,#34200f)]" />
        <div className="absolute left-1/2 top-[48%] h-[20%] w-[58%] -translate-x-1/2 rounded-[45%_45%_35%_35%] bg-[linear-gradient(180deg,#674721,#34200f)] shadow-[inset_0_4px_8px_rgba(219,168,81,0.08)]" />
        <div className="absolute left-[14%] top-[58%] h-[16%] w-[36%] -rotate-[8deg] rounded-[50%] bg-[#3a2412]" />
        <div className="absolute right-[14%] top-[58%] h-[16%] w-[36%] rotate-[8deg] rounded-[50%] bg-[#3a2412]" />
        <div className="absolute left-1/2 bottom-[1%] h-[7%] w-[72%] -translate-x-1/2 rounded-[50%] bg-[#251508] shadow-[0_0_14px_rgba(194,137,47,0.14)]" />
      </div>
      <div className="absolute left-1/2 top-[29%] h-[38%] w-[29%] -translate-x-1/2 rounded-full bg-[#d2a45b]/[0.045] blur-2xl" />
      <div className="absolute left-1/2 top-[28%] h-16 w-16 -translate-x-1/2 rounded-full border border-[#b9843b]/35 shadow-[0_0_24px_rgba(198,142,52,0.16)]" />
      <div className="absolute left-1/2 top-[42%] h-[22%] w-[39%] -translate-x-1/2 rounded-full bg-[#d0a15b]/[0.055] blur-3xl" />

      

      <div className="absolute inset-x-0 bottom-0 h-[56%] [perspective:1100px]">
        <div
          className={[
            'absolute inset-x-0 bottom-[-10%] h-[115%] transition-[transform,opacity] duration-[1100ms] ease-in-out [transform-origin:bottom]',
            exiting
              ? '[transform:rotateX(0deg)_scale(1.18)_translateY(-9%)] opacity-100'
              : '[transform:rotateX(63deg)] opacity-100',
          ].join(' ')}
        >

          
          <div className="absolute inset-0 bg-[linear-gradient(180deg,#130c07,#050302_65%,#010101)]" />

          
          <div className="absolute inset-0 grid grid-cols-6 gap-[2px] p-[2px]">
            {floorTiles.map((tile) => {
              const row = Math.floor(tile / 6)
              const col = tile % 6

              return (
                <div
                  key={tile}
                  className="relative overflow-visible border border-[#7d5526]/45 bg-[linear-gradient(145deg,#0c0704,#211308)] shadow-[inset_0_0_18px_rgba(177,117,38,0.08)]"
                >
                  
                  <div className="absolute inset-[17%] border-2 border-[#b67b2d]/75 bg-[#b87925]/10 shadow-[0_0_22px_7px_rgba(221,160,62,0.28),inset_0_0_22px_rgba(225,163,65,0.2)]" />

                  
                  <div className="absolute inset-[31%] border border-[#e0aa55]/65 bg-[#b77927]/15 shadow-[0_0_20px_8px_rgba(230,174,72,0.36),inset_0_0_14px_rgba(244,190,86,0.32)]" />

                  
                  <div className="absolute left-1/2 top-1/2 h-[17%] w-[17%] -translate-x-1/2 -translate-y-1/2 rounded-sm bg-[#f0c36e]/25 shadow-[0_0_22px_10px_rgba(244,190,87,0.55)]" />

                  
                  <div className="absolute -inset-1 rounded bg-[#c58a39]/[0.035] blur-md" />
                </div>
              )
            })}
          </div>
        </div>
      </div>

      

      <div className="absolute bottom-[8%] left-1/2 h-[30%] w-[72%] -translate-x-1/2 rounded-full bg-[#c38b39]/10 blur-3xl" />

      

      <div
        className={[
          'absolute left-1/2 top-[8%] -translate-x-1/2 text-center transition duration-[900ms] ease-in-out',
          exiting ? '-translate-y-8 scale-90 opacity-0' : 'opacity-100',
        ].join(' ')}
      >
        <div className="text-[10px] font-medium uppercase tracking-[0.58em] text-[#c69549]/80">
          Ancient Temple Hall
        </div>

        <div className="mt-3 text-[clamp(30px,4vw,52px)] font-semibold uppercase tracking-[0.22em] text-[#d9a953] drop-shadow-[0_0_12px_rgba(218,169,83,0.18)]">
          The Temple
        </div>
      </div>

      

      <div
        className={[
          'absolute bottom-[5%] left-1/2 -translate-x-1/2 text-center transition duration-[700ms] ease-in-out',
          exiting ? 'translate-y-8 opacity-0' : 'opacity-100',
        ].join(' ')}
      >
        <div className="mb-3 text-[9px] uppercase tracking-[0.55em] text-[#a87735]/75">
          Follow the light
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="min-w-[170px] rounded-lg border border-[#9a6a2d] bg-[linear-gradient(135deg,#4a2c12,#160c05)] px-10 py-3 font-serif text-sm font-bold uppercase tracking-[0.18em] text-[#e0b35e] shadow-[0_0_22px_rgba(205,147,55,0.18),inset_0_1px_rgba(255,214,129,0.16)] transition duration-300 hover:-translate-y-0.5 hover:border-[#d09a43] hover:bg-[linear-gradient(135deg,#633d18,#1d0f06)] hover:shadow-[0_0_30px_rgba(221,163,67,0.32)]"
        >
          Next <span className="ml-2">›</span>
        </button>
      </div>
    </div>
  )
}



function M4c({
  globalTimer = null,
  onComplete,
}) {
  const [board, setBoard] = useState(initialBoard)
  const [lives, setLives] = useState(3)
  const [hints, setHints] = useState(2)
  const [errors, setErrors] = useState(new Set())
  const [hinted, setHinted] = useState(new Set())
  const [instructionsOpen, setInstructionsOpen] =
    useState(false)
  const [hasStarted, setHasStarted] = useState(false)
  const [secondsRemaining, setSecondsRemaining] =
    useState(15 * 60)
  const [complete, setComplete] = useState(false)
  const [message, setMessage] = useState('')
  const [hallwayMode, setHallwayMode] = useState('none')
  const [pathRevealed, setPathRevealed] =
    useState(false)

  const timeUp =
    hasStarted && secondsRemaining === 0

  const locked =
    !hasStarted ||
    lives === 0 ||
    complete ||
    timeUp

  const showPath =
    complete && pathRevealed

  

  useEffect(() => {
    if (
      !hasStarted ||
      secondsRemaining === 0
    ) {
      return undefined
    }

    const timer = window.setInterval(() => {
      setSecondsRemaining((current) =>
        Math.max(0, current - 1),
      )
    }, 1000)

    return () =>
      window.clearInterval(timer)
  }, [
    hasStarted,
    secondsRemaining,
  ])

  

  useEffect(() => {
    if (!instructionsOpen) {
      return undefined
    }

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setInstructionsOpen(false)
      }
    }

    window.addEventListener(
      'keydown',
      closeOnEscape,
    )

    return () =>
      window.removeEventListener(
        'keydown',
        closeOnEscape,
      )
  }, [instructionsOpen])

  

  const cycleCell = (row, col) => {
    const key = keyFor(row, col)

    if (
      locked ||
      FIXED.has(key)
    ) {
      return
    }

    setBoard((current) =>
      current.map((line, r) =>
        line.map((value, c) =>
          r === row && c === col
            ? CYCLE[
                (CYCLE.indexOf(value) + 1) %
                  CYCLE.length
              ]
            : value,
        ),
      ),
    )

    setErrors((current) => {
      const next = new Set(current)
      next.delete(key)
      return next
    })

    setHinted((current) => {
      const next = new Set(current)
      next.delete(key)
      return next
    })

    setMessage('')
  }

  

  const startGame = () => {
    if (!hasStarted) {
      setHasStarted(true)
      setHallwayMode('enter')
    }
  }

  

  const submit = () => {
    if (locked) return

    const conflicts =
      collectConflicts(board)

    setErrors(conflicts)

    if (conflicts.size) {
      setLives((current) =>
        Math.max(0, current - 1),
      )

      setMessage(
        'Conflicting shapes are marked in red.',
      )

      return
    }

    if (
      board.some((row) =>
        row.includes(EMPTY),
      )
    ) {
      setMessage(
        'The board is incomplete. Fill every cell before submitting.',
      )

      return
    }

    const matchesSolution =
      board.every((row, r) =>
        row.every(
          (value, c) =>
            value === SOLUTION[r][c],
        ),
      )

    if (!matchesSolution) {
      setMessage(
        'This arrangement is valid but does not match the temple pattern.',
      )

      return
    }

    setComplete(true)
    setPathRevealed(true)

    setMessage(
      'The temple lights awaken. Puzzle completed!',
    )

    onComplete?.({ board })
  }

  

  const nextFromPath = () => {
    setPathRevealed(false)
    setHallwayMode('enter')
  }


  useEffect(() => {
    if (hallwayMode !== 'exit') {
      return undefined
    }

    const transitionTimer = window.setTimeout(() => {
      setHallwayMode('none')
    }, 1100)

    return () => window.clearTimeout(transitionTimer)
  }, [hallwayMode])

  

  const continueFromHallway = () => {
    setHallwayMode('exit')
  }

  const hint = () => {
    if (
      locked ||
      hints === 0
    ) {
      return
    }

    const editable = []

    board.forEach((row, r) =>
      row.forEach((value, c) => {
        if (
          !FIXED.has(
            keyFor(r, c),
          )
        ) {
          editable.push({
            r,
            c,
            value,
          })
        }
      }),
    )

    const target =
      editable.find(
        ({ value }) =>
          value === EMPTY,
      ) ??
      editable.find(
        ({
          value,
          r,
          c,
        }) =>
          value !== SOLUTION[r][c],
      )

    if (!target) return

    const key = keyFor(
      target.r,
      target.c,
    )

    setBoard((current) =>
      current.map((row, r) =>
        row.map((value, c) =>
          r === target.r &&
          c === target.c
            ? SOLUTION[r][c]
            : value,
        ),
      ),
    )

    setHints(
      (current) => current - 1,
    )

    setHinted(
      (current) =>
        new Set([
          ...current,
          key,
        ]),
    )

    setErrors((current) => {
      const next = new Set(current)
      next.delete(key)
      return next
    })

    setMessage(
      'One correct light has been revealed.',
    )
  }

  return (
    <main
      className="min-h-screen overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,transparent_22%,#1f1816a8_100%),repeating-linear-gradient(0deg,#ffffff08_0_1px,transparent_1px_7px),repeating-linear-gradient(90deg,#00000010_0_1px,transparent_1px_9px),linear-gradient(125deg,#3e3027,#826244_48%,#342820)] p-[clamp(18px,3.2vw,38px)] font-serif text-[#291d14]"
      aria-label="Temple shape puzzle"
    >

      

      <Hallway
        visible={
          hallwayMode !== 'none'
        }
        exiting={
          hallwayMode === 'exit'
        }
        onContinue={continueFromHallway}
      />

      

      <section
        className={[
          'relative isolate mx-auto box-border w-full max-w-[850px] rounded-lg border-[9px] border-[#342b25] bg-[linear-gradient(135deg,#d2af78_0%,#b48c58_42%,#967348_100%)] p-[clamp(17px,2.5vw,28px)] shadow-[0_0_0_2px_#1c1511,0_0_0_7px_#7c5b39,0_22px_45px_#120d0bb8,inset_0_0_0_2px_#f0cf91,inset_0_0_32px_#4c351f78]',
          'transition-[transform,opacity] duration-[1100ms] ease-in-out',
          hallwayMode === 'enter'
            ? 'scale-95 translate-y-10 opacity-0'
            : 'scale-100 translate-y-0 opacity-100',
        ].join(' ')}
      >

        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-y border-[#4a321e99] px-2 py-2">

          <span className="min-w-[100px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e3c886,#a97d3e)] px-3 py-2 text-center text-sm font-bold shadow-[inset_0_1px_#fff0bd,inset_0_-2px_#61421f99,0_2px_#5a3d2680]">
            Lives: {lives}
          </span>

          {globalTimer && (
            <span className="min-w-[100px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e3c886,#a97d3e)] px-3 py-2 text-center text-sm font-bold">
              {globalTimer}
            </span>
          )}

          <span className="min-w-[100px] rounded border border-[#624015] bg-[linear-gradient(135deg,#f0d481,#a9782f)] px-3 py-2 text-center text-sm font-bold tabular-nums shadow-[inset_0_1px_#fff0bd,inset_0_-2px_#61421f99,0_2px_#5a3d2680]">
            Time:{' '}
            {formatTime(
              secondsRemaining,
            )}
          </span>

          <span className="min-w-[100px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e3c886,#a97d3e)] px-3 py-2 text-center text-sm font-bold">
            Hints: {hints}
          </span>

          <button
            className="rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] px-4 py-2 text-sm font-bold shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:-translate-y-px hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            type="button"
            onClick={() =>
              setInstructionsOpen(true)
            }
            aria-expanded={
              instructionsOpen
            }
          >
            Instructions
          </button>
        </div>

        <div className="grid items-center gap-8 md:grid-cols-[142px_minmax(0,1fr)]">

          <aside className="rounded border-[3px] border-[#4c3524] bg-[linear-gradient(135deg,#ddc28a,#b18b55)] p-3 shadow-[inset_0_0_0_2px_#ecd39b,inset_0_0_18px_#5138214d,0_4px_8px_#3520145c]">

            <h2 className="mb-3 border-b border-[#75522e] pb-2 text-[.94rem] font-bold uppercase tracking-wider">
              Light Types
            </h2>

            {SHAPES.map(
              (shape, index) => (
                <div
                  className="flex min-h-7 items-center gap-2 text-[.79rem]"
                  key={shape}
                >
                  <Shape
                    value={shape}
                    small
                  />
                  Type {index + 1}
                </div>
              ),
            )}
          </aside>

          <div className="relative mx-auto grid aspect-square w-full max-w-[435px] grid-cols-6 gap-px rounded border-[6px] border-[#31231a] bg-[#5c412b] p-[5px] shadow-[0_0_0_2px_#c6a467,0_0_0_7px_#49311f,0_12px_20px_#29180ea3,inset_0_0_12px_#1b1009]">

            {board.map(
              (row, r) =>
                row.map(
                  (value, c) => {
                    const key =
                      keyFor(r, c)

                    const fixed =
                      FIXED.has(key)

                    const inPath =
                      showPath &&
                      REVEAL_PATH.includes(
                        key,
                      )

                    const hidden =
                      showPath &&
                      !inPath

                    const classes = [
                      'grid min-w-0 place-items-center border-0 p-0 transition-all duration-700',
                      'bg-[linear-gradient(135deg,#f0dbad,#cba572)] text-[#392416] shadow-[inset_1px_1px_#fff0c5,inset_-2px_-2px_#76543172]',
                      'hover:bg-[linear-gradient(135deg,#f7e8bf,#d5ae74)] hover:shadow-[inset_1px_1px_#fff7d7,inset_-2px_-2px_#76543180,0_0_0_2px_#d6a84d,0_0_10px_#f0c56880]',
                      fixed &&
                        'bg-[linear-gradient(135deg,#b28b58,#8b663e)] text-[#21160e]',
                      hinted.has(key) &&
                        'bg-[radial-gradient(circle,#ffe7a0_0%,#d5ae69_70%)] shadow-[inset_0_0_0_2px_#8c6625,inset_0_0_15px_#fff1a8,0_0_11px_#e9bd568f]',
                      errors.has(key) &&
                        'bg-[linear-gradient(135deg,#c77b69,#8f4b42)] text-[#37120f] shadow-[inset_0_0_0_3px_#6d211d,inset_0_0_14px_#53161088,0_0_9px_#7d211c7d]',
                      inPath &&
                        'z-10 bg-[radial-gradient(circle,#ffe6a0_0%,#c79546_68%,#7c5428_100%)] text-[#211408] shadow-[0_0_16px_5px_rgba(255,208,91,0.82),inset_0_0_18px_rgba(255,242,178,0.9)]',
                      hidden &&
                        'scale-75 opacity-0',
                    ]
                      .filter(Boolean)
                      .join(' ')

                    return (
                      <button
                        key={key}
                        type="button"
                        className={classes}
                        onClick={() =>
                          cycleCell(
                            r,
                            c,
                          )
                        }
                        disabled={
                          locked ||
                          fixed ||
                          showPath
                        }
                        aria-label={`Row ${
                          r + 1
                        }, Column ${
                          c + 1
                        }, ${
                          value ===
                          EMPTY
                            ? 'empty'
                            : value.toLowerCase()
                        }, ${
                          fixed
                            ? 'fixed'
                            : 'editable'
                        }`}
                      >
                        <Shape
                          value={
                            value
                          }
                          glowing={
                            inPath
                          }
                        />
                      </button>
                    )
                  },
                ),
            )}

          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-2">

          {!showPath ? (
            <>
              <button
                className="min-w-[172px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e0bb62,#a87627)] px-4 py-2.5 font-bold text-[#211508] shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                onClick={submit}
                disabled={locked}
              >
                Submit
              </button>

              <button
                className="rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] px-4 py-2.5 font-bold shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                onClick={hint}
                disabled={
                  locked ||
                  hints === 0
                }
              >
                Hint
              </button>
            </>
          ) : (
            <button
              className="min-w-[148px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e8c66f,#9e6c23)] px-6 py-2.5 font-bold text-[#211508] shadow-[0_0_18px_rgba(232,198,111,0.45)] transition hover:brightness-110"
              type="button"
              onClick={
                nextFromPath
              }
            >
              Next
            </button>
          )}

        </div>

        {timeUp ? (
          <p
            className="mt-4 min-h-6 border border-[#57251f] bg-[#6e3029cc] p-2.5 text-center font-bold text-[#ffe0c0]"
            role="alert"
          >
            Time&apos;s Up
          </p>
        ) : lives === 0 ? (
          <p
            className="mt-4 min-h-6 border border-[#57251f] bg-[#6e3029cc] p-2.5 text-center font-bold text-[#ffe0c0]"
            role="alert"
          >
            Out of Lives
          </p>
        ) : (
          <p
            className={`mt-4 min-h-6 text-center font-bold ${
              complete
                ? 'border border-[#75511d] bg-[#d4ae5d] p-2.5 text-[#31200c] shadow-[inset_0_0_14px_#ffeeb58a]'
                : ''
            }`}
            aria-live="polite"
          >
            {message}
          </p>
        )}
      </section>

      

      {!hasStarted && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-[#17100b9c] p-5 backdrop-blur-[2px]">

          <section
            className="relative w-[min(430px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-7 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m4c-briefing-title"
          >

            <div className="mx-auto mb-2.5 grid h-12 w-12 place-items-center rounded-full border border-[#755024] bg-[radial-gradient(circle,#f4d98e_0_42%,#a87833_44%_48%,#573b22_50%)] shadow-[0_0_0_3px_#d3aa60,inset_0_0_0_5px_#e9c77e,0_3px_7px_#3d24125e]">

              <svg
                viewBox="0 0 100 100"
                className="h-8 w-8 fill-none stroke-[#4c2f19] stroke-[5]"
              >
                <polygon points="50,17 58,41 84,41 63,56 71,83 50,67 29,83 37,56 16,41 42,41" />
              </svg>

            </div>

            <h2
              id="m4c-briefing-title"
              className="mb-2 text-xl font-bold uppercase tracking-[.12em]"
            >
              Temple Challenge
            </h2>

            <p className="mx-auto mb-4 max-w-[285px] text-sm font-semibold leading-relaxed text-[#5b3d22]">
              Prepare yourself for the puzzle hidden within the temple.
            </p>

            <div className="my-4 h-2 border-y border-[#7c572d]" />

            <p className="text-base font-bold">
              Instructions to be added
            </p>

            <div className="my-4 h-2 border-y border-[#7c572d]" />

            <div className="my-4 grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-left text-sm font-bold text-[#4a2e17]">
              <span>Lives</span>
              <strong>3</strong>

              <span>Hints</span>
              <strong>2</strong>

              <span>Time</span>
              <strong>15:00</strong>
            </div>

            <div className="my-4 h-2 border-y border-[#7c572d]" />

            <button
              className="rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e8c66f,#9e6c23)] px-8 py-2.5 font-bold text-[#211508] shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:brightness-110"
              type="button"
              onClick={startGame}
            >
              Start Game
            </button>

          </section>
        </div>
      )}

      

      {instructionsOpen && (
        <div
          className="fixed inset-0 z-[60] grid place-items-center bg-[#17100b87] p-5 backdrop-blur-[2px]"
          onMouseDown={() =>
            setInstructionsOpen(false)
          }
        >

          <section
            className="relative w-[min(470px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-8 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m4c-instructions-heading"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >

            <button
              className="absolute right-2.5 top-2.5 h-8 w-8 rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] text-xl font-bold"
              type="button"
              onClick={() =>
                setInstructionsOpen(
                  false,
                )
              }
              aria-label="Close instructions"
            >
              ×
            </button>

            <h2
              id="m4c-instructions-heading"
              className="mb-4 border-b border-[#7c572d] pb-2 text-base font-bold uppercase tracking-widest"
            >
              Temple Inscription
            </h2>

            <p className="font-bold">
              Instructions to be added
            </p>

          </section>
        </div>
      )}
    </main>
  )
}

export default M4c