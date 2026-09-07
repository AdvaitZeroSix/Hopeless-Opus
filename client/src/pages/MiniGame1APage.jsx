import { useCallback, useEffect, useState } from 'react';
import '../minigames/M02/index.css';
import { riddles } from '../minigames/M02/data/riddles';
import BookScene from '../minigames/M02/components/BookScene';
import ConfirmButton from '../minigames/M02/components/ConfirmButton';
import OrientationToggle from '../minigames/M02/components/OrientationToggle';
import SkipButton from '../minigames/M02/components/SkipButton';
import Timer from '../minigames/M02/components/Timer';
import WinLoseBanner from '../minigames/M02/components/WinLoseBanner';

const INITIAL_SLOTS = ['', '', ''];
const ANSWER_SEQUENCE = riddles.map(({ answerSymbol }) => answerSymbol);

const createInitialHints = () => Object.fromEntries(
  riddles.map(({ id }) => [id, [false, false]]),
);

export default function MiniGame1APage() {
  const [orientation, setOrientation] = useState('cover');
  const [slotSymbols, setSlotSymbols] = useState(INITIAL_SLOTS);
  const [timeRemaining, setTimeRemaining] = useState(600);
  const [gameStatus, setGameStatus] = useState('playing');
  const [hintsUnlocked, setHintsUnlocked] = useState(createInitialHints);

  const flipOrientation = useCallback(() => {
    setOrientation((currentView) => (
      currentView === 'cover' ? 'spine' : 'cover'
    ));
  }, []);

  useEffect(() => {
    if (gameStatus === 'won' || gameStatus === 'timed-out') return undefined;

    const intervalId = window.setInterval(() => {
      setTimeRemaining((currentTime) => {
        if (currentTime > 1) return currentTime - 1;

        window.clearInterval(intervalId);
        setGameStatus('timed-out');
        return 0;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [gameStatus]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const isArrowKey = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
      const isHintDialogOpen = document.querySelector('.hint-modal');

      if (!isArrowKey || gameStatus !== 'playing' || isHintDialogOpen) return;

      event.preventDefault();
      flipOrientation();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [flipOrientation, gameStatus]);

  const handleUnlockHint = (riddleId, hintIndex) => {
    setHintsUnlocked((currentHints) => ({
      ...currentHints,
      [riddleId]: currentHints[riddleId].map((isUnlocked, index) => (
        isUnlocked || index === hintIndex
      )),
    }));
  };

  const handleRestart = (resetTimer = false) => {
    setOrientation('cover');
    setSlotSymbols(INITIAL_SLOTS);
    if (resetTimer) setTimeRemaining(600);
    setGameStatus('playing');
    setHintsUnlocked(createInitialHints());
  };

  const isGameActive = gameStatus === 'playing';

  return (
    <main className="game-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <Timer timeRemaining={timeRemaining} />

      <section className="game-stage" aria-label="The Locked Volume puzzle">
        <p className="eyebrow">An antique puzzle of signs</p>
        <h1>The Locked Volume</h1>

        <BookScene
          orientation={orientation}
          slotSymbols={slotSymbols}
          setSlotSymbols={setSlotSymbols}
          hintsUnlocked={hintsUnlocked}
          onUnlockHint={handleUnlockHint}
          disabled={!isGameActive}
        />

        <OrientationToggle
          orientation={orientation}
          onToggle={flipOrientation}
          disabled={!isGameActive}
        />
      </section>

      <div className="action-bar">
        <SkipButton />
        <ConfirmButton
          slotSymbols={slotSymbols}
          answerSequence={ANSWER_SEQUENCE}
          onResult={(result) => setGameStatus(result === 'lost' ? 'retry' : result)}
          disabled={!isGameActive}
        />
      </div>

      {gameStatus !== 'playing' && (
        <WinLoseBanner status={gameStatus} onRestart={handleRestart} />
      )}
    </main>
  );
}
