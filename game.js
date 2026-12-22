// Broken Maze - raw HTML/JS/CSS version
// Ported from the original Processing.js version (see archive/original/).

const quadrantSize = 5;
const gridSize = quadrantSize * 2;

let toHoriz = true;
let fromHoriz = true;
let toVert = true;
let fromVert = true;

let currentLevel = 0;
let levelSolved = false;
let solvedAt = 0;
// Level indexes solved during this visit, so replays and level changes keep them.
const solvedLevels = new Set();
let balls = [];
let blocks = [];
const levels = [];

function setSubtitle(text) {
  const subtitle = document.getElementById("subtitle");
  if (!subtitle) {
    return;
  }
  subtitle.textContent = text;
}

// The only live region. It is assertive because polite messages queue up behind fast key presses.
function announce(text) {
  const status = document.getElementById("status");
  if (!status) {
    return;
  }
  // Screen readers skip unchanged text, so vary repeats with a trailing no-break space.
  status.textContent = text && status.textContent === text ? text + "\u00a0" : text;
}

// Sizes and offsets live in styles.css, which turns these squares into positions.
function placeOnGrid(element, x, y) {
  element.style.setProperty("--x", String(x));
  element.style.setProperty("--y", String(y));
}

function checkWalls() {
  this.canUp = true;
  this.canDown = true;
  this.canLeft = true;
  this.canRight = true;

  this.xBound = this.qx * quadrantSize;
  this.yBound = this.qy * quadrantSize;

  if (this.x <= this.xBound) {
    this.canLeft = false;
  }
  if (this.x >= this.xBound + quadrantSize - 1) {
    this.canRight = false;
  }
  if (this.y <= this.yBound) {
    this.canUp = false;
  }
  if (this.y >= this.yBound + quadrantSize - 1) {
    this.canDown = false;
  }

  const hw = levels[currentLevel].hWalls;
  if (hw) {
    for (let i = 0; i < hw.length; i++) {
      if (this.x === hw[i][0] && this.y === hw[i][1]) {
        this.canUp = false;
      }
      if (this.x === hw[i][0] && this.y === hw[i][1] - 1) {
        this.canDown = false;
      }
    }
  }

  const vw = levels[currentLevel].vWalls;
  if (vw) {
    for (let j = 0; j < vw.length; j++) {
      if (this.x === vw[j][0] && this.y === vw[j][1]) {
        this.canLeft = false;
      }
      if (this.x === vw[j][0] - 1 && this.y === vw[j][1]) {
        this.canRight = false;
      }
    }
  }
}

