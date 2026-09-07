import { riddles } from '../data/riddles';
import HintButton from './HintButton';

export default function RiddlePage({ hintsUnlocked, onUnlockHint, disabled }) {
  return (
    <article className="riddle-page">
      <p className="page-kicker">Three signs bind the lock</p>

      {riddles.map((riddle, index) => (
        <section className="riddle" key={riddle.id}>
          <div className="riddle-content">
            <span>{String(index + 1).padStart(2, '0')}</span>
            <p>{riddle.text}</p>
            <HintButton
              riddle={riddle}
              unlocked={hintsUnlocked[riddle.id]}
              onUnlock={onUnlockHint}
              disabled={disabled}
            />
          </div>
        </section>
      ))}
    </article>
  );
}
