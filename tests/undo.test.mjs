import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

  test("Z does nothing after a win", () => {
    const game = loadLevel(1);
    game.press(...findShortestSolution(1));
    const solved = readPieces(game);
    const announcement = game.announcement();
    // Long enough that any other letter would go on to the next level.
    game.wait(1000);
    game.press("z");
    assert.equal(game.levelNumber(), 1);
    assert.deepEqual(readPieces(game), solved);
    assert.equal(game.winMessage(), "Level 1 complete!");
    assert.equal(game.announcement(), announcement);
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
