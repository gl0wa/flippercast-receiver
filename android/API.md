# Local TV HTTP API v1

In the foreground the Android TV app serves the bundled phone page at
`http://<LAN IPv4>:8787/`. Open the pairing panel with Menu, gamepad Start
or a long press on Select. The QR opens `http://<LAN IPv4>:8787/#code=123456`.
Read the six digits as a string, clear the fragment with history.replaceState,
or let the user type them. Codes last 120 seconds. Use a trusted isolated
LAN only. HTTP does not protect against local sniffing or an active attacker.

While the TV shows a live pairing code, clients can browse DNS-SD for
`_flippercast._tcp.local.` on TCP port 8787. The requested instance name is
`FlipperCast TV`. Android may rename it to resolve collisions. The app adds
no TXT attributes or device identifiers. Android supplies the host records
and may return several addresses, including IPv6. Use the private IPv4
shown on the TV, with port 8787, for the URL and Host header. A service
name or hostname is not an accepted Host value. Discovery is unauthenticated
and can be spoofed or stale. Always compare the ticket on the TV. If no
matching address appears, use the numeric URL or QR directly.

All calls are same-origin POST, Content-Type application/json, UTF-8. Send
Content-Length, no chunked encoding. Responses are JSON with no-store.
ESP clients use the same flow and numeric Host including port, omit Origin.
No cookies, CORS or internet connection required.

1. POST `/api/pair` with `{"code":"123456","name":"Phone"}` (name optional,
   1–32 printable ASCII). Returns 202 `{"status":"pending","ticket":"...","expiresIn":60}`.
   Show the user the first six characters of the ticket to compare on TV.
   Confirm on TV with OK or deny with Back. One pending request at a time.
2. POST `/api/status` with `{"ticket":"..."}` every 1–2 seconds. Returns
   202 `{"status":"pending"}` or 200 `{"status":"paired","token":"...","expiresIn":3600}`.
   Ticket is single-use on success. Store bearer token in sessionStorage only.
3. POST `/api/message` with header `Authorization: Bearer <token>` and **one**
   envelope below. 200 `{"ok":true}` means queued for the TV renderer.
   Renderer handles SDK validation and user consent.
   - `{"v":1,"type":"input","key":"ok"}` with key one of
     up, down, left, right, ok, back, play, pause, playpause, next, previous.
   - `{"v":1,"type":"package","package":{...}}` (16 KiB package).
   - `{"v":1,"type":"catalog","catalog":{...}}` (256 KiB catalog).
4. POST `/api/revoke` with bearer header and `{}` to disconnect, returns
   200 `{"ok":true}`. Revoke all from TV pairing panel with Left.
   Leaving the TV app clears all credentials. Rescan to recover.

Errors are `{"error":"..."}`. 400 malformed, 401 invalid/expired code, ticket
or token (also denied or revoked), 403 origin/host, 404 unknown route,
409 already pending, 413 too large, 415 wrong content type, 429 throttled,
503 unavailable. Maximum request body 264 KiB. No credentials in URLs or logs.

POST `/api/state` with bearer header and `{}` returns 200 with the last TV
`{"v":1,"type":"state","screen":"...","appId":null,"focus":0,"sourceId":null}`
directly (no wrapper). Before the first TV update the screen is "starting".
Poll at most once per second while visible. Only these selection fields are shared.

## ESP and exact-byte extensions

Use `{"v":1,"type":"package","raw":"..."}` or the equivalent `catalog` with
the complete original UTF-8 text, including whitespace, to preserve hashes.
Use either raw or the object field. The transport caps still apply after
JSON escaping. Sessions and pending tickets bind to the pairing source IP.
Tickets and tokens are 32 lowercase hex characters. Five bad code attempts
close the challenge. The TV can hold eight sessions and accepts 90 messages
per second in total. The pairing prompt covers controller input, packages
and signal samples. The TV renderer separately handles install permissions.

Additional v1 `/api/message` examples follow the ESP bridge. A local capability
announcement names an ESP board (esp32, esp32-s2, esp32-s3 or esp32-c3).
The Android app never enables hybrid mode through this API.

