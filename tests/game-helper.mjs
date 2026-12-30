// The only way tests of the whole game reach it. When the game is restructured, change this file, not those tests.
import { startGame } from "../start-game.js";
import { levels } from "../levels.js";
import { getStartingPositions, isSolved, tryMove } from "../rules.js";

const quadrantSize = 5;
const startingQuadrants = ["topLeft", "topRight", "bottomLeft", "bottomRight"];

// The game draws into the page as it starts, so give it just enough of a page to run.
function createElementStub(tagName = "DIV") {
  return {
    tagName,
    style: { setProperty() {} },
    keydownListeners: [],
    children: [],
    timesCleared: 0,
    attributes: {},
    appendChild(child) {
      this.children.push(child);
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    // The game clears the board by emptying its HTML before each redraw.
    set innerHTML(html) {
      this.children = [];
      this.timesCleared += 1;
    },
    addEventListener(type, listener) {
      if (type === "keydown") {
        this.keydownListeners.push(listener);
      }
    },
    focus() {
      throw new Error("The game must not move focus");
    },
  };
}

// Elements a player can focus, besides the board. Each keeps its own keys.
const focusableElements = { link: "A", button: "BUTTON", summary: "SUMMARY", "text field": "INPUT" };

function createPageStub() {
  const elements = {
    board: createElementStub(),
    subtitle: createElementStub(),
    status: createElementStub(),
    win: createElementStub(),
    "win-message": createElementStub(),
    "win-next": createElementStub("BUTTON"),
    "win-hint": createElementStub(),
    "win-replay": createElementStub("BUTTON"),
  };
  const body = createElementStub("BODY");
  const documentElement = createElementStub("HTML");
  const document = {
    ...createElementStub("#document"),
    body,
    documentElement,
    getElementById: (id) => elements[id] ?? null,
    createElement: (tagName) => createElementStub(tagName.toUpperCase()),
  };
  // With nothing focused, browsers send keys to the body.
  let focused = body;
  const focus = (name) => {
    if (name === "nothing") {
      focused = body;
      return;
    }
    if (name === "board") {
      focused = elements.board;
      return;
    }
    if (!(name in focusableElements)) {
      throw new Error(`Unknown element to focus: ${name}`);
    }
    // None of these sit inside the win message.
    focused = { ...createElementStub(focusableElements[name]), closest: () => null };
  };
  // Keydown bubbles from the focused element up to the document. Every focusable element sits in the body.
  const pressKey = (key, modifiers = {}) => {
    const event = { key, target: focused, ctrlKey: false, altKey: false, metaKey: false, ...modifiers, preventDefault() {} };
    const path = focused === body ? [body, documentElement, document] : [focused, body, documentElement, document];
    path.forEach((node) => node.keydownListeners.forEach((listener) => listener(event)));
  };
  return { document, focus, pressKey };
}

function nameQuadrant({ x, y }) {
  const vertical = y < quadrantSize ? "top" : "bottom";
  const horizontal = x < quadrantSize ? "Left" : "Right";
  return vertical + horizontal;
}

function startOnLevel(levelNumber) {
  const page = createPageStub();
  // Warnings only redraw the board later, which tests don't look at.
  // Time stands still unless a test moves it on.
  const clock = { now: 0 };
  const gameState = startGame({ document: page.document, performance: { now: () => clock.now }, setTimeout() {} });
  for (let current = 1; current < levelNumber; current++) {
    page.pressKey("n");
  }
  return { page, gameState, clock };
}

/**
 * Starts the game on a level, numbered from 1 as players see it.
 * Characters are named by the quadrant they start in; the lead character is `topLeft`.
 */
export function loadLevel(levelNumber) {
  const { page, gameState, clock } = startOnLevel(levelNumber);

  const readCharacters = () => gameState.getSnapshot().positions.characters;
  const characterQuadrants = readCharacters().map(nameQuadrant);
  if (new Set(characterQuadrants).size !== startingQuadrants.length) {
    throw new Error(`Level ${levelNumber} does not start with one character in each quadrant`);
  }

  return {
    /** Presses keys as a player would, for example "ArrowUp" or "r". Nothing has focus until `focus` is called. */
    press(...keys) {
      keys.forEach((key) => page.pressKey(key));
    },

    /** Lets time pass, in milliseconds. */
    wait(milliseconds) {
      clock.now += milliseconds;
    },

    /** The key press browsers repeat while a key is held down. */
    holdDown(key) {
      page.pressKey(key, { repeat: true });
    },

    /** Presses a key while holding "Control", "Alt" or "Meta". */
    pressWithModifier(modifier, key) {
      const modifierProperties = { Control: "ctrlKey", Alt: "altKey", Meta: "metaKey" };
      page.pressKey(key, { [modifierProperties[modifier]]: true });
    },

    /** Moves focus to "board", "nothing", or another element a player can focus: "link", "button", "summary" or "text field". */
    focus(name) {
      page.focus(name);
    },

    characterPositions() {
      const positions = readCharacters();
      return Object.fromEntries(characterQuadrants.map((quadrant, index) => [quadrant, positions[index]]));
    },

    /** Block positions sorted by row, then column, so tests don't depend on the order in the level data. */
    blockPositions() {
      return gameState.getSnapshot().positions.blocks.toSorted((first, second) => first.y - second.y || first.x - second.x);
    },

    isWon() {
      return gameState.getSnapshot().isSolved;
    },

    /** What screen readers call each piece on the board, for example "Ball at 1, 1". */
    pieceLabels() {
      const { children } = page.document.getElementById("board");
      return children.map((child) => child.attributes["aria-label"]).filter(Boolean);
    },

    /** How many times the board has been drawn since the game started. */
    drawCount() {
      return page.document.getElementById("board").timesCleared;
    },

    /** How many characters are marked as blocked on the board. */
    warningCount() {
      return page.document.getElementById("board").children.filter((child) => child.className === "warn").length;
    },

    /** The last message announced to screen readers. */
    announcement() {
      return page.document.getElementById("status").textContent;
    },

    levelNumber() {
      return gameState.getSnapshot().levelNumber;
    },

    /** The message over the board after a win, or null while it is hidden. */
    winMessage() {
      if (page.document.getElementById("win").hidden) {
        return null;
      }
      return page.document.getElementById("win-message").textContent;
    },

    /** The buttons the win message offers: "next", "replay" or both. */
    winButtons() {
      return ["next", "replay"].filter((name) => !page.document.getElementById(`win-${name}`).hidden);
    },

    /** The level status line above the board, for example "Level 1" or a completion message. */
    message() {
      return page.document.getElementById("subtitle").textContent;
    },
  };
}

const directionKeys = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" };

/**
 * Returns the arrow keys of one shortest winning solution for a level, or null if it can't be won.
 * Solutions are worked out on each run so they aren't kept in the repository.
 */
export function findShortestSolution(levelNumber) {
  const level = levels[levelNumber - 1];
  const start = getStartingPositions(level);
  const seen = new Set([JSON.stringify(start)]);
  let frontier = [{ positions: start, keys: [] }];
  while (frontier.length > 0) {
    const next = [];
    for (const { positions, keys } of frontier) {
      for (const [direction, key] of Object.entries(directionKeys)) {
        const { positions: reached } = tryMove(level, positions, direction);
        const path = [...keys, key];
        if (isSolved(level, reached)) {
          return path;
        }
        const state = JSON.stringify(reached);
        if (!seen.has(state)) {
          seen.add(state);
          next.push({ positions: reached, keys: path });
        }
      }
    }
    frontier = next;
  }
  return null;
}
