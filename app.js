import { findSequence } from './solver.js';

const ROWS = 6;
const COLS = 5;
const DEFAULT_STATE = 'B';
const CLASS_FOR_STATE = {
  B: 'blank',
  L: 'lime',
  Y: 'yellow',
  G: 'green',
};

const PALETTE_OPTIONS = [
  { key: 'G', label: 'Green', className: 'green' },
  { key: 'Y', label: 'Yellow', className: 'yellow' },
  { key: 'L', label: 'Lime', className: 'lime' },
];

const gridElement = document.getElementById('grid');
const targetInput = document.getElementById('target-word');
const solveButton = document.getElementById('solve-btn');
const resultsElement = document.getElementById('results');
const paletteElement = document.getElementById('palette');

const gridButtons = [];
const paletteButtons = [];
let currentPaint = 'G';

function buildPalette() {
  PALETTE_OPTIONS.forEach((option, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `palette-btn ${option.className} ${
      index === 0 ? 'active' : ''
    }`;
    button.dataset.state = option.key;
    button.textContent = option.label;
    button.addEventListener('click', () => selectPaint(option.key, button));
    paletteElement.appendChild(button);
    paletteButtons.push(button);
  });
}

function selectPaint(state, button) {
  currentPaint = state;
  paletteButtons.forEach((btn) => btn.classList.remove('active'));
  button.classList.add('active');
}

function setCellState(button, state) {
  button.dataset.state = state;
  button.classList.remove('blank', 'lime', 'yellow', 'green');
  button.classList.add(CLASS_FOR_STATE[state] || CLASS_FOR_STATE[DEFAULT_STATE]);
}

function buildGrid() {
  for (let row = 0; row < ROWS; row += 1) {
    const rowButtons = [];
    for (let col = 0; col < COLS; col += 1) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell';
      setCellState(btn, DEFAULT_STATE);
      btn.setAttribute('aria-label', `Row ${row + 1} Column ${col + 1}`);
      btn.addEventListener('click', () => handleCellClick(btn));
      gridElement.appendChild(btn);
      rowButtons.push(btn);
    }
    gridButtons.push(rowButtons);
  }
}

let revision = 0;

function displayLetters(sequence = []) {
  gridButtons.forEach((row, r) => {
    row.forEach((cell, c) => {
      const letter = sequence[r]?.[c] || '';
      cell.textContent = letter;
      cell.setAttribute('aria-label', `Row ${r + 1} Column ${c + 1} ${letter}`.trim());
    });
  });
}

function clearSolution() {
  revision++;
  displayLetters();
  renderResults('');
}

function handleCellClick(button) {
  clearSolution();
  if (button.dataset.state === currentPaint) {
    setCellState(button, DEFAULT_STATE);
    return;
  }
  setCellState(button, currentPaint);
}

function collectGrid() {
  return gridButtons.map((row) =>
    row.map((button) => button.dataset.state || DEFAULT_STATE)
  );
}

function renderResults(content) {
  resultsElement.innerHTML = content;
}

function showError(message) {
  renderResults(`
    <h3>Results</h3>
    <p class="error">${message}</p>
  `);
}

function showLoading() {
  renderResults(`
    <h3>Results</h3>
    <p class="success">Searching for matches...</p>
  `);
}

function formatSequence(sequence) {
  const entries = sequence
    .map((word, index) => {
      if (!word) {
        return `<li>Row ${index + 1}<span class="badge">Skipped</span></li>`;
      }
      return `<li><span>${word}</span><span class="badge">Row ${index + 1}</span></li>`;
    })
    .join('');
  return `
    <h3>Results</h3>
    <p class="success">Matching guesses found!</p>
    <ul>${entries}</ul>
  `;
}

async function solve() {
  const target = targetInput.value.trim();
  if (!target) {
    showError("Enter today's word to get started.");
    return;
  }

  clearSolution();
  const requestRevision = revision;
  showLoading();
  solveButton.disabled = true;

  try {
    const response = await fetch('words.txt');
    if (!response.ok) throw new Error('Unable to load word list');
    const raw = await response.text();
    const wordList = raw
      .split(/\r?\n/)
      .map((word) => word.trim().toUpperCase())
      .filter((word) => word.length === 5);
    if (revision !== requestRevision) return;
    const data = findSequence(target, collectGrid(), wordList);
    if (data.error) {
      showError(data.error);
      return;
    }

    displayLetters(data.sequence);
    renderResults(formatSequence(data.sequence));
  } catch (error) {
    if (revision !== requestRevision) return;
    showError('Network error. Please try again.');
  } finally {
    solveButton.disabled = false;
  }
}

targetInput.addEventListener('input', () => {
  clearSolution();
  targetInput.value = targetInput.value.replace(/[^a-z]/gi, '').toUpperCase();
});

solveButton.addEventListener('click', solve);

buildPalette();
buildGrid();

const themeButton = document.getElementById('theme');
const root = document.documentElement;
themeButton.setAttribute('aria-pressed', root.dataset.theme === 'light');
themeButton.addEventListener('click', () => {
  const light = root.dataset.theme !== 'light';
  root.dataset.theme = light ? 'light' : 'dark';
  themeButton.setAttribute('aria-pressed', light);
  try {
    localStorage.setItem('theme', root.dataset.theme);
  } catch {
    // Switching still works when browser storage is disabled.
  }
});