```jsonl
{"v":1,"type":"capabilities","capabilities":{"schemaVersion":"1.0.0","runtime":"1.0.0","sdk":"1.0.0","board":"esp32-s2","mode":"local","permissions":["signal.wifi","signal.subghz","controller.input","player.sd"]}}
{"v":1,"type":"signal","band":"wifi","ms":1234,"channels":[[1,3,-58]]}
{"v":1,"type":"signal","band":"subghz","frequency":433920000,"rssi":-87,"ms":1234}
{"v":1,"type":"pad","player":2,"connected":true,"axes":[0,0,0,0],"buttons":0}
{"v":1,"type":"tracks","tracks":[{"id":"selected","title":"Selected MP3"}]}
```

A `media` envelope contains only v, type and url. Its exact format is
`http://<paired private sender IPv4>:8788/media/<32 lowercase hex digits>`.
A second native prompt allows 30 seconds to opt into this stream. Android
keeps the capability outside the WebView, binds a direct socket to the
same LAN and requires a valid HTTP 206 response to an open-ended range
request. Redirects, proxies, DNS names and alternate ports are unsupported.
The TV sends player requests through the renderer's flippercast event and
receives player updates for the one selected track. Seeking depends on the
ESP retaining the requested bytes. Revoking the sender stops the player.

ESP may POST `/api/poll` with bearer and `{}` every 1.5 seconds. Returns
200 with one TV `request` envelope, otherwise the latest `state` (maximum
511 UTF-8 bytes). Each session has a four-request queue, expires entries
after 10 seconds, and receives only requests emitted during that session.
Actions include scan, pair, cancel, forget, player and package. A cancel
supersedes queued pairing. Treat feedback as untrusted. Never execute a
privileged operation solely on the basis of this response. Pairing status
can be sent with `{"v":1,"type":"status","ble":"pairing"}`.

## Phone to Flipper microSD

Use the existing authenticated endpoints. The phone and ESP pair separately.
The ESP uses the exact pairing name `FlipperCast`. This asks the TV user to
allow ESP input and SD downloads. A name is a requested role, not proof of
device identity. Match the ticket on the physical device before approving.
Use only a trusted LAN and revoke old pairings before sharing a private package.

1. After explicit package review, the phone POSTs to `/api/message` with
   `{"v":1,"type":"sd_offer","raw":"..."}`. The string contains 1–16384
   UTF-8 bytes of original package text, including whitespace. The TV keeps
   one package in memory for 120 seconds from receipt. A 200 response with
   `{"ok":true}` acknowledges the offer. A competing offer returns 409.
2. The first approved ESP to POST `/api/poll` with `{}` receives only
   `{"v":1,"type":"sd_offer","size":N,"sha256":"<64 lowercase hex>"}`.
   The TV binds that offer to this ESP token. It repeats metadata at most
   every 10 seconds until the first read, leaving ordinary commands and
   state available on intervening polls. The ESP forwards metadata to UART.
3. Only when the user selects **Receive** on the Flipper, the ESP relays
   `{"v":1,"type":"sd_get","sha256":"...","offset":0}` to `/api/message`.
   The response is `{"v":1,"type":"sd_data","offset":0,"data":"..."}`.
   Decode standard padded Base64 to get up to 240 bytes. Advance by the
   decoded length. Offsets count bytes from zero. Retries are allowed,
   gaps and offsets at or beyond the size are rejected. Reassemble before
   decoding UTF-8. Each SD response fits the 511-byte UART payload limit.
4. The Flipper verifies size and SHA-256, validates the package and asks
   the user to approve an install before writing to microSD. It reports
   `{"v":1,"type":"sd_result","sha256":"...","status":"installed"}`
   through the same ESP and endpoint. Other results are `rejected` and
   `failed`. Android refuses `installed` before it has served all bytes.
   The report is the device's claim and does not attest to a physical write.
5. The originating phone's `/api/state` includes `sdStatus` with `pending`
   or the terminal status until its next offer or session end. Other
   sessions and `/api/poll` never receive this field. Timeout or recipient
   revocation reports `failed`. Completion, expiry, revocation of either
   token and app shutdown discard the bytes. Requests never extend the deadline.

Malformed SD messages return 400, conflicts such as a stale digest or
wrong recipient return 409, and invalid sessions still return 401. The
ESP handles UART error reporting. These envelopes never enter the TV
renderer. There is no automatic fetch, installation or USB operation.
