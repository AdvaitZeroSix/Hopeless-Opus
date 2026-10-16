export const keyOf = ({ o, x, y }) => `${o}:${x},${y}`

export const LEVELS = [
  {
    title: 'Two barriers stray from their place, \nTwo squares emerge in their space.',
    cols: 3,
    rows: 2,
    movesAllowed: 2,
    allowHorizontalReflection: true,
    initial: [
      { o: 'H', x: 1, y: 0 },
      { o: 'V', x: 1, y: 0 },
      { o: 'V', x: 2, y: 0 },
      { o: 'H', x: 1, y: 1 },
      { o: 'H', x: 0, y: 1 },
      { o: 'H', x: 2, y: 1 },
      { o: 'V', x: 1, y: 1 },
      { o: 'V', x: 2, y: 1 },
    ],
    target: [
      { o: 'H', x: 1, y: 0 },
      { o: 'V', x: 1, y: 0 },
      { o: 'V', x: 2, y: 0 },
      { o: 'H', x: 1, y: 1 },
      { o: 'H', x: 2, y: 1 },
      { o: 'V', x: 2, y: 1 },
      { o: 'H', x: 2, y: 2 },
      { o: 'V', x: 3, y: 1 },
    ],
  },
  {
    // Full grid: two complete vertical walls (x=1, x=2) and two complete
    // horizontal walls (y=1, y=2), each overrunning the crossing by one unit
    // on either end. The only pre-formed square is the centre cell.
    title: 'Three walls wander, the pattern transforms, \nThree hidden boxes take their forms ',
    cols: 3,
    rows: 3,
    movesAllowed: 3,
    initial: [
      { o: 'V', x: 1, y: 0 },
      { o: 'V', x: 1, y: 1 },
      { o: 'V', x: 1, y: 2 },
      { o: 'V', x: 2, y: 0 },
      { o: 'V', x: 2, y: 1 },
      { o: 'V', x: 2, y: 2 },
      { o: 'H', x: 0, y: 1 },
      { o: 'H', x: 1, y: 1 },
      { o: 'H', x: 2, y: 1 },
      { o: 'H', x: 0, y: 2 },
      { o: 'H', x: 1, y: 2 },
      { o: 'H', x: 2, y: 2 },
    ],
    requiredSquares: 3,
  },
]


// Count all closed squares, including larger squares made of multiple walls.
function analyzeSquares(level, occupied) {
  let count = 0
  const usedWalls = new Set()
  for (let size = 1; size <= Math.min(level.cols, level.rows); size += 1) {
    for (let x = 0; x + size <= level.cols; x += 1) {
      for (let y = 0; y + size <= level.rows; y += 1) {
        let closed = true
        for (let offset = 0; offset < size; offset += 1) {
          if (!occupied.has(keyOf({ o: 'H', x: x + offset, y })) ||
              !occupied.has(keyOf({ o: 'H', x: x + offset, y: y + size })) ||
              !occupied.has(keyOf({ o: 'V', x, y: y + offset })) ||
              !occupied.has(keyOf({ o: 'V', x: x + size, y: y + offset }))) {
            closed = false
            break
          }
        }
        if (closed) {
          count += 1
          for (let offset = 0; offset < size; offset += 1) {
            usedWalls.add(keyOf({ o: 'H', x: x + offset, y }))
            usedWalls.add(keyOf({ o: 'H', x: x + offset, y: y + size }))
            usedWalls.add(keyOf({ o: 'V', x, y: y + offset }))
            usedWalls.add(keyOf({ o: 'V', x: x + size, y: y + offset }))
          }
        }
      }
    }
  }
  return { count, usedWalls }
}

export function countFormedSquares(level, occupied) {
  return analyzeSquares(level, occupied).count
}

export function isSolvedLayout(level, segments) {
  const actual = new Set(segments.map(keyOf))
  if (segments.length !== level.initial.length || actual.size !== segments.length) return false
  if (!segments.every(({ o, x, y }) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 &&
    (o === 'H' ? x < level.cols && y <= level.rows : o === 'V' && x <= level.cols && y < level.rows))) return false
  if (level.requiredSquares) {
    const { count, usedWalls } = analyzeSquares(level, actual)
    return count === level.requiredSquares && usedWalls.size === actual.size
  }
  const matches = (target) => target.every(segment => actual.has(keyOf(segment)))
  return matches(level.target) || Boolean(level.allowHorizontalReflection && matches(
    level.target.map(segment => ({
      ...segment,
      x: level.cols - segment.x - (segment.o === 'H' ? 1 : 0),
    })),
  ))
}
