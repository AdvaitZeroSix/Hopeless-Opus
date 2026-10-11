// Everything the About page says lives here so copy can change without
// touching layout or animation code. Image values are keys into the story
// asset map; `img()` resolves them to a width-capped Cloudinary URL.
import assetMap from '../../story/cloudinaryAssetMap.json'

// Insert a width cap ahead of the map's own f_auto,q_auto transform so the
// carousels never pull a full-resolution story backdrop.
export function img(key, width = 1400) {
  const url = assetMap[key]
  if (!url) return ''
  return url.replace('/upload/', `/upload/w_${width},c_limit/`)
}

export const hero = {
  kicker: 'Techtatva 2026 · Acumen',
  title: 'About Us',
  tagline: 'Every opus has its authors. Every story, its keepers. This is ours.',
}

export const marqueeWords = ['Strategy', 'Puzzles', 'Possibilities', 'Choices', 'Consequences', 'Mythos', 'Mystery']

export const chapters = [
  {
    numeral: 'I',
    title: 'What is Acumen?',
    image: 'chessboard.png',
    imageAlt: 'An ornate lotus-carved chessboard',
    body: 'Techtatva 2026 Acumen — where Strategy, Puzzles, and Possibilities unite. Step into Techtatva’s most exhilarating challenge: a clash of intellect and strategy, featuring two thrilling journeys — Tesseract and Hopeless Opus.',
  },
  {
    numeral: 'II',
    title: 'What is Hopeless Opus?',
    image: 'girl_holding_mystical_book.png',
    imageAlt: 'Two seekers reading a glowing book between library shelves',
    body: 'Hopeless Opus is back and more thrilling than ever. Step into an immersive online experience where every decision shapes your story. Your choices unlock new paths and outcomes as you tackle mini-games at every stop.',
  },
]

export const realms = [
  { image: 'Library.png', name: 'The Library', line: 'Where every ordinary afternoon begins.' },
  { image: 'restricted_section.png', name: 'The Restricted Section', line: 'Some shelves were never meant to be read.' },
  { image: 'finalscene.png', name: 'The Lotus Court', line: 'A fountain that remembers older rites.' },
  { image: 'location3.png', name: 'Sunset Ruins', line: 'Stone that has outlived its kings.' },
  { image: 'lighthouse_win_mg5.png', name: 'The Lighthouse', line: 'A map, a flame, and the edge of the sea.' },
  { image: 'assets/ocean-whirlpool.png', name: 'The Whirlpool', line: 'The ocean has a door. It is open.' },
  { image: 'ancient-forest.jpg', name: 'The Forgotten Grove', line: 'Roots grown over a buried shrine.' },
  { image: 'assets/vishnu-sanctuary/Gemini_Generated_Image_qfoqwzqfoqwzqfoq.png', name: 'The Sanctum', line: 'One altar. One answer.' },
  { image: 'BACKGROUNDFINAL.png', name: 'The River Temples', line: 'Where the journey finally runs.' },
]

export const phases = [
  { numeral: 'I', title: 'The Awakening', image: 'restricted_section.png', text: 'A forbidden book opens in a quiet library — and refuses to close.' },
  { numeral: 'II', title: 'Across the Ages', image: 'location2.png', text: 'The portal unstitches time. Two seekers, two centuries, one thread.' },
  { numeral: 'III', title: 'The Reckoning', image: 'assets/vishnu-sanctuary/Gemini_Generated_Image_qfoqwzqfoqwzqfoq.png', text: 'Every choice you made comes due at the sanctum.' },
]

// Team cards, shown one at a time like the realms: the name is the caption
// and `fact` is the line under it. `photo` is an image URL; leave it empty to
// show a monogram card. Names and facts below are placeholders.
const placeholder = (label, count, from = 1) => Array.from({ length: count }, (_, index) => ({
  name: `${label} ${index + from}`,
  fact: 'One fun fact about this person goes here.',
  photo: '',
}))

export const team = {
  core: [
    { name: 'Sumeet', fact: 'One fun fact about Sumeet goes here.', photo: '' },
    ...placeholder('Core Member', 7, 2),
  ],
  organising: placeholder('Organiser', 12),
}
