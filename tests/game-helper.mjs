// The only way tests of the whole game reach it. When the game is restructured, change this file, not those tests.
import { startGame } from "../start-game.js";
import { levels } from "../levels.js";
import { getStartingPositions, isSolved, tryMove } from "../rules.js";

const quadrantSize = 5;
const startingQuadrants = ["topLeft", "topRight", "bottomLeft", "bottomRight"];

// The game draws into the page as it starts, so give it just enough of a page to run.
function createElementStub(tagName = "DIV", { id, parent } = {}) {
  return {
    tagName,
    id,
    parent,
    hidden: false,
    inert: false,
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
    contains(other) {
      return other === this || (other.parent !== undefined && this.contains(other.parent));
    },
    // Understands lists of ids and tag names, such as "#win, button".
    closest(selector) {
      const isMatch = selector.split(", ").some((part) => part === `#${this.id}` || part.toUpperCase() === this.tagName);
      return isMatch ? this : this.parent?.closest(selector) ?? null;
    },
  };
}

function createKeyEvent(key, target, modifiers) {
  return { type: "keydown", key, target, ctrlKey: false, altKey: false, metaKey: false, repeat: false, ...modifiers, preventDefault() {} };
}

// Elements outside the game that a player can focus. Each keeps its own keys.
const focusableElements = { link: "A", button: "BUTTON", summary: "SUMMARY", "text field": "INPUT" };

// Names tests use for the game's own elements, and their ids.
const gameElements = { board: "board", "next button": "win-next", "help button": "help", "intro pane": "intro", "play button": "intro-play", "credits link": "credits-link" };

function isReachable(element) {
  if (element === undefined) { return true; }
  return !element.hidden && !element.inert && isReachable(element.parent);
}

function createPageStub() {
  const elements = {};
  const addElement = (id, { tagName, parentId } = {}) => {
    elements[id] = createElementStub(tagName, { id, parent: elements[parentId] });
    elements[id].focus = () => { focused = elements[id]; };
  };
  addElement("level");
  addElement("status");
  addElement("help", { tagName: "BUTTON" });
  addElement("game");
  addElement("board", { parentId: "game" });
  addElement("win", { parentId: "game" });
  addElement("win-message", { parentId: "win" });
  addElement("win-next", { tagName: "BUTTON", parentId: "win" });
  addElement("win-hint", { parentId: "win" });
  addElement("win-replay", { tagName: "BUTTON", parentId: "win" });
  addElement("intro");
  addElement("intro-play", { tagName: "BUTTON", parentId: "intro" });
  addElement("intro-hint", { parentId: "intro" });
  // Has no id in index.html, because the game doesn't look it up.
  addElement("credits-link", { tagName: "A", parentId: "intro" });
  // As in index.html, where the intro pane is open before the game loads.
  elements.game.inert = true;
  const body = createElementStub("BODY");
  body.focus = () => {};
  const documentElement = createElementStub("HTML");
  // With nothing focused, browsers send keys to the body.
  let focused = body;
  // Browsers drop focus from an element that is hidden or inert.
  const getFocused = () => (isReachable(focused) ? focused : body);
  const clickListeners = [];
  const documentStub = createElementStub("#document");
  const document = {
    keydownListeners: documentStub.keydownListeners,
    addEventListener(type, listener) {
      if (type === "click") {
        clickListeners.push(listener);
      }
      documentStub.addEventListener(type, listener);
    },
    get activeElement() {
      return getFocused();
    },
    body,
    documentElement,
    getElementById: (id) => elements[id] ?? null,
    createElement: (tagName) => createElementStub(tagName.toUpperCase()),
  };
  const focus = (name) => {
    if (name === "nothing") {
      focused = body;
      return;
    }
    if (name in gameElements) {
      focused = elements[gameElements[name]];
      return;
    }
    if (!(name in focusableElements)) {
      throw new Error(`Unknown element to focus: ${name}`);
    }
    // None of these belong to the game.
    focused = createElementStub(focusableElements[name]);
  };
  const focusedName = () => {
    const current = getFocused();
    return Object.keys(gameElements).find((name) => elements[gameElements[name]] === current) ?? (current === body ? "nothing" : "elsewhere");
  };
  const click = (name) => {
    focus(name);
    clickListeners.forEach((listener) => listener({ type: "click", target: focused }));
  };
  // Keydown bubbles from the focused element up to the document. Every focusable element sits in the body.
  const pressKey = (key, modifiers = {}) => {
    const event = createKeyEvent(key, getFocused(), modifiers);
    const path = getFocused() === body ? [body, documentElement, document] : [getFocused(), body, documentElement, document];
    path.forEach((node) => node.keydownListeners.forEach((listener) => listener(event)));
  };
  const createEarlyEvent = ({ click: clicked, key, repeat = false }) =>
    clicked ? { type: "click", target: elements[gameElements[clicked]] } : createKeyEvent(key, body, { repeat });
  return { document, focus, focusedName, click, pressKey, createEarlyEvent };
}

