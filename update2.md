# Timeline App Updates: Branching Moments

Please implement the following functionality updates to the Timeline web app regarding moment branching:

## 1. Draggable Map Interface
- The timeline layout should accommodate 2D branching. It must act like a map canvas that the user can grab, pan, and scroll through to view different branches.

## 2. Moment Branching
- Moments within the timeline can now have branches connecting them to sub-moments.
- **Limit**: Each moment can have a maximum of two branches, with up to two new moments connected to it.

## 3. Creating Branches
- To create a branch and attach a new moment, there should be an interactive button (or handle) on each side of a moment.
- Clicking or pulling this button will visually spawn a branch and create a new connected moment.

## 4. Branch Creation Flow
- When a branched moment is created via the side buttons, it should only appear on the map visually.
- It must **not** automatically load or zoom in upon creation.
- If the user wants to add text to the newly created branched moment, they must explicitly tap/click inside of it to enter the edit mode.
