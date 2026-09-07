export default function LensView({ blurryValue, isClear, children }) {
  return <div className={`lens ${isClear ? 'lens-clear lens-signal' : ''}`}>
    {isClear ? children : <div className="lens-world"><div className="lens-moon" /><div className="lens-water" /><div className="lens-lighthouse"><i /><b /></div></div>}
    <div className="lens-rim" />
    <p className="blur-readout">Blur <strong>{blurryValue}</strong></p>
  </div>
}
