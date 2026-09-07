export const MORSE_WORD = 'LUNA'
export const MORSE_PATTERN = '.-.. ..- -. .-'
const UNIT_MS = 1000
const letters = MORSE_PATTERN.split(' ')
export const morseTimingConfig = letters.flatMap((letter, letterIndex) => [
  ...[...letter].flatMap((symbol, symbolIndex) => [
    { state: 'on', duration: symbol === '.' ? UNIT_MS : UNIT_MS * 3 },
    ...(symbolIndex < letter.length - 1 ? [{ state: 'off', duration: UNIT_MS }] : []),
  ]),
  { state: 'off', duration: UNIT_MS * (letterIndex < letters.length - 1 ? 5 : 5) },
])
