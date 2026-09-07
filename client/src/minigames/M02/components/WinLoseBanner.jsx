export default function WinLoseBanner({ status, onRestart }) {
  const hasWon = status === 'won';
  const hasTimedOut = status === 'timed-out';
  const eyebrow = hasWon ? 'The lock yields' : hasTimedOut ? 'The final grain has fallen' : 'The volume remains sealed';
  const title = hasWon ? 'The Locked Volume Opens' : hasTimedOut ? 'Time has run out' : 'The sequence is not the key';
  const buttonLabel = hasWon ? 'Seal it anew' : 'Try again';

  return (
    <div className="result-overlay">
      <section className={`result-banner ${hasWon ? 'won' : 'lost'}`}>
        <span className="result-symbol">{hasWon ? '✦' : '✕'}</span>
        <p>{eyebrow}</p>
        <h2>{title}</h2>
        {!hasTimedOut && <button type="button" onClick={() => onRestart(hasWon)}>{buttonLabel}</button>}
      </section>
    </div>
  );
}
