# Contributing to Vastra Tycoon

Thank you for helping. Small changes are welcome: a new fabric, a fixed typo, a clearer sentence in a story scene. You don't need to know three.js or Indian tax law to help.

## Get it running

1. Fork the repo and clone your fork.
2. Start a local server and open http://localhost:8417:

   ```bash
   python3 -m http.server 8417 --directory game
   ```

3. Run the checks before you open a pull request (Node.js 18 or newer):

   ```bash
   node tests/tax.test.js
   node tests/taxgame.test.js
   node tests/play.test.js
   ```

There is no build step and no package to install.

## Where things live

| You want to change | Look in |
| --- | --- |
| Fabrics and their trends | `FABRICS` and the trend code in `game/logic.js` |
| Cities you can sell in | `TERR` in `game/logic.js` |
| Monthly events and inbox offers | The event list in `game/logic.js` (search for `add({ dept:`) |
| Characters, chapters and endings | `game/story.js` |
| GST and income tax | `game/tax.js` |
| Department screens | `game/panels.js` |
| The 3D street | `game/world.js` |
| Menus, saving, the help button | `game/ui.js` |

The game logic is written as pure functions of the saved state, so the tests can play full games without a browser. Please keep it that way: no DOM access in `logic.js`, `story.js` or `tax.js`.

## Ways to help

- **Pick an issue** labelled `good first issue` or `help wanted`. Comment on it so others know you're working on it.
- **Report a bug** with the bug template. Your save code helps a lot.
- **Suggest content**: a fabric, a city, an event or a chapter idea, with the idea template.
- **Translate** the game, using the translation template to say which language you'd like to take on.

## Pull requests

- Keep each pull request to one change.
- Describe what a player will see before and after.
- Add a screenshot for anything visible.
- Make sure the three test scripts still pass.
- For tax rules, link the official source you used.

## Style

- Plain JavaScript, no frameworks or build tools.
- Short, plain English in the game's text. Indian English spellings and rupee amounts (for example ₹1,50,000) are fine.
- Keep text readable on a phone.

By contributing you agree that your work is released under the [MIT license](LICENSE) and that you'll follow the [Code of Conduct](CODE_OF_CONDUCT.md).
