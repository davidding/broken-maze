import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findShortestSolution, loadLevel, openPage } from "./game-helper.mjs";

const page = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const intro = page.match(/<section id="intro"[\s\S]*?<\/section>/)?.[0] ?? "";
const longEnough = 1000;

const closingKeys = ["ArrowDown", "Enter", "Escape", " ", "x", "7", "n", "p", "r", "z", "?"];

function assertStartOfLevelOne(game) {
  assert.equal(game.levelNumber(), 1);
  assert.deepEqual(game.characterPositions(), loadLevel(1).characterPositions());
}

function winLevelOne() {
  const game = loadLevel(1);
  game.press(...findShortestSolution(1));
  assert.equal(game.isWon(), true);
  game.wait(longEnough);
  return game;
}

describe("intro pane in the page", () => {
  test("it is open in the HTML, with the board out of reach, before the scripts load", () => {
    assert.match(page, /<section id="intro"(?![^>]*hidden)[^>]*>/);
    assert.match(page, /<div id="game"[^>]* inert>/);
    assert.match(page, /<button[^>]*id="help"[^>]*aria-expanded="true"/);
  });

  test("it has the controls, the ? shortcut and a Play button, and leaves the rules to be discovered", () => {
    for (const text of [/<strong>Arrow keys<\/strong>/, /<strong>Z<\/strong>/, /<strong>R<\/strong>/, /<strong>P<\/strong>/, /<strong>N<\/strong>/, /<strong>\?<\/strong>/, /<button[^>]*>Play<\/button>/]) {
      assert.match(intro, text);
    }
    assert.doesNotMatch(intro, /goal|mirror|block/i);
  });

  test("it has the credits, which are nowhere else", () => {
    for (const text of [/Hack Night Dublin/, /puzzlescript\.net/, /archive\/original/]) {
      assert.match(intro, text);
      assert.doesNotMatch(page.replace(intro, ""), text);
    }
  });

  test("the game's name and the level share one line, which is the page's heading", () => {
    assert.match(page, /<h1 class="heading">Broken Maze <span id="level"[^>]*>Level 1<\/span><\/h1>/);
  });

  test("the instructions are nowhere else", () => {
    assert.doesNotMatch(page, /<details/);
    assert.doesNotMatch(page.replace(intro, ""), /<strong>/);
  });

  test("the ? button is a native button named How to play", () => {
    assert.match(page, /<button type="button" id="help"[^>]*aria-label="How to play"[^>]*>\?<\/button>/);
  });
});

describe("intro pane", () => {
  test("it is open on load and the board can't be reached", () => {
    const game = openPage();
    assert.equal(game.isIntroOpen(), true);
    assert.equal(game.isBoardReachable(), false);
  });

  for (const key of closingKeys) {
    test(`${key === " " ? "Space" : key} closes it and does nothing else`, () => {
      const game = openPage();
      game.press(key);
      assert.equal(game.isIntroOpen(), false);
      assert.equal(game.isBoardReachable(), true);
      assert.equal(game.isHelpExpanded(), false);
      assertStartOfLevelOne(game);
    });
  }

  test("the key that closes it does nothing while it is still held, then works again", () => {
    const game = openPage();
    game.press("ArrowDown");
    game.holdDown("ArrowDown");
    assertStartOfLevelOne(game);
    game.press("ArrowDown");
    assert.notDeepEqual(game.characterPositions(), loadLevel(1).characterPositions());
  });

  test("Tab, Shift, function keys, browser shortcuts and held keys don't close it", () => {
    const game = openPage();
    game.press("Tab", "Shift", "F5");
    for (const modifier of ["Control", "Alt", "Meta"]) {
      game.pressWithModifier(modifier, "x");
    }
    game.holdDown("ArrowDown");
    assert.equal(game.isIntroOpen(), true);
    assertStartOfLevelOne(game);
  });

  test("? and the ? button open it again, keeping the level and every position", () => {
    for (const open of [(game) => game.press("?"), (game) => game.click("help button")]) {
      const game = loadLevel(2);
      game.press("ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight");
      const positions = game.characterPositions();
      open(game);
      assert.equal(game.isIntroOpen(), true);
      assert.equal(game.isBoardReachable(), false);
      assert.equal(game.isHelpExpanded(), true);
      assert.equal(game.focused(), "intro pane");
      game.press("ArrowDown");
      assert.equal(game.isIntroOpen(), false);
      assert.equal(game.levelNumber(), 2);
      assert.deepEqual(game.characterPositions(), positions);
    }
  });

  test("it says any key starts the game on first load, and continues it after that", () => {
    assert.match(intro, /<p id="intro-hint"[^>]*>Press any key to start<\/p>/);
    assert.equal(openPage().introHint(), undefined);
    const game = loadLevel(1);
    game.press("?");
    assert.equal(game.introHint(), "Press any key to continue");
  });

  test("the ? button closes it when it is open", () => {
    const game = openPage();
    game.click("help button");
    assert.equal(game.isIntroOpen(), false);
  });

  test("after a win, ? opens it and closing it returns to the win message", () => {
    const game = winLevelOne();
    game.press("?");
    assert.equal(game.isIntroOpen(), true);
    game.press("x");
    assert.equal(game.isIntroOpen(), false);
    assert.equal(game.levelNumber(), 1);
    assert.equal(game.winMessage(), "Level 1 complete!");
    game.press("x");
    assert.equal(game.levelNumber(), 2);
  });

  test("reopening it keeps the solved levels", () => {
    const game = loadLevel(10);
    game.press(...findShortestSolution(10));
    assert.match(game.winMessage(), /9 levels left/);
    game.press("?", "x", "p");
    game.press(...findShortestSolution(9));
    game.press("n", ...findShortestSolution(10));
    assert.match(game.winMessage(), /8 levels left/);
  });

  test("keys do nothing to it while a link has focus", () => {
    const game = openPage();
    game.focus("link");
    game.press("Enter", "x");
    assert.equal(game.isIntroOpen(), true);
  });
});

