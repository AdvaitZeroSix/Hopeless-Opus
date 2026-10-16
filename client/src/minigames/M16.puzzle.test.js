import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LEVELS, keyOf, isSolvedLayout, countFormedSquares } from './M16.puzzle.js'

function move(segments, from, to) {
  assert.ok(segments.some(segment => keyOf(segment) === from))
  return segments.map(segment => keyOf(segment) === from ? to : segment)
}

test('chamber one accepts top middle and bottom left in two moves', () => {
  const level = LEVELS[0]
  const first = move(level.initial, 'H:2,1', { o: 'H', x: 0, y: 2 })
  assert.equal(isSolvedLayout(level, first), false)
  const second = move(first, 'V:2,1', { o: 'V', x: 0, y: 1 })
  assert.equal(isSolvedLayout(level, second), true)
})

test('chamber one still accepts top middle and bottom right in two moves', () => {
  const level = LEVELS[0]
  const first = move(level.initial, 'H:0,1', { o: 'H', x: 2, y: 2 })
  const second = move(first, 'V:1,1', { o: 'V', x: 3, y: 1 })
  assert.equal(isSolvedLayout(level, second), true)
})

test('initial, incomplete, duplicate and unrelated wall layouts do not solve', () => {
  const level = LEVELS[0]
  assert.equal(isSolvedLayout(level, level.initial), false)
  assert.equal(isSolvedLayout(level, level.target.slice(1)), false)
  assert.equal(isSolvedLayout(level, [...level.target.slice(1), level.target[1]]), false)
  assert.equal(isSolvedLayout(level, move(level.target, 'V:3,1', { o: 'V', x: 0, y: 0 })), false)
})

function chamberTwoSolution() {
  let board = LEVELS[1].initial
  board = move(board, 'V:1,1', { o: 'H', x: 1, y: 0 })
  board = move(board, 'H:0,1', { o: 'V', x: 3, y: 1 })
  return move(board, 'H:0,2', { o: 'H', x: 1, y: 3 })
}

test('chamber two accepts original and reflected three-square solutions', () => {
  const level = LEVELS[1]
  const board = chamberTwoSolution()
  assert.equal(isSolvedLayout(level, level.initial), false)
  assert.equal(isSolvedLayout(level, board), true)
  const reflected = board.map(segment => ({ ...segment, x: level.cols - segment.x - (segment.o === 'H' ? 1 : 0) }))
  assert.equal(isSolvedLayout(level, reflected), true)
})

test('chamber two rejects three squares with spare walls after two or three moves', () => {
  const level = LEVELS[1]
  let board = move(level.initial, 'H:0,1', { o: 'H', x: 1, y: 0 })
  board = move(board, 'H:0,2', { o: 'H', x: 1, y: 3 })
  assert.equal(countFormedSquares(level, new Set(board.map(keyOf))), 3)
  assert.equal(isSolvedLayout(level, board), false)
  // Move an unused outside wall: all three squares remain complete on move 3.
  board = move(board, 'H:2,1', { o: 'H', x: 0, y: 0 })
  assert.equal(countFormedSquares(level, new Set(board.map(keyOf))), 3)
  assert.equal(isSolvedLayout(level, board), false)
})

test('chamber two rejects broken, duplicate and out-of-grid arrangements', () => {
  const level = LEVELS[1]
  const board = chamberTwoSolution()
  assert.equal(isSolvedLayout(level, board.slice(1)), false)
  assert.equal(isSolvedLayout(level, [...board.slice(1), board[1]]), false)
  assert.equal(isSolvedLayout(level, move(board, 'H:1,0', { o: 'H', x: 0, y: 0 })), false)
  assert.equal(isSolvedLayout(level, move(board, 'H:1,0', { o: 'H', x: 4, y: 0 })), false)
})

test('closed larger squares are counted, open outlines are not', () => {
  const level = LEVELS[1]
  const outline = [
    ...[0, 1].flatMap(x => [{ o: 'H', x, y: 0 }, { o: 'H', x, y: 2 }]),
    ...[0, 1].flatMap(y => [{ o: 'V', x: 0, y }, { o: 'V', x: 2, y }]),
  ]
  assert.equal(countFormedSquares(level, new Set(outline.map(keyOf))), 1)
  assert.equal(countFormedSquares(level, new Set(outline.slice(1).map(keyOf))), 0)
})
