// The only way tests reach the game. When game.js is restructured, change this file, not the tests.
import { readFileSync } from "node:fs";
import vm from "node:vm";

const gameSource = readFileSync(new URL("../game.js", import.meta.url), "utf8");
const quadrantSize = 5;
const startingQuadrants = ["topLeft", "topRight", "bottomLeft", "bottomRight"];

// game.js draws into the page as it loads, so give it just enough of a page to run.
function createElementStub() {
  return {
    style: {},
    appendChild() {},
    setAttribute() {},
    addEventListener() {},
  };
}

function createPageStub() {
  const elements = {
    board: createElementStub(),
    subtitle: createElementStub(),
    status: createElementStub(),
  };
  let keydownListener = null;
  elements.board.addEventListener = (type, listener) => {
    if (type === "keydown") {
      keydownListener = listener;
    }
  };
  const document = {
    getElementById: (id) => elements[id] ?? null,
    createElement: createElementStub,
  };
  const pressKey = (key) => keydownListener({ key, preventDefault() {} });
  return { document, pressKey };
}

function nameQuadrant({ x, y }) {
  const vertical = y < quadrantSize ? "top" : "bottom";
  const horizontal = x < quadrantSize ? "Left" : "Right";
  return vertical + horizontal;
}

/**
 * Starts the game on a level, numbered from 1 as players see it.
 * Characters are named by the quadrant they start in; the lead character is `topLeft`.
 */
export function loadLevel(levelNumber) {
  const page = createPageStub();
  // Warnings only redraw the board later, which tests don't look at.
  const context = vm.createContext({ document: page.document, performance, setTimeout() {} });
  vm.runInContext(gameSource, context);
  vm.runInContext(`goToLevel(${levelNumber - 1})`, context);

  // Copy positions out of the game's realm so deepStrictEqual compares them with plain objects.
  const readPositions = (pieces) => Array.from(vm.runInContext(pieces, context), ({ x, y }) => ({ x, y }));
  const readCharacters = () => readPositions("balls");
  const characterQuadrants = readCharacters().map(nameQuadrant);
  if (new Set(characterQuadrants).size !== startingQuadrants.length) {
    throw new Error(`Level ${levelNumber} does not start with one character in each quadrant`);
  }

  return {
    /** Presses a key on the board as a player would, for example "ArrowUp" or "r". */
    press(...keys) {
      keys.forEach(page.pressKey);
    },

    characterPositions() {
      const positions = readCharacters();
      return Object.fromEntries(characterQuadrants.map((quadrant, index) => [quadrant, positions[index]]));
    },

    /** Block positions sorted by row, then column, so tests don't depend on the order in the level data. */
    blockPositions() {
      return readPositions("blocks").sort((first, second) => first.y - second.y || first.x - second.x);
    },

    isWon() {
      return vm.runInContext("levelSolved", context);
    },

    levelNumber() {
      return vm.runInContext("currentLevel", context) + 1;
    },
  };
}
