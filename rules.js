// The rules of the game. Nothing here touches the page, so tests and tools can import it.

const quadrantSize = 5;
export const gridSize = quadrantSize * 2;

/** The step each direction takes in the top-left quadrant. */
const steps = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

function isSameSquare(first, second) {
  return first.x === second.x && first.y === second.y;
}

function getQuadrant({ x, y }) {
  return { column: Math.floor(x / quadrantSize), row: Math.floor(y / quadrantSize) };
}

function isSameQuadrant(first, second) {
  const firstQuadrant = getQuadrant(first);
  const secondQuadrant = getQuadrant(second);
  return firstQuadrant.column === secondQuadrant.column && firstQuadrant.row === secondQuadrant.row;
}

/** Whether a piece is in the top-left quadrant, whose character moves the way the player chooses. */
export function isInLeadQuadrant(square) {
  const { column, row } = getQuadrant(square);
  return column === 0 && row === 0;
}

/** Whether a square is on the darker half of the checkerboard, which restarts in each quadrant. */
export function isAlternateSquare({ x, y }) {
  return ((x % quadrantSize) + (y % quadrantSize)) % 2 !== 0;
}

function getMirroredStep(character, direction) {
  const { column, row } = getQuadrant(character);
  const step = steps[direction];
  return { x: column === 0 ? step.x : -step.x, y: row === 0 ? step.y : -step.y };
}

function takeStep({ x, y }, step) {
  return { x: x + step.x, y: y + step.y };
}

/** A horizontal wall is along the top of its square, and a vertical wall along the left. */
function hasWallBetween(level, from, to) {
  const walls = from.x === to.x ? level.horizontalWalls : level.verticalWalls;
  const wallX = Math.max(from.x, to.x);
  const wallY = Math.max(from.y, to.y);
  return walls.some(([x, y]) => x === wallX && y === wallY);
}

function canCross(level, from, to) {
  return isSameQuadrant(from, to) && !hasWallBetween(level, from, to);
}

function isObstructed(level, blocks, character, step) {
  const target = takeStep(character, step);
  if (!canCross(level, character, target)) {
    return true;
  }
  if (!blocks.some((block) => isSameSquare(block, target))) {
    return false;
  }
  const pushedTo = takeStep(target, step);
  return !canCross(level, target, pushedTo) || blocks.some((block) => isSameSquare(block, pushedTo));
}

/** Where every piece starts. Positions are never changed in place: a move returns new ones. */
export function getStartingPositions(level) {
  return {
    characters: level.characters.map(([x, y]) => ({ x, y })),
    blocks: level.blocks.map(([x, y]) => ({ x, y })),
  };
}

export function getGoals(level) {
  return level.characters.map(([, , x, y]) => ({ x, y }));
}

/**
 * Makes one mirrored move. If any character is obstructed, none of them move.
 * `obstructed` has one entry for each character, in order.
 */
export function makeMove(level, positions, direction) {
  const { characters, blocks } = positions;
  const characterSteps = characters.map((character) => getMirroredStep(character, direction));
  const obstructed = characters.map((character, index) => isObstructed(level, blocks, character, characterSteps[index]));
  if (obstructed.includes(true)) {
    return { positions, obstructed };
  }

  const movedCharacters = characters.map((character, index) => takeStep(character, characterSteps[index]));
  const movedBlocks = blocks.map((block) => {
    const pusher = movedCharacters.findIndex((character) => isSameSquare(character, block));
    return pusher === -1 ? block : takeStep(block, characterSteps[pusher]);
  });
  return { positions: { characters: movedCharacters, blocks: movedBlocks }, obstructed };
}

export function areAllOnGoals(level, { characters }) {
  const goals = getGoals(level);
  return characters.every((character, index) => isSameSquare(character, goals[index]));
}
