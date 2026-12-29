This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## About this project

This is a learning project for an experienced web frontend developer. Work through it phase by phase.

- `docs/00-lo-trinh.md` is the roadmap and tracks which phase is done. Implement one phase at a time, only when asked.
- Each phase ships with a lesson in `docs/`, in the format of `docs/01-nen-tang.md`: what was built, reading order, concepts compared with web, pitfalls, exercises.
- Each lesson also has a solutions file, such as `docs/01-loi-giai.md`. Run the solutions before publishing them.
- The learner runs the app locally in Expo Go for SDK 58. Only add native modules that Expo Go bundles, and do not add `expo-dev-client` to `main`: it makes `npx expo start` stop opening Expo Go.
- `MIGRATIONS` in `src/db/database.ts` is append-only: the learner's phone already holds a database, so never edit an existing entry.
- Read and write shared values with `.get()` / `.set()`, not `.value`: Reanimated recommends it when React Compiler is on, and ESLint does not flag it.
- Swipe to delete is off on web. To test it in a browser, lift the `Platform.OS === 'web'` check in `src/components/transaction-row.tsx` in a copy and send touch events, not mouse events.
- App lock and reminders are off on web. To test them in a browser, use a copy, alias `expo-notifications` and `expo-local-authentication` to stubs in Metro's `resolveRequest`, and lift the web checks.
- Open the SQLite databases one after another, never with `Promise.all`: on web, expo-sqlite mixes up connections opened at the same time.
- Every write to the transactions database goes through `inOrder()` in `src/db/database.ts` (the store does this). Never nest `inOrder` calls: they deadlock.
- Every local change to a transaction must set `pending = 1` and bump `updated_at` with `max(now, updated_at + 1)`. Delete by setting `deleted = 1`; keep the row, because undo needs its `updated_at`.
- The server lives in `src/app/api/*+api.ts` and `src/server/`, and stores its data in `.data/`. Import `src/server` only from `+api.ts` files. Every SQL statement there filters by the `user_id` of the session, never by one from the request body.
- Keep `asyncRoutes: false` in `app.json`: with route splitting on, the web build cannot open a screen for the first time while offline.
- To test sync, use two Playwright browser contexts as two devices, against `expo export -p web` served by `expo serve`. Use `context.setOffline(true)` for airplane mode, and make test emails unique across processes.
- Run `npm test` before finishing. Tests live in `src/test/`; fakes for native modules live in `__mocks__/`. Keep the Reanimated `resolver` in `jest.config.js`: without it, screens fail to load and tests can pass for the wrong reason.
- After writing a test, break the code it covers and check that the test fails.
- `expo-updates` is installed but off until the learner runs `eas update:configure`. Keep `main` working without an EAS project, and guard update calls with `!__DEV__`: Expo Go rejects them.
- A release build has no server address until `origin` is set on the `expo-router` plugin. Check `hasServer` before showing anything that needs the server.
- Store only the file name of a receipt photo in the database. The app's path on iOS changes after an update.
- UI text, docs and code comments are in Vietnamese. Identifiers are in English.
- Comments explain why, and how React Native differs from web. They do not restate the code.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo SDK, Expo Services, or React Native API:

1. Run `npx @expo/agent-cli docs:search <query>`.
2. If the CLI can't find docs for this SDK, use the major version of `expo` in `package.json` to fetch `https://docs.expo.dev/versions/v<major>.0.0/`.
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Expo Services

- Use Expo Build (`eas build`, formerly EAS Build) to build and sign the app in the cloud without local Xcode or Android Studio.
- Use Expo Submit (`eas submit`, formerly EAS Submit) to submit builds to the app stores.
- Use Expo Update (`eas update`, formerly EAS Update) to ship over-the-air updates.

