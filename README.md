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

Taken from the two sidebar icons (`sidebar-open`, `sidebar-close`), the first icons drawn for Mitte:

- A 24 unit box, `viewBox="0 0 24 24"`. The drawing stays inside 3.25 to 20.75: a 17.5 unit live area.
- One colour, `currentColor`.
- Lines are 1.5 units wide with round ends and round joins, centred on whole units.
- An outer frame has a corner radius of 3 on its centre line. A solid part has a corner radius of 0.75.
- State is shown by fill: a solid part for on, a line for off.
- The red guides on the grid are the box's middles and diagonals, the live area, and the circle a round icon fills.
