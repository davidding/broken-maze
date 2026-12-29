import { getGoals, gridSize, isLeadCharacter, quadrantSize } from "./rules.js";

/** The checkerboard restarts in each quadrant, with a dark square in the top-left corner. */
function isLightSquare({ x, y }) {
  return ((x % quadrantSize) + (y % quadrantSize)) % 2 !== 0;
}

/** Draws the board and everything on it. */
export function createBoard(document) {
  const element = document.getElementById("board");
  element.style.setProperty("--grid-size", String(gridSize));

  // Sizes and offsets live in styles.css, which turns these squares into positions.
  function addToBoard(className, square) {
    const child = document.createElement("div");
    child.className = className;
    if (square) {
      child.style.setProperty("--x", String(square.x));
      child.style.setProperty("--y", String(square.y));
    }
    element.appendChild(child);
    return child;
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
        addToBoard(isLightSquare({ x, y }) ? "cell alt" : "cell", { x, y });
      }
    }
  }

  function addCharacter(character) {
    if (isLeadCharacter(character)) {
      addPiece("ball lead", "Lead ball", character);
      return;
    }
    addPiece("ball", "Ball", character);
  }

  /** Redraws the whole board. `warned` has one entry for each character, in order. */
  function draw(level, { characters, blocks }, warned) {
    const goals = getGoals(level);
    element.innerHTML = "";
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

  return { draw };
}
