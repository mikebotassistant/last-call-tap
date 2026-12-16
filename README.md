# Last Call Tap

A fast tap-timing bar game. Glasses slide across the counter; tap when a beer reaches the customer's hand and he drinks it. Let three beers slide past, or drink anything that isn't beer, and the night is over.

Built through Muse with Claude Code, published via GitHub Pages.

## How to play

| Action | Control |
| --- | --- |
| Grab the glass | Tap, click, or Space / Enter |
| Pause | Pause button, P or Esc |
| Mute | Speaker button or M |

- **Beer** (a handled mug with white foam) scores 100 points.
- **Perfect** timing, dead center on the coaster, adds 50 points.
- **Combo:** every 5 beers in a row raises the multiplier by 1, up to ×8. It applies to the whole drink, including the Perfect bonus.
- **Lives:** you have 3, shown as beer mugs under the score. Every beer you let slide past empties one mug and resets the combo. Lose all 3 and the run is over.
- **Winning a life back:** every 10 beers in a row refills one mug, up to the maximum of 3. At full mugs a streak of 10 gives nothing extra.
- **Bad drinks** end the run instantly, however many mugs you have left.
- **Grabbing air** costs a quarter of a second before you can grab again.
- The glasses keep getting faster and closer together, and new bad drinks keep joining in.

### What not to drink

Only beer comes in a foamy mug. Letting any of these slide past is free.

| Drink | Looks like |
| --- | --- |
| Poison | Round green flask with a skull |
| Hot sauce | Red bottle with a flame |
| Dirty water | Murky tumbler with a fish skeleton and flies |
| Bleach | White jug with a blue cap and warning triangle |
| Motor oil | Steel can marked OIL |
| Pickle juice | Squat jar of pickles with a checkered lid |
| Cough syrup | Purple medicine bottle with a red cross |
| Expired milk | Red and white carton with green stink |
| Dish soap | Cyan squeeze bottle with a pink cap and bubbles |
| Vinegar | Tall burgundy bottle with grapes on the label |

The top 10 scores are saved in your browser's `localStorage`, so each device has its own leaderboard.

## Run it

There is no build step and there are no dependencies. Open `index.html`, or serve the folder:

```sh
python3 -m http.server 8000
```

## Publish on GitHub Pages

In the repo, go to **Settings → Pages**, choose **Deploy from a branch**, then select `main` and `/ (root)`. All paths are relative, so it works from a project URL.

When you change any CSS or JS, bump the `?v=` value on every asset in `index.html` so returning players get the new build.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page, HUD and screens |
| `css/style.css` | Layout, HUD, menus, mobile touch rules |
| `js/game.js` | Game loop, input, scoring, difficulty, screens |
| `js/art.js` | All canvas drawing: bar, customer, drinks |
| `js/crowd.js` | Background patrons: idle loops and their reactions to the game |
| `js/audio.js` | Synthesised WebAudio effects and music |
| `js/leaderboard.js` | Local top 10 |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

Difficulty, lives and scoring constants are at the top of `js/game.js`.
