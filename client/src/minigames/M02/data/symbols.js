export const SYMBOL_CYCLE = ['moon', 'diamond', 'lotus', 'ring', 'star'];

export const getNextSymbol = (currentSymbol) => {
  const currentIndex = SYMBOL_CYCLE.indexOf(currentSymbol);
  return SYMBOL_CYCLE[(currentIndex + 1) % SYMBOL_CYCLE.length];
};
