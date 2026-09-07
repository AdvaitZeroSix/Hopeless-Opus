export default function OrientationToggle({ orientation, onToggle, disabled }) {
  const label = orientation === 'cover' ? 'Read the leaves' : 'Set the spine';

  return (
    <div className="orientation-toggle">
      <button type="button" onClick={onToggle} disabled={disabled} aria-label="View previous side">‹</button>
      <span>{label}</span>
      <button type="button" onClick={onToggle} disabled={disabled} aria-label="View next side">›</button>
    </div>
  );
}
