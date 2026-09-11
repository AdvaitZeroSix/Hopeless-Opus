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
const FIXED = new Set(['0-0', '0-5', '1-1', '1-3', '2-2', '2-4', '3-0', '3-5', '4-1', '4-4', '5-2', '5-3'])
const keyFor = (row, column) => `${row}-${column}`
const formatTime = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
const initialBoard = () => SOLUTION.map((row, r) => row.map((value, c) => (FIXED.has(keyFor(r, c)) ? value : EMPTY)))
const regionKeyFor = (row, column) => `${Math.floor(row / 3)}-${Math.floor(column / 3)}`
const regionValueCounts = SOLUTION.reduce((counts, row, rowIndex) => {
  row.forEach((value, columnIndex) => {
    const region = regionKeyFor(rowIndex, columnIndex)
    const values = counts.get(region) ?? new Map()
    values.set(value, (values.get(value) ?? 0) + 1)
    counts.set(region, values)
  })
  return counts
}, new Map())

function Shape({ value, small = false }) {
  if (value === EMPTY) return null
  const paths = {
    CIRCLE: <circle cx="50" cy="50" r="29" />,
    TRIANGLE: <polygon points="50,18 82,78 18,78" />,
    SQUARE: <rect x="23" y="23" width="54" height="54" />,
    STAR: <polygon points="50,14 58,38 84,38 63,53 71,80 50,64 29,80 37,53 16,38 42,38" />,
    DIAMOND: <polygon points="50,16 84,50 50,84 16,50" />,
    HEXAGON: <polygon points="50,15 80,32 80,68 50,85 20,68 20,32" />,
  }
  return <svg className={small ? 'm4c-shape m4c-shape-small' : 'm4c-shape'} viewBox="0 0 100 100" aria-hidden="true">{paths[value]}</svg>
}

function collectConflicts(board) {
  const invalid = new Set()
  const groups = []
  for (let row = 0; row < 6; row += 1) groups.push(Array.from({ length: 6 }, (_, col) => [row, col]))
  for (let col = 0; col < 6; col += 1) groups.push(Array.from({ length: 6 }, (_, row) => [row, col]))
  for (let startRow = 0; startRow < 6; startRow += 3) for (let startCol = 0; startCol < 6; startCol += 3) {
    const region = []
    for (let row = startRow; row < startRow + 3; row += 1) for (let col = startCol; col < startCol + 3; col += 1) region.push([row, col])
    groups.push({ cells: region, limits: regionValueCounts.get(regionKeyFor(startRow, startCol)) })
  }
  groups.forEach((group) => {
    const cells = Array.isArray(group) ? group : group.cells
    const placements = new Map()
    cells.forEach(([row, col]) => {
      const value = board[row][col]
      if (value !== EMPTY) placements.set(value, [...(placements.get(value) ?? []), [row, col]])
    })
    placements.forEach((valueCells, value) => {
      const limit = group.limits?.get(value) ?? 1
      if (valueCells.length > limit) valueCells.forEach(([row, col]) => invalid.add(keyFor(row, col)))
    })
  })
  return invalid
}

