<p align="center">
  <img src="screenshots/tour.gif" alt="A tour of Vastra Tycoon: the bazaar street, a story scene, the fabric trends desk and the GST stall" width="720">
</p>

<h1 align="center">Vastra Tycoon</h1>

<p align="center">
  <b>A free story tycoon game about building a textile business in Surat, India.</b><br>
  Runs in your browser on desktop, tablet and phone. No account, no ads, no install.
</p>

<p align="center">
  <a href="https://rahulbihani.github.io/vastra-tycoon/"><img src="https://img.shields.io/badge/%E2%96%B6%20Play%20now-free%20in%20your%20browser-f0a51e?style=for-the-badge" alt="Play now, free in your browser"></a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/rahulbihani/vastra-tycoon" alt="MIT license"></a>
  <a href="https://github.com/rahulbihani/vastra-tycoon/actions/workflows/tests.yml"><img src="https://github.com/rahulbihani/vastra-tycoon/actions/workflows/tests.yml/badge.svg" alt="Tests"></a>
  <a href="https://github.com/rahulbihani/vastra-tycoon/stargazers"><img src="https://img.shields.io/github/stars/rahulbihani/vastra-tycoon?style=social" alt="GitHub stars"></a>
  <a href="https://github.com/rahulbihani/vastra-tycoon/issues?q=is%3Aopen+label%3A%22good+first+issue%22"><img src="https://img.shields.io/github/issues/rahulbihani/vastra-tycoon/good%20first%20issue?label=good%20first%20issues&color=7057ff" alt="Good first issues"></a>
</p>

You arrive in Surat with some savings, a bank loan and the keys to an empty building. You have three years to make your name in cloth. Buy fabric, follow the trends, hire people, file your GST on time, open shops in other cities, and see where your choices take the story.

It is a business game built on real Indian rules: GST returns, the composition scheme, e-way bills, e-invoicing, income tax and advance tax, all simplified for play.

## Why people play it

- **A story, not a spreadsheet.** Nine chapters, a family who has opinions, and an ending shaped by your choices.
- **Three ways to start.** Manufacturer, wholesaler or retailer, each with its own money problems.
- **Twelve departments to run.** Procurement, operations, supply chain, sales, marketing, customers, HR, accounts, GST and tax, analytics, fabric trends and your own desk, each a stall in a 3D bazaar.
- **Fabric trends that move.** Demand for six fabrics changes every month. Stock the hot one before your rivals do.
- **Six cities to sell in.** Ahmedabad, Mumbai, Jaipur, Delhi, Kolkata and Chennai, each with its own delivery, billing and credit rules.
- **Plays anywhere.** Your game saves in the browser, and a save code moves it to another device.

| Story | Fabric trends |
| --- | --- |
| ![Your grandmother talks to you outside the shop](screenshots/story.jpg) | ![The Trends stall, showing what buyers want this month](screenshots/trends.jpg) |
| **GST and tax** | **On a phone** |
| ![The GST & Tax stall, with tax dates and income tax for the year](screenshots/tax.jpg) | <img src="screenshots/phone.jpg" alt="Procurement on a phone screen" width="240"> |

## How to play

Tap or click the street to walk, or use the arrow keys or W, A, S and D. Tap a stall or a chapter goal to open that department, then choose **End month** when you are ready. Stuck? The **?** button lists what to fix first.

To continue on another device, copy the save code from the menu and enter it there under **I have a save code**.

## Run it on your computer

There is nothing to build. You need Python for a local server, and an internet connection because three.js and the fonts load from the web.

```bash
git clone https://github.com/rahulbihani/vastra-tycoon.git
cd vastra-tycoon
python3 -m http.server 8417 --directory game
```

Then open http://localhost:8417.

The rule checks need Node.js 18 or newer:

```bash
node tests/tax.test.js
node tests/taxgame.test.js
node tests/play.test.js
```

## How it is made

Plain JavaScript with no framework and no build step, and [three.js](https://threejs.org) for the 3D market.

| File | What is in it |
| --- | --- |
| `game/logic.js` | The economy: fabrics, cities, prices, demand, tax and month-end |
| `game/story.js` | Characters, chapters, scenes and endings |
| `game/tax.js` | GST and income tax rules |
| `game/world.js` | The 3D bazaar |
| `game/panels.js`, `game/ui.js` | Department screens, menus and saving |
| `tests/` | Plays every business for 36 months and checks the tax rules |

Every push to `main` updates the live game through GitHub Pages.

## Contributing

New fabrics, cities, market events, chapters and translations are all welcome, and many need only a few lines of JavaScript. Start with an issue labelled [good first issue](https://github.com/rahulbihani/vastra-tycoon/issues?q=is%3Aopen+label%3A%22good+first+issue%22), and read [CONTRIBUTING.md](CONTRIBUTING.md) for how the code fits together.

Ideas and stories from your playthrough are welcome in [Discussions](https://github.com/rahulbihani/vastra-tycoon/discussions).

## Roadmap

- Hindi and Gujarati translations
- Play offline, with three.js and the fonts bundled in the repo
- More fabrics, cities and market events
- Better keyboard and screen reader support

## About the tax rules

The game uses simplified Indian rules for 2026-27. The GST & Tax stall marks each rule as real, simplified or partly unconfirmed, and lists what was left out. This is a game, not tax advice.

## License

[MIT](LICENSE). If you enjoy the game, a star helps other players find it.
