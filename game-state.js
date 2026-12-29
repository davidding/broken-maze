import { getStartingPositions, isSolved, tryMove } from "./rules.js";

/**
 * Keeps the level being played, where its pieces are and which levels are solved.
 * Calls `onChange` with what happened: "moved", "blocked", "undone", "nothingToUndo",
 * "restarted" or "levelChanged".
 */
export function createGameState(levels, onChange) {
  let levelIndex = 0;
  let positions = getStartingPositions(levels[levelIndex]);
  // Where the pieces were before each move in this level, oldest first.
  let history = [];
  // Level indexes solved during this visit, so replays and level changes keep them.
  const solvedLevels = new Set();

  function isLevelSolved() {
    return isSolved(levels[levelIndex], positions);
  }

  function move(direction) {
    // A solved level stays frozen so the board keeps matching the solved message.
    if (isLevelSolved()) { return; }
    const { positions: newPositions, obstructed } = tryMove(levels[levelIndex], positions, direction);
    if (obstructed.includes(true)) {
      onChange({ type: "blocked", obstructed });
      return;
    }
    history.push(positions);
    positions = newPositions;
    if (isLevelSolved()) {
      markLevelSolved();
    }
    onChange({ type: "moved", direction });
  }

  function markLevelSolved() {
    solvedLevels.add(levelIndex);
  }

  function undoMove() {
    if (isLevelSolved()) { return; }
    if (history.length === 0) {
      onChange({ type: "nothingToUndo" });
      return;
    }
    positions = history.pop();
    onChange({ type: "undone" });
  }

  function resetPositions() {
    positions = getStartingPositions(levels[levelIndex]);
    history = [];
  }

  function restartLevel() {
    resetPositions();
    onChange({ type: "restarted" });
  }

  function goToLevel(index) {
    if (index < 0 || index >= levels.length) { return; }
    levelIndex = index;
    resetPositions();
    onChange({ type: "levelChanged" });
  }

  function goToNextLevel() {
    goToLevel(levelIndex + 1);
  }

  function goToPreviousLevel() {
    goToLevel(levelIndex - 1);
  }

  function getSnapshot() {
    const levelsLeft = levels.length - solvedLevels.size;
    return {
      level: levels[levelIndex],
      levelNumber: levelIndex + 1,
      positions,
      isSolved: isLevelSolved(),
      levelsLeft,
      // Solving the last level, or every level, doesn't lead on to another one.
      canContinue: levelIndex < levels.length - 1 && levelsLeft > 0,
    };
  }

  return { move, undoMove, restartLevel, goToNextLevel, goToPreviousLevel, getSnapshot };
}
