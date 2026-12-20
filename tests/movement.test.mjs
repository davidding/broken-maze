import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { loadLevel } from "./game-helper.mjs";

const arrowKeys = { U: "ArrowUp", D: "ArrowDown", L: "ArrowLeft", R: "ArrowRight" };

// One shortest solution per level, found by a breadth-first search over the game as it is today.
const recordedSolutions = {
  1: "DRRDDDRR",
  2: "DRRRDLLLDDRRRR",
  3: "RRRRDLLDDLDRRR",
  4: "RDLDDDRRRUURDD",
  5: "LDDDRUURURDDD",
  6: "DRRDDDRR",
  7: "RRRRDLLDDLDRRR",
  8: "DDRDRRDR",
  9: "UULDLLUULU",
  10: "UULURRDRDD",
};

function pressArrows(game, moves) {
  game.press(...[...moves].map((move) => arrowKeys[move]));
}

function startLevel(levelNumber, moves = "") {
  const game = loadLevel(levelNumber);
  pressArrows(game, moves);
  return game;
}

function shift({ x, y }, columns, rows) {
  return { x: x + columns, y: y + rows };
}

// The lead character takes the step; the others reflect it across the lines between quadrants.
function mirrorStep(positions, columns, rows) {
  return {
    topLeft: shift(positions.topLeft, columns, rows),
    topRight: shift(positions.topRight, -columns, rows),
    bottomLeft: shift(positions.bottomLeft, columns, -rows),
    bottomRight: shift(positions.bottomRight, -columns, -rows),
  };
}

function assertNothingMoves(game, key) {
  const characters = game.characterPositions();
  const blocks = game.blockPositions();
  game.press(key);
  assert.deepEqual(game.characterPositions(), characters);
  assert.deepEqual(game.blockPositions(), blocks);
}

describe("mirrored moves", () => {
  test("all four characters move as mirror images when none is obstructed", () => {
    const game = startLevel(1);
    const steps = [
      ["ArrowRight", 1, 0],
      ["ArrowDown", 0, 1],
      ["ArrowLeft", -1, 0],
      ["ArrowUp", 0, -1],
    ];
    for (const [key, columns, rows] of steps) {
      const expected = mirrorStep(game.characterPositions(), columns, rows);
      game.press(key);
      assert.deepEqual(game.characterPositions(), expected, key);
    }
  });
});

describe("obstructed moves", () => {
  test("no character moves when one is obstructed by a wall", () => {
    // The lead character is under a wall; the other three are free to move.
    assertNothingMoves(startLevel(1, "D"), "ArrowDown");
  });

  test("no character moves when one is obstructed by a quadrant edge", () => {
    // The lead and bottom-right characters are free; the other two are at the edge of their quadrants.
    assertNothingMoves(startLevel(5), "ArrowUp");
  });

  test("no character moves when one is obstructed by a block that can't be pushed", () => {
    // The lead character would push a block into another block.
    assertNothingMoves(startLevel(6, "R"), "ArrowRight");
  });
});

describe("pushing blocks", () => {
  test("a character pushes a single free block", () => {
    const game = startLevel(6, "DR");
    assert.deepEqual(game.blockPositions(), [{ x: 2, y: 0 }, { x: 3, y: 0 }, { x: 2, y: 1 }]);
    game.press("ArrowRight");
    assert.deepEqual(game.characterPositions().topLeft, { x: 2, y: 1 });
    assert.deepEqual(game.blockPositions(), [{ x: 2, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 1 }]);
  });

  test("a character can't push a block into a wall", () => {
    // The bottom-left character is left of a block that has a wall on its right.
    const game = startLevel(7, "RRRRDLLDLLDR");
    assert.deepEqual(game.characterPositions().bottomLeft, { x: 1, y: 6 });
    assert.deepEqual(game.blockPositions(), [{ x: 1, y: 1 }, { x: 2, y: 6 }]);
    assertNothingMoves(game, "ArrowRight");
  });

  test("a character can't push a block into a quadrant edge", () => {
    const game = startLevel(6, "DRRR");
    assert.deepEqual(game.blockPositions(), [{ x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 1 }]);
    assertNothingMoves(game, "ArrowRight");
  });

  test("a character can't push a block into another block", () => {
    const game = startLevel(6, "R");
    assert.deepEqual(game.blockPositions(), [{ x: 2, y: 0 }, { x: 3, y: 0 }, { x: 2, y: 1 }]);
    assertNothingMoves(game, "ArrowRight");
  });
});

describe("winning", () => {
  // Moves are all or nothing, so in the shipped levels the characters reach their goals together.
  test("a level is won only when every character is on its own goal", () => {
    const game = startLevel(1);
    for (const move of recordedSolutions[1]) {
      assert.equal(game.isWon(), false);
      pressArrows(game, move);
    }
    assert.equal(game.isWon(), true);
    assert.deepEqual(game.characterPositions(), {
      topLeft: { x: 4, y: 4 },
      topRight: { x: 5, y: 4 },
      bottomLeft: { x: 4, y: 5 },
      bottomRight: { x: 5, y: 5 },
    });
  });

  test("a solved level ignores moves", () => {
    const game = startLevel(1, recordedSolutions[1]);
    for (const key of Object.values(arrowKeys)) {
      assertNothingMoves(game, key);
    }
    assert.equal(game.isWon(), true);
  });

  test("a solved level takes moves again after it is restarted", () => {
    const game = startLevel(1, recordedSolutions[1]);
    game.press("r");
    assert.equal(game.isWon(), false);
    assert.deepEqual(game.characterPositions(), startLevel(1).characterPositions());
    const expected = mirrorStep(game.characterPositions(), 1, 0);
    game.press("ArrowRight");
    assert.deepEqual(game.characterPositions(), expected);
  });

  test("a solved level takes moves again after changing to the next level", () => {
    const game = startLevel(1, recordedSolutions[1]);
    game.press("n");
    assert.equal(game.levelNumber(), 2);
    assert.equal(game.isWon(), false);
    pressArrows(game, recordedSolutions[2]);
    assert.equal(game.isWon(), true);
  });

  test("a solved level takes moves again after changing to the previous level", () => {
    const game = startLevel(2, recordedSolutions[2]);
    game.press("p");
    assert.equal(game.levelNumber(), 1);
    assert.equal(game.isWon(), false);
    pressArrows(game, recordedSolutions[1]);
    assert.equal(game.isWon(), true);
  });
});

describe("recorded solutions", () => {
  for (const [levelNumber, solution] of Object.entries(recordedSolutions)) {
    test(`level ${levelNumber} is won by ${solution}`, () => {
      const game = startLevel(Number(levelNumber));
      pressArrows(game, solution.slice(0, -1));
      assert.equal(game.isWon(), false);
      pressArrows(game, solution.slice(-1));
      assert.equal(game.isWon(), true);
    });
  }
});
