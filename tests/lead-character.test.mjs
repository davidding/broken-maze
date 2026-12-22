import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadLevel } from "./game-helper.mjs";

const page = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const formerSwitchKeys = ["w", "a", "s", "d", "W", "A", "S", "D"];

describe("lead character", () => {
  test("W, A, S and D do nothing", () => {
    const game = loadLevel(1);
    const characters = game.characterPositions();
    const labels = game.pieceLabels();
    const announcement = game.announcement();
    for (const key of formerSwitchKeys) {
      game.press(key);
      assert.deepEqual(game.characterPositions(), characters, key);
      assert.deepEqual(game.pieceLabels(), labels, key);
      assert.equal(game.announcement(), announcement, key);
    }
  });

  test("arrow keys steer the top-left character after W, A, S or D is pressed", () => {
    for (const key of formerSwitchKeys) {
      const game = loadLevel(1);
      const { topLeft } = game.characterPositions();
      game.press(key, "ArrowDown");
      assert.deepEqual(game.characterPositions().topLeft, { x: topLeft.x, y: topLeft.y + 1 }, key);
    }
  });

  test("only the top-left character is labelled as the lead one", () => {
    const leadLabels = loadLevel(1).pieceLabels().filter((label) => /lead/i.test(label));
    assert.deepEqual(leadLabels, ["Lead ball at 1, 1"]);
  });

  test("no piece is labelled with an active quadrant", () => {
    assert.doesNotMatch(loadLevel(6).pieceLabels().join("; "), /quadrant/i);
  });

  test("the instructions explain the lead character and don't mention W, A, S and D", () => {
    const instructions = page.match(/<p class="instructions">(.*?)<\/p>/s)[1].replace(/<[^>]+>/g, "");
    assert.match(instructions, /top-left ball/);
    assert.match(instructions, /mirror/);
    assert.doesNotMatch(instructions, /W A S D|switch/i);
  });

  test("the page has a description for search results", () => {
    assert.match(page, /<meta name="description" content="[^"]+">/);
  });
});
