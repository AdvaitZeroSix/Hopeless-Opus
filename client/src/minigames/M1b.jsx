import { useEffect, useState } from 'react'

const GAME_SECONDS = 15 * 60
const formatTime = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
const shuffle = (values) => [...values].sort(() => Math.random() - 0.5)

const STAGES = [
  { kind: 'flowers', answer: 9, choices: [8, 9, 10] },
  { kind: 'fibonacci', answer: 8, choices: [7, 8, 9] },
  { kind: 'roman', answer: 'XXXVI', choices: ['XXXII', 'XXXVI', 'XL'] },
]

function Flower({ petals, obscured = false }) {
  return <svg className={obscured ? 'oneb-flower oneb-obscured' : 'oneb-flower'} viewBox="0 0 100 100" aria-label={obscured ? 'Obscured flower' : `${petals}-petal flower`}>
    {Array.from({ length: petals }, (_, index) => <ellipse key={index} cx="50" cy="23" rx="10" ry="22" transform={`rotate(${(360 / petals) * index} 50 50)`} />)}
    <circle className="oneb-flower-core" cx="50" cy="50" r="13" />
  </svg>
}

function ShapeGroup({ count, obscured = false }) {
  return <div className={obscured ? 'oneb-shapes oneb-obscured' : 'oneb-shapes'} aria-label={obscured ? 'Obscured shape group' : `${count} shapes`}>
    {Array.from({ length: count }, (_, index) => <i key={index} />)}
  </div>
}

function Pattern({ kind }) {
  if (kind === 'flowers') return <div className="oneb-pattern oneb-flower-pattern">{[5, 7, 6, 8, 7].map((value, index) => <div className="oneb-pattern-item" key={`${value}-${index}`}><Flower petals={value} /><span>{value}</span></div>)}<b>→</b><div className="oneb-pattern-item"><Flower petals={9} obscured /><span>?</span></div></div>
  if (kind === 'fibonacci') return <div className="oneb-pattern">{[1, 1, 2, 3, 5].map((value, index) => <div className="oneb-pattern-item" key={`${value}-${index}`}><ShapeGroup count={value} /><span>{value}</span></div>)}<b>→</b><div className="oneb-pattern-item"><ShapeGroup count={8} obscured /><span>?</span></div></div>
  return <div className="oneb-pattern oneb-roman-pattern">{['II', 'IV', 'IX', 'XVI', 'XXV'].map((value) => <span className="oneb-roman-chip" key={value}>{value}</span>)}<b>→</b><span className="oneb-roman-chip oneb-obscured">?</span></div>
}

function DoorAnswer({ value, kind }) {
  if (kind === 'flowers') return <><Flower petals={value} /><strong>{value} petals</strong></>
  if (kind === 'fibonacci') return <><ShapeGroup count={value} /><strong>{value} shapes</strong></>
  return <strong className="oneb-door-roman">{value}</strong>
}

function LibraryDoor({ value, kind, disabled, feedback, onChoose }) {
  const event = feedback?.value === value ? feedback : null
  return <button type="button" className={`oneb-door ${event ? `oneb-door-${event.type}` : ''}`} disabled={disabled} onClick={() => onChoose(value)} aria-label={`Choose ${typeof value === 'number' ? value : value}`}>
    <span className="oneb-door-arch" /><span className="oneb-door-answer"><DoorAnswer value={value} kind={kind} /></span><span className="oneb-door-handle" />
    {event?.type === 'wrong' && <span className={`oneb-scare oneb-scare-${event.scare}`}>{event.scare === 'spider' ? '✦' : 'DEAD END'}</span>}
  </button>
}

function Briefing({ onStart }) {
  return <div className="oneb-backdrop" role="presentation"><section className="oneb-modal oneb-briefing" role="dialog" aria-modal="true" aria-labelledby="oneb-briefing-title">
    <div className="oneb-emblem" aria-hidden="true">▣</div><h2 id="oneb-briefing-title">Restricted Archive</h2><p>Three doors stand before you. Only one holds the correct path.</p><div className="oneb-divider" /><p>Instructions to be added</p><div className="oneb-divider" /><dl><dt>Lives</dt><dd>3</dd><dt>Time</dt><dd>15:00</dd></dl><div className="oneb-divider" /><button className="oneb-action" type="button" onClick={onStart}>Start Game</button>
  </section></div>
}

