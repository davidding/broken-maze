const arrowDirections = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
// Long enough for the solved message to appear, so an extra arrow press doesn't skip it.
const solvedPause = 600;

/** Whether this is one of the keys that "any key" means: an arrow, Enter or a character. */
function isAnyKey(key) {
  return key.startsWith("Arrow") || key === "Enter" || key.length === 1;
}

/** Turns key presses and clicks into requests to the game and the intro pane. */
export function listenForInput({ document, performance }, gameState, intro) {
  const board = document.getElementById("board");
  const levelActions = { r: gameState.restartLevel, p: gameState.goToPreviousLevel, n: gameState.goToNextLevel };
  let solvedAt = 0;
  // The key that last closed the intro pane, until another press, so holding it doesn't also play.
  let closingKey = null;

  function isLevelKey(key) {
    return Object.hasOwn(levelActions, key.toLowerCase());
  }

  function isPageOrBoard(target) {
    return target === board || target === document.body || target === document.documentElement;
  }

  // Links, buttons, summaries and form controls keep their own keys, except the game's own buttons.
  function hasFocusElsewhere(target) {
    return !isPageOrBoard(target) && !target.closest("#win, #intro, #help");
  }

  /** Whether the focused button or link uses this key itself. */
  function isControlKey(key, { tagName }) {
    if (tagName === "BUTTON") { return key === "Enter" || key === " "; }
    return tagName === "A" && key === "Enter";
  }

  /** Whether a key goes on to the next level: any key, except those with their own job. */
  function isContinueKey(key) {
    if (!gameState.getSnapshot().isSolved || isLevelKey(key)) { return false; }
    return isAnyKey(key);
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

  function pressKeyOnIntro(event) {
    if (event.repeat || !(isAnyKey(event.key) || event.key === "Escape")) { return; }
    event.preventDefault();
    closingKey = event.key;
    intro.close();
  }

  function handleKeydown(event) {
    const { key, target } = event;
    if (hasFocusElsewhere(target)) { return; }
    // Leave browser and OS shortcuts such as Alt+Left (Back) alone.
    if (event.ctrlKey || event.altKey || event.metaKey) { return; }
    if (event.repeat && key === closingKey) {
      event.preventDefault();
      return;
    }
    closingKey = null;
    // Browsers press a button again while Enter is held, which would also press the one that
    // gets focus when the intro pane closes.
    if (isControlKey(key, target)) {
      if (event.repeat) { event.preventDefault(); }
      return;
    }
    if (intro.isOpen()) {
      pressKeyOnIntro(event);
      return;
    }
    if (key === "?") {
      event.preventDefault();
      intro.open();
      return;
    }
    if (isContinueKey(key)) {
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
  }

  function toggleIntro() {
    if (intro.isOpen()) {
      intro.close();
      return;
    }
    intro.open();
  }

  function handleClick({ target }) {
    if (target.closest("#intro-start")) {
      intro.close();
      return;
    }
    if (target.closest("#help")) {
      toggleIntro();
    }
  }

  /** Answers the first early press that closes the intro pane. Later ones were made without seeing the board. */
  function replayEarlyEvents(events) {
    const handlers = { keydown: handleKeydown, click: handleClick };
    for (const event of events) {
      if (!intro.isOpen()) { return; }
      handlers[event.type](event);
    }
  }

  // Take game keys on the whole page so play starts without a click or Tab. Screen
  // readers pass keys to the page only once the board, an application, has focus.
  document.addEventListener("keydown", handleKeydown);
  document.addEventListener("click", handleClick);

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

  return { replayEarlyEvents };
}
