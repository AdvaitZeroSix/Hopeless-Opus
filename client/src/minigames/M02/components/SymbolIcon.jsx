const iconProps = {
  viewBox: '0 0 64 64',
  'aria-hidden': true,
};

export default function SymbolIcon({ symbol }) {
  switch (symbol) {
    case 'moon':
      return <svg {...iconProps}><path d="M43 8C24 13 17 37 30 50c7 7 18 8 27 1C38 52 25 31 43 8Z" /></svg>;
    case 'diamond':
      return <svg {...iconProps}><path d="m12 24 10-12h20l10 12-20 28L12 24Zm0 0h40M22 12l10 12 10-12" /></svg>;
    case 'lotus':
      return <svg {...iconProps}><path d="M32 54C17 47 12 34 15 24c8 3 14 11 17 19 3-8 9-16 17-19 3 10-2 23-17 30ZM32 43C22 38 20 25 24 13c5 5 8 12 8 21 0-9 3-16 8-21 4 12 2 25-8 30ZM16 43c7 0 12 2 16 7-9 2-16-1-16-7Zm32 0c-7 0-12 2-16 7 9 2 16-1 16-7Z" /></svg>;
    case 'ring':
      return <svg {...iconProps}><circle cx="32" cy="32" r="18" /><circle cx="32" cy="32" r="10" /></svg>;
    case 'star':
    default:
      return <svg {...iconProps}><path d="m32 8 6 17 18 .4-14 11 5 18-15-10-15 10 5-18-14-11 18-.4 6-17Z" /></svg>;
  }
}
