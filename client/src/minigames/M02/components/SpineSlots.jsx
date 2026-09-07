import { getNextSymbol } from '../data/symbols';
import SymbolIcon from './SymbolIcon';

export default function SpineSlots({ slotSymbols, setSlotSymbols, disabled }) {
  const handleSlotClick = (slotIndex) => {
    if (disabled) return;

    setSlotSymbols((currentSymbols) => (
      currentSymbols.map((symbol, index) => (
        index === slotIndex ? getNextSymbol(symbol) : symbol
      ))
    ));
  };

  return (
    <div className="spine-slots">
      {slotSymbols.map((symbol, index) => (
        <button
          key={`slot-${index}`}
          type="button"
          className="spine-slot"
          onClick={() => handleSlotClick(index)}
          disabled={disabled}
          aria-label={`Set symbol for slot ${index + 1}`}
        >
          {symbol ? <SymbolIcon symbol={symbol} /> : <span className="slot-empty">✦</span>}
        </button>
      ))}
    </div>
  );
}
