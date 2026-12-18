# Mitte Icons

Icon sets are drawn for every website at once. This one is drawn for one kind of app: a dense, dark tool where the work is the color and the chrome stays quiet. It is the icon set of [Mitte](https://mitte.ai), the cloud computer for creatives.

One weight, one color, one frame. React components with no dependency.

```sh
npm install mitte-icons
```

Or straight from this repository, at a commit, with no registry in between (the package builds itself on install):

```sh
npm install github:mitteai/icons#<commit>
```

```tsx
import { Play, SidebarOpen } from 'mitte-icons'

<Play />                  // 24 px, currentColor
<Play size={16} />
<Play size="1em" />       // follows the text
<Play title="Play" />     // named for a screen reader
```

Every other prop goes to the `<svg>`, and the ref is forwarded. Each icon is its own module, so a bundler keeps only the ones you import.

## Icons by name

For a name that arrives as data. This entry brings every icon, so it is separate.

```tsx
import { Icon, icons, names } from 'mitte-icons/all'

<Icon name="play" size={16} />   // draws nothing for an unknown name
```

The SVG sources are in the package too: `mitte-icons/svg/play.svg`, and `mitte-icons/meta.json` (family, search words, the Lucide names each icon replaces).

## Styling

An icon is the current text color and takes a class, so it styles like any element. With [Tile](https://github.com/mitteai/tile):

```tsx
import { View, style } from 'tile-css'
import { Play } from 'mitte-icons'

const PlayIcon = View(Play)
  .size(20)
  .fg('rgba(255, 255, 255, 0.75)')
  .onHover(style().fg('rgba(255, 255, 255, 0.95)'))
  .element()
```

Under 16 px a line is kept one pixel wide, when the size is given as a number: `<Play size={12} />`. A size set by a class does not do this.

## The grammar

Measured from the first two icons drawn for Mitte, the sidebar's.

| | |
|---|---|
| Box | 24 by 24 units |
| Live area | 3.25 to 20.75: 17.5 units. Nothing is drawn outside it |
| Line | 1.5 units, round ends and joins, centred on a whole unit. One pixel wide at 16 px |
| The frame | a square, centre line 4 to 20, corner radius 3. Every surface of the computer is drawn in it: a window, a panel, a sidebar, a file |
| A solid part | corner radius 0.75 |
| Fill is state | a solid part means on; a line in its place means off |
| Color | `currentColor`, nothing else |
| One star | the four-point star is the only mark for the assistant. No sparkles, no wand, no robot |

Metaphors come from a computer and a studio: a folder, a window, a disk, a clip, a track, a fader.

## Look at them

Open `index.html` in a browser. No server, no install.

- **List**: every icon by family, at its real size. `g` puts each on its debug grid, `d` turns the ground dark, `/` searches, `1` `2` `3` set the size.
- **Icon**: the drawing on a 24 unit grid with the live area, the middles and the diagonals; its measured checks (square, centred, inside the margin, on quarter units; a row that fails is inverted); a pixel preview at 16, 20 and 24 px; the sizes and grounds it ships on; three lines to copy.

## Add or change an icon

1. Save `svg/<name>.svg`. The file name is the icon's name, in kebab-case, for the object or the act and never the picture (`favorite`, not `heart`).
2. Give it a family in `meta.json`.
3. `npm test`. The build stops on anything outside the grammar and says which rule; then look at the icon on its page.

The set holds what Mitte uses. Requests for icons Mitte does not draw are closed with a link to this line.

## License

MIT, for the code and the icons. The Mitte name and logo are not part of the set and are not licensed by it.