Run EAS CLI as `bunx eas-cli <command>` in Bun projects or `npx eas-cli@latest <command>` otherwise. Use that form wherever the docs show `eas <command>`.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library, run `npx @expo/agent-cli status` to learn whether the app is compatible with Expo Go or needs a development build.
- Install packages with `npx @expo/agent-cli install <package>`, never with npm, yarn, pnpm, or bun add. It resolves SDK-compatible versions.
- Before you declare a task done, run `npx @expo/agent-cli typecheck` and `npx @expo/agent-cli lint`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies.

<!-- BEGIN EXPO AGENT CLI MANAGED BLOCK -->
<!-- Generated by `npx @expo/agent-cli agents:setup`. Everything inside the markers is overwritten on the next run. -->

## Commands

For the operations listed below, use `@expo/agent-cli` in place of the equivalent commands elsewhere in this file or in loaded skills. Use `bunx` instead of `npx` when `bun.lock` is present.

- `npx @expo/agent-cli status` — the SDK version, the native directories, whether Expo Go can run the app, and suggested next steps
- `npx @expo/agent-cli install <pkg>` — install a package at the version this SDK wants, and report what it changes natively. `install --fix` repairs incompatible versions.
- `npx @expo/agent-cli dev --ios` (or `--android` or `--web`) — get the app onto a device: it prints the plan, then runs it, and builds only when the project needs a build. Add `--plan` to print the steps without running them.
- If Metro is running when you add a platform-specific file (such as `*.web.ts`) or add, edit, or remove Metro config, run `npx @expo/agent-cli dev:stop` and repeat the original dev or start command before checking the app.
- `npx @expo/agent-cli smoke --ios` (or `--android`) — the gate before you are done: the dev server bundles, the app is up, and nothing threw. It also saves a screenshot of the app and prints its path; open it to check what the screen shows.

For everything else, run `npx @expo/agent-cli help workflow`: the other commands in order, the exit codes, and the `--json` contract. `npx @expo/agent-cli help <command>` gives the options and examples of one command.

## Expo docs

- `npx @expo/agent-cli docs:search <query>` detects the project’s SDK, downloads missing docs, and returns ranked matches with local file paths and line numbers.
- `npx @expo/agent-cli docs:sync` downloads or refreshes the docs without a search.

Both commands print the docs root and the selected SDK’s API reference directory. Skip other SDKs under `versions/`. Prefer local files over web requests. For `https://docs.expo.dev/<path>.md`, open `<path>.md` under the docs root.

## Devices

Each worktree gets its own device: `dev` and `smoke` create or reuse a simulator or emulator bound to this worktree, and `navigate` and the `runtime:*` commands use that device. Agents in parallel worktrees do not share one.
Run `npx @expo/agent-cli dev --ios` (or `--android`) before `navigate`, `runtime:reload` or `runtime:stop`, or they refuse with `NO_BOUND_DEVICE` and name the command. Never boot, shut down or delete a simulator named `agent-cli …` yourself, and never kill an emulator instance started with `-read-only`; it may be bound to another worktree.

## Expo skills

For work on Expo apps or Expo Services, start with the `expo-overview` skill. If unavailable, ask the user whether to run `npx @expo/agent-cli agents:setup` to install Expo skills for their user account. Then read any relevant package skills listed below.

<!-- BEGIN EXPO PACKAGE SKILLS -->

## Package skills

No package skills are available.

Run `npx @expo/agent-cli skills:sync` after changing dependencies to refresh this index. Run `npx @expo/agent-cli skills:list` to see available package skills.

<!-- END EXPO PACKAGE SKILLS -->

Commands end with a `Suggested next:` section — suggested follow-up commands, not required steps. Run one only when it serves your current goal.

## Feedback

If an Expo tool, skill, or doc leaves you guessing, forces a workaround, or gives incorrect guidance, offer to send feedback with `npx @expo/agent-cli feedback`.

Never include secrets or personal data. Show the user the message and get their consent before sending. If they decline, do not ask again this session.

<!-- END EXPO AGENT CLI MANAGED BLOCK -->