function M4c({ globalTimer = null, onComplete }) {
  const [board, setBoard] = useState(initialBoard)
  const [lives, setLives] = useState(3)
  const [hints, setHints] = useState(2)
  const [errors, setErrors] = useState(new Set())
  const [hinted, setHinted] = useState(new Set())
  const [instructionsOpen, setInstructionsOpen] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)
  const [secondsRemaining, setSecondsRemaining] = useState(15 * 60)
  const [complete, setComplete] = useState(false)
  const [message, setMessage] = useState('')
  const timeUp = hasStarted && secondsRemaining === 0
  const locked = !hasStarted || lives === 0 || complete || timeUp

  useEffect(() => {
    if (!hasStarted || secondsRemaining === 0) return undefined
    const timer = window.setInterval(() => {
      setSecondsRemaining((current) => Math.max(0, current - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [hasStarted, secondsRemaining])

  useEffect(() => {
    if (!instructionsOpen) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setInstructionsOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [instructionsOpen])

  const cycleCell = (row, col) => {
    const key = keyFor(row, col)
    if (locked || FIXED.has(key)) return
    setBoard((current) => current.map((line, r) => line.map((value, c) => (r === row && c === col ? CYCLE[(CYCLE.indexOf(value) + 1) % CYCLE.length] : value))))
    setErrors((current) => { const next = new Set(current); next.delete(key); return next })
    setHinted((current) => { const next = new Set(current); next.delete(key); return next })
    setMessage('')
  }

  const startGame = () => {
    if (!hasStarted) setHasStarted(true)
  }

  const submit = () => {
    if (locked) return
    const conflicts = collectConflicts(board)
    setErrors(conflicts)
    if (conflicts.size) {
      setLives((current) => Math.max(0, current - 1))
      setMessage('Conflicting shapes are marked in red.')
      return
    }
    if (board.some((row) => row.includes(EMPTY))) {
      setMessage('The board is incomplete. Fill every cell before submitting.')
      return
    }
    const matchesSolution = board.every((row, r) => row.every((value, c) => value === SOLUTION[r][c]))
    if (!matchesSolution) {
      setMessage('This arrangement is valid but does not match the temple pattern.')
      return
    }
    setComplete(true)
    setMessage('The temple lights awaken. Puzzle completed!')
    onComplete?.({ board })
  }

  const hint = () => {
    if (locked || hints === 0) return
    const editable = []
    board.forEach((row, r) => row.forEach((value, c) => { if (!FIXED.has(keyFor(r, c))) editable.push({ r, c, value }) }))
    const target = editable.find(({ value }) => value === EMPTY) ?? editable.find(({ r, c, value }) => value !== SOLUTION[r][c])
    if (!target) return
    const key = keyFor(target.r, target.c)
    setBoard((current) => current.map((row, r) => row.map((value, c) => (r === target.r && c === target.c ? SOLUTION[r][c] : value))))
    setHints((current) => current - 1)
    setHinted((current) => new Set([...current, key]))
    setErrors((current) => { const next = new Set(current); next.delete(key); return next })
    setMessage('One correct light has been revealed.')
  }

  return <main className="m4c-game" aria-label="Temple shape puzzle">
    <style>{`.m4c-game{--ink:#291d14;--granite:#342b25;--granite-light:#5d4e40;--sand:#b99867;--parchment:#eddbac;--brass:#b98739;--brass-light:#e2bd70;--danger:#8c3029;min-height:100svh;box-sizing:border-box;overflow:hidden;padding:clamp(18px,3.2vw,38px) 18px;color:var(--ink);font-family:Georgia,'Times New Roman',serif;background:radial-gradient(ellipse at 50% 35%,transparent 22%,#1f1816a8 100%),repeating-linear-gradient(0deg,#ffffff08 0 1px,transparent 1px 7px),repeating-linear-gradient(90deg,#00000010 0 1px,transparent 1px 9px),linear-gradient(125deg,#3e3027,#826244 48%,#342820)}.m4c-frame{position:relative;isolation:isolate;width:min(850px,100%);box-sizing:border-box;margin:auto;padding:clamp(17px,2.5vw,28px);border:9px solid var(--granite);border-radius:8px;background:linear-gradient(135deg,#d2af78 0%,#b48c58 42%,#967348 100%);box-shadow:0 0 0 2px #1c1511,0 0 0 7px #7c5b39,0 22px 45px #120d0bb8,inset 0 0 0 2px #f0cf91,inset 0 0 32px #4c351f78}.m4c-frame::before,.m4c-frame::after{content:'';position:absolute;pointer-events:none;inset:12px;border:1px solid #4b3524;border-radius:3px;opacity:.55}.m4c-frame::after{inset:18px;background:linear-gradient(45deg,transparent 48%,#76532f45 49% 51%,transparent 52%) 0 0/18px 18px,linear-gradient(-45deg,transparent 48%,#76532f45 49% 51%,transparent 52%) 0 0/18px 18px;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;padding:5px}.m4c-frame>*{position:relative;z-index:1}.m4c-controls,.m4c-footer{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.m4c-controls{justify-content:space-between;margin-bottom:20px;padding:9px;border-top:1px solid #f4d59a85;border-bottom:1px solid #4a321e99}.m4c-counter,.m4c-action{box-sizing:border-box;border:1px solid #4b321d;color:#281b11;text-shadow:0 1px #f3d999a3;font:700 .91rem/1 Georgia,serif;letter-spacing:.025em}.m4c-counter{min-width:100px;padding:9px 13px;border-radius:3px;background:linear-gradient(135deg,#e3c886,#a97d3e);box-shadow:inset 0 1px #fff0bd,inset 0 -2px #61421f99,0 2px #5a3d2680;text-align:center}.m4c-action{position:relative;cursor:pointer;padding:10px 16px;border-radius:3px;background:linear-gradient(135deg,#d6b46d,#987039);box-shadow:inset 0 1px #ffe8a8,inset 0 -3px #5a391e99,0 3px #4b302080;transition:transform .16s ease,filter .16s ease,box-shadow .16s ease}.m4c-action:hover:not(:disabled){filter:brightness(1.11);transform:translateY(-1px);box-shadow:inset 0 1px #fff1b7,inset 0 -3px #5a391e99,0 5px 8px #38221466}.m4c-action:active:not(:disabled){transform:translateY(2px);box-shadow:inset 0 2px 5px #432918aa}.m4c-action:focus-visible,.m4c-cell:focus-visible{outline:3px solid #f5d37c;outline-offset:3px}.m4c-action:disabled{cursor:not-allowed;filter:saturate(.55);opacity:.58}.m4c-layout{display:grid;grid-template-columns:142px minmax(0,1fr);align-items:center;gap:clamp(16px,3.7vw,38px)}.m4c-legend{padding:13px 11px;border:3px solid #4c3524;border-radius:3px;background:linear-gradient(135deg,#ddc28a,#b18b55);box-shadow:inset 0 0 0 2px #ecd39b,inset 0 0 18px #5138214d,0 4px 8px #3520145c}.m4c-legend h2{margin:0 0 11px;padding-bottom:8px;border-bottom:1px solid #75522e;font-size:.94rem;letter-spacing:.06em;text-align:left;text-transform:uppercase}.m4c-legend-item{display:flex;align-items:center;gap:7px;min-height:29px;color:#3e2919;font-size:.79rem;text-align:left}.m4c-board{display:grid;grid-template-columns:repeat(6,1fr);width:min(100%,435px);aspect-ratio:1;margin:auto;padding:5px;border:6px solid #31231a;border-radius:4px;background:#5c412b;box-shadow:0 0 0 2px #c6a467,0 0 0 7px #49311f,0 12px 20px #29180ea3,inset 0 0 12px #1b1009;gap:1px}.m4c-cell{min-width:0;border:0;background:linear-gradient(135deg,#f0dbad,#cba572);color:#392416;display:grid;place-items:center;cursor:pointer;padding:0;box-shadow:inset 1px 1px #fff0c5,inset -2px -2px #76543172;transition:background .15s ease,transform .15s ease,box-shadow .15s ease}.m4c-cell:hover:not(:disabled){position:relative;z-index:2;background:linear-gradient(135deg,#f7e8bf,#d5ae74);box-shadow:inset 1px 1px #fff7d7,inset -2px -2px #76543180,0 0 0 2px #d6a84d,0 0 10px #f0c56880;transform:translateY(-1px)}.m4c-cell:active:not(:disabled){transform:translateY(1px);box-shadow:inset 2px 2px 5px #68451f88}.m4c-cell-fixed{background:linear-gradient(135deg,#b28b58,#8b663e);color:#21160e;box-shadow:inset 1px 1px #dfc18b88,inset -2px -2px #4a2f1d9c}.m4c-cell-hinted{background:radial-gradient(circle,#ffe7a0 0%,#d5ae69 70%);box-shadow:inset 0 0 0 2px #8c6625,inset 0 0 15px #fff1a8,0 0 11px #e9bd568f}.m4c-cell-error{background:linear-gradient(135deg,#c77b69,#8f4b42);color:#37120f;box-shadow:inset 0 0 0 3px #6d211d,inset 0 0 14px #53161088,0 0 9px #7d211c7d}.m4c-cell:nth-child(3n){border-right:4px solid #31231a}.m4c-cell:nth-child(6n){border-right:0}.m4c-cell:nth-child(n+13):nth-child(-n+18),.m4c-cell:nth-child(n+25):nth-child(-n+30){border-top:4px solid #31231a}.m4c-shape{width:57%;max-width:47px;height:57%;max-height:47px;fill:none;stroke:currentColor;stroke-width:5.4;stroke-linejoin:round;stroke-linecap:round;filter:drop-shadow(0 1px #f6dcaa99)}.m4c-shape-small{width:25px;height:25px;filter:drop-shadow(0 1px #f6dcaa99)}.m4c-footer{justify-content:center;margin-top:21px}.m4c-submit{min-width:172px;background:linear-gradient(135deg,#e0bb62,#a87627);color:#211508}.m4c-status{min-height:1.5em;margin:16px 0 0;color:#4a2f19;font-weight:700;text-align:center}.m4c-danger{padding:10px;border:1px solid #57251f;background:#6e3029cc;color:#ffe0c0;text-shadow:none;box-shadow:inset 0 0 14px #250b08}.m4c-success{padding:10px;border:1px solid #75511d;background:#d4ae5d;color:#31200c;box-shadow:inset 0 0 14px #ffeeb58a}.m4c-overlay{max-width:420px;margin:0 auto 18px;padding:17px;border:3px solid #513724;border-radius:2px;background:repeating-linear-gradient(0deg,#00000006 0 1px,transparent 1px 6px),#ead7a7;color:#3a2617;box-shadow:inset 0 0 0 2px #f6e4b8,inset 0 0 18px #6c482b55,0 6px 15px #2d190e80;text-align:center;font-weight:700;letter-spacing:.04em}@media(max-width:620px){.m4c-game{padding:14px 10px}.m4c-frame{border-width:7px;padding:15px}.m4c-layout{grid-template-columns:1fr;gap:17px}.m4c-legend{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}.m4c-legend h2{grid-column:1/-1}.m4c-controls{justify-content:center}.m4c-board{width:min(100%,400px)}.m4c-counter{min-width:88px}}@media(max-width:390px){.m4c-counter,.m4c-action{font-size:.8rem;padding:8px 9px}.m4c-board{border-width:4px;padding:3px}.m4c-cell:nth-child(3n),.m4c-cell:nth-child(n+13):nth-child(-n+18),.m4c-cell:nth-child(n+25):nth-child(-n+30){border-width:3px}}`}</style>
    <section className="m4c-frame">
      <style>{`.m4c-cell:nth-child(n+19):nth-child(-n+24){border-top:4px solid #31231a}.m4c-cell:nth-child(n+13):nth-child(-n+18),.m4c-cell:nth-child(n+25):nth-child(-n+30){border-top:0}.m4c-modal-backdrop{position:fixed;z-index:20;inset:0;display:grid;place-items:center;padding:22px;background:#17100b87;backdrop-filter:blur(2px)}.m4c-modal{position:relative;width:min(470px,calc(100vw - 44px));box-sizing:border-box;padding:30px 32px 27px;border:7px solid #38291e;border-radius:7px;background:repeating-linear-gradient(0deg,#3e291509 0 1px,transparent 1px 7px),linear-gradient(135deg,#f0dba8,#c69b60);box-shadow:0 0 0 2px #b6813d,0 0 0 7px #20160e,0 24px 50px #110b08c7,inset 0 0 0 2px #f9e6b7,inset 0 0 26px #55361966;color:#352317;text-align:center}.m4c-modal::before,.m4c-modal::after{content:'✦';position:absolute;color:#875c28;font-size:19px}.m4c-modal::before{top:9px;left:12px}.m4c-modal::after{right:12px;bottom:9px}.m4c-modal-close{position:absolute;top:10px;right:10px;width:31px;height:31px;padding:0;border:1px solid #4b321d;border-radius:2px;background:linear-gradient(135deg,#d6b46d,#987039);box-shadow:inset 0 1px #ffe8a8,inset 0 -2px #5a391e99;color:#291b10;font:700 1.35rem/1 Georgia,serif;cursor:pointer}.m4c-modal-close:hover{filter:brightness(1.12)}.m4c-modal h2{margin:0 28px 15px;padding-bottom:10px;border-bottom:1px solid #7c572d;color:#3a2818;font-size:1.05rem;letter-spacing:.1em;text-transform:uppercase}.m4c-modal p{margin:0;font-weight:700;letter-spacing:.04em}@media(max-width:390px){.m4c-cell:nth-child(n+19):nth-child(-n+24){border-top-width:3px}.m4c-modal{padding:28px 20px 23px}}`}</style>
      <style>{`.m4c-local-timer{border-color:#624015;background:linear-gradient(135deg,#f0d481,#a9782f);font-variant-numeric:tabular-nums}.m4c-time-up{padding:10px;border:1px solid #57251f;background:#6e3029cc;color:#ffe0c0;text-shadow:none;box-shadow:inset 0 0 14px #250b08}.m4c-modal-initial{width:min(430px,calc(100vw - 44px));padding:27px 32px 25px}.m4c-modal-initial::before,.m4c-modal-initial::after{font-size:23px}.m4c-briefing-emblem{display:grid;place-items:center;width:49px;height:49px;margin:0 auto 10px;border:1px solid #755024;border-radius:50%;background:radial-gradient(circle,#f4d98e 0 42%,#a87833 44% 48%,#573b22 50%);box-shadow:0 0 0 3px #d3aa60,inset 0 0 0 5px #e9c77e,0 3px 7px #3d24125e}.m4c-briefing-emblem svg{width:32px;height:32px;fill:none;stroke:#4c2f19;stroke-width:5;stroke-linejoin:round}.m4c-briefing-title{margin:0 0 7px;color:#392516;font-size:1.22rem;letter-spacing:.12em;text-transform:uppercase}.m4c-briefing-intro{margin:0 auto 16px!important;max-width:285px;color:#5b3d22;font-size:.91rem;font-weight:600!important;line-height:1.42}.m4c-briefing-divider{height:7px;margin:15px 0;border-top:1px solid #7c572d;border-bottom:1px solid #7c572d;background:linear-gradient(45deg,transparent 42%,#8c622d 43% 57%,transparent 58%) 0 0/13px 7px}.m4c-briefing-placeholder{margin:0!important;color:#3e2817;font-size:.96rem}.m4c-briefing-stats{display:grid;grid-template-columns:1fr auto;gap:8px 22px;margin:16px 12px;color:#4a2e17;text-align:left;font-size:.9rem;font-weight:700}.m4c-briefing-stats strong{color:#25170d;font-variant-numeric:tabular-nums;text-align:right}.m4c-modal-next{min-width:148px;margin-top:1px;background:linear-gradient(135deg,#e8c66f,#9e6c23);font-size:.95rem}.m4c-initial-backdrop{background:#17100b9c}`}</style>
      <div className="m4c-controls"><span className="m4c-counter" aria-live="polite">Lives: {lives}</span>{globalTimer && <span className="m4c-counter">{globalTimer}</span>}<span className="m4c-counter m4c-local-timer" aria-label={`Local time remaining: ${formatTime(secondsRemaining)}`}>Time: {formatTime(secondsRemaining)}</span><span className="m4c-counter" aria-live="polite">Hints: {hints}</span><button className="m4c-action" type="button" onClick={() => setInstructionsOpen(true)} aria-expanded={instructionsOpen}>Instructions</button></div>
      <div className="m4c-layout"><aside className="m4c-legend" aria-label="Shape key"><h2>Light Types</h2>{SHAPES.map((shape, index) => <div className="m4c-legend-item" key={shape}><Shape value={shape} small />Type {index + 1}</div>)}</aside><div className="m4c-board" role="grid" aria-label="Six by six shape puzzle">{board.map((row, r) => row.map((value, c) => { const key = keyFor(r, c); const fixed = FIXED.has(key); const classes = ['m4c-cell', fixed && 'm4c-cell-fixed', hinted.has(key) && 'm4c-cell-hinted', errors.has(key) && 'm4c-cell-error'].filter(Boolean).join(' '); return <button key={key} type="button" role="gridcell" className={classes} onClick={() => cycleCell(r, c)} disabled={locked || fixed} aria-label={`Row ${r + 1}, Column ${c + 1}, ${value === EMPTY ? 'empty' : value.toLowerCase()}, ${fixed ? 'fixed' : 'editable'}`}><Shape value={value} /></button> }))}</div></div>
      <div className="m4c-footer"><button className="m4c-action m4c-submit" type="button" onClick={submit} disabled={locked}>Submit</button><button className="m4c-action" type="button" onClick={hint} disabled={locked || hints === 0}>Hint</button></div>
      {timeUp ? <p className="m4c-status m4c-time-up" role="alert">Time&apos;s Up</p> : lives === 0 ? <p className="m4c-status m4c-danger" role="alert">Out of Lives</p> : <p className={complete ? 'm4c-status m4c-success' : 'm4c-status'} aria-live="polite">{message}</p>}
    </section>
    {!hasStarted && <div className="m4c-modal-backdrop m4c-initial-backdrop" role="presentation"><section className="m4c-modal m4c-modal-initial" role="dialog" aria-modal="true" aria-labelledby="m4c-briefing-title"><div className="m4c-briefing-emblem" aria-hidden="true"><svg viewBox="0 0 100 100"><polygon points="50,17 58,41 84,41 63,56 71,83 50,67 29,83 37,56 16,41 42,41" /></svg></div><h2 id="m4c-briefing-title" className="m4c-briefing-title">Temple Challenge</h2><p className="m4c-briefing-intro">Prepare yourself for the puzzle hidden within the temple.</p><div className="m4c-briefing-divider" aria-hidden="true"></div><p className="m4c-briefing-placeholder">Instructions to be added</p><div className="m4c-briefing-divider" aria-hidden="true"></div><div className="m4c-briefing-stats" aria-label="Game settings"><span>Lives</span><strong>3</strong><span>Hints</span><strong>2</strong><span>Time</span><strong>15:00</strong></div><div className="m4c-briefing-divider" aria-hidden="true"></div><button className="m4c-action m4c-modal-next" type="button" onClick={startGame}>Start Game</button></section></div>}
    {instructionsOpen && <div className="m4c-modal-backdrop" role="presentation" onMouseDown={() => setInstructionsOpen(false)}><section className="m4c-modal" role="dialog" aria-modal="true" aria-labelledby="m4c-instructions-heading" onMouseDown={(event) => event.stopPropagation()}><button className="m4c-modal-close" type="button" onClick={() => setInstructionsOpen(false)} aria-label="Close instructions">×</button><h2 id="m4c-instructions-heading">Temple Inscription</h2><p>Instructions to be added</p></section></div>}
  </main>
}

export default M4c
