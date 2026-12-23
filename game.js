import { createDrawing } from "./drawing.js";
import { levels } from "./levels.js";
import { areAllOnGoals, getStartingPositions, makeMove } from "./rules.js";

const arrowDirections = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
const levelKeys = ["r", "p", "n"];

const warningDuration = 180;
// Long enough for the win message to appear, so an extra arrow press doesn't skip it.
const winPause = 600;

/** Starts the game in a browser window, or in a stand-in for one. */
export function startGame(window) {
  const { document, performance } = window;
  const drawing = createDrawing(document);
  const board = document.getElementById("board");
  const win = document.getElementById("win");

  let levelIndex = 0;
  let positions;
  let isSolved;
  let solvedAt = 0;
  // When each character's warning ends, in the same order as the characters.
  let warningEnds;
  // Level indexes solved during this visit, so replays and level changes keep them.
  const solvedLevels = new Set();

  function draw() {
    const now = performance.now();
    drawing.drawBoard(levels[levelIndex], positions, warningEnds.map((end) => end > now));
  }

  function loadLevel() {
    positions = getStartingPositions(levels[levelIndex]);
    isSolved = false;
    warningEnds = positions.characters.map(() => 0);
    drawing.hideWinMessage();
    drawing.showStatus(`Level ${levelIndex + 1}`);
    draw();
  }

  function goToLevel(index) {
    if (index < 0 || index >= levels.length) { return; }
    levelIndex = index;
    loadLevel();
    drawing.announce(`Level ${levelIndex + 1}`);
  }

  function restartLevel() {
    loadLevel();
    drawing.announce("Level restarted");
  }

  function warnObstructed(obstructed) {
    const end = performance.now() + warningDuration;
    warningEnds = warningEnds.map((current, index) => (obstructed[index] ? end : current));
    window.setTimeout(draw, warningDuration + 20);
  }

  function moveCharacters(direction) {
    const level = levels[levelIndex];
    const { positions: newPositions, obstructed } = makeMove(level, positions, direction);
    if (obstructed.includes(true)) {
      warnObstructed(obstructed);
      drawing.announce("Blocked");
      draw();
      return;
    }
    positions = newPositions;
    drawing.announce(`Moved ${direction}`);
    if (areAllOnGoals(level, positions)) {
      completeLevel();
    }
    draw();
  }

  function completeLevel() {
    isSolved = true;
    solvedAt = performance.now();
    solvedLevels.add(levelIndex);
    const message = getWinMessage();
    const canContinue = hasLevelToContinueTo();
    drawing.showStatus(message);
    drawing.announce(canContinue ? `${message} Press any key for the next level` : message);
    drawing.showWinMessage(message, { canContinue });
  }

  /** Whether winning leads on to another level. It doesn't on the last level or once every level is solved. */
  function hasLevelToContinueTo() {
    return levelIndex < levels.length - 1 && solvedLevels.size < levels.length;
  }

  function getWinMessage() {
    const levelsLeft = levels.length - solvedLevels.size;
    if (levelsLeft === 0) {
      return "All levels complete!";
    }
    const levelComplete = `Level ${levelIndex + 1} complete!`;
    if (hasLevelToContinueTo()) {
      return levelComplete;
    }
    return `${levelComplete} ${levelsLeft} ${levelsLeft === 1 ? "level" : "levels"} left. Press P for the previous level`;
  }

  function continueToNextLevel() {
    if (!hasLevelToContinueTo() || performance.now() - solvedAt < winPause) { return; }
    goToLevel(levelIndex + 1);
  }

  function pressLevelKey(key) {
    if (key === "r") {
      restartLevel();
      return;
    }
    goToLevel(key === "p" ? levelIndex - 1 : levelIndex + 1);
  }

  function isPageOrBoard(target) {
    return target === board || target === document.body || target === document.documentElement;
  }

  // Links, buttons, summaries and form controls keep their own keys, except the win message's own buttons.
  function hasFocusElsewhere(target) {
    return !isPageOrBoard(target) && !target.closest(".win");
  }

  /** Whether a key goes on to the next level: any arrow, Enter or character, except those with their own job. */
  function isContinueKey(key) {
    if (!isSolved || levelKeys.includes(key.toLowerCase())) { return false; }
    return key.startsWith("Arrow") || key === "Enter" || key.length === 1;
  }

  // Take game keys on the whole page so play starts without a click or Tab. Screen
  // readers pass keys to the page only once the board, an application, has focus.
  document.addEventListener("keydown", (event) => {
    const { key, target } = event;
    if (hasFocusElsewhere(target)) { return; }
    // Leave browser and OS shortcuts such as Alt+Left (Back) alone.
    if (event.ctrlKey || event.altKey || event.metaKey) { return; }
    // Buttons keep Enter and Space for themselves.
    const isButtonKey = ["Enter", " "].includes(key) && !isPageOrBoard(target);
    if (isContinueKey(key) && !isButtonKey) {
      event.preventDefault();
      if (!event.repeat) { continueToNextLevel(); }
      return;
    }
    if (Object.hasOwn(arrowDirections, key)) {
      event.preventDefault();
      moveCharacters(arrowDirections[key]);
      return;
    }
    if (levelKeys.includes(key.toLowerCase())) {
      pressLevelKey(key.toLowerCase());
    }
  });

  win.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button) {
      pressLevelKey(button.dataset.key);
    } else {
      continueToNextLevel();
    }
    // The message disappears once used, so send focus to the board instead of losing it.
    if (!isSolved) {
      board.focus({ preventScroll: true });
    }
  });

  loadLevel();

  return {
    /** A snapshot of the level being played. */
    getState: () => ({ levelIndex, positions, isSolved }),
  };
}
