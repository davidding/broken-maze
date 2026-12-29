/** Tells the player what happened: above the board, over it once a level is solved, and through screen readers. */
export function createMessages(document) {
  /** Shows text in the line above the board. */
  function showStatus(text) {
    document.getElementById("subtitle").textContent = text;
  }

  // The only live region. It is assertive because polite messages queue up behind fast key presses.
  function announce(text) {
    const status = document.getElementById("status");
    // Screen readers skip unchanged text, so vary repeats with a trailing no-break space.
    status.textContent = status.textContent === text ? text + "\u00a0" : text;
  }

  function getSolvedText({ levelNumber, levelsLeft, canContinue }) {
    if (levelsLeft === 0) {
      return "All levels complete!";
    }
    const levelComplete = `Level ${levelNumber} complete!`;
    if (canContinue) {
      return levelComplete;
    }
    return `${levelComplete} ${levelsLeft} ${levelsLeft === 1 ? "level" : "levels"} left. Press P for the previous level`;
  }

  /** Says the level is solved, offering either the next level or a replay over the board. */
  function showSolvedMessage(snapshot) {
    const { canContinue } = snapshot;
    const text = getSolvedText(snapshot);
    showStatus(text);
    announce(canContinue ? `${text} Press any key for the next level` : text);
    document.getElementById("win-message").textContent = text;
    document.getElementById("win-next").hidden = !canContinue;
    document.getElementById("win-hint").hidden = !canContinue;
    document.getElementById("win-replay").hidden = canContinue;
    document.getElementById("win").hidden = false;
  }

  function hideSolvedMessage() {
    document.getElementById("win").hidden = true;
  }

  return { showStatus, announce, showSolvedMessage, hideSolvedMessage };
}
