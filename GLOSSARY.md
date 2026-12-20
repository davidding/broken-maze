# Broken Maze

A puzzle game in which one maze is split into four parts that are solved at the same time.

## Language

**Quadrant**:
One of the four 5×5 parts of the board. Each holds exactly one **Ball**, which never leaves it.

**Ball**:
The piece the player steers, one per **Quadrant**.
_Avoid_: Player

**Mirrored move**:
One step taken by all four **Balls** together, reflected across the lines between **Quadrants**. If any **Ball** is obstructed, none of them move.

**Lead ball**:
The top-left **Ball**, which moves in the direction the player chooses. The other three mirror it.
_Avoid_: Active ball
