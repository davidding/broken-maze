import { getGoals, gridSize, isAlternateSquare, isInLeadQuadrant } from "./rules.js";

/** Everything the game shows or announces on the page. */
export function createDrawing(document) {
  const board = document.getElementById("board");
  board.style.setProperty("--grid-size", String(gridSize));

  // Sizes and offsets live in styles.css, which turns these squares into positions.
  function addToBoard(className, square) {
    const element = document.createElement("div");
    element.className = className;
    if (square) {
      element.style.setProperty("--x", String(square.x));
      element.style.setProperty("--y", String(square.y));
    }
    board.appendChild(element);
    return element;
  }

  function addPiece(className, name, square) {
    const piece = addToBoard(className, square);
    piece.setAttribute("role", "img");
    piece.setAttribute("aria-label", `${name} at ${square.x + 1}, ${square.y + 1}`);
    piece.setAttribute("data-x", String(square.x));
    piece.setAttribute("data-y", String(square.y));
  }

  function addSquares() {
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        addToBoard(isAlternateSquare({ x, y }) ? "cell alt" : "cell", { x, y });
      }
    }
  }

  function addCharacter(character) {
    if (isInLeadQuadrant(character)) {
      addPiece("ball lead", "Lead ball", character);
      return;
    }
    addPiece("ball", "Ball", character);
  }

  /** Redraws the whole board. `warned` has one entry for each character, in order. */
  function drawBoard(level, { characters, blocks }, warned) {
    const goals = getGoals(level);
    board.innerHTML = "";
    addSquares();
    addToBoard("divider divider-v");
    addToBoard("divider divider-h");
    level.horizontalWalls.forEach(([x, y]) => addToBoard("wall wall-h", { x, y }));
    level.verticalWalls.forEach(([x, y]) => addToBoard("wall wall-v", { x, y }));
    characters.forEach((character, index) => {
      addToBoard("goal", goals[index]);
      addCharacter(character);
    });
    blocks.forEach((block) => {
      const isOnGoal = goals.some((goal) => goal.x === block.x && goal.y === block.y);
      addPiece(isOnGoal ? "block on-goal" : "block", "Block", block);
    });
    characters.filter((_, index) => warned[index]).forEach((character) => addToBoard("warn", character));
  }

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

  /** Shows the win message over the board, offering either the next level or a replay. */
  function showWinMessage(text, { canContinue }) {
    document.getElementById("win-message").textContent = text;
    document.getElementById("win-next").hidden = !canContinue;
    document.getElementById("win-hint").hidden = !canContinue;
    document.getElementById("win-replay").hidden = canContinue;
    document.getElementById("win").hidden = false;
  }

  function hideWinMessage() {
    document.getElementById("win").hidden = true;
  }

  return { drawBoard, showStatus, announce, showWinMessage, hideWinMessage };
}