function Ball(x, y, gx, gy) {
  this.x = x;
  this.y = y;
  this.qx = (this.x < quadrantSize ? 0 : 1);
  this.qy = (this.y < quadrantSize ? 0 : 1);
  this.canUp = true;
  this.canDown = true;
  this.canLeft = true;
  this.canRight = true;
  this.blocksAround = [null, null, null, null];
  this.goalX = gx;
  this.goalY = gy;
  this.warnUntil = 0;

  this.qxUpdate = function () {
    this.qx = (this.x < quadrantSize ? 0 : 1);
    this.qy = (this.y < quadrantSize ? 0 : 1);
  };

  this.isLead = function () {
    return this.qx === 0 && this.qy === 0;
  };

  this.win = function () {
    return (this.x === this.goalX && this.y === this.goalY);
  };

  this.warn = function () {
    this.warnUntil = performance.now() + 180;
    setTimeout(render, 200);
  };

  this.checkWalls = checkWalls;

  this.checkBlocks = function () {
    this.blocksAround = [null, null, null, null];
    if (blocks) {
      for (let k = 0; k < blocks.length; k++) {
        if (this.x === blocks[k].x && this.y === blocks[k].y + 1) {
          if (!blocks[k].canUp) {
            this.canUp = false;
          }
          this.blocksAround[0] = k;
        }
        if (this.x === blocks[k].x - 1 && this.y === blocks[k].y) {
          if (!blocks[k].canRight) {
            this.canRight = false;
          }
          this.blocksAround[1] = k;
        }
        if (this.x === blocks[k].x && this.y === blocks[k].y - 1) {
          if (!blocks[k].canDown) {
            this.canDown = false;
          }
          this.blocksAround[2] = k;
        }
        if (this.x === blocks[k].x + 1 && this.y === blocks[k].y) {
          if (!blocks[k].canLeft) {
            this.canLeft = false;
          }
          this.blocksAround[3] = k;
        }
      }
    }
  };

  this.move = function (direction) {
    if (direction === "up") {
      this.y--;
      if (this.blocksAround[0] !== null) {
        blocks[this.blocksAround[0]].move("up");
      }
    }
    if (direction === "down") {
      this.y++;
      if (this.blocksAround[2] !== null) {
        blocks[this.blocksAround[2]].move("down");
      }
    }
    if (direction === "left") {
      this.x--;
      if (this.blocksAround[3] !== null) {
        blocks[this.blocksAround[3]].move("left");
      }
    }
    if (direction === "right") {
      this.x++;
      if (this.blocksAround[1] !== null) {
        blocks[this.blocksAround[1]].move("right");
      }
    }
    this.qxUpdate();
  };

  // The lead character takes the step the player chose; the others mirror it.
  this.parseInput = function (key) {
    if (key === "ArrowUp") {
      if (this.qy === 0 && this.canUp && fromHoriz) {
        this.move("up");
      } else if (this.qy === 1 && this.canDown && fromHoriz) {
        this.move("down");
      }

      if (this.qy === 0 && !this.canUp) {
        this.warn();
      }
      if (this.qy === 1 && !this.canDown) {
        this.warn();
      }
    }

    if (key === "ArrowDown") {
      if (this.qy === 1 && this.canUp && toHoriz) {
        this.move("up");
      } else if (this.qy === 0 && this.canDown && toHoriz) {
        this.move("down");
      }

      if (this.qy === 1 && !this.canUp) {
        this.warn();
      }
      if (this.qy === 0 && !this.canDown) {
        this.warn();
      }
    }

    if (key === "ArrowLeft") {
      if (this.qx === 0 && this.canLeft && fromVert) {
        this.move("left");
      } else if (this.qx === 1 && this.canRight && fromVert) {
        this.move("right");
      }
      if (this.qx === 0 && !this.canLeft) {
        this.warn();
      }
      if (this.qx === 1 && !this.canRight) {
        this.warn();
      }
    }

    if (key === "ArrowRight") {
      if (this.qx === 1 && this.canLeft && toVert) {
        this.move("left");
      } else if (this.qx === 0 && this.canRight && toVert) {
        this.move("right");
      }
      if (this.qx === 1 && !this.canLeft) {
        this.warn();
      }
      if (this.qx === 0 && !this.canRight) {
        this.warn();
      }
    }
  };

  this.draw = function (board) {
    const goal = document.createElement("div");
    goal.className = "goal";
    placeOnGrid(goal, this.goalX, this.goalY);
    board.appendChild(goal);

    const ball = document.createElement("div");
    ball.className = "ball" + (this.isLead() ? " lead" : "");
    placeOnGrid(ball, this.x, this.y);
    ball.setAttribute("role", "img");
    ball.setAttribute("aria-label", (this.isLead() ? "Lead ball at " : "Ball at ") + (this.x + 1) + ", " + (this.y + 1));
    ball.setAttribute("data-x", String(this.x));
    ball.setAttribute("data-y", String(this.y));
    board.appendChild(ball);
  };
}

function Block(x, y) {
  this.x = x;
  this.y = y;
  this.qx = (this.x < quadrantSize ? 0 : 1);
  this.qy = (this.y < quadrantSize ? 0 : 1);
  this.canUp = true;
  this.canDown = true;
  this.canLeft = true;
  this.canRight = true;
  this.warnUntil = 0;

  this.qxUpdate = function () {
    this.qx = (this.x < quadrantSize ? 0 : 1);
    this.qy = (this.y < quadrantSize ? 0 : 1);
  };

  this.checkWalls = checkWalls;

  this.checkOtherBlocks = function () {
    for (let k = 0; k < blocks.length; k++) {
      if (this.x === blocks[k].x && this.y === blocks[k].y + 1) {
        this.canUp = false;
      }
      if (this.x === blocks[k].x && this.y === blocks[k].y - 1) {
        this.canDown = false;
      }
      if (this.x === blocks[k].x + 1 && this.y === blocks[k].y) {
        this.canLeft = false;
      }
      if (this.x === blocks[k].x - 1 && this.y === blocks[k].y) {
        this.canRight = false;
      }
    }
  };

  this.move = function (direction) {
    if (direction === "up") {
      this.y--;
    }
    if (direction === "down") {
      this.y++;
    }
    if (direction === "left") {
      this.x--;
    }
    if (direction === "right") {
      this.x++;
    }
    this.qxUpdate();
  };

  this.isOnGoal = function () {
    return balls.some((ball) => ball.goalX === this.x && ball.goalY === this.y);
  };

  this.draw = function (board) {
    const block = document.createElement("div");
    block.className = "block" + (this.isOnGoal() ? " on-goal" : "");
    placeOnGrid(block, this.x, this.y);
    block.setAttribute("role", "img");
    block.setAttribute("aria-label", "Block at " + (this.x + 1) + ", " + (this.y + 1));
    block.setAttribute("data-x", String(this.x));
    block.setAttribute("data-y", String(this.y));
    board.appendChild(block);
  };
}

