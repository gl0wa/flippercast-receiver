# FlipperCast phone companion

Use a trusted, isolated Wi-Fi network. The Android receiver serves these static files and the local [session API](../../android/API.md). No account, phone installation or internet connection is needed. LAN HTTP is unencrypted. Anyone able to intercept or change traffic could read the session or change the page.

## Pair and install

1. Open FlipperCast on Android TV. Hold Select or press Menu. Scan the TV QR with the phone's camera, or open the numeric HTTP address on TV and enter its six digits within two minutes. Compare the ticket prefix and press OK on TV within one minute. Back rejects the request.
2. On **Remote**, try the direction buttons, OK, Back and playback controls. The paired page shows the TV's reported screen, app, source and focus position. Select **Revoke** to disconnect. **Forget** clears the phone only. Left on the TV pairing panel revokes all phones. A session expires after an hour or when the TV app closes. Reopen the panel for a new code. Lost Wi-Fi triggers state retries without replaying commands.
3. In **Catalogues**, review a bundled source or tap **+ Add**. Paste catalogue JSON or a URL, import a QR screenshot or photo, or select an index with its original package files from local storage or SD. The QR reader runs locally, including on insecure HTTP where browsers can block live camera access. Check the decoded address before pressing Preview.
4. Check publisher, repository, permissions, ID, version, sizes and digests before approving. The compatibility check uses an example local TV with runtime and SDK 1.1.0 and an ESP32-S2 bridge. The TV enforces actual capabilities and consent. The index hash verifies bytes against this index and cannot authenticate the publisher.
5. Approve on the phone and confirm on the TV. If unpaired, pair and use **Send catalogue to TV** later. Choose **Verify & send to TV** on an app. Choose **Install on TV**, review and confirm, then open the installed version. A queued response only acknowledges transport. This installs on the TV. To install on a Flipper instead, follow the separate SD steps below.

Approved indexes and verified files use localStorage at this receiver's origin. Disable, enable and remove affect this phone. Use TV Sources to manage its copy. Refresh asks for a new index and approval. The previous index and any cached packages remain available for explicit rollback. Recheck changes to identity, permissions and versions. Changed releases under the same version and app conflicts across saved sources are rejected. If storage is full, remove an unused source or free site storage before retrying. Clearing site data removes local copies.

## Add Workshop

The phone bundles Official and Dice. To add the 16 Workshop activities, open **Catalogues → + Add**, paste `https://gl0wa.github.io/flippercast-apps/workshop/catalog.json`, check **Allow web import for this request** and choose **Preview catalogue**. After approval, choose **Download & verify** for each package you want. For offline import, select `catalog.json` and the original `.fcp.json` files together under **Offline index and package files**.

Open a Workshop package in **Studio → New or import** to edit details and artwork, validate and export. The activity and its runtime requirements are fixed. Workshop runs on the TV. Use **Preview on TV** from the paired phone or export from standalone Studio and import on a compatible receiver.

## Back up and restore this phone

1. Open **Catalogues → Backup & restore**. Select the approved catalogues to save, including any disabled ones you want. Check **Current Studio draft** to include the open project. It must pass package validation. Choose **Save backup** and keep the unencrypted JSON file private. You can save the draft alone.
2. On the destination phone, open the same panel and choose the file under **Phone backup**. Choose **Review backup**. Compare each publisher, repository, app ID, version, permissions and digest with a trusted source. Anyone can create a matching checksum. Close the sheet to cancel.
3. Check each source you trust. If the file contains a draft, save any current edits first and confirm replacement. **Apply restore** adds the catalogues on this phone and opens the draft for editing in **Studio**. The draft stays in memory until reload. Nothing is sent to a TV or Flipper.

The backup includes current indexes, enabled flags and verified cached package text. Public repository references and content you put in the project travel with it. Download addresses, previous versions, bundled status, pairing codes, tickets, sessions and device state are excluded. Backup and restore make no network requests. Import the original address separately to reconnect an offline catalogue to its download host.

An identical saved index keeps its local settings, history and existing files and gains any verified files from the backup. A different index with the same ID, an app shared by different sources, or a conflict with a bundled publisher or repository blocks the restore. Resolve conflicts separately or export a smaller selection. The phone prepares the changes before saving all catalogue data in one storage write. If verification or saving fails, the current catalogues and draft stay intact. Free space and retry, or reload after saving edits if another tab changed the library.

### Backup format and limits

Version `flippercast.phone.1` uses compact UTF-8 JSON with fields `crc32`, `format`, `sources` and `draft`, in that order. CRC-32 covers the compact object without the first field and detects accidental corruption. Each source contains `catalog` (index JSON text), `enabled` (boolean) and `files` (SHA-256 to exact UTF-8 package text). The draft is package JSON text or null. Keep the file as downloaded. Reformatting it can invalidate it.

Each file allows up to 2 MiB, 16 catalogues, 128 releases total and one draft. SDK limits still apply, including 256 KiB and 64 releases per index and 16 KiB per package or draft. The phone checks schemas, package sizes, SHA-256 digests and manifest matches on export and import. Index-only entries remain available without downloading anything.

