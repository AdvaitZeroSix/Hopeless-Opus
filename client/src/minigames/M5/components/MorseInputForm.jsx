import { useState } from 'react'
import { MORSE_WORD } from '../data/morsePlaceholder'
import ResetButton from './ResetButton'

export default function MorseInputForm({ onReset }) {
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState('idle')
  const confirm = (event) => { event.preventDefault(); setResult(answer.trim().toUpperCase() === MORSE_WORD ? 'success' : 'failure') }
  const reset = () => { setAnswer(''); setResult('idle'); onReset() }
  return <section className="morse-panel"><form onSubmit={confirm}><label htmlFor="morse-answer">Decoded word</label><div className="answer-row"><input id="morse-answer" value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Enter the signal" autoComplete="off" /><button className="confirm-button" type="submit">Confirm</button></div></form>{result !== 'idle' && <p className={`morse-result ${result}`}>{result === 'success' ? 'The stone answers. The path is open.' : 'The sea keeps its secret. Read the signal again.'}</p>}<ResetButton label="Restart signal" onClick={reset} /></section>
}
