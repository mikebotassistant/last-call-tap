# Last Call Tap

A fast tap-timing bar game. Glasses slide across the counter; tap when a beer reaches the customer's hand and he drinks it. Drink anything else and the night is over.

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
- **Missing a beer** resets the combo, but the run continues.
- **Poison, hot sauce, dirty water or motor oil** ends the run. You have one life.
- **Grabbing air** costs a quarter of a second before you can grab again.
- The glasses keep getting faster, closer together and nastier.

The top 10 scores are saved in your browser's `localStorage`, so each device has its own leaderboard.

## Run it

There is no build step and there are no dependencies. Open `index.html`, or serve the folder:

```sh
python3 -m http.server 8000
```

## Publish on GitHub Pages

In the repo, go to **Settings → Pages**, choose **Deploy from a branch**, then select `main` and `/ (root)`. All paths are relative, so it works from a project URL.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page, HUD and screens |
| `css/style.css` | Layout, HUD, menus, mobile touch rules |
| `js/game.js` | Game loop, input, scoring, difficulty, screens |
| `js/art.js` | All canvas drawing: bar, customer, drinks |
| `js/audio.js` | Synthesised WebAudio effects and music |
| `js/leaderboard.js` | Local top 10 |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

Difficulty and scoring constants are at the top of `js/game.js`.
