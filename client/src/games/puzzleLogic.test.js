import test from 'node:test';
import assert from 'node:assert/strict';
import { createPuzzleBoard, findMatches, hasValidMove } from './puzzleLogic.js';

test('new puzzle boards contain a legal move and no pre-cleared matches', () => {
  for (let seed = 0; seed < 30; seed++) {
    let state = seed + 1;
    const board = createPuzzleBoard(max => {
      state = (state * 48271) % 2147483647;
      return Math.floor((state / 2147483647) * max);
    });
    assert.equal(board.length, 64);
    assert.equal(findMatches(board).size, 0);
    assert.equal(hasValidMove(board), true);
  }
  const fallback = createPuzzleBoard(() => 0);
  assert.equal(findMatches(fallback).size, 0);
  assert.equal(hasValidMove(fallback), true);
});

test('match detection finds horizontal and vertical runs without marking unrelated tiles', () => {
  const board = Array.from({ length: 64 }, (_, i) => (i * 3 + 1) % 5);
  board[8] = board[9] = board[10] = 2;
  board[19] = board[27] = board[35] = 4;
  const matched = findMatches(board);
  for (const index of [8, 9, 10, 19, 27, 35]) assert.equal(matched.has(index), true);
  assert.equal(matched.has(0), false);
});

test('a board with no available swaps is detected', () => {
  const checker = Array.from({ length: 64 }, (_, i) => (i % 2 + Math.floor(i / 8) % 2 * 2));
  assert.equal(findMatches(checker).size, 0);
  assert.equal(hasValidMove(checker), false);
});
