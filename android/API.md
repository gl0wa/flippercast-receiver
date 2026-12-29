# Local TV HTTP API v1

In the foreground the Android TV app serves the bundled phone page at
`http://<LAN IPv4>:8787/`. Open the pairing panel with Menu, gamepad Start
or a long press on Select. The QR opens `http://<LAN IPv4>:8787/#code=123456`.
Read the six digits as a string, clear the fragment with history.replaceState,
or let the user type them. Codes last 120 seconds. Use a trusted isolated
LAN only. HTTP does not protect against local sniffing or an active attacker.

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
