export default function LighthouseScene({ onNext }) {
  return <main className="lighthouse-scene"><div className="stars" /><div className="moon" /><div className="sea sea-back" /><div className="lighthouse"><i className="lighthouse-glow" /><i className="lantern-room" /><i className="tower" /><i className="lighthouse-rock" /></div><div className="character character-one" /><div className="character character-two" /><div className="sea sea-front" /><button className="next-button" type="button" onClick={onNext}>Next <span>→</span></button></main>
}
