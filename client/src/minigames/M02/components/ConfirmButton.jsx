export default function ConfirmButton({ slotSymbols, answerSequence, onResult, disabled }) {
  const handleConfirm = () => {
    const isCorrect = slotSymbols.every((symbol, index) => symbol === answerSequence[index]);
    onResult(isCorrect ? 'won' : 'lost');
  };

  return <button className="confirm-button" type="button" onClick={handleConfirm} disabled={disabled}>Confirm sequence <span>→</span></button>;
}
