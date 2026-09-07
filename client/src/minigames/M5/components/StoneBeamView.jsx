import { useEffect, useState } from 'react'
import { morseTimingConfig } from '../data/morsePlaceholder'

export default function StoneBeamView() {
  const [pulse, setPulse] = useState(0)
  useEffect(() => {
    let timeout
    const next = (index) => {
      timeout = window.setTimeout(() => {
        const following = (index + 1) % morseTimingConfig.length
        setPulse(following)
        next(following)
      }, morseTimingConfig[index].duration)
    }
    next(0)
    return () => window.clearTimeout(timeout)
  }, [])
  return <div className={`stone-beam-view ${morseTimingConfig[pulse].state === 'on' ? 'beam-lit' : ''}`}><div className="distant-light"><i /></div><div className="sweeping-beam" /><div className="signal-stone"><i /><b /></div><div className="beam-water" /></div>
}
