# FlipperCast for Android TV

Experimental offline receiver for Android TV API 26+ with an installed,
modern Android System WebView. No hardware support claim. Package ID
`org.flippercast.tv`. The app opens the shared TV catalogue in local mode
and never switches to Cast. No Play Services, Google CAF or account required.

## Build and verification

From this directory use JDK 21, Android SDK platform 36, Build Tools 36.0.0
and ANDROID_HOME pointing to your SDK. The first build downloads public
build dependencies. The committed wrapper verifies Gradle 9.9.3. AGP is
9.5.3 and the Gradle graph is locked. Java and Android SDK versions for
CI are pinned in the [workflow](../.github/workflows/android.yml).

```sh
./gradlew clean testDebugUnitTest lintDebug assembleDebug
python3 verify-apk.py
"$ANDROID_HOME/build-tools/36.0.0/apksigner" verify --verbose build/outputs/apk/debug/*.apk
```

Add `--offline` to Gradle after priming the cache. CI publishes the debug APK,
SHA-256, source commit, tool versions, dependency lock and licence files.
Each clean CI runner signs with an ephemeral debug key. Upgrades signed with
a different key require uninstalling the previous build, removing its local
library. Export original files first. No release signing key is stored here.

## Isolated LAN test recipe

1. Put the TV and phone on the same isolated Wi-Fi or Ethernet LAN with
   private IPv4 addresses, client-to-client access and no WAN route.
   Block external DNS and IPv6 egress as well. Use a boundary capture and
   compare the TV's idle OS baseline with cold start and active use. Keep
   captures private. This procedure has not yet been verified on hardware.
2. Sideload the verified APK. Open FlipperCast in the TV launcher. Navigate
   with the D-pad, Select and Back. Media keys control playback. Connect a
   gamepad in TV settings. The receiver maps stick and hat navigation,
   A/B, shoulders and two controller slots. The first native pad takes P2
   so the remote or Flipper can play as P1. Use Sources to load local JSON
   through the system file picker where available, or send from the phone.
3. Hold Select for 750 ms or press Menu or gamepad Start. Scan or type
   the displayed URL and code. Check the six-character match on both
   screens and approve on TV. Back denies, Left on the code screen revokes
   all. Leaving the activity, changing LANs or restarting closes sessions.
   See [API.md](API.md) for the trust boundary and ESP protocol.
4. Use the bundled snapshots or local file imports offline. Explicit remote
   downloads on the phone require connectivity on that phone. Browser
   camera access may be unavailable on HTTP. Use the system QR scanner
   or type a code. Do not expose port 8787 outside the trusted LAN.

## Local discovery during pairing

After the private IPv4 listener binds, the resumed activity asks Android
NsdManager to advertise [the pairing endpoint](API.md) over local mDNS
only while the code is displayed. The app requests withdrawal on hide,
pause, expiry, ticket comparison, listener loss or LAN change. Audio
prompts never advertise. The existing one-second refresh checks the LAN,
listener and code. Android callbacks and peer caches can lag behind.
Paired clients can keep using HTTP after discovery stops.

On API 33+ the request targets the selected Wi-Fi or Ethernet network.
Earlier versions lack network selection, so the app skips discovery if
Android reports multiple networks. If registration fails or multicast is
blocked, scan the QR or enter the displayed address and code. Reopening
the panel makes a fresh registration attempt.

For a future isolated LAN check, browse `_flippercast._tcp` before, during
and after pairing. Check port 8787, the generic name and absence of app
TXT data. Try closing and reopening quickly, switching networks and
backgrounding the app. Check the numeric fallback with multicast blocked.
The JVM tests simulate registration callbacks. Actual mDNS behavior on
Android TV remains unverified.

## Transfer a package to Flipper microSD

Pair the phone and the FlipperCast ESP bridge separately. Compare the
displayed ticket on each device. In the phone companion, inspect the
publisher, permissions and hash, then confirm the SD offer. Within two
minutes choose **Receive** on the Flipper and review the package there
before approving installation. Check the phone for the device's result.
A TV installation and a Flipper microSD installation are separate actions.

The [SD protocol](API.md#phone-to-flipper-microsd) uses the same local
HTTP server. The CI unit tests include a loopback transfer of an actual
bundled package with a simulated ESP and installation report, plus tests
of exact byte boundaries, expiry, invalid requests and revocation. They
do not exercise UART, hardware or physical card writes.

## Network and platform boundaries

The APK contains the phone and TV bundles with their notices. The virtual
HTTPS origin is intercepted inside WebView. Navigation, network loads,
service-worker network access, mixed content, file and content URL access,
WebView metrics and Safe Browsing lookups are disabled. The trusted local
document can report selection and player requests. No native file or
network primitive is exposed through JavaScript. Android supplies the OS,
WebView, system picker and media codecs. Their platform traffic must be
measured separately from app traffic. Local HTTP is plaintext.

The native listener binds only a private IPv4 on Wi-Fi or Ethernet. Android
handles local DNS-SD traffic during pairing. The only outbound app
connection is an explicitly approved ESP audio stream on that same LAN.
Android MediaPlayer reads a bounded HTTP range source.
One selected track is supported. Long playback, buffering, seek reliability,
physical controller mappings and OS-level egress remain unverified.
