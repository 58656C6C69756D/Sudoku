# Sudoku

A sudoku app for Android and iOS, built with Expo and React Native from one codebase.

- Four levels, with unlimited puzzles made on the phone. It works offline.
- Every puzzle has one solution and can be solved without guessing.
- A daily puzzle with medals, streaks and a calendar.
- Notes, undo, mistake marking, a timer you can pause, and best times.
- Your game is saved as you play. Light and dark themes follow the phone.

## The daily puzzle

Everyone gets the same puzzle on the same day. It gets harder through the week, from easy on Sunday to expert on Saturday. You have one try, until midnight.

| Medal | Result |
| --- | --- |
| Gold burst | Solved with no mistakes |
| Silver hexagon | Solved with 1 mistake |
| Bronze disc | Solved with 2 or 3 mistakes |
| Broken disc | A fourth mistake, or started and not finished that day |

Days you never started have no medal. A streak counts days solved in a row, whichever medal you got.

## Run it

You need Node.js 22 or later.

```sh
npm install
npm start
```

Install Expo Go on your phone and scan the QR code that appears. The phone and computer have to be on the same network.

## Install it on Android

Open the repository's Releases page on your phone, download `sudoku.apk` from the latest release and open it. Android asks you to allow installs from your browser the first time.

To build a new version, create a tag. On GitHub, open Releases, choose "Draft a new release", type a new tag such as `v1.0.1` and publish it. Or from a computer:

```sh
git tag v1.0.1
git push origin v1.0.1
```

GitHub then builds `sudoku.apk`, which takes about 15 minutes or more, and adds it to that release. Nothing else starts a build. Installing it over the old one keeps your games and best times. It's signed with a shared test key, so it can't go on Google Play.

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

- `src/game`: the puzzle generator, the solver and the daily puzzle's medals and streaks. It has no user interface code.
- `src/state`: the rules of play, statistics, settings and saving.
- `src/components` and `src/app`: the board, controls and screens.

The levels are set by the solving techniques a puzzle needs, in `RULES` in `src/game/generator.ts`.
