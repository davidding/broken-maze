import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findShortestSolution, loadLevel } from "./game-helper.mjs";

const page = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const longEnough = 1000;

const solutions = new Map();
function solve(game) {
  const levelNumber = game.levelNumber();
  if (!solutions.has(levelNumber)) {
    solutions.set(levelNumber, findShortestSolution(levelNumber));
  }
  game.press(...solutions.get(levelNumber));
  assert.equal(game.isWon(), true);
}

function winLevel(levelNumber) {
  const game = loadLevel(levelNumber);
  solve(game);
  return game;
}

describe("win message", () => {
  test("winning shows the level over the board with one button and announces how to go on", () => {
    const game = loadLevel(1);
    assert.equal(game.winMessage(), null);
    solve(game);
    assert.equal(game.winMessage(), "Level 1 complete!");
    assert.deepEqual(game.winButtons(), ["next"]);
    assert.equal(game.announcement(), "Level 1 complete! Press any key for the next level");
  });

  for (const [name, key] of [["an arrow", "ArrowRight"], ["a letter", "x"], ["a number", "7"], ["Enter", "Enter"], ["Space", " "]]) {
    test(`${name} goes to the next level without moving anything there`, () => {
      const game = winLevel(1);
      game.wait(longEnough);
      game.press(key);
      assert.equal(game.levelNumber(), 2);
      assert.equal(game.winMessage(), null);
      assert.deepEqual(game.characterPositions(), loadLevel(2).characterPositions());
    });
  }

  test("a key pressed straight after the win or still held down doesn't skip the message", () => {
    const game = winLevel(1);
    game.wait(200);
    game.press("ArrowRight");
    assert.equal(game.levelNumber(), 1);
    game.wait(longEnough);
    game.holdDown("ArrowRight");
    assert.equal(game.levelNumber(), 1);
    assert.equal(game.winMessage(), "Level 1 complete!");
  });

  test("the line above the board only ever shows the level", () => {
    const game = winLevel(1);
    assert.equal(game.levelLabel(), "Level 1");
    game.press("n");
    assert.equal(game.levelLabel(), "Level 2");
  });

  test("N goes to the next level straight after the win", () => {
    const game = winLevel(1);
    game.press("n");
    assert.equal(game.levelNumber(), 2);
  });

  test("R replays the level and P goes to the previous one", () => {
    for (const [key, levelNumber] of [["r", 2], ["p", 1]]) {
      const game = winLevel(2);
      game.wait(longEnough);
      game.press(key);
      assert.equal(game.levelNumber(), levelNumber);
      assert.equal(game.winMessage(), null);
    }
  });

  test("Tab, Shift, Escape, function keys and browser shortcuts don't go to the next level", () => {
    const game = winLevel(1);
    game.wait(longEnough);
    game.press("Tab", "Shift", "Escape", "F5");
    for (const modifier of ["Control", "Alt", "Meta"]) {
      game.pressWithModifier(modifier, "x");
    }
    assert.equal(game.levelNumber(), 1);
  });

  test("keys do nothing extra while a link, button or summary outside the message has focus", () => {
    for (const element of ["link", "button", "summary"]) {
      const game = winLevel(1);
      game.wait(longEnough);
      game.focus(element);
      game.press("Enter", " ", "x");
      assert.equal(game.levelNumber(), 1, element);
    }
  });

  test("Enter, Space and other letters do nothing before a win", () => {
    const game = loadLevel(1);
    const start = game.characterPositions();
    game.wait(longEnough);
    game.press("Enter", " ", "x");
    assert.equal(game.levelNumber(), 1);
    assert.deepEqual(game.characterPositions(), start);
  });

  test("the last level offers a replay and says how many levels are left", () => {
    const game = winLevel(10);
    assert.equal(game.winMessage(), "Level 10 complete! 9 levels left. Press P for the previous level");
    assert.deepEqual(game.winButtons(), ["replay"]);
    game.wait(longEnough);
    game.press("Enter");
    assert.equal(game.levelNumber(), 10);
    assert.equal(game.isWon(), true);
  });

  test("solving the last unsolved level says all levels are complete and offers a replay", () => {
    const game = loadLevel(2);
    while (game.levelNumber() < 10) {
      solve(game);
      game.press("n");
    }
    solve(game);
    while (game.levelNumber() > 1) {
      game.press("p");
    }
    solve(game);
    assert.equal(game.winMessage(), "All levels complete!");
    assert.deepEqual(game.winButtons(), ["replay"]);
  });

  test("N skips a level that isn't won, and the instructions say so", () => {
    const game = loadLevel(1);
    game.press("n");
    assert.equal(game.levelNumber(), 2);
    assert.match(page, /<strong>N<\/strong> skip level/);
  });
});
