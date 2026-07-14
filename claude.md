# Claude Code Instructions: Interactive Horizontal Timeline

## Project Description
Develop an interactive timeline web application. The core interaction model allows users to view a timeline, zoom into specific moments to edit their text content, and zoom out back to the main timeline view. 

## Architectural & Layout Constraints
- **Horizontal Mobile Layout**: The application must be designed strictly for mobile devices, but exclusively in a **horizontal (landscape)** scrolling orientation. All UI elements should assume a horizontal mobile viewport.
- **Mobile-Only Constraints**: Keep the layout, touch targets, and interactions as simple as possible. Avoid complex desktop layouts or responsive breakpoints that stray from the mobile-first horizontal design.
- **Simplicity**: Avoid over-engineering. Build only what is necessary for the panning, zooming, and editing mechanics.
- **Tech Stack**: Use standard web technologies (HTML, CSS, JS) or a lightweight framework like Vite (if initialized, use non-interactive commands). Use Vanilla CSS for styling.

## "Taste" Skill Integration
This project utilizes the official `taste-skill` framework (https://github.com/Leonxlnx/taste-skill) to ensure premium, anti-slop frontend aesthetics.
Before generating UI code, ensure the skill is installed in the agent environment by running:
`npx skills add https://github.com/Leonxlnx/taste-skill --skill "design-taste-frontend"`

When building the UI and CSS, you must actively apply the rules defined by this skill to prevent boilerplate-looking designs. Pay special attention to:
1. **Fluid Motion (Crucial)**: The zoom-in and zoom-out interactions must be buttery smooth. Use performant CSS transforms (`scale`, `translate`).
2. **Interactive Polish**: Add micro-animations for touch states to make the timeline feel alive and responsive.

## Core Features to Implement
1. **Horizontal Scroll View**: A main container that scrolls horizontally natively (or via drag/swipe), displaying timeline nodes/moments.
2. **Zoom Mechanism**: Tapping a moment seamlessly expands it to fill the screen (zoom-in state). A back/close button seamlessly shrinks it back to its original place on the timeline (zoom-out state).
3. **Inline Editing**: When a moment is in the zoomed-in state, its content becomes an editable area, allowing the user to type, format, and save their text.

## Development Commands
When working on this repository, use the following guidelines:
- **Initialize**: If starting fresh, set up standard `index.html`, `style.css`, and `script.js` files, or use `npx -y create-vite-app@latest ./` for a basic Vite setup.
- **Dev Server**: Always run a local development server (e.g., `npm run dev`) to test the zoom transitions and horizontal scrolling feel.
- **Taste Check**: Before completing a task, review your CSS to ensure the Taste specifications (typography, animations, colors) have been fully applied.
