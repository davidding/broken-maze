import { getStartingPositions, isSolved, tryMove } from "./rules.js";

/**
 * Keeps the level being played, where its pieces are and which levels are solved.
 * Calls `onChange` with what happened: "moved", "blocked", "restarted" or "levelChanged".
 */
export function createGameState(levels, onChange) {
  let levelIndex = 0;
  let positions = getStartingPositions(levels[levelIndex]);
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
    positions = newPositions;
    if (isLevelSolved()) {
      markLevelSolved();
    }
    onChange({ type: "moved", direction });
  }

  function markLevelSolved() {
    solvedLevels.add(levelIndex);
  }

  function restartLevel() {
    positions = getStartingPositions(levels[levelIndex]);
    onChange({ type: "restarted" });
  }

  function goToLevel(index) {
    if (index < 0 || index >= levels.length) { return; }
    levelIndex = index;
    positions = getStartingPositions(levels[levelIndex]);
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

  return { move, restartLevel, goToNextLevel, goToPreviousLevel, getSnapshot };
}