function Level() {
  this.hWalls = [];
  this.vWalls = [];
  this.blocks = [];
  this.balls = [];

  this.load = function () {
    setSubtitle("Level " + (currentLevel + 1));

    balls = [];
    blocks = [];
    levelSolved = false;

    const ba = this.balls;
    if (ba) {
      for (let i = 0; i < ba.length; i++) {
        balls[i] = new Ball(ba[i][0], ba[i][1], ba[i][2], ba[i][3]);
      }
    }

    const bl = this.blocks;
    if (bl) {
      for (let k = 0; k < bl.length; k++) {
        blocks[k] = new Block(bl[k][0], bl[k][1]);
      }
    }
    render();
  };

  this.draw = function (board) {
    const hw = this.hWalls;
    if (hw) {
      for (let i = 0; i < hw.length; i++) {
        const wall = document.createElement("div");
        wall.className = "wall wall-h";
        placeOnGrid(wall, hw[i][0], hw[i][1]);
        board.appendChild(wall);
      }
    }

    const vw = this.vWalls;
    if (vw) {
      for (let j = 0; j < vw.length; j++) {
        const wall = document.createElement("div");
        wall.className = "wall wall-v";
        placeOnGrid(wall, vw[j][0], vw[j][1]);
        board.appendChild(wall);
      }
    }
  };
}

function globalCheck() {
  toHoriz = true;
  fromHoriz = true;
  toVert = true;
  fromVert = true;

  if (blocks) {
    for (let k = 0; k < blocks.length; k++) {
      blocks[k].checkWalls();
      blocks[k].checkOtherBlocks();
    }
  }

  for (let i = 0; i < balls.length; i++) {
    balls[i].checkWalls();
    balls[i].checkBlocks();
  }

  if (!balls[0].canUp || !balls[1].canUp || !balls[2].canDown || !balls[3].canDown) {
    fromHoriz = false;
  }
  if (!balls[0].canDown || !balls[1].canDown || !balls[2].canUp || !balls[3].canUp) {
    toHoriz = false;
  }
  if (!balls[0].canLeft || !balls[1].canRight || !balls[2].canRight || !balls[3].canLeft) {
    fromVert = false;
  }
  if (!balls[0].canRight || !balls[1].canLeft || !balls[2].canLeft || !balls[3].canRight) {
    toVert = false;
  }
}

function render() {
  const board = document.getElementById("board");
  if (!board) {
    return;
  }
  updateWinMessage();
  board.innerHTML = "";
  board.style.setProperty("--grid-size", String(gridSize));

  // grid cells
  for (let j = 0; j < gridSize; j++) {
    for (let i = 0; i < gridSize; i++) {
      const cell = document.createElement("div");
      cell.className = "cell" + ((((i % quadrantSize) + (j % quadrantSize)) % 2 !== 0) ? " alt" : "");
      placeOnGrid(cell, i, j);
      board.appendChild(cell);
    }
  }

  // quadrant dividers
  const divV = document.createElement("div");
  divV.className = "divider divider-v";
  board.appendChild(divV);
  const divH = document.createElement("div");
  divH.className = "divider divider-h";
  board.appendChild(divH);

  levels[currentLevel].draw(board);

  // goals and balls
  for (let i = 0; i < balls.length; i++) {
    balls[i].draw(board);
  }

  // blocks
  for (let k = 0; k < blocks.length; k++) {
    blocks[k].draw(board);
  }

  // warnings
  const now = performance.now();
  for (let i = 0; i < balls.length; i++) {
    if (balls[i].warnUntil > now) {
      const warn = document.createElement("div");
      warn.className = "warn";
      placeOnGrid(warn, balls[i].x, balls[i].y);
      board.appendChild(warn);
    }
  }
}

