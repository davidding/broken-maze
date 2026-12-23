import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { getStartingPositions, makeMove } from "../rules.js";

const mirroredCharacters = [[0, 0, 4, 4], [9, 0, 5, 4], [9, 9, 5, 5], [0, 9, 4, 5]];

function createLevel(details) {
  return { characters: mirroredCharacters, horizontalWalls: [], verticalWalls: [], blocks: [], ...details };
}

describe("rules without a page", () => {
  test("each character's step comes from its position, not its place in the level data", () => {
    const level = createLevel({ characters: mirroredCharacters.toReversed() });
    const { positions } = makeMove(level, getStartingPositions(level), "right");
    assert.deepEqual(positions.characters, [{ x: 1, y: 9 }, { x: 8, y: 9 }, { x: 8, y: 0 }, { x: 1, y: 0 }]);
  });

  test("an obstructed move names the obstructed characters and leaves every piece where it was", () => {
    const level = createLevel({ verticalWalls: [[9, 0]], blocks: [[1, 0]] });
    const start = getStartingPositions(level);
    const { positions, obstructed } = makeMove(level, start, "right");
    assert.deepEqual(obstructed, [false, true, false, false]);
    assert.deepEqual(positions, start);
  });

  test("a move leaves the earlier positions unchanged", () => {
    const level = createLevel({ blocks: [[1, 0]] });
    const start = getStartingPositions(level);
    const { positions } = makeMove(level, start, "right");
    assert.deepEqual(positions.blocks, [{ x: 2, y: 0 }]);
    assert.deepEqual(start, getStartingPositions(level));
  });
});
