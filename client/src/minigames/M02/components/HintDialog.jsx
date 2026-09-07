import { useEffect } from 'react';

export default function HintDialog({ riddle, unlocked, onUnlock, onClose }) {
  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  return (
    <div className="hint-modal" role="presentation" onMouseDown={onClose}>
      <section
        className="hint-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Riddle hints"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="dialog-close" type="button" onClick={onClose} aria-label="Close hints">×</button>
        <p className="page-kicker">Whispers from the margin</p>
        <h2>A hint for the riddle</h2>

        <div className="hint-cards">
          {riddle.hints.map((hint, index) => {
            const isUnlocked = unlocked[index];

            return (
              <button
                key={hint}
                type="button"
                className={`hint-card ${isUnlocked ? 'is-unlocked' : ''}`}
                onClick={() => !isUnlocked && onUnlock(riddle.id, index)}
              >
                {isUnlocked ? <span>{hint}</span> : <><b>Unlock</b><small>Break the wax seal</small></>}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