function moveBalls(keyCode) {
  // A solved level stays frozen so the board keeps matching the completion message.
  if (levelSolved) { return; }
  globalCheck();
  const positionsBefore = balls.map((ball) => ball.x + "," + ball.y).join(";");
  for (let i = 0; i < balls.length; i++) {
    balls[i].parseInput(keyCode);
  }
  const positionsAfter = balls.map((ball) => ball.x + "," + ball.y).join(";");
  if (positionsAfter === positionsBefore) {
    announce("Blocked");
    return;
  }
  announce("Moved " + keyCode.slice("Arrow".length).toLowerCase());
}

function goToLevel(index) {
  currentLevel = index;
  levels[currentLevel].load();
  announce("Level " + (currentLevel + 1));
}

function parseInput(key) {
  const lower = (key || "").toLowerCase();

  if (lower === "r") {
    levels[currentLevel].load();
    announce("Level restarted");
    return;
  }
  if ((lower === "p") && currentLevel > 0) {
    goToLevel(currentLevel - 1);
    return;
  }
  if ((lower === "n") && currentLevel < levels.length - 1) {
    goToLevel(currentLevel + 1);
  }
}

function checkWin() {
  for (let i = 0; i < balls.length; i++) {
    if (!balls[i].win()) {
      return false;
    }
  }
  return true;
}

function checkGame() {
  if (levelSolved) {
    return;
  }
  if (!checkWin()) {
    return;
  }
  levelSolved = true;
  solvedAt = performance.now();
  solvedLevels.add(currentLevel);
  const message = getWinMessage();
  setSubtitle(message);
  announce(message + (hasLevelToContinueTo() ? " Press any key for the next level" : ""));
}

/** Whether winning leads on to another level. It doesn't on the last level or once every level is solved. */
function hasLevelToContinueTo() {
  return currentLevel < levels.length - 1 && solvedLevels.size < levels.length;
}

function getWinMessage() {
  const levelsLeft = levels.length - solvedLevels.size;
  if (levelsLeft === 0) {
    return "All levels complete!";
  }
  const levelComplete = "Level " + (currentLevel + 1) + " complete!";
  if (hasLevelToContinueTo()) {
    return levelComplete;
  }
  return levelComplete + " " + levelsLeft + (levelsLeft === 1 ? " level" : " levels") + " left. Press P for the previous level";
}

/** Shows the win message over the board while the level is solved, and hides it otherwise. */
function updateWinMessage() {
  document.getElementById("win").hidden = !levelSolved;
  if (!levelSolved) { return; }
  const canContinue = hasLevelToContinueTo();
  document.getElementById("win-message").textContent = getWinMessage();
  document.getElementById("win-next").hidden = !canContinue;
  document.getElementById("win-hint").hidden = !canContinue;
  document.getElementById("win-replay").hidden = canContinue;
}

// Levels data
function L() { return new Level(); }

levels[0] = L();
levels[0].balls = [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]];
levels[0].hWalls = [[0,2],[1,2],[3,2],[4,2]];

levels[1] = L();
levels[1].balls = [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]];
levels[1].hWalls = [[0,2],[1,2],[2,2],[4,2],[5,3],[6,3],[7,3],[8,3]];

levels[2] = L();
levels[2].balls = [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]];
levels[2].hWalls = [[0,1],[1,1],[2,1],[3,1],[0,2],[1,2],[3,2],[4,2],[6,3],[2,6]];
levels[2].vWalls = [[6,2],[3,6]];

levels[3] = L();
levels[3].balls = [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]];
levels[3].hWalls = [[2,1],[3,1],[5,2],[6,2],[7,4],[1,6],[9,9]];
levels[3].vWalls = [[2,1],[2,2],[7,2],[7,3],[1,6],[1,7],[6,5],[6,6]];
levels[3].blocks = [];