## Send to Flipper SD

1. Pair the phone and the ESP bridge with the same local Android TV receiver. Keep the receiver open. Use trusted devices and only one paired bridge during the transfer. The receiver offers the package to the first eligible bridge that polls.
2. In an enabled catalogue choose the local package file, use a cached copy, or explicitly **Download & verify** from its selected host. Downloading only caches verified bytes. For a Studio project first **Validate package**. Neither path sends an SD offer automatically.
3. Choose **Send to Flipper SD**. Check the author, publisher or draft, repository, version, permissions, size and digest. **Confirm SD offer** shares the exact package through the TV for up to two minutes. There is one pending offer per receiver. No SD write is authorized by the phone.
4. Choose **Receive** on the Flipper. Compare the package information, review the permissions and approve installation on the device. Watch the dialog or **Remote** for the paired session's result. Closing the dialog leaves the offer active. An acknowledgement of the offer only means it is pending.
5. If another transfer is pending, finish it or wait for expiry. For a failure or a missing result, check the device, SD space, bridge pairing and receiver connection before offering again. Revoke the sending session to withdraw an active offer. This cannot undo a write already completed on the Flipper. The independent TV, export and USB paths remain available.

The phone posts `{"v":1,"type":"sd_offer","raw":"<package text>"}` to the authenticated `/api/message` endpoint. The payload is at most 16,384 UTF-8 bytes before JSON escaping. Only the sender's authenticated `/api/state` response supplies `sdStatus` (pending, installed, rejected or failed). Window messages cannot confirm an installation. The bridge and Flipper handle fetches, verification and the final device decision. The phone never requests SD chunks or posts install results.

## Author a small app

1. Open **Studio**. Start with Pocket Dice, select another template, or open a package via **New or import**. Edit the name, description, reverse-DNS ID, repository, author, licence, version and content. Use a unique ID and a repository you own. Set sides to 12, for example. Artwork is an inline glyph and colour. Import either through a manifest or as part of a package.
2. Validate and simulate. The phone simulator uses sample data for signal, controller and player views. **Preview on TV** sends a private draft over this session. Choose **Allow preview** on TV or use **Details** to install it. The draft stays in page memory until reload.
3. Save the package, catalogue, manifest and release. Keep the package beside the index without modifying its bytes. Reimport the pair through Catalogues for an offline test. Increment the version and regenerate the release for each edit.
4. To contribute, use **Submission guide**. Copy the issue draft, supply your public source commit and test results, then explicitly open GitHub and submit. A GitHub account and maintainer review are required for inclusion. No token, automatic upload or GitHub request is built into the editor. Independent catalogues require no central approval.

## Interfaces and network

The phone uses same-origin JSON POST, no cookies. It clears the QR fragment and keeps credentials in sessionStorage for the tab, with memory-only fallback. While visible and paired it reads `/api/state` every 1.5 seconds and accepts only same-origin parent state messages. Controls and drafts use the documented input and package object envelopes. Catalogue transfers send the index object. For verified releases, `{"v":1,"type":"package","raw":"<exact original UTF-8 text>"}` preserves whitespace across Android and TV verification. No package code executes.

All application assets, including both snapshots, the SDK and the QR decoder, are local. Local URL imports require private RFC 1918 IPv4 addresses. Cross-origin servers must allow anonymous CORS GET. The browser may also restrict local network requests or mixed content. Use file import in that case. No proxies, redirects, automatic downloads or metadata URL traversal. **Allow web import** explicitly permits a public HTTPS index request. A separate download button contacts that source for a package. Selected hosts and GitHub can log visits. Local use does not require either. Avoid embedding secrets in URLs or packages.

## Reproduction and tests

The runtime is checked in. Android serves the directory at its root with JavaScript module MIME types. Opening index.html directly via file URLs is unsupported. For a build from source use Node 24, sibling checkouts of flippercast-sdk, flippercast-catalog, flippercast-apps and flippercast-dice at the Git revisions in [THIRD_PARTY.txt](THIRD_PARTY.txt), and run from this directory.

```sh
(cd ../../../flippercast-sdk && npm ci --ignore-scripts && npm run build)
npm ci --ignore-scripts
npm run bundle
npx playwright install chromium
npm test
```

With a local Chrome installation use `BROWSER_CHANNEL=chrome npm test` instead of installing Chromium. The browser harness routes all requests in memory, loads the real sibling TV renderer and simulates Android pairing, messages and expiry. It checks a 448 × 998 mobile viewport and smaller and wider layouts, permissions, QR decoding, explicit network access, exact package exports, corruption rejection, private preview, TV installation, launch and remote input. The suite also checks SD permission review, cancellation before sending, exact Unicode bytes, 400/409 errors, all four simulated transfer states and sender-session cleanup. CI can run the same suite with `npm ci --ignore-scripts && npx playwright install --with-deps chromium && npm test` from this directory. Backup tests exercise local downloads and file selection, consent, corruption and size limits, conflict handling, stale storage, quota failure, exact package recovery and draft editing with all requests intercepted. Browser tests do not establish physical Pixel or Android TV support, camera behavior, LAN reliability or network-boundary isolation.
