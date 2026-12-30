import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createGameState } from "../game-state.js";
import { findShortestSolution, loadLevel } from "./game-helper.mjs";

const page = readFileSync(new URL("../index.html", import.meta.url), "utf8");

function readPieces(game) {
  return { characters: game.characterPositions(), blocks: game.blockPositions() };
}

describe("undo", () => {
  test("Z takes back one move at a time to the start of the level, restoring characters and blocks", () => {
    const game = loadLevel(7);
    const earlierPieces = [];
    // Stop before the winning move, because a solved level stays frozen.
    for (const key of findShortestSolution(7).slice(0, -1)) {
      earlierPieces.push(readPieces(game));
      game.press(key);
    }
    assert.notDeepEqual(game.blockPositions(), earlierPieces[0].blocks, "a block was pushed");
    for (const pieces of earlierPieces.reverse()) {
      game.press("z");
      assert.deepEqual(readPieces(game), pieces);
      assert.match(game.announcement(), /^Move undone\u00a0?$/);
    }
    game.press("z");
    assert.deepEqual(readPieces(game), earlierPieces.at(-1));
    assert.equal(game.announcement(), "Nothing to undo");
  });

  test("Z works with Shift or Caps Lock on", () => {
    const game = loadLevel(1);
    const start = readPieces(game);
    game.press("ArrowDown", "Z");
    assert.deepEqual(readPieces(game), start);
  });

  test("holding Z keeps taking back moves", () => {
    const game = loadLevel(1);
    const start = readPieces(game);
    game.press("ArrowDown", "ArrowRight");
    assert.notDeepEqual(readPieces(game), start);
    game.press("z");
    game.holdDown("z");
    assert.deepEqual(readPieces(game), start);
  });

  test("blocked moves are not recorded", () => {
    const game = loadLevel(1);
    const start = readPieces(game);
    // The lead character reaches a wall after one step down.
    game.press("ArrowDown", "ArrowDown", "ArrowDown", "z");
    assert.deepEqual(readPieces(game), start);
  });

  test("undoing clears the blocked warning", () => {
    const game = loadLevel(1);
    game.press("ArrowDown", "ArrowDown");
    assert.notEqual(game.warningCount(), 0);
    game.press("z");
    assert.equal(game.warningCount(), 0);
  });

  test("moves made after an undo can be undone", () => {
    const game = loadLevel(1);
    const start = readPieces(game);
    game.press("ArrowDown", "z", "ArrowRight", "z");
    assert.deepEqual(readPieces(game), start);
  });

  for (const [name, keys] of [["restarting", ["r"]], ["changing level", ["n", "p"]]]) {
    test(`${name} clears the history`, () => {
      const game = loadLevel(1);
      game.press("ArrowDown", ...keys);
      const start = readPieces(game);
      game.press("z");
      assert.deepEqual(readPieces(game), start);
      assert.equal(game.announcement(), "Nothing to undo");
    });
  }

  test("after a win, Z goes to the next level like other letters, and undoes nothing", () => {
    const game = loadLevel(1);
    game.press(...findShortestSolution(1));
    const solved = readPieces(game);
    // Straight after the win, the pause that protects the solved message applies to Z too.
    game.press("z");
    assert.equal(game.levelNumber(), 1);
    assert.deepEqual(readPieces(game), solved);
    game.wait(1000);
    game.press("z");
    assert.equal(game.levelNumber(), 2);
    assert.deepEqual(readPieces(game), readPieces(loadLevel(2)));
  });

  test("Z does nothing on a solved level that doesn't lead on to another", () => {
    const game = loadLevel(10);
    game.press(...findShortestSolution(10));
    const solved = readPieces(game);
    game.wait(1000);
    game.press("z");
    assert.equal(game.levelNumber(), 10);
    assert.equal(game.isWon(), true);
    assert.deepEqual(readPieces(game), solved);
  });

  // Keys never reach undo on a solved level, so ask the game directly.
  test("a winning move can't be undone, whatever asks for it", () => {
    const changes = [];
    const level = {
      characters: [[0, 0, 1, 0], [9, 0, 8, 0], [9, 9, 8, 9], [0, 9, 1, 9]],
      horizontalWalls: [],
      verticalWalls: [],
      blocks: [],
    };
    const gameState = createGameState([level], ({ type }) => changes.push(type));
    gameState.move("right");
    const solved = gameState.getSnapshot();
    assert.equal(solved.isSolved, true);
    gameState.undoMove();
    assert.deepEqual(gameState.getSnapshot(), solved);
    assert.deepEqual(changes, ["moved"]);
  });

  for (const modifier of ["Control", "Alt", "Meta"]) {
    test(`Z held with ${modifier} is left to the browser`, () => {
      const game = loadLevel(1);
      game.press("ArrowDown");
      const moved = readPieces(game);
      game.pressWithModifier(modifier, "z");
      assert.deepEqual(readPieces(game), moved);
    });
  }

  test("undoing leaves focus on the board", () => {
    const game = loadLevel(1);
    game.focus("board");
    // The helper's page throws if the game moves focus.
    assert.doesNotThrow(() => game.press("ArrowDown", "z", "z"));
  });

  test("the instructions mention Z", () => {
    assert.match(page, /<strong>Z<\/strong> undo/);
  });
});
