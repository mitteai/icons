# Mitte icons

The icon set for Mitte, drawn for the product. It starts with the video player's icons.

## Look at them

Open `index.html` in a browser. No server, no install.

- **List** (`index.html`): every icon on its grid. Click one to open it.
- **Icon** (`icon.html?name=play`): the icon on a 24 unit debug grid, its measured checks (square, centred, inside the margin, on whole units), the sizes the product uses, the grounds it sits on, and its source.

## Add or change an icon

1. Edit or add a file in `svg/`. The file name is the icon's name.
2. Run `node build.mjs`. It writes `icons.js`, which both pages read.
3. Reload the page.

## Drawing rules

- A 24 unit box, `viewBox="0 0 24 24"`, with a 3 unit margin: the drawing lives in the middle 18 units.
- One colour, `currentColor`. Solid shapes are filled; lines are 2 units wide.
- Square ends and sharp corners. Edges sit on whole units so the icon is sharp at 24 px.
- The red guides on the grid are the box's middles and diagonals, the live area, and the circle a round icon fills.
