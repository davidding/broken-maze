# Broken Maze

A puzzle game in which one maze is split into four parts that are solved at the same time.

## Language

**Quadrant**:
One of the four 5×5 parts of the board. Each holds exactly one **Character**, which never leaves it.

**Character**:
The piece the player steers, one per **Quadrant**. The name is kept whatever the piece looks like on screen.
_Avoid_: Ball, player, avatar

**Mirrored move**:
One step taken by all four **Characters** together, reflected across the lines between **Quadrants**. If any **Character** is obstructed, none of them move.

**Lead character**:
The top-left **Character**, which moves in the direction the player chooses. The other three mirror it.
_Avoid_: Active ball, lead ball
