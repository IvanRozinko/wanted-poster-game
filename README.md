# Wanted: your review

The reward game a member plays after the new activity: **scan a product at home and answer a short review survey**.

The scanned product becomes the "outlaw" on a dusty WANTED poster. The member scratches the dust off three bounty badges, and three matching badges win nuggets. Miss Kiss hosts, Mort celebrates or sulks, and Muffin watches.

## Running it

ES modules don't load from `file://`, so serve the folder over HTTP:

```bash
npx serve .
# or
python -m http.server 8000
```

Then open the printed address. There's no build step and there are no dependencies.

## Why this game

- **It fits the activity.** The product the member just reviewed is the centrepiece of the reward, not a random theme.
- **It's a new mechanic for the app.** A scratch card is a reveal: no decisions, just anticipation.
- **It's short.** One poster, three badges, roughly 10 to 20 seconds, which suits a reward that comes after every activity.
- **A miss stays friendly.** No bandit and no lost progress. The poster simply has no bounty this time.

## Product decisions

| Decision | Why |
|---|---|
| The server draws the outcome before the poster is shown | Scratching only reveals the result, so editing the client can't change it. `rewardApi.js` mocks `POST /activities/:id/reward-draw`. |
| The reward never depends on the review's rating | Rewarding 5 stars would buy biased reviews, which destroys the data's value for brands and runs into rules on incentivised reviews. |
| Any product image works | Packshots are fitted (`contain`) and photos are cropped (`cover`). Both get the same sepia filter and print texture, so a phone snapshot still looks like part of the poster. |
| Badges reveal themselves at about 45% scratched | Nobody has to scrub every pixel, and the reveal feels snappy. |
| "Reveal all" button | For mouse users, accessibility and impatient players. |
| Miss Kiss comments after two badges | "Two alike… one more to go!" builds tension before the last badge. |

## Odds (demo values)

| Result | Chance | Payout |
|---|---|---|
| 3 money bags | 2% | 100 |
| 3 sheriff stars | 8% | 25 |
| 3 horseshoes | 15% | 10 |
| 3 nuggets | 25% | 5 |
| Miss | 50% | 0 |

The source of truth is `js/config.js`: the reviewer panel renders its odds line from there, so update this table if you change the config. In production these numbers would live on the server and be tuned against the reward budget.

## Reviewer controls

The panel next to the phone exists **only in this demo**. It lets you pick the scanned product, upload your own photo, and force a win or a miss, so you can see every ending without playing dozens of rounds. In the member app none of it exists, and the outcome comes from the server.

## Code structure

```
index.html          markup only
css/styles.css      styles, grouped by screen area
js/
  main.js           game controller: state, round flow (scratching → revealed → result)
  config.js         odds, payouts, timings
  rewardApi.js      mock of the server reward draw
  scratchCard.js    dust layer: painting, erasing, measuring how much is scratched
  sound.js          Web Audio synth (no audio files) and haptics
  ui.js             every DOM update; no game rules
  art.js            inline SVG symbols and sample product packshots
characters/         character art from the case study
```

Each module does one thing. `scratchCard.js` knows nothing about rewards, `ui.js` doesn't decide anything, and `main.js` is the only place that holds state.

## What I'd do next

- Connect the real reward endpoint and the scanned product's catalogue data (name and packshot).
- Make the odds remotely configurable and measure the win rate against the reward budget.
- Animate the characters (Lottie or sprite sheets) instead of swapping static poses.
- Add a streak or collection layer, for example collect posters of different product categories.
- Add analytics events: poster shown, first scratch, completed, time to complete, "Reveal all" used.
- Add unit tests for `rewardApi.js` (the odds distribution, and that a miss is never three of a kind).
