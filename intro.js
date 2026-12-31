/** Shows and hides the intro pane, which index.html opens over the board before the game loads. */
export function createIntro(document) {
  const pane = document.getElementById("intro");
  const game = document.getElementById("game");
  const helpButton = document.getElementById("help");
  const board = document.getElementById("board");
  // Where focus goes when the pane closes. On first load, nothing had focus before it.
  let returnFocusTo = board;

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
    const focused = document.activeElement;
    // Play goes on after the pane closes. With focus on ?, Enter and Space would open the pane again.
    returnFocusTo = focused === helpButton ? board : focused;
    document.getElementById("intro-hint").textContent = "Press any key to continue";
    setOpen(true);
    pane.focus();
  }

  function close() {
    const focused = document.activeElement;
    const shouldMoveFocus = pane.contains(focused) || focused === helpButton;
    setOpen(false);
    if (shouldMoveFocus) {
      returnFocusTo.focus({ preventScroll: true });
    }
  }

  return { isOpen, open, close };
}