levels[4] = L();
levels[4].balls = [[1,1,3,4],[8,0,6,3],[7,8,5,5],[2,9,4,6]];
levels[4].hWalls = [[7,8],[2,3]];
levels[4].vWalls = [[2,1],[2,7],[4,8],[6,5],[7,2],[9,1]];
levels[4].blocks = [];

levels[5] = L();
levels[5].balls = [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]];
levels[5].hWalls = [[0,2],[1,2],[3,2],[4,2]];
levels[5].blocks = [[2,0],[3,0],[2,1]];

levels[6] = L();
levels[6].balls = [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]];
levels[6].hWalls = [[0,1],[1,1],[2,1],[3,1],[0,2],[1,2],[3,2],[4,2],[6,3],[2,6]];
levels[6].vWalls = [[6,2],[3,6]];
levels[6].blocks = [[2,1],[1,6]];

levels[7] = L();
levels[7].balls = [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]];
levels[7].hWalls = [[0,7],[7,3],[7,4],[3,8]];
levels[7].vWalls = [[7,0],[3,7]];
levels[7].blocks = [[1,0],[0,1],[3,3],[1,1],[7,8],[8,7],[5,8],[7,5]];

levels[8] = L();
levels[8].balls = [[4,4,0,0],[5,4,9,0],[5,5,9,9],[4,5,0,9]];
levels[8].hWalls = [[0,7],[7,3],[7,4],[3,8]];
levels[8].vWalls = [[2,1],[2,2],[7,2],[1,6],[1,7],[6,5],[6,6]];
levels[8].blocks = [[3,3],[1,1],[6,1],[7,8],[8,7],[5,8],[7,5],[8,0]];

levels[9] = L();
levels[9].balls = [[1,4,3,4],[8,3,6,3],[7,5,5,5],[2,6,4,6]];
levels[9].hWalls = [];
levels[9].vWalls = [];
levels[9].blocks = [[2,2],[1,8],[2,7],[7,2],[6,8],[4,7],[6,7],[6,5],[8,6]];

// Initialize
levels[currentLevel].load();

// Input
// Take game keys on the whole page so play starts without a click or Tab. Screen
// readers pass keys to the page only once the board, an application, has focus.
const gameBoard = document.getElementById("board");

function isPageOrBoard(target) {
  return target === gameBoard || target === document.body || target === document.documentElement;
}

// Links, buttons, summaries and form controls keep their own keys, except the win message's own buttons.
function hasFocusElsewhere(target) {
  return !isPageOrBoard(target) && !target.closest(".win");
}

// Long enough for the win message to appear, so an extra arrow press doesn't skip it.
const winPause = 600;

/** Whether a key goes on to the next level: any arrow, Enter or character, except those with their own job. */
function isContinueKey(key) {
  if (!levelSolved || ["r", "p", "n"].includes(key.toLowerCase())) { return false; }
  return key.startsWith("Arrow") || key === "Enter" || key.length === 1;
}

function continueToNextLevel() {
  if (!hasLevelToContinueTo() || performance.now() - solvedAt < winPause) { return; }
  pressKey("n");
}

function pressKey(key) {
  if (key.startsWith("Arrow")) {
    moveBalls(key);
  } else {
    parseInput(key);
  }
  checkGame();
  render();
}

document.addEventListener("keydown", function (e) {
  if (hasFocusElsewhere(e.target)) { return; }
  // Leave browser and OS shortcuts such as Alt+Left (Back) alone.
  if (e.ctrlKey || e.altKey || e.metaKey) { return; }
  const key = e.key;
  // Buttons keep Enter and Space for themselves.
  const isButtonKey = ["Enter", " "].includes(key) && !isPageOrBoard(e.target);
  if (isContinueKey(key) && !isButtonKey) {
    e.preventDefault();
    if (!e.repeat) { continueToNextLevel(); }
    return;
  }
  if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(key)) {
    e.preventDefault();
    pressKey(key);
    return;
  }
  if (["r","p","n"].includes(key.toLowerCase())) {
    pressKey(key);
  }
});

document.getElementById("win").addEventListener("click", function (e) {
  const button = e.target.closest("button");
  if (button) {
    pressKey(button.dataset.key);
  } else {
    continueToNextLevel();
  }
  // The message disappears once used, so send focus to the board instead of losing it.
  if (!levelSolved) {
    gameBoard.focus({ preventScroll: true });
  }
});
