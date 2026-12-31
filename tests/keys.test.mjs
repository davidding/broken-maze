import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadLevel, openPage } from "./game-helper.mjs";

const page = readFileSync(new URL("../index.html", import.meta.url), "utf8");

function assertArrowMoves(game) {
  const before = game.characterPositions();
  game.press("ArrowDown");
  assert.notDeepEqual(game.characterPositions(), before);
}

function assertKeysIgnored(game, pressKeys) {
  const characters = game.characterPositions();
  pressKeys();
  assert.deepEqual(game.characterPositions(), characters);
  assert.equal(game.levelNumber(), 1);
}

describe("game keys", () => {
  test("arrow keys move the characters with nothing focused", () => {
    const game = loadLevel(1);
    game.focus("nothing");
    assertArrowMoves(game);
  });

  test("R, P and N work with nothing focused", () => {
    const game = loadLevel(1);
    const start = game.characterPositions();
    game.press("ArrowDown", "r");
    assert.deepEqual(game.characterPositions(), start);
    game.press("n");
    assert.equal(game.levelNumber(), 2);
    game.press("p");
    assert.equal(game.levelNumber(), 1);
  });

  test("keys work with the board focused", () => {
    const game = loadLevel(1);
    game.focus("board");
    assertArrowMoves(game);
    game.press("n");
    assert.equal(game.levelNumber(), 2);
  });

  for (const element of ["link", "button", "summary", "text field"]) {
    test(`keys do nothing with a ${element} focused`, () => {
      const game = loadLevel(1);
      game.focus(element);
      assertKeysIgnored(game, () => game.press("ArrowDown", "ArrowRight", "n"));
    });
  }

  for (const modifier of ["Control", "Alt", "Meta"]) {
    test(`keys held with ${modifier} are ignored`, () => {
      const game = loadLevel(1);
      assertKeysIgnored(game, () => {
        game.pressWithModifier(modifier, "ArrowDown");
        game.pressWithModifier(modifier, "n");
      });
    });
  }

  test("the game does not take focus on load", () => {
    assert.equal(openPage().focused(), "nothing");
    assert.equal(loadLevel(1).focused(), "nothing");
  });
});

describe("page", () => {
  test("the board stays focusable so screen readers pass keys to it", () => {
    assert.match(page, /<div id="board"[^>]*tabindex="0"/);
  });

  test("the instructions no longer say to click the board or press Tab", () => {
    assert.doesNotMatch(page, /click the board/i);
    assert.doesNotMatch(page, /press <strong>TAB<\/strong>/i);
  });
});
