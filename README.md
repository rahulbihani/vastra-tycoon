# Vastra Tycoon

A story game about building a textile business in India. You arrive in Surat with some savings, a bank loan and the keys to an empty building, and you have three years to make your name in cloth.

**[Play it in your browser](https://rahulbihani.github.io/vastra-tycoon/)**. It is free, needs no account, and has layouts for desktop, tablet and phone.

![The market street, with your shop, the department stalls and the first chapter's goals](screenshots/market.jpg)

## What you do

- **Play as yourself.** Choose your name, background and look, or add your photo. The story runs over nine chapters, and your choices change the ending.
- **Pick a business.** Start as a manufacturer, a wholesaler or a retailer.
- **Run every department.** Procurement, operations, supply chain, sales, marketing, customers, HR, accounts, tax and analytics each have a stall in the market.
- **Follow the fabric trends.** Demand for six fabrics changes every month, and stock in a trending fabric sells faster.
- **Sell in other cities.** Each one has its own delivery, billing and credit rules to meet.
- **Get help when stuck.** The **?** button lists what to fix first and how to grow faster.

| Story | Fabric trends |
| --- | --- |
| ![Your grandmother talks to you outside the shop](screenshots/story.jpg) | ![The Trends stall, showing what buyers want this month](screenshots/trends.jpg) |
| **GST and tax** | **On a phone** |
| ![The GST & Tax stall, with tax dates and income tax for the year](screenshots/tax.jpg) | <img src="screenshots/phone.jpg" alt="Procurement on a phone screen" width="240"> |

## Controls

Tap or click the street to walk, or use the arrow keys or W, A, S and D. Tap a stall or a chapter goal to open that department, then choose **End month** when you are ready.

The game saves in your browser. To continue on another device, copy the save code from the menu and enter it there under **I have a save code**.

## Tax rules

The game uses simplified Indian rules for 2026-27: GST returns and late fees, the composition scheme, e-way bills, e-invoicing, income tax, advance tax, provident fund and ESI. The GST & Tax stall lists each rule and marks it as real, simplified or partly unconfirmed, along with what was left out.

This is a game, not tax advice.

## Run it on your computer

There is nothing to build. You need Python for the local server, and an internet connection because three.js and the fonts load from the web.

```bash
python3 -m http.server 8417 --directory game
```

Then open http://localhost:8417.

The rule checks need Node.js:

```bash
node tests/tax.test.js
node tests/taxgame.test.js
node tests/play.test.js
```

## How it is made

Plain JavaScript, with [three.js](https://threejs.org) drawing the 3D market. The game is in `game/` and the tests are in `tests/`. Every push to `main` updates the live game.

## License

[MIT](LICENSE)
