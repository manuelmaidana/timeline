# Timeline App Updates

Please implement the following functionality updates to the Timeline web app:

## 1. Moment Content Structure
Each moment must have a structured text layout consisting of:
- **Title**: The main heading (largest font size).
- **Subtitle**: A secondary heading (medium font size).
- **Body Text**: The main content/description (regular font size).

## 2. Year Selection & Dynamic Reordering
- When editing or selecting the year for a moment, use a scrollable, calendar-like UI feature (like a scroll wheel or a native date picker tailored to mobile).
- The timeline must dynamically reorder itself. If a moment's year is changed, the moment must automatically move to its correct chronological position in the horizontal timeline.

## 3. Moment Creation Flow
- When adding a new moment to the timeline, it should *only* be added to the timeline view initially.
- It should **not** automatically zoom in or open the moment immediately upon creation.
- The user must explicitly click/tap on the newly created moment to zoom inside of it and edit its content.