function nameQuadrant({ x, y }) {
  const vertical = y < quadrantSize ? "top" : "bottom";
  const horizontal = x < quadrantSize ? "Left" : "Right";
  return vertical + horizontal;
}

function startPage(earlyInput) {
  const page = createPageStub();
  // Warnings only redraw the board later, which tests don't look at.
  // Time stands still unless a test moves it on.
  const clock = { now: 0 };
  const window = { document: page.document, performance: { now: () => clock.now }, setTimeout() {} };
  const gameState = startGame(window, earlyInput.map(page.createEarlyEvent));
  return { page, gameState, clock };
}

/**
 * Opens the page as a new player finds it, with the intro pane open.
 * `earlyInput` is what the player did before the game loaded, such as `{ key: "a" }` or `{ click: "play button" }`.
 */
export function openPage(earlyInput = []) {
  return createGameDriver(startPage(earlyInput));
}

/**
 * Closes the intro pane and goes to a level, numbered from 1 as players see it.
 * Characters are named by the quadrant they start in; the lead character is `topLeft`.
 */
export function loadLevel(levelNumber) {
  const started = startPage([]);
  started.page.pressKey("Escape");
  for (let current = 1; current < levelNumber; current++) {
    started.page.pressKey("n");
  }
  return createGameDriver(started);
}

function createGameDriver({ page, gameState, clock }) {
  const readCharacters = () => gameState.getSnapshot().positions.characters;
  const characterQuadrants = readCharacters().map(nameQuadrant);
  if (new Set(characterQuadrants).size !== startingQuadrants.length) {
    throw new Error(`Level ${gameState.getSnapshot().levelNumber} does not start with one character in each quadrant`);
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

    /**
     * Moves focus to "nothing", to part of the game ("board", "next button", "help button", "intro pane",
     * "play button" or "credits link"), or to something outside it: "link", "button", "summary" or "text field".
     */
    focus(name) {
      page.focus(name);
    },

    /** The part of the game with focus, "nothing" or "elsewhere". */
    focused() {
      return page.focusedName();
    },

    /** Clicks the "help button" or the "play button", which also focuses it. */
    click(name) {
      page.click(name);
    },

    /** What the intro pane says about keys, once the game has changed it from the text in index.html. */
    introHint() {
      return page.document.getElementById("intro-hint").textContent;
    },

    isIntroOpen() {
      return !page.document.getElementById("intro").hidden;
    },

    /** Whether the board and the win message can be focused, clicked and read by screen readers. */
    isBoardReachable() {
      return !page.document.getElementById("game").inert;
    },

    /** Whether the help button tells screen readers that the pane is open. */
    isHelpExpanded() {
      return page.document.getElementById("help").attributes["aria-expanded"] === "true";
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

    /** The level shown above the board, after the game's name, for example "Level 1". */
    levelLabel() {
      return page.document.getElementById("level").textContent;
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
