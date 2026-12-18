export function findMatches(board, size = 8) {
  const matched = new Set();
  for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) {
    const index = row * size + col, value = board[index];
    let run = 1;
    while (col + run < size && board[index + run] === value) run++;
    if (run >= 3) for (let i = 0; i < run; i++) matched.add(index + i);
    run = 1;
    while (row + run < size && board[index + run * size] === value) run++;
    if (run >= 3) for (let i = 0; i < run; i++) matched.add(index + i * size);
  }
  return matched;
}

export function easePuzzleSwap(progress) {
  const t = Math.max(0, Math.min(1, progress));
  return t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
}

export function arePuzzleNeighbors(first, second, size = 8) {
  if (first < 0 || second < 0 || first >= size * size || second >= size * size) return false;
  return Math.abs(first % size - second % size) +
    Math.abs(Math.floor(first / size) - Math.floor(second / size)) === 1;
}

export function hasValidMove(board, size = 8) {
  for (let i = 0; i < board.length; i++) {
    for (const j of [i % size < size - 1 ? i + 1 : -1, i + size < board.length ? i + size : -1]) {
      if (j < 0) continue;
      [board[i], board[j]] = [board[j], board[i]];
      const valid = findMatches(board, size).size > 0;
      [board[i], board[j]] = [board[j], board[i]];
      if (valid) return true;
    }
  }
  return false;
}

export function createPuzzleBoard(randomInt = max => Math.floor(Math.random() * max), size = 8) {
  for (let attempt = 0; attempt < 150; attempt++) {
    const board = Array.from({ length: size * size }, () => randomInt(5));
    if (findMatches(board, size).size === 0 && hasValidMove(board, size)) return board;
  }
  // Use a deterministic pseudo-random fallback so even a broken/random test source
  // still produces a board with no starting match and at least one legal swap.
  let seed = 0x51f15e;
  for (let attempt = 0; attempt < 10000; attempt++) {
    const board = Array.from({ length: size * size }, () => {
      seed = (seed * 48271) % 2147483647;
      return Math.floor((seed / 2147483647) * 5);
    });
    if (findMatches(board, size).size === 0 && hasValidMove(board, size)) return board;
  }
  throw new Error('Could not generate a valid puzzle board.');
}
