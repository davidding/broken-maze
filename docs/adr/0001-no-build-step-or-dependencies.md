# No build step and no dependencies

The game is plain JavaScript modules served as they are by GitHub Pages from `main`, tested with Node's built-in test runner. We chose this over TypeScript with a build tool, and over adding Playwright, because the riskiest parts (movement rules, undo and level checks) can be tested without a browser, and a small game that is rarely touched shouldn't need package updates to stay publishable.

## Consequences

- Keyboard, focus and layout have no automated tests, so UI changes need a browser check before review.
- Modules don't load from a file opened directly, so running the game locally needs a small web server.
