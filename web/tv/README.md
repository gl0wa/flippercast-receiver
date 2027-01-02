# FlipperCast TV

Open [index.html](index.html) directly in a modern Chromium browser, or load the same folder from an offline Android WebView. The Cast wrapper embeds `tv/index.html?mode=hybrid` on its own origin. All TV assets are relative. This document loads no CAF, web fonts or remote app content. Its CSP denies connections, remote images and remote media. The outer Cast frame and native player own their separate network policies.

## Five-minute walkthrough

1. Use arrows and Enter or D-pad and OK. Escape, Backspace and Back return to the previous screen. From the first card, go up twice for navigation. Choose Sources for bundled or imported indexes. The source selector cycles enabled catalogues. Back clears filters.
2. On Discover, open Dice Roller. In Cast mode OK opens it immediately. Roll with OK, then press Back for details. Pin to Flipper saves the bundled digest on the connected microSD. In a standalone browser choose Install on TV and confirm the publisher and permissions.
3. In Controller Hub, choose Play Star Chase. Player 1 uses arrows, player 2 uses WASD. Move onto five stars first. The same game consumes player slots from the host or standard browser gamepads. OK restarts after a win. Pair P2 and Forget P2 require confirmation and request a bridge action. Pairing has a 30-second timeout and Back cancels. Pair TV-side controllers through the TV's own settings. The TV remote never occupies a slot.
4. Signal Viewer accepts receive-only aggregate samples. Choose Sample to request a survey. The Wi-Fi chart shows counts by primary channel and the trend shows peak RSSI. An empty reading differs from no reading. After 15 seconds without an update the last reading is stale. Each band retains at most 60 observations in memory until exit. A host must advertise Sub-GHz support or send a valid availability sample before Sub-GHz Monitor can be installed. That first sample is discarded.
5. On Cast, open SD MP3 Player → Browse SD. Hold OK on the Flipper to share titles and playback for this connection. Back or timeout declines until reconnection. Navigate titles, use the on-screen keyboard to filter, press OK on a title to play, or choose + to queue it. Each page contains up to four titles and opaque IDs. No paths leave the launcher. Discovery is limited to 128 tracks, six directory levels and a fixed name pool. Start with a short, low bitrate test file in /ext/000-FlipperCast. A LAN media request can still fail due to receiver network policy or throughput. Desktop file selection stays local to the browser.

Cast uses the matching Flipper and bridge builds for pins and browsing. The Flipper stores up to 64 bundled digests. The receiver verifies the corresponding package bytes again before restoring Installed. An updated package with a different digest requires a new pin. Imported apps use separate origin storage with fresh hardware consent. If storage is unavailable or evicted, keep the exported files to reinstall. No track history or audio is stored by this renderer. TV remote key support varies, so use the Flipper for navigation.

## Updates, recovery and source history

**Installed** shows the name, category and version you have. Open an app's details and choose **Versions & source**. Move left or right and press OK to inspect the installed, saved or offered release. Each record shows the app author and repository, permissions, size and SHA-256. Catalogue records also show the publisher claim, source ID and repository. New installs keep the catalogue name and bundled or imported origin even after removal. Older installs may show only the source ID. A disabled or removed source stops offering updates. You can still open or restore a compatible installed copy.

**Updates** counts newer releases from enabled sources and failed attempts that need attention. Import a replacement index through Sources to discover new versions. The TV does no background fetching. Open an update to review the version change and compatibility, then select **Update** to compare permissions. Cancel is selected first. A successful update saves just the version it replaced.

For **Roll back**, open Installed and select the saved version's rollback button. Confirm the change after checking the permissions. This swaps the two copies. **Restore** switches back to the newer one. Both actions verify the saved file again and work offline. Removing an app deletes both copies.

If a file is missing, the TV requests its exact digest from the host. Send the original package text or import the file through Sources. Open **Updates** to revisit a failure, select **Retry** and confirm again. For a storage error, free space first. For a manifest mismatch, check the index and file with the publisher. A failed operation leaves the active version in place. **Dismiss failure** clears the reminder. The TV keeps up to eight recent failed attempts in memory, one per app and source. Replacing, disabling or removing an index clears pending installs from that index. Reloading clears all attempts.

## Source and package review

Use Sources → Import files for one `catalog.json` plus its local `.fcp.json` files, or receive the index and original package text separately from a paired host. The Android pairing panel opens with a long Select press. Add from phone and Refresh request host assistance. Import an updated index to replace it explicitly. There is no automatic fetch, DNS lookup, QR service or use of URLs in metadata. Up to 12 sources are active in the library. Disabling hides a catalogue. Removing deletes its index and cached files. Neither removes already installed apps.

The SDK validates each document. The receiver checks the exact package bytes against size, SHA-256 and manifest before installing, launching or rolling back. Each install records the source ID, repository claim, publisher, approved manifest, release and bytes. A single storage write replaces the active library only after verification, retaining one previous app version. A failed write leaves the previous library intact. A different source cannot silently replace an installed ID. Changing publisher or repository requires removing the old source first. A changed digest for the same known version is rejected. A rollback is an explicit user action.

Imported publisher and repository fields are claims. Checksums bind bytes to an index and do not authenticate the publisher. Standalone packages receive a separate unverified preview and installation prompt. An object-only submission has no original byte formatting, so send `raw` for catalogue matching. Built-in screenshots are local captures of the receiver with simulated inputs. No arbitrary artwork URL, script or untrusted HTML is loaded.