describe("focus around the intro pane", () => {
  test("Play on first load moves focus to the board", () => {
    const game = openPage();
    game.click("play button");
    assert.equal(game.isIntroOpen(), false);
    assert.equal(game.focused(), "board");
  });

  test("a key on first load leaves focus alone", () => {
    const game = openPage();
    game.press("x");
    assert.equal(game.focused(), "nothing");
  });

  for (const name of ["board", "nothing"]) {
    test(`closing it returns focus to where it was: ${name}`, () => {
      const game = loadLevel(1);
      game.focus(name);
      game.press("?", "x");
      assert.equal(game.focused(), name);
      game.press("?");
      game.click("play button");
      assert.equal(game.focused(), name);
    });
  }

  for (const [how, close] of [["a key", (game) => game.press("x")], ["Play", (game) => game.click("play button")], ["the ? button", (game) => game.click("help button")]]) {
    test(`opened with the ? button and closed with ${how}, it moves focus to the board, so Enter and Space continue after a win`, () => {
      for (const key of ["Enter", " "]) {
        const game = loadLevel(1);
        game.click("help button");
        close(game);
        assert.equal(game.focused(), "board");
        game.press(...findShortestSolution(1));
        game.wait(longEnough);
        game.press(key);
        assert.equal(game.levelNumber(), 2);
        assert.equal(game.isIntroOpen(), false);
      }
    });
  }

  test("closing it after a win returns focus to the win message's button", () => {
    const game = winLevelOne();
    game.focus("next button");
    game.press("?", "x");
    assert.equal(game.focused(), "next button");
  });

  test("game keys work while the ? button has focus, except Enter and Space", () => {
    const game = winLevelOne();
    game.focus("help button");
    game.press("Enter", " ");
    assert.equal(game.levelNumber(), 1);
    game.press("ArrowDown");
    assert.equal(game.levelNumber(), 2);
  });

  test("Enter and Space on Play are left to the button", () => {
    const game = openPage();
    game.focus("play button");
    game.press("Enter", " ");
    assert.equal(game.isIntroOpen(), true);
  });
});

describe("credits links in the intro pane", () => {
  test("Enter is left to a focused link", () => {
    const game = openPage();
    game.focus("credits link");
    game.press("Enter");
    assert.equal(game.isIntroOpen(), true);
  });

  test("other keys still close the pane, and focus goes to the board", () => {
    const game = openPage();
    game.focus("credits link");
    game.press("x");
    assert.equal(game.isIntroOpen(), false);
    assert.equal(game.focused(), "board");
  });
});

describe("input before the game has loaded", () => {
  test("Play closes the pane once the game has loaded", () => {
    const game = openPage([{ click: "play button" }]);
    assert.equal(game.isIntroOpen(), false);
    assertStartOfLevelOne(game);
  });

  test("the first closing key closes the pane, and later keys don't move anything", () => {
    const game = openPage([{ key: "Tab" }, { key: "ArrowDown" }, { key: "ArrowDown" }, { key: "n" }]);
    assert.equal(game.isIntroOpen(), false);
    assertStartOfLevelOne(game);
  });

  test("a key still held when the game loads doesn't move anything", () => {
    const game = openPage([{ key: "ArrowDown" }, { key: "ArrowDown", repeat: true }]);
    game.holdDown("ArrowDown");
    assertStartOfLevelOne(game);
  });

  test("keys that don't close the pane leave it open", () => {
    assert.equal(openPage([{ key: "Tab" }, { key: "Shift" }]).isIntroOpen(), true);
  });
});
