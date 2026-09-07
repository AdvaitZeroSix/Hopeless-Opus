import { useState } from 'react'
import Knob from './Knob'
import LensView from './LensView'
import MorseInputForm from './MorseInputForm'
import ResetButton from './ResetButton'
import StoneBeamView from './StoneBeamView'

const INITIAL_BLUR = 29
export default function TelescopeScene() {
  const [blur, setBlur] = useState(INITIAL_BLUR)
  const [knobReset, setKnobReset] = useState(0)
  const [morseReset, setMorseReset] = useState(0)
  const clear = blur === 0
  const adjust = (amount) => (direction) => setBlur((current) => current + direction * amount)
  const resetLens = () => { setBlur(INITIAL_BLUR); setKnobReset((key) => key + 1) }
  return <main className="telescope-scene"><header className="telescope-header"><span>The Lighthouse Signal</span><p>Set the lens to zero.</p></header><section className="telescope-console"><LensView blurryValue={blur} isClear={clear}>{clear && <StoneBeamView key={morseReset} />}</LensView><div className="knob-deck"><div className="knob-control"><p>Knob I</p><Knob key={`one-${knobReset}`} value={7} onStep={adjust(7)} disabled={clear} /><span>± 7</span></div><div className="knob-control"><p>Knob II</p><Knob key={`two-${knobReset}`} value={3} onStep={adjust(3)} disabled={clear} /><span>± 3</span></div></div><ResetButton label="Reset lens" onClick={resetLens} />{clear && <MorseInputForm onReset={() => setMorseReset((key) => key + 1)} />}</section></main>
}
