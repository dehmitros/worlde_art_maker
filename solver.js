function getWordleColors(guess, target) {
  const feedback = Array(5).fill('X');
  const targetCounts = {};
  const usedCounts = {};

  for (const char of target) {
    targetCounts[char] = (targetCounts[char] || 0) + 1;
  }

  // Greens first
  for (let i = 0; i < 5; i += 1) {
    if (guess[i] === target[i]) {
      feedback[i] = 'G';
      usedCounts[guess[i]] = (usedCounts[guess[i]] || 0) + 1;
    }
  }

  // Then yellows
  for (let i = 0; i < 5; i += 1) {
    if (feedback[i] === 'G') continue;
    const letter = guess[i];
    if (
      targetCounts[letter] &&
      (usedCounts[letter] || 0) < targetCounts[letter]
    ) {
      feedback[i] = 'Y';
      usedCounts[letter] = (usedCounts[letter] || 0) + 1;
    }
  }

  return feedback.join('');
}

function matchesRowPattern(guess, target, desiredRow) {
  const colors = getWordleColors(guess, target);
  for (let i = 0; i < 5; i += 1) {
    const desired = desiredRow[i];
    if (desired === 'B' && colors[i] !== 'X') {
      return false;
    }
    if (desired === 'L' && !(colors[i] === 'G' || colors[i] === 'Y')) {
      return false;
    }
    if ((desired === 'G' || desired === 'Y') && desired !== colors[i]) {
      return false;
    }
    if (desired === 'B' || desired === 'L') continue;
  }
  return true;
}

export function findSequence(targetInput, grid, wordList) {
  const wordSet = new Set(wordList);
  const errors = [];
  if (!/^[A-Za-z]{5}$/.test(targetInput || '')) {
    errors.push('Target word must be exactly five letters.');
  }

  const target = (targetInput || '').toUpperCase();
  if (!wordSet.has(target)) {
    errors.push('Target word must be part of the official word list.');
  }

  if (!Array.isArray(grid) || grid.length !== 6) {
    errors.push('Grid must have 6 rows.');
  }

  const normalizedGrid = [];
  for (let rowIndex = 0; rowIndex < 6; rowIndex += 1) {
    const row = (grid && grid[rowIndex]) || [];
    if (!Array.isArray(row) || row.length !== 5) {
      errors.push(`Row ${rowIndex + 1} must have 5 cells.`);
      normalizedGrid.push(null);
      continue;
    }
    const cleaned = row.map((cell) => {
      if (cell === 'G' || cell === 'Y' || cell === 'L' || cell === 'B') {
        return cell;
      }
      return 'B';
    });
    normalizedGrid.push(cleaned);
  }

  const lastColoredRowIndex = normalizedGrid.reduce((acc, row, index) => {
    if (row && row.some((cell) => cell === 'G' || cell === 'Y' || cell === 'L')) {
      return index;
    }
    return acc;
  }, -1);

  if (errors.length) {
    return { error: errors.join(' ') };
  }

  const sequence = [];

  for (let rowIndex = 0; rowIndex < normalizedGrid.length; rowIndex += 1) {
    const row = normalizedGrid[rowIndex];
    if (!row) {
      sequence.push(null);
      continue;
    }

    const hasColored = row.some(
      (cell) => cell === 'G' || cell === 'Y' || cell === 'L'
    );
    const isAllGreen = hasColored && row.every((cell) => cell === 'G');

    if (isAllGreen && rowIndex === lastColoredRowIndex) {
      sequence.push(target);
      continue;
    }

    if (!hasColored && rowIndex === 5) {
      sequence.push(null);
      continue;
    }

    let foundWord = null;
    for (const word of wordList) {
      if (word === target) continue;
      if (matchesRowPattern(word, target, row)) {
        foundWord = word;
        break;
      }
    }

    if (!foundWord) {
      return {
        error: `No word found for row ${sequence.length + 1}. Try different colors.`,
      };
    }

    sequence.push(foundWord);
  }

  return { sequence };
}

