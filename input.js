const arrowDirections = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
// Long enough for the solved message to appear, so an extra arrow press doesn't skip it.
const solvedPause = 600;

/** Turns key presses, and clicks on the solved message, into requests to the game. */
export function listenForInput({ document, performance }, gameState) {
  const board = document.getElementById("board");
  const levelActions = { r: gameState.restartLevel, p: gameState.goToPreviousLevel, n: gameState.goToNextLevel };
  let solvedAt = 0;

  function isLevelKey(key) {
    return Object.hasOwn(levelActions, key.toLowerCase());
  }

  function isPageOrBoard(target) {
    return target === board || target === document.body || target === document.documentElement;
  }

  // Links, buttons, summaries and form controls keep their own keys, except the solved message's own buttons.
  function hasFocusElsewhere(target) {
    return !isPageOrBoard(target) && !target.closest(".win");
  }

  /** Whether a key goes on to the next level: any arrow, Enter or character, except those with their own job. */
  function isContinueKey(key) {
    if (!gameState.getSnapshot().isSolved || isLevelKey(key)) { return false; }
    return key.startsWith("Arrow") || key === "Enter" || key.length === 1;
  }

  function continueToNextLevel() {
    if (!gameState.getSnapshot().canContinue || performance.now() - solvedAt < solvedPause) { return; }
    gameState.goToNextLevel();
  }

  function pressArrow(key) {
    gameState.move(arrowDirections[key]);
    if (gameState.getSnapshot().isSolved) {
      solvedAt = performance.now();
    }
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
      pressArrow(key);
      return;
    }
    if (isLevelKey(key)) {
      levelActions[key.toLowerCase()]();
      return;
    }
    // Not a level key, so that on a solved level it continues like other letters.
    if (key.toLowerCase() === "z") {
      gameState.undoMove();
    }
  });

  document.getElementById("win").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button) {
      levelActions[button.dataset.key]();
    } else {
      continueToNextLevel();
    }
    // The message disappears once used, so send focus to the board instead of losing it.
    if (!gameState.getSnapshot().isSolved) {
      board.focus({ preventScroll: true });
    }
  });
}
