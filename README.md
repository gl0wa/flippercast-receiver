# FlipperCast receiver

[Core](https://github.com/gl0wa/flippercast) · [SDK](https://github.com/gl0wa/flippercast-sdk) · [Apps](https://github.com/gl0wa/flippercast-apps) · [Catalogue](https://github.com/gl0wa/flippercast-catalog) · [Independent Dice](https://github.com/gl0wa/flippercast-dice)

**Development preview.** The same declarative renderer runs in a local Android TV application and an experimental registered Cast frame. No operator service, tracking code or remote package execution. Use only a trusted LAN. [Test evidence and limitations](https://github.com/gl0wa/flippercast/blob/main/docs/results.md).

## Start on a Chromecast

For registered development devices, use **Hybrid Cast**. Your TV needs Chromecast support and internet access for startup. No APK, TV developer settings or phone pairing is required.

1. Open **FlipperCast → Connect to TV** on a provisioned Flipper and select the TV. Keep that launcher open. Use the Flipper arrows, OK and Back.
2. Select a bundled card and press OK. All 21 views ship in the receiver, including 16 [Workshop activities](https://github.com/gl0wa/flippercast-apps/tree/main/workshop). Hardware data depends on the connected board and any required consent.
3. Press Back for details and choose **Pin to Flipper**. Wait for the microSD confirmation. Reconnect and check **Installed**.
4. For music, open **SD MP3 Player → Browse SD** and hold OK on the Flipper when prompted. Search with the on-screen letters and select a title. See [limits and privacy](web/tv/README.md).

## Try it in a browser

* [TV demo](https://gl0wa.github.io/flippercast-receiver/tv/) opens the catalogue. Choose Controller Hub, install in this browser, confirm, open and select Play Star Chase. Use arrows for P1 and WASD for P2. Try Dice Roller for a one-button app.
* [Standalone Studio](https://gl0wa.github.io/flippercast-receiver/studio/) starts with Pocket Dice. Change Sides to 12, choose Validate package, then Simulate and OK. Save your package and catalogue before closing. The standalone page omits pairing and device actions.

These demos load from GitHub Pages. The standalone editor includes the SDK and styles in one document and blocks network connections. The submission guide opens GitHub only on request. To create your own offline copy from this checkout, run `npm ci --ignore-scripts --prefix web/phone` and `node web/phone/standalone.mjs Studio.html`. Open the resulting file directly in Chrome. For LAN pairing use the app below.

## Optional offline TV and phone

Build or sideload the [Android TV APK](android/README.md) from [public CI](https://github.com/gl0wa/flippercast-receiver/actions/workflows/android.yml). Start FlipperCast and open the [TV catalogue](web/tv/README.md). Long-press Select or press Menu to pair a [phone](web/phone/README.md). Compare the ticket prefix and confirm on TV. The local HTTP server is unencrypted. Pair only on a trusted isolated network. No Google account, CAF or vendor server is part of the local protocol. The TV OS and WebView are separate vendor dependencies. No silent fallback.

The TV library, launcher SD and phone library have separate lifetimes. Keep exported packages for recovery. The [LAN protocol](android/API.md) describes session expiry and revocation. Test cold startup with the network gateway disconnected following the [isolation recipe](android/README.md#isolated-lan-test-recipe).

## Hybrid registration for development

1. Open the [Google Cast SDK Developer Console](https://cast.google.com/publish/). Add a **Custom Web Receiver** named FlipperCast Dev. Use **https://gl0wa.github.io/flippercast-receiver/** including the trailing slash. Leave audio-only support off. Disable guest mode if offered. Save as unpublished. Use a separate registration for a fork, with its own HTTPS Pages origin.
2. In Devices add each test device privately. Android TV uses the Cast software serial, which can differ from the hardware label. Follow [Google's instructions](https://developers.google.com/cast/docs/registration) to find it. Wait at least 15 minutes until Ready for Testing, then disconnect and reconnect power. A successful Pages request only verifies hosting.
3. Provision the [ESP bridge](https://github.com/gl0wa/flippercast/tree/main/esp) with the development ID locally. No App ID is embedded in the frame. Use a distinct ID for an approved public receiver. Keep credentials, serials and test configuration out of Git.
4. On an idle test TV select the display explicitly. Check launch, custom ready reply, focus feedback, Select, Back, media controls, disconnect and resume. Record D-pad and media events separately. Try interrupting a transfer and then restarting. Decline any unexpected replacement. For NOT_FOUND check registration, device identity, propagation and restart before retrying.
5. The Cast session is ephemeral. Use Flipper input when D-pad events do not arrive. The 4 KiB per-message bound is an application limit. Packages arrive in 300-byte chunks. Verify actual delivery on each device. LAN MP3 is experimental and may be rejected by mixed-content or local-network policy. No relay is available.

**Publication gate.** Review [Cast SDK terms §§3.1–3.5](https://developers.google.com/cast/docs/terms) and the [design checklist](https://developers.google.com/cast/docs/design_checklist). Sections 3.4.1 and 3.4.2 restrict third-party launch and non-SDK senders. A constrained data format alone does not establish approval. Obtain Google's determination before operating a shared public receiver. The development frame has no public availability claim. Hybrid uses CAF playback controls and the platform idle timeout. Cast pins are digest records on the Flipper. Explicit imports may use browser storage on that TV. Playback state and SD titles are transient. The standalone Android build does not use CAF.

## Network and trust

* Hybrid loads the static frame and bundled resources from GitHub Pages and the CAF v3 library from www.gstatic.com. Google Cast registration, device discovery services, SDK internals, media handling and platform traffic are controlled by Google. Google and GitHub can receive network metadata and log requests. Local mDNS, Cast TLS and explicitly selected LAN streams stay on the LAN by design. A self-signed leaf pin expires when the receiver rotates its certificate.
* Local mode serves TV, pairing and phone assets directly. File import needs no external host. Explicit web import on a connected network and GitHub submission links contact the selected hosts. Keep web import off in isolation. No package metadata, source link or artwork triggers a remote fetch.
* Sender IDs route a Cast session and do not authenticate a person. The first accepted sender owns input until disconnect. Validate package provenance separately. Avoid deploying sibling untrusted pages on the same origin.

## Build and fork

Use Node 22.12+ and the pinned phone lockfile. Run the following in a clean checkout.

```sh
(cd web/phone && npm ci --ignore-scripts && npx playwright install chromium)
node tests/verify.mjs
```

[Feature acceptance guide](tests/README.md) · Add a user interaction and an observable result for each requested change. Every bundled app must have a passing interaction test. Pages checks the staged receiver before deployment.

Pull requests run this same suite with the GitHub-hosted Chrome version recorded in the job log. To reproduce that path with an installed Chrome, set `BROWSER_CHANNEL=chrome` on the test command. Deployments and runners without Chrome use Playwright’s pinned Chromium headless shell.

See the TV and phone guides to regenerate checked-in bundles from pinned sibling sources. Enable GitHub Pages with GitHub Actions as the source on the fork. The [Pages workflow](.github/workflows/pages.yml) publishes the hybrid entry point, TV assets and standalone Studio. [Android builds](.github/workflows/android.yml) have their own APK asset checks. Code is MIT unless noted. Third-party notices ship with each build. Google CAF, Android System WebView and TV firmware are vendor components.

## Inspect what runs

[frame.mjs](https://gl0wa.github.io/flippercast-receiver/frame.mjs) loads Google CAF and routes playback. [channel.mjs](https://gl0wa.github.io/flippercast-receiver/channel.mjs) checks sender ownership and message boundaries. [tv.js](web/tv/tv.js) handles consent and catalogue state. The offline app serves [phone.js](web/phone/phone.js) locally.

Ship project JavaScript without obfuscation, identifier mangling or minification. Pages copies the checked-in files directly. HTTP compression is fine because decoding restores the original text. The generated SDK contains verbose schema checks. Start with [the SDK source](https://github.com/gl0wa/flippercast-sdk/blob/main/src/sdk.js) and see the exact inputs in [TV notices](web/tv/THIRD_PARTY.txt) and [phone notices](web/phone/THIRD_PARTY.txt). Google's hosted CAF is outside this build. Readability alone does not guarantee integrity. For a particular deployment compare the decoded bytes with the commit shown in the successful Pages run.
