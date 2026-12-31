import { createBoard } from "./board.js";
import { createGameState } from "./game-state.js";
import { listenForInput } from "./input.js";
import { createIntro } from "./intro.js";
import { levels } from "./levels.js";
import { createMessages } from "./messages.js";

const warningDuration = 180;

/**
 * Creates the parts of the game and connects them, in a browser window or a stand-in for one.
 * `earlyEvents` are the key presses and clicks made before the game loaded.
 */
export function startGame(window, earlyEvents) {
  const { document, performance } = window;
  const board = createBoard(document);
  const messages = createMessages(document);
  const gameState = createGameState(levels, showChange);
  // When each character's warning ends, in the same order as the characters.
  let warningEnds = [];

  function draw() {
    const { level, positions } = gameState.getSnapshot();
    const now = performance.now();
    board.draw(level, positions, warningEnds.map((end) => end > now));
  }

  function warnObstructed(obstructed) {
    const end = performance.now() + warningDuration;
    warningEnds = obstructed.map((isObstructed, index) => (isObstructed ? end : warningEnds[index] ?? 0));
    window.setTimeout(draw, warningDuration + 20);
  }

  function showLevelStart() {
    warningEnds = [];
    messages.hideSolvedMessage();
    messages.showStatus(`Level ${gameState.getSnapshot().levelNumber}`);
  }

  function showMove(direction) {
    const snapshot = gameState.getSnapshot();
    if (snapshot.isSolved) {
      messages.showSolvedMessage(snapshot);
      return;
    }
    messages.announce(`Moved ${direction}`);
  }

  const changeHandlers = {
    moved: ({ direction }) => showMove(direction),
    blocked: ({ obstructed }) => {
      warnObstructed(obstructed);
      messages.announce("Blocked");
    },
    undone: () => {
      // The warning belongs to the position that was just left.
      warningEnds = [];
      messages.announce("Move undone");
    },
    nothingToUndo: () => messages.announce("Nothing to undo"),
    restarted: () => {
      showLevelStart();
      messages.announce("Level restarted");
    },
    levelChanged: () => {
      showLevelStart();
      messages.announce(`Level ${gameState.getSnapshot().levelNumber}`);
    },
  };

  function showChange(change) {
    changeHandlers[change.type](change);
    draw();
  }

  const input = listenForInput(window, gameState, createIntro(document));
  showLevelStart();
  draw();
  input.replayEarlyEvents(earlyEvents);
  return gameState;
}
