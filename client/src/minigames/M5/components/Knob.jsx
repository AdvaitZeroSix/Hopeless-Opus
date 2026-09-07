import { useRef, useState } from 'react'
const STEP_ANGLE = 30
const getAngle = (event, element) => { const box = element.getBoundingClientRect(); return Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2) * 180 / Math.PI }
const getDelta = (from, to) => ((to - from + 540) % 360) - 180
export default function Knob({ value, onStep, disabled }) {
  const [rotation, setRotation] = useState(0); const drag = useRef({ active: false, angle: 0, remainder: 0 })
  const down = (event) => { if (disabled) return; event.currentTarget.setPointerCapture(event.pointerId); drag.current = { active: true, angle: getAngle(event, event.currentTarget), remainder: 0 } }
  const move = (event) => { if (!drag.current.active || disabled) return; const angle = getAngle(event, event.currentTarget); const total = drag.current.remainder + getDelta(drag.current.angle, angle); const steps = total > 0 ? Math.floor(total / STEP_ANGLE) : Math.ceil(total / STEP_ANGLE); drag.current.angle = angle; if (!steps) { drag.current.remainder = total; return }; drag.current.remainder = total - steps * STEP_ANGLE; Array.from({ length: Math.abs(steps) }).forEach(() => onStep(steps > 0 ? 1 : -1)); setRotation((current) => current + steps * STEP_ANGLE) }
  return <button className="knob" type="button" disabled={disabled} style={{ '--rotation': `${rotation}deg` }} onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current.active = false }} onPointerCancel={() => { drag.current.active = false }} aria-label={`Rotate dial by ${value}`}><span className="knob-notch" /><span className="knob-value">{value}</span></button>
}
