import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { loadLevel } from "./game-helper.mjs";

describe("drawing the board", () => {
  test("each arrow press draws the board once, whether the characters move or are obstructed", () => {
    const game = loadLevel(1);
    const start = game.characterPositions();

    const drawsBeforeMove = game.drawCount();
    game.press("ArrowDown");
    const moved = game.characterPositions();
    assert.notDeepEqual(moved, start);
    assert.equal(game.drawCount(), drawsBeforeMove + 1);

    const drawsBeforeObstructedMove = game.drawCount();
    game.press("ArrowDown");
    assert.deepEqual(game.characterPositions(), moved);
    assert.equal(game.drawCount(), drawsBeforeObstructedMove + 1);
  });
});
