// Squares are [column, row] across the whole board, counted from 0 at the top left.
// Each character is [column, row, goal column, goal row].
export const levels = [
  {
    characters: [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]],
    horizontalWalls: [[0,2],[1,2],[3,2],[4,2]],
    verticalWalls: [],
    blocks: [],
  },
  {
    characters: [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]],
    horizontalWalls: [[0,2],[1,2],[2,2],[4,2],[5,3],[6,3],[7,3],[8,3]],
    verticalWalls: [],
    blocks: [],
  },
  {
    characters: [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]],
    horizontalWalls: [[0,1],[1,1],[2,1],[3,1],[0,2],[1,2],[3,2],[4,2],[6,3],[2,6]],
    verticalWalls: [[6,2],[3,6]],
    blocks: [],
  },
  {
    characters: [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]],
    horizontalWalls: [[2,1],[3,1],[5,2],[6,2],[7,4],[1,6],[9,9]],
    verticalWalls: [[2,1],[2,2],[7,2],[7,3],[1,6],[1,7],[6,5],[6,6]],
    blocks: [],
  },
  {
    characters: [[1,1,3,4],[8,0,6,3],[7,8,5,5],[2,9,4,6]],
    horizontalWalls: [[7,8],[2,3]],
    verticalWalls: [[2,1],[2,7],[4,8],[6,5],[7,2],[9,1]],
    blocks: [],
  },
  {
    characters: [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]],
    horizontalWalls: [[0,2],[1,2],[3,2],[4,2]],
    verticalWalls: [],
    blocks: [[2,0],[3,0],[2,1]],
  },
  {
    characters: [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]],
    horizontalWalls: [[0,1],[1,1],[2,1],[3,1],[0,2],[1,2],[3,2],[4,2],[6,3],[2,6]],
    verticalWalls: [[6,2],[3,6]],
    blocks: [[2,1],[1,6]],
  },
  {
    characters: [[0,0,4,4],[9,0,5,4],[9,9,5,5],[0,9,4,5]],
    horizontalWalls: [[0,7],[7,3],[7,4],[3,8]],
    verticalWalls: [[7,0],[3,7]],
    blocks: [[1,0],[0,1],[3,3],[1,1],[7,8],[8,7],[5,8],[7,5]],
  },
  {
    characters: [[4,4,0,0],[5,4,9,0],[5,5,9,9],[4,5,0,9]],
    horizontalWalls: [[0,7],[7,3],[7,4],[3,8]],
    verticalWalls: [[2,1],[2,2],[7,2],[1,6],[1,7],[6,5],[6,6]],
    blocks: [[3,3],[1,1],[6,1],[7,8],[8,7],[5,8],[7,5],[8,0]],
  },
  {
    characters: [[1,4,3,4],[8,3,6,3],[7,5,5,5],[2,6,4,6]],
    horizontalWalls: [],
    verticalWalls: [],
    blocks: [[2,2],[1,8],[2,7],[7,2],[6,8],[4,7],[6,7],[6,5],[8,6]],
  },
];
