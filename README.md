# Sudoku

A sudoku app for Android and iOS, built with Expo and React Native from one codebase.

- Four levels, from normal to master, and custom games where you choose the rating. Every puzzle shows its rating. They all work offline.
- 50,000 puzzles from the [Sudoku Exchange puzzle bank](https://github.com/grantm/sudoku-exchange-puzzle-bank), each with one solution and a difficulty rating.
- A daily puzzle with medals, a calendar and an animated streak.
- An Android home screen widget with your streak, today's puzzle and the last seven days.
- Notes, undo, mistakes marked as you make them, a timer you can pause, and best times.
- Statistics for any range of ratings: average time, best time, hearts, and a list of every puzzle you solved.
- Up to three games saved to continue, plus the daily puzzles. You can remove the ones you don't want to finish.
- A light or dark theme, which follows the phone unless you choose one, in six colors.
- Three hearts in every game. A mistake takes one and a hint takes two. Losing the last one ends the game, but you can try it again.
- Puzzles draw themselves when they start, and lost hearts turn to dust. Animations are skipped if the phone is set to reduce motion.
- A banner when a new version is out. On Android, the app downloads and installs it. The settings show the installed version and can turn the banner off.
- Hints, if you turn them on in the settings. They need all three hearts, because a hint can't take the last one.

## The daily puzzle

Choose hard, expert or master each day. Everyone who picks the same level that day gets the same puzzle. If you run out of hearts, you can start the same puzzle again. A retry always earns iron, and the time from every try counts.

| Medal | Result |
| --- | --- |
| Gold star | Solved with 3 hearts left |
| Silver sparkle | Solved with 2 hearts left |
| Bronze check | Solved with 1 heart left |
| Iron ring | Solved after a retry |
| Broken in two | Failed, or started on an earlier day and not solved yet |

The question mark on the daily puzzle page shows this list too. The medal's shape shows the level: a disc for hard, a hexagon for expert and a dark burst for master.

You can play the puzzles of past days at any time and earn their medals. A streak counts days in a row, whichever medal you got, but only if you solved each puzzle on its own day.

## Run it

You need Node.js 22 or later.

```sh
npm install
npm start
```

Install Expo Go on your phone and scan the QR code that appears. The phone and computer have to be on the same network. Expo Go doesn't have the widget.

## Install it on Android

Open the repository's Releases page on your phone, download `sudoku.apk` from the latest release and open it. Android asks you to allow installs from your browser the first time.

After that, the app tells you about new versions and can install them itself. The first time, Android asks you to allow installs from the app.

Installing it over the old one keeps your games and best times. It's signed with a shared test key, so it can't go on Google Play.

## Install it on an iPhone

Apple only runs apps signed with an Apple account, so you need a Windows PC or a Mac once to sign and install it. A free Apple account is enough.

1. Install [Sideloadly](https://sideloadly.io) on the computer, and connect the iPhone with a cable.
2. Download `sudoku.ipa` from the latest release and drag it into Sideloadly.
3. Enter your Apple account and select Start.
4. On the iPhone, open Settings, then General, then VPN & Device Management, and trust your account.
5. In Settings, under Privacy & Security, turn on Developer Mode. The iPhone restarts.

With a free account the app stops opening after 7 days. Installing it again the same way keeps your games. Sideloadly can also do that by itself while the computer is on and on the same Wi-Fi. With a paid Apple Developer account it lasts a year.

The app shows a banner when a new version is out. Apple doesn't let it update itself, so install the new `sudoku.ipa` the same way.

The iPhone needs iOS 16.4 or later. The home screen widget is only on Android.

## Make a release

Create a tag. On GitHub, open Releases, choose "Draft a new release", type a new tag such as `v1.0.1` and publish it. Or from a computer:

```sh
git tag v1.0.1
git push origin v1.0.1
```

GitHub then builds `sudoku.apk` and `sudoku.ipa` and adds each to that release when it's ready, which takes about 15 minutes or more. Nothing else starts a build.

Use a tag with three numbers. The app takes its version from the tag, and looks at the repository's latest release to see if there's a newer one. That only works while the repository is public.

## Check it

```sh
npm test
npm run typecheck
npm run lint
```

## Build for the app stores

Builds run on Expo's servers, so you don't need a Mac for iOS. You need an Expo account, plus an Apple Developer account and a Google Play developer account to publish.

```sh
npx eas-cli@latest build --platform all
```

The app's ID on both stores is `com.xellium.sudoku`, set in `app.json`. Change it before the first release if you want another, because it can't change afterwards.

## Where things are

- `src/game`: the stored puzzles and the daily puzzle's medals and streaks. It has no user interface code.
- `src/state`: the rules of play, statistics, settings and saving.
- `src/update`: the check for new versions and the installer.
- `src/widget`: the Android home screen widget.
- `src/components` and `src/app`: the board, controls and screens.

## How the levels work

The puzzles come from the public domain [Sudoku Exchange puzzle bank](https://github.com/grantm/sudoku-exchange-puzzle-bank), which rates each one by the hardest step it takes. The app has 10,000 for each level, spread evenly over the level's ratings, and 10,000 for the ratings above master:

| Level | Rating | Digits at the start | Typical hardest step |
| --- | --- | --- | --- |
| Normal | 1.5 to 2.1 | 30 or more | The only place for a digit in a row or column |
| Hard | 2.2 to 2.8 | 26 or more | The only digit for a cell, and digits locked to a line |
| Expert | 2.9 to 3.5 | 24 or more | Pairs and X-wings |
| Master | 3.6 to 4.2 | 24 or more | Triples, swordfish and XY-wings |
| Custom | 1.5 to 9.3, one rating of your choice | Any | From single digits to long chains that branch |

The bank has very few puzzles for some ratings, such as 2 for 6.1 and 1 for 9.3, so those come back sooner. Custom games set no best time.

## How the statistics work

The statistics go by a puzzle's rating instead of its level, so daily, custom and other games share one scale. The range slider goes from 1.5 to the hardest puzzle you solved, and at least to 4.2. A time with hints counts for the average but not as the best. The hearts are the ones left when the puzzle was solved, from 1 to 3.

Every puzzle solved since 0.6.0 is listed. Earlier versions didn't save them one by one. "Reset statistics" in the settings clears the list too.

Each time a puzzle is used, the app swaps its digits, rows and columns, so it looks new but stays as hard. The daily puzzle goes through a level's 10,000 puzzles day by day, so it takes 27 years for one to come back.

`scripts/pick-puzzles.ts` picks the puzzles. Change the ratings in `src/game/ratings.ts` and run it again to make a level easier or harder.
