# Checking a requested feature

Run `node tests/verify.mjs` from the receiver root after the [browser setup](../README.md#build-and-fork). Use `BROWSER_CHANNEL=chrome node tests/verify.mjs` with installed Chrome. It builds a temporary Pages directory, discovers every `*.test.mjs` under `tests`, `web` and `workshop`, runs the suite and checks app coverage. No live TV, LAN server, credentials or uploads are needed.

## Before calling a feature done

1. Turn the request into an observable outcome. For example, when a user pauses an SD track on the Flipper, the player should receive one pause and the TV should offer Play.
2. Add a test for that outcome. Use the actual control path, check the selected item or device command, then assert the result on screen. For a bug fix, reproduce the failure on the old version. Opening a page alone is insufficient.
3. Exercise the relevant boundary. Examples include a permission denial, a delayed response from an old session, a failed download or a restart. Check that the user can recover and private data stays private.
4. Run the full command. Report separately what was verified on real hardware. A passing browser test cannot establish physical button mapping, Bluetooth compatibility, audio quality or network isolation.

## Where to add tests

| Change | Starting point |
| --- | --- |
| Cast protocol, playback or reconnect | [Staged receiver journeys](cast-session.test.mjs). Use `connect(t)`, `press`, `request` and `send`. Wait for the observable result. |
| App behavior | [Core and Dice](../web/tv/core-actions.test.mjs), [games](../web/tv/play-actions.test.mjs) or [utilities](../web/tv/utility-actions.test.mjs). Verify a useful result, Back and focus restoration. |
| Phone, catalogue or Studio | [Phone](../web/phone/phone.test.mjs), [offline import](offline.test.mjs) or [Studio](studio.test.mjs). Exercise a clean browser profile and explicit consent. |
| Logic and edge cases | Add focused tests near the implementation, then cover the user path above. |

Each bundled app needs a passing test whose name starts with `[app:FULL_MANIFEST_ID]`. The Workshop action tables generate these names. Test the actual app identified by that ID. CI compares completed test events with the staged catalogue. Missing or stale IDs, failed tests, skips and TODOs fail verification. Tests of other features need no app tag. Reviewers still need to check that the assertions cover the requested behavior.

## What runs before publishing

The Pages workflow calls `node tests/verify.mjs public` with a fresh output directory and uploads that same directory only on success. The Cast tests route static requests to the staged files, substitute the external Google Cast framework and simulate the board. Messages go through the real frame, channel and TV iframe. The harness rejects unexpected network destinations. Never use private device data in fixtures.

For a quick check during development run `node --test tests/cast-session.test.mjs`. For a sensitivity check in a disposable copy, disable the pause call in `web/frame.mjs` and verify the playback test fails. Restore the code and rerun the full suite.
