import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { findShortestSolution, loadLevel } from "./game-helper.mjs";

const levelCount = 10;
const allLevelsComplete = "All levels complete!";

const solutions = new Map();
function solve(game) {
  const levelNumber = game.levelNumber();
  if (!solutions.has(levelNumber)) {
    solutions.set(levelNumber, findShortestSolution(levelNumber));
  }
  game.press(...solutions.get(levelNumber));
  assert.equal(game.isWon(), true);
}

// Solves the current level and each one after it, ending on the last level.
function solveThroughLastLevel(game) {
  solve(game);
  while (game.levelNumber() < levelCount) {
    assert.notEqual(game.winMessage(), allLevelsComplete);
    game.press("n");
    solve(game);
  }
}

describe("completion message", () => {
  test("solving level 10 with other levels unsolved says level 10 is complete and how many levels are left", () => {
    const game = loadLevel(10);
    solve(game);
    assert.equal(game.winMessage(), "Level 10 complete! 9 levels left. Press P for the previous level");
  });

  test("the level 10 message doesn't tell players to press N", () => {
    const game = loadLevel(10);
    solve(game);
    assert.doesNotMatch(game.winMessage(), /Press N/);
  });

  test("all levels complete appears once every level is solved in order", () => {
    const game = loadLevel(1);
    solveThroughLastLevel(game);
    assert.equal(game.winMessage(), allLevelsComplete);
  });

  test("all levels complete appears whichever level is solved last", () => {
    const game = loadLevel(2);
    solveThroughLastLevel(game);
    assert.equal(game.winMessage(), "Level 10 complete! 1 level left. Press P for the previous level");
    while (game.levelNumber() > 1) {
      game.press("p");
    }
    solve(game);
    assert.equal(game.winMessage(), allLevelsComplete);
  });

  test("restarting, replaying or changing level doesn't mark any level unsolved", () => {
    const game = loadLevel(1);
    solve(game);
    game.press("r");
    game.press("n", "p");
    solve(game);
    game.press("n");
    solveThroughLastLevel(game);
    assert.equal(game.winMessage(), allLevelsComplete);
  });
});
