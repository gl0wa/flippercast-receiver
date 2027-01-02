# FlipperCast Studio

Open [Studio](https://gl0wa.github.io/flippercast-receiver/studio/) on a phone or computer. The published editor works without pairing, an account or a TV app. On a Chromecast, use the Flipper as the remote.

1. Choose a template or open an existing package. For a first project try Pocket Dice, change its name and set Sides to 12.
2. Choose a unique reverse-DNS ID. Edit the author, version, licence and source. Validate the package and try the simulator. Hardware views use examples.
3. Save the package, manifest, release and catalogue. Keep package bytes unchanged beside the index. Use a new version after editing.
4. To try your package on Cast, copy it to the Flipper microSD, use **Install from SD** and send it from **Installed apps**. Review the TV prompt with the Flipper. Studio cannot send directly to a Chromecast.
5. Publishing is optional. Review the generated files before opening the GitHub submission guide. Contributing to the official catalogue requires a GitHub account and maintainer review. Independent hosts need no central approval.

For a single-file editor run `npm ci --ignore-scripts` followed by `node standalone.mjs Studio.html` here. Save a copy before going offline. Cast startup itself requires internet access.

## Development

Pages ships the [standalone editor](standalone.mjs). The other phone interface and mock session tests in this directory are for browser simulation only. They are excluded from the deployed site. The retired TV host is available in [project history](https://github.com/gl0wa/flippercast-receiver/tree/7703a6689b0c5bead6256c3ecb94fa8d1e34db27/android).

For a build from source use Node 24, sibling checkouts of flippercast-sdk, flippercast-catalog, flippercast-apps and flippercast-dice at the Git revisions in [THIRD_PARTY.txt](THIRD_PARTY.txt), and run from this directory.

```sh
(cd ../../../flippercast-sdk && npm ci --ignore-scripts && npm run build)
npm ci --ignore-scripts
npm run bundle
npx playwright install chromium
npm test
```

With a local Chrome installation use `BROWSER_CHANNEL=chrome npm test` instead of installing Chromium. The browser harness routes all requests in memory, loads the real sibling TV renderer and simulates legacy pairing, messages and expiry. It checks a 448 × 998 mobile viewport and smaller and wider layouts, permissions, QR decoding, explicit network access, exact package exports, corruption rejection, private preview, TV installation, launch and remote input. The suite also checks SD permission review, cancellation before sending, exact Unicode bytes, 400/409 errors, all four simulated transfer states and sender-session cleanup. CI can run the same suite with `npm ci --ignore-scripts && npx playwright install --with-deps chromium && npm test` from this directory. Backup tests exercise local downloads and file selection, consent, corruption and size limits, conflict handling, stale storage, quota failure, exact package recovery and draft editing with all requests intercepted. Browser tests do not establish physical Pixel or Android TV support, camera behavior, LAN reliability or network-boundary isolation.