## Host API v1

The host owns session authentication, sender ownership, disconnect detection and transport framing. Only the same-origin parent (or the window itself when standalone) can use `postMessage`. Native integrations can call `window.FlipperCastTV.receive(data)` directly. Read the current selection with `window.FlipperCastTV.state()`. The standalone event is `window.addEventListener('flippercast', e => …)` with the envelope in `e.detail`. The iframe also posts the envelope to its parent using the exact origin. Send `hello` after attaching a late listener. Reveal and focus a hidden iframe after `ready`.

Examples of input to the TV follow. Use one JSON object per message.

```jsonl
{"v":1,"type":"hello"}
{"v":1,"type":"input","key":"ok"}
{"v":1,"type":"input","key":"left","player":2}
{"v":1,"type":"capabilities","capabilities":{"schemaVersion":"1.0.0","runtime":"1.0.0","sdk":"1.0.0","mode":"local","board":"esp32-s2","permissions":["signal.wifi","player.sd","controller.input"]}}
{"v":1,"type":"signal","band":"wifi","ms":1234,"channels":[[1,3,-58],[6,1,-80]]}
{"v":1,"type":"signal","band":"subghz","frequency":433920000,"rssi":-87}
{"v":1,"type":"pad","player":2,"connected":true,"axes":[0,0,500,0],"buttons":1}
{"v":1,"type":"status","ble":"reconnecting"}
{"v":1,"type":"tracks","tracks":[{"id":"sd","title":"Selected track","artist":"Example","duration":120}]}
{"v":1,"type":"player","id":"sd","playing":true,"position":5,"duration":120}
```

- Input keys are `up down left right ok back play pause playpause next previous`. Default player is 1. When the screen is `game`, send joystick movement as pad events only. Continue to send remote navigation keys separately. Android and the AtomCast adapter use an internal `padFocus` event for directional menu edges. The renderer drops these during gameplay so one sample cannot move two players.
- For `type: "package"` or `type: "catalog"`, provide `raw` containing the original UTF-8 JSON text or a parsed object under the matching `package` or `catalog` field. Raw text wins. The SDK limits are 16 KiB and 256 KiB. No executable content is accepted.
- The default browser profile exposes Wi-Fi, player and controller views. Explicit SDK capabilities must match the running mode and version and override automatic capability detection. An explicit denial wins. A change that revokes a permission closes the active view.
- Wi-Fi rows contain channel 1–14, AP count and strongest RSSI in dBm. Single observations may use `channel`, `count` and `rssi`. Frequency is in Hz. Times shown are local observation arrival times. No SSID, MAC, payload or transmit control is needed.
- Pad slots start at 1. Axes are LX, LY, RX, RY in −1000…1000, positive right and down. Button bits are A/L3, B/R3, LB, RB, X, Y. Send disconnection explicitly or renew input within three seconds. The browser also polls standard gamepads while the hub is open.
- A queue has up to 128 tracks. IDs are opaque strings, never URLs or paths. Playback times are seconds. Send `ended:true` to advance, `error:"stream"` for interruption or an empty queue on removal. Host playback status must match the selected track ID. The host chooses how to implement streaming, buffering and range requests.

Examples of TV output follow.

```jsonl
{"v":1,"type":"ready"}
{"v":1,"type":"state","screen":"discover","appId":"io.github.gl0wa.controller","focus":9,"sourceId":"io.github.gl0wa.official"}
{"v":1,"type":"request","action":"addSource"}
{"v":1,"type":"request","action":"refresh","sourceId":"org.example.store"}
{"v":1,"type":"request","action":"scan","band":"wifi"}
{"v":1,"type":"request","action":"pair","player":2}
{"v":1,"type":"request","action":"player","command":"list"}
{"v":1,"type":"request","action":"player","command":"seek","id":"sd","position":15}
```

Selection state contains the screen (including `updates` and `versions`), nullable app and source IDs, and a zero-based focus index for that screen. Pairing actions are `pair`, `cancel`, `forget`. A missing package requests `action:"package"` with `sourceId`, `appId` and `sha256`. Player commands are `list`, `play`, `pause`, `seek` and `stop`. Requests are advisory. Validate on the host before performing any privileged action. Individual transports may support a subset.

## Rebuild and tests

The runtime is checked in. To rebuild it, use Node 22.12+ and sibling checkouts of flippercast-sdk, flippercast-apps, flippercast-catalog and flippercast-dice at the revisions in [THIRD_PARTY.txt](THIRD_PARTY.txt). Run from the receiver root.

```sh
(cd ../flippercast-sdk && npm ci && npm run build)
node web/tv/sync.mjs
git diff --exit-code -- web/tv/workshop.js web/tv/sdk.js web/tv/snapshot.js web/tv/THIRD_PARTY.txt
(cd web/phone && npm ci && npx playwright install chromium)
npm --prefix web/tv test
```

The test command runs the same suite as `node --test web/tv/*.test.mjs` with the phone's pinned Playwright dependency, a virtual origin and a simulated host. The suite rejects unexpected HTTP requests and exercises update consent, source conflicts, rollback, quota failures, retries and hybrid memory isolation. Set `BROWSER_CHANNEL=chrome` for installed Chrome, `TV_TEST_MP3=1` for a disposable FFmpeg test tone and cover, and `TV_CAPTURE=1` to refresh the five example screenshots. Browser tests do not establish WAN isolation or hardware compatibility.