function Instructions({ onClose }) {
  return <div className="oneb-backdrop" role="presentation" onMouseDown={onClose}><section className="oneb-modal" role="dialog" aria-modal="true" aria-labelledby="oneb-instructions-title" onMouseDown={(event) => event.stopPropagation()}><button className="oneb-close" type="button" aria-label="Close instructions" onClick={onClose}>×</button><h2 id="oneb-instructions-title">Library Notice</h2><p>Instructions to be added</p></section></div>
}

function OneB({ globalTimer = null, onComplete }) {
  const [started, setStarted] = useState(false)
  const [seconds, setSeconds] = useState(GAME_SECONDS)
  const [lives, setLives] = useState(3)
  const [stage, setStage] = useState(0)
  const [doors, setDoors] = useState(() => shuffle(STAGES[0].choices))
  const [feedback, setFeedback] = useState(null)
  const [instructionsOpen, setInstructionsOpen] = useState(false)
  const [complete, setComplete] = useState(false)
  const timeUp = started && seconds === 0
  const locked = !started || lives === 0 || timeUp || complete || feedback !== null
  const current = STAGES[stage]

  useEffect(() => {
    if (!started || seconds === 0 || complete || lives === 0) return undefined
    const timer = window.setInterval(() => setSeconds((remaining) => Math.max(0, remaining - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [started, seconds, complete, lives])

  useEffect(() => {
    if (!feedback) return undefined
    const timeout = window.setTimeout(() => {
      if (feedback.type === 'wrong') setFeedback(null)
      else if (stage === STAGES.length - 1) { setComplete(true); onComplete?.({ stages: 3 }) } else {
        const nextStage = stage + 1
        setStage(nextStage)
        setDoors(shuffle(STAGES[nextStage].choices))
        setFeedback(null)
      }
    }, feedback.type === 'wrong' ? 1150 : 750)
    return () => window.clearTimeout(timeout)
  }, [feedback, stage, onComplete])

  useEffect(() => {
    if (!instructionsOpen) return undefined
    const onKey = (event) => { if (event.key === 'Escape') setInstructionsOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [instructionsOpen])

  const chooseDoor = (value) => {
    if (locked) return
    if (value === current.answer) { setFeedback({ type: 'correct', value }); return }
    setLives((currentLives) => Math.max(0, currentLives - 1))
    setFeedback({ type: 'wrong', value, scare: Math.random() > 0.5 ? 'spider' : 'deadend' })
  }

  return <main className="oneb-game" aria-label="Ancient library door puzzle">
    <style>{`.oneb-game{--ink:#f2d99d;--wood:#26170f;--wood2:#5b3420;--brass:#c29243;--paper:#d5b67a;min-height:100svh;box-sizing:border-box;padding:clamp(18px,3vw,34px);overflow:hidden;color:var(--ink);font-family:Georgia,'Times New Roman',serif;background:radial-gradient(ellipse at 50% 42%,#89613a55,transparent 35%),repeating-linear-gradient(90deg,#00000030 0 2px,transparent 2px 68px),linear-gradient(115deg,#120d0c,#3a2417 52%,#100b0a)}.oneb-shell{position:relative;width:min(1040px,100%);margin:auto;padding:18px clamp(15px,3vw,35px) 28px;border:8px solid #21140e;background:linear-gradient(90deg,#372016,#6b4024 50%,#2e1b14);box-shadow:0 0 0 2px #946938,0 20px 48px #050302b8,inset 0 0 50px #100907}.oneb-shell::before{content:'';position:absolute;inset:8px;pointer-events:none;border:1px solid #b58a4e66;background:repeating-linear-gradient(90deg,transparent 0 12%,#d0a85b12 12.2% 12.7%,transparent 13% 25%)}.oneb-shell>*{position:relative}.oneb-controls{display:flex;flex-wrap:wrap;justify-content:space-between;gap:9px;padding-bottom:13px;border-bottom:1px solid #c4965280}.oneb-counter,.oneb-action{border:1px solid #6a431f;border-radius:2px;background:linear-gradient(135deg,#e1c47e,#90602d);box-shadow:inset 0 1px #fff0b4,inset 0 -3px #452811aa,0 3px #170c08;color:#2b170b;font:700 .9rem/1 Georgia,serif;padding:9px 13px;text-shadow:0 1px #fff0aa99}.oneb-counter{min-width:91px;text-align:center}.oneb-timer{font-variant-numeric:tabular-nums;background:linear-gradient(135deg,#efd37e,#a5752e)}.oneb-action{cursor:pointer;transition:transform .15s,filter .15s}.oneb-action:hover:not(:disabled){transform:translateY(-1px);filter:brightness(1.12)}.oneb-action:disabled,.oneb-door:disabled{cursor:not-allowed}.oneb-stage{text-align:center;margin:17px 0 11px;color:#e7c87f;font-size:.9rem;letter-spacing:.11em;text-transform:uppercase}.oneb-plaque{padding:16px;border:3px solid #4d301b;background:repeating-linear-gradient(0deg,#4b2d130c 0 1px,transparent 1px 6px),linear-gradient(135deg,#e5ca8a,#ad7c45);box-shadow:inset 0 0 0 2px #f7dda3,inset 0 0 20px #55331277;text-align:center}.oneb-pattern{display:flex;align-items:center;justify-content:center;gap:clamp(4px,1.3vw,15px);min-height:104px}.oneb-pattern-item{display:grid;place-items:center;gap:1px;color:#442615;font-size:.78rem;font-weight:700}.oneb-pattern b{color:#6b3d1c;font-size:1.2rem}.oneb-flower{width:48px;height:48px;fill:#c98538;stroke:#52311b;stroke-width:2}.oneb-flower-core{fill:#f0cb61}.oneb-shapes{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:3px;width:52px;min-height:48px}.oneb-shapes i{display:block;width:11px;height:11px;background:#7e4724;border:1px solid #3b2012;transform:rotate(45deg)}.oneb-obscured{filter:blur(5px);opacity:.62}.oneb-roman-pattern{gap:11px}.oneb-roman-chip{padding:11px 7px;border:1px solid #6e4624;background:#e9cf91;color:#432715;font-weight:700}.oneb-doors{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(12px,3vw,34px);margin:23px auto 0;max-width:850px}.oneb-door{position:relative;min-height:224px;border:6px solid #21130d;border-radius:54px 54px 3px 3px;background:linear-gradient(90deg,#3a1d13,#764323 44%,#2d160f);box-shadow:inset 0 0 0 2px #a46e35,inset 12px 0 #140b08aa,inset -12px 0 #c88d4638,0 8px 13px #0a0504a6;color:#f7dc9c;cursor:pointer;overflow:hidden;transition:transform .18s,filter .18s}.oneb-door:hover:not(:disabled){transform:translateY(-4px);filter:brightness(1.13)}.oneb-door::after{content:'';position:absolute;inset:15px 44% 0;border-left:1px solid #d1a15c4d;border-right:1px solid #12090588}.oneb-door-arch{position:absolute;inset:18px 16% auto;height:42%;border:2px solid #b77d38;border-bottom:0;border-radius:50% 50% 0 0;opacity:.55}.oneb-door-answer{position:absolute;z-index:1;inset:38px 12px 28px;display:grid;place-items:center;gap:5px}.oneb-door-answer strong{font-size:.84rem;text-shadow:0 2px #130905}.oneb-door-answer .oneb-flower{width:75px;height:75px}.oneb-door-answer .oneb-shapes{width:78px}.oneb-door-roman{font-size:1.55rem!important;letter-spacing:.08em}.oneb-door-handle{position:absolute;z-index:2;right:19px;top:57%;width:9px;height:9px;border-radius:50%;background:#e1b456;box-shadow:0 0 4px #ffe08b}.oneb-door-wrong{animation:oneb-shake .45s both;background:#210e0c}.oneb-door-correct{filter:brightness(1.5);transform:perspective(400px) rotateY(-12deg)}.oneb-scare{position:absolute;z-index:3;inset:25% 8% auto;padding:9px 4px;background:#39110d;color:#e7b28d;font-weight:700;letter-spacing:.07em;text-shadow:0 1px #170000;animation:oneb-scare .7s ease-in-out infinite alternate}.oneb-scare-spider{font-size:3.5rem;background:transparent;color:#1b0b08;text-shadow:0 0 4px #d18a62}.oneb-scare-deadend{border:2px solid #79271f;color:#f0a07d}.oneb-status{min-height:1.5em;margin:17px 0 0;text-align:center;font-weight:700}.oneb-success{padding:12px;background:#a77830;color:#281606;box-shadow:inset 0 0 18px #ffe9a988}.oneb-fail{padding:12px;background:#5c251f;color:#ffd3b3;box-shadow:inset 0 0 18px #1e0705}.oneb-backdrop{position:fixed;z-index:20;inset:0;display:grid;place-items:center;padding:20px;background:#090605a6;backdrop-filter:blur(2px)}.oneb-modal{position:relative;width:min(430px,calc(100vw - 40px));box-sizing:border-box;padding:28px 31px;border:7px solid #2c1a10;border-radius:6px;background:repeating-linear-gradient(0deg,#4b2d130c 0 1px,transparent 1px 7px),linear-gradient(135deg,#ecd49a,#b17e44);box-shadow:0 0 0 2px #c28a3e,0 0 0 7px #160d08,0 20px 45px #030202cc,inset 0 0 0 2px #fae3ae;color:#3d2615;text-align:center}.oneb-modal h2{margin:0 0 11px;font-size:1.1rem;letter-spacing:.1em;text-transform:uppercase}.oneb-modal p{margin:0;font-weight:700;line-height:1.45}.oneb-emblem{width:47px;height:47px;display:grid;place-items:center;margin:0 auto 11px;border-radius:50%;background:#5b371d;box-shadow:0 0 0 3px #d0a158,inset 0 0 0 5px #e6c477;color:#f7dc8f;font-size:1.5rem}.oneb-divider{height:7px;margin:15px 0;border-top:1px solid #80572e;border-bottom:1px solid #80572e;background:linear-gradient(45deg,transparent 42%,#865a2d 43% 57%,transparent 58%) 0/13px 7px}.oneb-briefing dl{display:grid;grid-template-columns:1fr auto;gap:8px 24px;margin:0 13px;text-align:left;font-weight:700}.oneb-briefing dd{margin:0;text-align:right}.oneb-close{position:absolute;right:10px;top:10px;width:29px;height:29px;border:1px solid #583719;background:#c28b42;color:#281508;font:700 1.3rem/1 Georgia,serif;cursor:pointer}.oneb-modal .oneb-action{margin-top:2px;min-width:145px}@keyframes oneb-shake{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}@keyframes oneb-scare{to{transform:scale(1.12) rotate(-3deg)}}@media(max-width:620px){.oneb-game{padding:12px 9px}.oneb-shell{padding:14px}.oneb-controls{justify-content:center}.oneb-doors{gap:9px}.oneb-door{min-height:175px;border-width:4px}.oneb-door-answer .oneb-flower{width:57px;height:57px}.oneb-pattern{gap:4px}.oneb-flower{width:37px;height:37px}.oneb-roman-chip{padding:8px 4px;font-size:.78rem}}`}</style>
    <section className="oneb-shell"><style>{`.oneb-game{--ink:#d1cec3;min-height:100svh;background:radial-gradient(ellipse at 50% 28%,#7f775b20,transparent 30%),radial-gradient(ellipse at 50% 80%,#00000080,transparent 50%),repeating-linear-gradient(90deg,#00000016 0 1px,transparent 1px 47px),linear-gradient(115deg,#0d0f0e,#252820 48%,#101210);font-family:Arial,Helvetica,sans-serif}.oneb-shell{border:4px solid #1b1d1a;background:linear-gradient(90deg,#24231e,#35352d 50%,#21221e);box-shadow:0 0 0 1px #626258,0 22px 48px #000000c7,inset 0 0 55px #050605;max-width:1000px}.oneb-shell::before{inset:0;border:0;background:linear-gradient(90deg,#08090888 0 13%,transparent 13% 15%,#08090888 15% 27%,transparent 27% 29%,#08090888 29% 41%,transparent 41% 59%,#08090888 59% 71%,transparent 71% 73%,#08090888 73% 85%,transparent 85% 87%,#08090888 87%),repeating-linear-gradient(0deg,transparent 0 37px,#9d96790b 38px 39px);opacity:.7}.oneb-controls{border-bottom-color:#77776a66}.oneb-counter,.oneb-action{border-color:#5b5e56;border-radius:2px;background:#242724d9;box-shadow:inset 0 1px #85877c2b,inset 0 -2px #050605,0 2px #000;color:#d9d6c8;text-shadow:none}.oneb-timer{background:#292c27;color:#e0c68b}.oneb-action:hover:not(:disabled){filter:brightness(1.22);background:#383b34}.oneb-stage{color:#bbb8ab;text-shadow:0 1px #000}.oneb-plaque{position:relative;border:2px solid #53534a;background:repeating-linear-gradient(0deg,#463e2e0b 0 1px,transparent 1px 6px),linear-gradient(135deg,#b6af99,#8b8575);box-shadow:inset 0 0 0 1px #d2cbb28a,inset 0 0 17px #39382f88,0 4px 13px #0008}.oneb-plaque::before{content:'LIBRARY - RESTRICTED STACKS';position:absolute;top:5px;left:9px;color:#47483f;font-size:.56rem;letter-spacing:.12em}.oneb-pattern{padding-top:8px}.oneb-pattern-item,.oneb-pattern b{color:#292b28}.oneb-flower{fill:#77725d;stroke:#2d302b}.oneb-flower-core{fill:#b4a05c}.oneb-shapes i{background:#59625a;border-color:#29302b}.oneb-roman-chip{border-color:#606057;background:#c4bda5;color:#262824}.oneb-doors{max-width:840px;gap:clamp(12px,3vw,30px)}.oneb-door{min-height:226px;border:5px solid #171916;border-radius:5px;background:linear-gradient(90deg,#1b211e,#3d4840 47%,#171c19);box-shadow:inset 0 0 0 2px #596159,inset 12px 0 #080a09aa,inset -9px 0 #87908021,0 9px 16px #000b}.oneb-door::before{content:'';position:absolute;inset:15px 13px 12px;background:repeating-linear-gradient(0deg,transparent 0 30px,#a6a89914 31px 32px),linear-gradient(90deg,transparent 0 48%,#aeb3a41e 49% 51%,transparent 52%);border:1px solid #6f766b55}.oneb-door::after{inset:0;background:linear-gradient(90deg,#0000008c 0 12%,transparent 34% 66%,#0000008c 88% 100%);border:0}.oneb-door-arch{inset:16px 16% auto;height:35%;border-color:#9ca19355;border-radius:2px}.oneb-door-answer{color:#dfdac8;text-shadow:0 2px 3px #000}.oneb-door-answer strong{color:#e0dccb;text-shadow:0 2px #080a09}.oneb-door-handle{width:20px;height:5px;right:13px;top:58%;border-radius:1px;background:#838477;box-shadow:0 1px #000}.oneb-door:hover:not(:disabled){filter:brightness(1.12);transform:translateY(-3px)}.oneb-door-wrong{background:#090b0a;animation:oneb-shake .45s both,oneb-flicker .5s steps(2) both}.oneb-door-correct{background:#273329;filter:brightness(1.18);transform:perspective(400px) rotateY(-8deg)}.oneb-scare{background:#160b0aee;color:#c9b0a0;border-color:#7d4940;box-shadow:0 0 16px #000}.oneb-scare-spider{color:#050505;text-shadow:0 0 5px #c2b09a;background:transparent}.oneb-status{color:#d4d0c2}.oneb-success{background:#3c4a36;color:#e2e0cc;box-shadow:inset 0 0 18px #b9b37a33}.oneb-fail{background:#3b1a19;color:#dec4b6}.oneb-backdrop{background:#050605b8}.oneb-modal{border:4px solid #20221f;border-radius:3px;background:repeating-linear-gradient(0deg,#37352c0d 0 1px,transparent 1px 7px),#b6af99;box-shadow:0 0 0 1px #77766c,0 18px 44px #000d,inset 0 0 0 1px #d7d0ba;color:#292b27}.oneb-emblem{border-radius:2px;background:#42473e;box-shadow:0 0 0 2px #77796d,inset 0 0 0 4px #252923;color:#d0ceb9}.oneb-divider{border-color:#66665c;background:repeating-linear-gradient(90deg,#68675b 0 4px,transparent 4px 8px)}.oneb-close{border-color:#4d514b;background:#30342f;color:#dbd9ca}.oneb-modal .oneb-action{background:#30352f;color:#e1ded0;border-color:#565b52}@keyframes oneb-flicker{50%{filter:brightness(.35)}}`}</style><div className="oneb-controls"><span className="oneb-counter" aria-live="polite">Lives: {lives}</span>{globalTimer && <span className="oneb-counter">{globalTimer}</span>}<span className="oneb-counter oneb-timer">Time: {formatTime(seconds)}</span><button className="oneb-action" type="button" onClick={() => setInstructionsOpen(true)}>Instructions</button></div>
      <p className="oneb-stage">Stage {stage + 1} of 3</p><section className="oneb-plaque" aria-label="Pattern puzzle"><Pattern kind={current.kind} /></section><div className="oneb-doors">{doors.map((value) => <LibraryDoor key={value} value={value} kind={current.kind} disabled={locked} feedback={feedback} onChoose={chooseDoor} />)}</div>
      {complete ? <p className="oneb-status oneb-success">The restricted library passage has opened.</p> : timeUp ? <p className="oneb-status oneb-fail" role="alert">Time&apos;s Up</p> : lives === 0 ? <p className="oneb-status oneb-fail" role="alert">Out of Lives</p> : <p className="oneb-status" aria-live="polite">{feedback?.type === 'wrong' ? 'The door leads into darkness.' : feedback?.type === 'correct' ? 'The door opens into weak light.' : ''}</p>}
    </section>
    {!started && <Briefing onStart={() => setStarted(true)} />}{instructionsOpen && <Instructions onClose={() => setInstructionsOpen(false)} />}
  </main>
}

export default OneB
