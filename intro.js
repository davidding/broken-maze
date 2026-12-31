/** Shows and hides the intro pane, which index.html opens over the board before the game loads. */
export function createIntro(document) {
  const pane = document.getElementById("intro");
  const game = document.getElementById("game");
  const helpButton = document.getElementById("help");
  // Nothing opened the pane on first load, so its own button sends focus to the board.
  let returnFocusTo = document.getElementById("board");

  function isOpen() {
    return !pane.hidden;
  }

  function setOpen(isOpen) {
    pane.hidden = !isOpen;
    // Keeps focus, clicks and screen readers off the board while the pane covers it.
    game.inert = isOpen;
    helpButton.setAttribute("aria-expanded", String(isOpen));
  }

  function open() {
    returnFocusTo = document.activeElement;
    setOpen(true);
    pane.focus();
  }

  function close() {
    const hadFocus = pane.contains(document.activeElement);
    setOpen(false);
    if (hadFocus) {
      returnFocusTo.focus({ preventScroll: true });
    }
  }

  return { isOpen, open, close };
}
